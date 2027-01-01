-- O download hospedado consulta a informação do objeto antes de servir os bytes.
-- A leitura continua limitada a fotos explicitamente publicadas pela revisão.
alter policy fotos_publicadas on storage.objects
using (
  bucket_id = 'fotos-campo'
  and storage.allow_any_operation(array[
    'object.get_authenticated',
    'object.get_authenticated_info'
  ])
  and exists (
    select 1 from public.pontos_publicados p where p.foto_caminho = name
  )
);
