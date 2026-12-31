# Cadastro de campo

`Cadastro.tsx` coordena localização, formulário, foto e confirmação no painel compartilhado do mapa. `regras.ts` define categorias, subcategorias e validação. `foto.ts` decodifica e comprime JPEG, PNG e WebP com Canvas. `envio.ts` usa a sessão Supabase e um UUID estável por tentativa para criar o rascunho, enviar a foto e solicitar revisão.

O cadastro é carregado ao abrir **Adicionar ponto**. A consulta inicial dispensa sessão. Configuração pública em `.env.local`, conforme o resumo do [Supabase](../../supabase/README.md). Testes das regras ficam nesta pasta. Os fluxos de navegador verificam o envio com registros sintéticos no Supabase local.

`formulario.css` define campos e ações compartilhados com a revisão. O cliente de envio usa a configuração comum de `../supabase.ts`.

Em produção com Turnstile configurado, o envio exige uma verificação válida e encaminha o token ao criar a sessão anônima. Uma falha mantém o formulário e solicita uma nova verificação antes da tentativa seguinte, preservando o UUID do registro.
