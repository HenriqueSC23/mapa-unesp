# Testes no navegador

Os testes Playwright exercitam a build de produção em desktop, Android simulado e iPhone simulado. `npm run build` prepara a aplicação e `npm run test:e2e` inicia o servidor de teste automaticamente. `abertura.spec.ts` cobre acessibilidade e o carregamento do tile inicial. `consulta.spec.ts` cobre busca, camadas, filtros, rolagem da legenda pelo teclado, retorno do foco, abertura de fichas e fontes pelo mapa e indisponibilidade da base. Os testes unitários ficam ao lado da lógica correspondente em `src/`.
