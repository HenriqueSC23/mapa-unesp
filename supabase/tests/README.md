# Testes de permissões

`permissoes.test.mjs` lê as credenciais do Supabase local sem imprimi-las, cria usuários sintéticos e chama a API de Auth, Data API e Storage com as sessões de visitante, participantes anônimos, conta permanente comum e revisão. O teste usa a chave administrativa somente para criar contas e o Docker local para associar a revisora.

Execute `npm run test:permissoes` a partir da raiz com os serviços locais iniciados. Os registros e arquivos de teste permanecem no banco de desenvolvimento até um reset local. Nenhum dado real deve ser usado nestes testes.

Para fotos autorizadas para publicação, a matriz confere download e informações do arquivo sem autoria ou identificador de proprietário. Fotos restritas recusam ambos. Listagem pública e assinatura de URLs permanecem bloqueadas.
