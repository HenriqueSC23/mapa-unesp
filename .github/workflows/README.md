# Verificações de integração contínua

`qualidade.yml` instala o lockfile, confere tipos e lint, roda os testes unitários, gera a build e executa a suíte Playwright em Chromium e WebKit. O job de permissões inicia o Supabase em Docker, verifica a matriz de acesso e testa cadastro, revisão e exibição pública pelo navegador. Tem somente acesso de leitura ao código e usa dados de referência públicos e dados sintéticos.

A verificação do Turnstile usa uma build separada e respostas sintéticas para exercitar bloqueio, expiração e recuperação dos formulários sem resolver desafios reais ou acessar contas externas.
