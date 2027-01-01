-- Somente leitura. Executar como administrador e exportar o resultado completo.
-- A cópia contém autoria restrita; guardar fora do Git, junto às fotos.
with referencias as (
  select autor_id as id from public.registros_campo
  union select revisor_id from public.registros_campo where revisor_id is not null
  union select usuario_id from app_privado.revisores
)
select jsonb_build_object(
  'formato', 'mapa-unesp',
  'versao', 1,
  'exportado_em', now(),
  'migracoes', (select coalesce(jsonb_agg(version order by version), '[]'::jsonb)
    from supabase_migrations.schema_migrations),
  'usuarios', (select coalesce(jsonb_agg(jsonb_build_object(
    'id', u.id, 'email', u.email, 'anonimo', u.is_anonymous
  ) order by u.id), '[]'::jsonb) from auth.users u join referencias r on r.id = u.id),
  'revisores', (select coalesce(jsonb_agg(usuario_id order by usuario_id), '[]'::jsonb)
    from app_privado.revisores),
  'registros', (select coalesce(jsonb_agg(to_jsonb(r) order by r.id), '[]'::jsonb)
    from public.registros_campo r),
  'publicados', (select coalesce(jsonb_agg(to_jsonb(p) order by p.id), '[]'::jsonb)
    from public.pontos_publicados p),
  'bucket', (select jsonb_build_object('id', id, 'publico', public,
    'limite', file_size_limit, 'tipos', allowed_mime_types)
    from storage.buckets where id = 'fotos-campo'),
  'objetos', (select coalesce(jsonb_agg(jsonb_build_object(
    'caminho', name, 'tamanho', (metadata->>'size')::bigint,
    'tipo', metadata->>'mimetype'
  ) order by name), '[]'::jsonb) from storage.objects where bucket_id = 'fotos-campo')
) as backup;
