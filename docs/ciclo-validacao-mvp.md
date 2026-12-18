# Ciclo de implementação e validação do MVP

Este documento complementa o [plano do projeto](../PLANO_MAPA_UNESP.md). Cada etapa tem pré-requisitos e testes com resultado observável. A passagem exige que todos os testes e validações aplicáveis tenham passado, inclusive os controles de desempenho, segurança e design previstos para aquela etapa.

## Ciclo de trabalho

1. **Preparar.** Ler este documento, as instruções da raiz e os `README.md` das áreas envolvidas. Identificar o resultado esperado, as dependências, os cenários de teste e o conjunto de dados a usar. Registrar as decisões de produto que precisam ser resolvidas antes daquela etapa.
2. **Implementar.** Manter a mudança na etapa atual. Junto com a implementação, escrever as verificações automatizáveis da matriz e atualizar os resumos das áreas alteradas.
3. **Validar.** Executar os novos testes e os testes acumulados de regressão. Conferir manualmente os fluxos e telas afetados, permissões e métricas aplicáveis, com uma versão identificada. A etapa de publicação repete a verificação crítica no endereço real.
4. **Corrigir e repetir.** Tratar falhas, investigar instabilidade e executar novamente as verificações afetadas e a regressão. Se o teste depender de acesso, dado ou validação ainda indisponível, registrar a dependência como bloqueio e manter a etapa aberta.
5. **Fechar.** Registrar no PR ou na documentação da etapa o commit testado, a versão do ambiente, os comandos e resultados, as métricas, as evidências visuais e a confirmação funcional. A etapa fecha quando todos os critérios aplicáveis estiverem aprovados. Um critério só é marcado como inaplicável quando o componente ao qual se refere está fora do escopo previsto para aquela etapa.

