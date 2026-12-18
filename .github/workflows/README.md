# Verificações de integração contínua

`qualidade.yml` instala o lockfile, confere tipos e lint, roda os testes unitários, gera a build e executa a suíte Playwright em Chromium e WebKit. O job de permissões inicia os serviços Supabase em Docker e verifica a matriz por chamadas reais à API local. Tem somente acesso de leitura ao código e usa dados de referência públicos e dados sintéticos.
