# Supabase local

`config.jsonc` configura PostgreSQL, Data API, Auth e Storage do ambiente de desenvolvimento. A estrutura, as funções e as regras de acesso ficam em [migrations/](migrations/README.md). A [matriz de testes](tests/README.md) valida os papéis usando sessões distintas e chamadas reais aos serviços locais.

Na raiz, com Docker iniciado, execute `npm ci`, `npx supabase start -x realtime,edge-runtime,logflare,vector,supavisor,imgproxy,studio,postgres-meta,mailpit` e `npm run test:permissoes`. As chaves locais vêm de `npx supabase status`; mantenha as chaves privilegiadas fora da aplicação e do Git. O teste usa apenas o ambiente local. `npx supabase db reset --local` recria a estrutura a partir das migrações e apaga os dados locais.

Para conectar as telas ao ambiente, copie `../.env.example` para `.env.local` na raiz e preencha com a URL e a chave publicável. A matriz consulta as credenciais locais diretamente pela CLI.

Para as decisões de acesso, configuração hospedada e cotas, consulte [Etapa 4](../docs/etapa-4-supabase.md).

O projeto hospedado do mapa e o roteiro de validação estão na [Etapa 7](../docs/etapa-7-publicacao.md). As migrações são compartilhadas entre local e produção. Sessões anônimas, URLs e CAPTCHA são configurações do Auth, aplicadas separadamente no painel hospedado.

O setor [backup/](backup/README.md) exporta registros, vínculos e fotos, confere integridade e ensaia a recuperação em outro Supabase local. `npm run test:backup` exige o ambiente regular iniciado e cria um projeto descartável nas portas 55321/55322. As cópias incluem autoria restrita e permanecem em `backups/`, fora do Git.