Da etapa 2 em diante, a proposta é executar verificação de tipos, lint, build e testes no GitHub Actions a cada PR, com os resultados exigidos na `main` depois que a integração contínua estiver configurada. Usar Vitest para regras e transformação de dados, Playwright para fluxos e `axe-core` para verificações automatizáveis de acessibilidade. Cobrir Chromium no computador e perfis móveis Chromium e WebKit conforme os fluxos entrarem na suíte. Revisão manual complementa os testes. Os dados de teste devem ser sintéticos, com permissões equivalentes às da turma. [Proteção de branches no GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [Acessibilidade com Playwright](https://playwright.dev/docs/accessibility-testing)

## Pré-requisitos e testes por etapa

| Etapa | Pré-requisitos | Testes e validações para avançar |
| --- | --- | --- |
| 1. Cartografia e recorte | Prancha e fontes de referência disponíveis. | Validar os três tipos de geometria, coordenadas WGS 84, anéis fechados, fonte, indicação de precisão e posição em Bauru. Verificar busca dentro e fora do recorte. Para encerrar, confirmar o recorte da demonstração e quais feições podem ser usadas como provisórias. Identificações ambíguas ficam pendentes para a base final. [Resultado técnico](etapa-1-cartografia.md) |
| 2. Base web | Etapa 1 aprovada para a demonstração, stack definida e repositório disponível. | Instalação reproduzível a partir de um checkout limpo, verificação de tipos, lint, build e teste de abertura da aplicação nas larguras alvo. CI configurada, instruções para rodar o projeto e conferência de segredos e dados reais no Git. |
| 3. Consulta ao mapa | Base web aprovada, amostra cartográfica e índice com locais dos dois lados do recorte. Prévia local enviada para Henrique avaliar a direção visual antes de fechar a etapa. | Consulta por link sem login, abertura de Bauru, busca sem acento, seleção de resultado, combinação de camadas, filtros por década e programa, fichas, legenda e atribuição. Verificar busca vazia e indisponibilidade da base. Revisar layout e acessibilidade conforme a referência de design e medir carregamento e busca. |
| 4. Supabase e permissões | Consulta aprovada. Consulta pública de referência definida. Permissões e eventual autenticação para envio, revisão, registros e fotos acordadas. Ambiente de teste com contas separadas. | Recriar o esquema a partir das migrações, testar sessão vencida e executar a matriz de permissões diretamente na API e no Storage. Conferir privacidade da autoria, dados de campo, fotos e chaves. |
| 5. Cadastro | Permissões aprovadas. Formatos de foto e regras de cadastro definidos conforme o plano. | Marcar e ajustar o pino, inclusive com geolocalização negada. Validar campos obrigatórios, envio com e sem foto, arquivo inválido, falha de envio e nova tentativa sem duplicação. Conferir salvamento como pendente, preservação do formulário em erro, navegação por teclado e tempo de envio. |
| 6. Revisão e exibição | Cadastro aprovado e conta revisora disponível. | Revisar um envio, publicar o ponto na categoria correta e conferir o resultado com outra conta. Testar ausência de publicação antes da aprovação, aprovação negada a participante comum e proteção da autoria. Revisar os estados vazios, erro e sucesso da fila. |
| 7. Publicação e demonstração | Etapas anteriores aprovadas, Vercel e Supabase configurados, dados de demonstração e pessoas para teste disponíveis. | Repetir a jornada fora da prancha pelo site publicado, com envio no celular real e aprovação no computador. Verificar permissões, navegador móvel e desktop, usabilidade observada, orçamento de desempenho, cotas gratuitas e recuperação de uma exportação de teste. |

## Desempenho e operação

Os valores abaixo são limites iniciais do MVP. Executar os testes de desempenho na build de produção com a mesma configuração e a mesma amostra a cada comparação. Para o carregamento, usar cache frio, perfil móvel documentado de 1,6 Mbps de download, 1 Mbps de upload, 150 ms de latência e CPU com desaceleração de 4×. Medir três vezes e registrar a mediana e as condições de cada rodada. Quando a aplicação exigir login, partir da tela do mapa com uma sessão de teste autorizada.

| Métrica | Critério de aceite |
| --- | --- |
| Carregamento do mapa | LCP ≤ 2,5 s, CLS ≤ 0,10 e TBT ≤ 200 ms no teste de laboratório. O mapa deve estar utilizável em até 4 s, com mapa-base visível, camadas iniciais e controles interativos. |
| Peso da interface | Até 350 KB comprimidos de JS e CSS iniciais da aplicação, medidos pela transferência. Medir tiles, índice e GeoJSON à parte para localizar gargalos. |
| Busca local | Resposta em até 100 ms no percentil 95 após carregar o índice, em 30 consultas representativas com e sem acentos. Testar com o índice municipal previsto quando disponível. |
| Envio de registro | Até 10 s na mediana de três envios de teste, com uma foto comprimida de até 500 KB no mesmo perfil de rede. A interface informa o andamento e permite repetir uma tentativa malsucedida com segurança. |
| Uso dos planos gratuitos | Verificar consumo de arquivos, banco e tráfego. A estimativa do piloto, baseada na turma e no volume previsto de fotos, deve caber nas cotas gratuitas. Registrar o ponto de atenção ao atingir 80% de qualquer cota relevante. |

Os limites de tempo para o mapa e a busca, o peso inicial e o tamanho da foto são metas do projeto. Com volume de uso suficiente, acompanhar os Core Web Vitals no percentil 75 em campo, incluindo INP ≤ 200 ms. Os dados de campo podem orientar melhorias após a demonstração. [Web Vitals](https://web.dev/articles/vitals) · [Tempo de bloqueio no Lighthouse](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time)

## Segurança e proteção dos dados

- A matriz parte da consulta pública de referência e inclui visitante sem sessão, conta autenticada fora da turma, participante autorizado e pessoa revisora conforme o modelo de acesso aprovado para os registros. Pendências, autoria e fotos restritas devem recusar acesso indevido. Somente a revisão pode aprovar e consultar a autoria protegida. Verificar os estados e permissões por chamadas próprias da aplicação e por acesso direto à API.
- Testar envio de arquivo acima do limite, formato inválido, acesso a foto fora da permissão e tentativa de aprovação por conta comum. Validar na camada que controla a escrita. Verificar armazenamento privado e autorização para ler a foto em cada estado. [RLS no Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Permissões do Storage](https://supabase.com/docs/guides/storage/security/access-control)
- Verificar que o repositório, o bundle público e os logs são livres de credenciais privilegiadas e dados de identificação. Conferir dependências e corrigir vulnerabilidades altas ou críticas aplicáveis antes de aprovar a etapa.

## Documentação por setor

Cada pasta versionada que contém código, testes, dados ou documentação do projeto recebe um `README.md` curto quando surgir. Começar por ele e pelo resumo do diretório-pai. Seguir para outros setores quando houver uma dependência relevante. O resumo registra responsabilidade, pontos de entrada, arquivos ou dados que recebe e entrega, dependências diretas, comandos de teste e restrições locais. Usar links para detalhes e atualizar o resumo no mesmo trabalho em que uma decisão relevante mudar.
