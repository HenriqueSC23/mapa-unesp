# Migrações do banco

`20261218103000_registros_campo.sql` cria registros de campo com RLS, a autorização de revisores em esquema privado, a projeção pública dos pontos aprovados e as políticas do bucket de fotos. `enviar_registro` conclui o rascunho de forma idempotente. `revisar_registro` decide um registro pendente e se a foto pode ser publicada.

O cliente usa a chave pública e sua sessão Auth. O papel de revisão vem da tabela `app_privado.revisores`, administrada pelo responsável do banco. O caminho de foto é `<id do registro>/foto.jpg`, sem identificador de autoria. Somente JPEG de até 500.000 bytes, escrito uma vez em um rascunho próprio; a publicação é decidida depois. Execute `npm run test:permissoes` após qualquer migração.

`20261231173000_rls_administrativo.sql` habilita RLS também na associação privada de revisores e no histórico administrativo de migrações, sem acrescentar políticas de acesso de clientes.

`20261231180000_fotos_publicadas_info.sql` permite a consulta de informações de fotos já autorizadas para publicação, necessária à entrega dos bytes no Storage hospedado. Mantém o bucket privado e as restrições para listagem, assinatura de URLs e fotos não publicadas.
