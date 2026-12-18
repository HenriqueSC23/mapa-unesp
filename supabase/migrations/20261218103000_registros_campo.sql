create schema if not exists app_privado;
revoke all on schema app_privado from public, anon, authenticated;

create table app_privado.revisores (
  usuario_id uuid primary key references auth.users(id) on delete cascade
);

create function public.e_revisor()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(auth.jwt()->>'is_anonymous' = 'false', false)
    and exists (select 1 from app_privado.revisores where usuario_id = auth.uid());
$$;
revoke all on function public.e_revisor() from public, anon, authenticated;
grant execute on function public.e_revisor() to authenticated;

create table public.registros_campo (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null default auth.uid() references auth.users(id),
  nome_autor text not null check (char_length(btrim(nome_autor)) between 1 and 120),
  titulo text not null check (char_length(btrim(titulo)) between 1 and 160),
  categoria text not null check (categoria in (
    'Habitação', 'Educação', 'Assistência social', 'Saúde',
    'Espaços religiosos e comunitários', 'Espaços públicos', 'Hidrografia',
    'Áreas ambientais', 'Sistema viário', 'Problemas identificados pelos moradores',
    'Propostas de intervenção dos moradores'
  )),
  subcategoria text check (subcategoria is null or char_length(btrim(subcategoria)) between 1 and 100),
  observacao text check (char_length(observacao) <= 2000),
  origem text check (origem in ('morador', 'turma')),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  status text not null default 'rascunho' check (status in ('rascunho', 'pendente', 'aprovado', 'rejeitado')),
  foto_caminho text check (foto_caminho is null or foto_caminho = id::text || '/foto.jpg'),
  publicar_foto boolean not null default false check (not publicar_foto or (status = 'aprovado' and foto_caminho is not null)),
  criado_em timestamptz not null default now(),
  enviado_em timestamptz,
  revisado_em timestamptz,
  revisor_id uuid references auth.users(id),
  check (categoria not in ('Problemas identificados pelos moradores', 'Propostas de intervenção dos moradores')
    or (observacao is not null and char_length(btrim(observacao)) > 0)),
  check ((status = 'rascunho' and enviado_em is null) or (status <> 'rascunho' and enviado_em is not null))
);

create index registros_campo_autor on public.registros_campo (autor_id);
create index registros_campo_status on public.registros_campo (status, enviado_em desc);
alter table public.registros_campo enable row level security;
revoke all on public.registros_campo from public, anon, authenticated;
grant select on public.registros_campo to authenticated;
grant insert (id, nome_autor, titulo, categoria, subcategoria, observacao, origem, latitude, longitude)
  on public.registros_campo to authenticated;
grant update (nome_autor, titulo, categoria, subcategoria, observacao, origem, latitude, longitude)
  on public.registros_campo to authenticated;

create policy registros_leitura on public.registros_campo for select to authenticated
using (autor_id = (select auth.uid()) or (status <> 'rascunho' and (select public.e_revisor())));

create policy registros_criacao on public.registros_campo for insert to authenticated
with check (autor_id = (select auth.uid()) and status = 'rascunho');

create policy registros_edicao_rascunho on public.registros_campo for update to authenticated
using (autor_id = (select auth.uid()) and status = 'rascunho')
with check (autor_id = (select auth.uid()) and status = 'rascunho');

-- Projeção deliberadamente executada pelo proprietário para publicar apenas os campos moderados.
create view public.pontos_publicados with (security_barrier = true) as
select id, titulo, categoria, subcategoria, observacao, origem, latitude, longitude, enviado_em,
  case when publicar_foto then foto_caminho end as foto_caminho
from public.registros_campo where status = 'aprovado';

revoke all on public.pontos_publicados from public, anon, authenticated;
grant select on public.pontos_publicados to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-campo', 'fotos-campo', false, 500000, array['image/jpeg']);

create policy fotos_upload_rascunho on storage.objects for insert to authenticated
with check (bucket_id = 'fotos-campo' and exists (
  select 1 from public.registros_campo r
  where r.id::text || '/foto.jpg' = name and r.autor_id = (select auth.uid()) and r.status = 'rascunho'
));

create policy fotos_acesso_restrito on storage.objects for select to authenticated
using (bucket_id = 'fotos-campo' and exists (
  select 1 from public.registros_campo r
  where r.id::text || '/foto.jpg' = name
    and (r.autor_id = (select auth.uid()) or (r.status <> 'rascunho' and (select public.e_revisor())))
));

create policy fotos_publicadas on storage.objects for select to anon, authenticated
using (bucket_id = 'fotos-campo'
  and storage.allow_any_operation(array['object.get_authenticated'])
  and exists (select 1 from public.pontos_publicados p where p.foto_caminho = name));

-- A mudança para pendente ocorre somente após o upload opcional, com bloqueio de linha para retries.
create function public.enviar_registro(registro_id uuid, com_foto boolean)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare registro public.registros_campo%rowtype;
begin
  select * into registro from public.registros_campo
    where id = registro_id and autor_id = auth.uid() for update;
  if not found then raise exception 'Registro indisponível' using errcode = '42501'; end if;
  if registro.status <> 'rascunho' then return registro.status; end if;
  if com_foto is null then raise exception 'Informe se há foto'; end if;
  if com_foto and not exists (select 1 from storage.objects
    where bucket_id = 'fotos-campo' and name = registro_id::text || '/foto.jpg') then
    raise exception 'Foto ainda não recebida';
  end if;
  update public.registros_campo set status = 'pendente', enviado_em = now(),
    foto_caminho = case when com_foto then registro_id::text || '/foto.jpg' end
    where id = registro_id;
  return 'pendente';
end;
$$;

revoke all on function public.enviar_registro(uuid, boolean) from public, anon, authenticated;
grant execute on function public.enviar_registro(uuid, boolean) to authenticated;

create function public.revisar_registro(registro_id uuid, decisao text, exibir_foto boolean default false)
returns text
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.e_revisor() then raise exception 'Revisão restrita' using errcode = '42501'; end if;
  if decisao is null or decisao not in ('aprovado', 'rejeitado') or exibir_foto is null then
    raise exception 'Decisão inválida';
  end if;
  update public.registros_campo set status = decisao, revisado_em = now(), revisor_id = auth.uid(),
    publicar_foto = exibir_foto and decisao = 'aprovado' and foto_caminho is not null
    where id = registro_id and status = 'pendente';
  if not found then raise exception 'Registro já revisado ou indisponível'; end if;
  return decisao;
end;
$$;

revoke all on function public.revisar_registro(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.revisar_registro(uuid, text, boolean) to authenticated;
