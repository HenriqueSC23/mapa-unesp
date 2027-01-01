# Testes no navegador

Os testes Playwright exercitam a build de produção em desktop, Android simulado e iPhone simulado. `npm run build` prepara a aplicação e `npm run test:e2e` inicia o servidor de teste automaticamente. `abertura.spec.ts` cobre acessibilidade e o carregamento do tile inicial. `consulta.spec.ts` cobre busca, camadas, filtros, rolagem da legenda pelo teclado, retorno do foco, abertura de fichas e fontes pelo mapa e indisponibilidade da base. Os testes unitários ficam ao lado da lógica correspondente em `src/`.

O teste de carregamento do painel retém seu chunk de JavaScript até conferir o destino de `aria-controls`, evitando uma referência a um elemento ausente durante a abertura.

`ajuda.spec.ts` verifica o carregamento sob demanda dos guias, navegação entre painéis, teclado e foco, acessibilidade, telas estreitas, preferência do convite e funcionamento sem localStorage. Confere que abrir a ajuda mantém campos e foto e não envia registros. A suíte de revisão também percorre a fila e um detalhe autorizado sem alterar a situação ou a escolha de publicação da foto.

`npm run test:cadastro` executa `cadastro.spec.ts` com a configuração `playwright.cadastro.config.ts`, usando o Supabase local já iniciado. O build recebe somente a URL e a chave pública local. Os testes enviam dados e imagens sintéticos, consultam o registro pela sessão da própria pessoa e simulam respostas perdidas do upload e do envio. A suíte de consulta usa `test:e2e` e funciona sem banco.

`npm run test:revisao` usa a mesma configuração pública local e uma saída própria em `test-results/revisao`. A suíte cria contas sintéticas, atribui a revisão pelo Docker local, aprova ou rejeita registros e confere o resultado em outra sessão. A leitura pública usa a projeção sem autoria. Os testes isolados da consulta simulam a lista de registros para preservar resultados reproduzíveis.

A suíte de revisão também gera um convite pelo Auth local, valida o link sem enviar e-mail, define uma senha sintética e repete o login. Um link sem sessão não permite definir senha ou acessar a fila.

`npm run test:turnstile` usa uma build isolada com configurações públicas sintéticas. Simula o contrato do widget e do Auth para verificar bloqueio sem token, expiração, encaminhamento do token, renovação e falha de carregamento. Não usa CAPTCHA real nem comprova a configuração hospedada. Execute as suítes que geram build em sequência, pois compartilham `dist/`.

A suíte também avança o relógio para conferir a recuperação de um widget que carrega sem responder, a nova tentativa e a reabertura do painel.

`npm run test:publicacao` confere a abertura no endereço público, com tiles reais, acessibilidade, busca fora da prancha e posicionamento do pino nos três perfis. `MAPA_PUBLICADO_URL` permite selecionar outra publicação. A suíte não escreve registros nem substitui a jornada de cadastro, revisão e exibição com o Supabase hospedado ou a validação em celular físico.

Com `MAPA_TESTE_REGISTRO_ID`, `MAPA_SUPABASE_URL` e `MAPA_SUPABASE_PUBLISHABLE_KEY`, a suíte também verifica um registro sintético aprovado com foto pública. Cada perfil usa sessão nova. Confere busca, ficha, imagem, camada, acessibilidade e API sem autoria. O bucket continua sem listagem e sem emissão de URL assinada para visitantes. As capturas ficam em `test-results/publicacao/`, fora do Git. Use somente registros identificados de demonstração.

Com `MAPA_TESTE_CELULAR_ID` e a configuração pública do banco, a suíte publicada também confere um ponto sintético aprovado com foto privada: ficha, cobertura fora da prancha, categoria, ausência de autoria e recusa do arquivo e das informações no Storage. A medição com escrita em produção é feita separadamente pelo navegador normal, com CAPTCHA real, conforme a [etapa 7](../docs/etapa-7-publicacao.md).
