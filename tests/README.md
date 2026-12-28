# Testes no navegador

Os testes Playwright exercitam a build de produção em desktop, Android simulado e iPhone simulado. `npm run build` prepara a aplicação e `npm run test:e2e` inicia o servidor de teste automaticamente. `abertura.spec.ts` cobre acessibilidade e o carregamento do tile inicial. `consulta.spec.ts` cobre busca, camadas, filtros, rolagem da legenda pelo teclado, retorno do foco, abertura de fichas e fontes pelo mapa e indisponibilidade da base. Os testes unitários ficam ao lado da lógica correspondente em `src/`.

`npm run test:cadastro` executa `cadastro.spec.ts` com a configuração `playwright.cadastro.config.ts`, usando o Supabase local já iniciado. O build recebe somente a URL e a chave pública local. Os testes enviam dados e imagens sintéticos, consultam o registro pela sessão da própria pessoa e simulam respostas perdidas do upload e do envio. A suíte de consulta usa `test:e2e` e funciona sem banco.
