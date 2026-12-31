# Revisão de campo

`Revisao.tsx` verifica a conta, mostra a fila e permite aprovar ou rejeitar registros. `api.ts` usa uma sessão própria da equipe revisora, separada da sessão de contribuição, e as permissões do Supabase. A publicação da foto exige escolha explícita.

A consulta pública lê somente `pontos_publicados`. A revisão depende das migrações em [Supabase](../../supabase/README.md), da associação administrativa da conta em `app_privado.revisores` e da configuração pública em `.env.local`.

O login encaminha o token do Turnstile quando a chave pública estiver configurada. Uma tentativa recusada solicita uma nova verificação. O segredo fica nas configurações de Auth do Supabase.

Os links de convite e recuperação abrem a revisão automaticamente. Somente o cliente da revisão processa a sessão de retorno na URL. Após validar a sessão no Auth, a pessoa define a própria senha no painel. O papel de revisão continua dependendo da associação administrativa no banco.
