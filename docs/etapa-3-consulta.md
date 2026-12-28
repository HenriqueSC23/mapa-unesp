# Etapa 3 — prévia do mapa de consulta

A consulta funciona por link com a navegação em Bauru, busca local, camadas, filtros de habitação, legenda e fichas. O recorte da prancha está delineado e o Bauru XVI aparece como contorno aproximado. O [índice urbano](../dados/consulta/README.md) complementa a amostra com 2.195 referências de busca. Se o mapa-base detalhado demora ou falha, a consulta carrega uma referência vetorial local.

## Refinamento da consulta

A consulta usa Base UI, a mesma base dos componentes shadcn escolhidos. O Combobox fica no cabeçalho, e o Sheet com camadas e fichas fica à esquerda no computador. No celular, o Drawer com alça abre compacto ou expandido. A câmera considera a altura do painel para manter a seleção e a atribuição à vista. Os filtros ativos podem ser removidos individualmente. Consulte a [referência de design](design-mvp.md) para as demais decisões e referências.

## Verificação local

- Verificação de tipos, lint e build de produção concluídos. Vitest passou nos 6 testes, incluindo as 30 consultas do teste de tempo de busca.
- Playwright passou nos 21 testes em desktop, Android simulado e iPhone simulado. Foram cobertos busca dentro e fora da prancha, identificação do contorno aproximado, filtros, atribuição, falha dos tiles, acessibilidade automatizada, navegação por teclado na busca e no mapa, retorno de foco, expansão da ficha, posição da feição em relação ao painel e reutilização da imagem antecipada. Os testes usam tiles simulados para manter a execução reproduzível.
- Uma conferência visual separada abriu a prévia com tiles reais em 360 × 800, 390 × 844 e 1440 × 900, sem erros JavaScript ou rolagem horizontal. A auditoria de dependências reportou zero vulnerabilidades conhecidas.

| Medida móvel | Resultado | Meta |
| --- | --- | --- |
| LCP | 1,74 s | ≤ 2,50 s |
| Tempo até completar o mapa-base detalhado | 2,45 s | ≤ 4,00 s |
| CLS | 0,00 | ≤ 0,10 |
| TBT | 47 ms | ≤ 200 ms |
| JS e CSS iniciais, incluindo o Combobox | 182 KB gzip | ≤ 350 KB |

Os tempos são medianas de três execuções do Lighthouse 13.9.0 com a build de produção, cache frio, perfil móvel de 412 × 823, 1,6 Mbps de download, 1 Mbps de upload, 150 ms de latência, CPU em 4× e `throttlingMethod=devtools`. A rodada anterior tinha LCP de 2,68 s. A conferência antes do ajuste no dia 18/12/2026 registrou 2,35 s, com a imagem central do mapa iniciando cerca de 1,27 s após a navegação.

O HTML passou a antecipar a requisição do tile central da vista inicial, exclusivamente nas telas de 350–650 px de largura e pelo menos 480 px de altura, com a fonte padrão. Ele permanece visível e é reutilizado pelo Leaflet; são mantidos o cache e as requisições normais de navegação. A regra está em `vite.config.ts`, com teste de uso da imagem e de requisição única nos três dispositivos. [Política de tiles do OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) · [Otimização do LCP](https://web.dev/articles/optimize-lcp)

| Rodada | LCP | Mapa-base completo | CLS | TBT |
| --- | --- | --- | --- | --- |
| 1 | 1,90 s | 2,62 s | 0,00 | 65 ms |
| 2 | 1,65 s | 2,40 s | 0,00 | 0 ms |
| 3 | 1,74 s | 2,45 s | 0,00 | 47 ms |

A entrada com CSS é de 133 KB gzip, a busca e seu módulo compartilhado acrescentam 49 KB e o Sheet ou Drawer acrescenta 15 KB quando carregado. Em todas as rodadas a imagem antecipada foi requisitada uma única vez e continuou sendo o elemento do LCP. A regra de medição do mapa completo permanece a mesma.

## Situação da etapa

**Etapa aprovada em 18/12/2026.** Henrique aprovou o visual da consulta. As três rodadas de desempenho cumpriram as metas. Foram executados `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e -- --workers=2` e `npm audit --audit-level=high` com sucesso. O próximo passo é preparar o Supabase e validar suas permissões.

## Revisão visual ARQ HAB

Revisão local sobre `2a2670c`, com Node.js 24.11.1, Vite 8.4.4 e entrada de produção `index-BRz1dFbu.js`. A marca, a tipografia e os padrões do painel estão na [referência de design](design-mvp.md). A aprovação anterior se refere à versão de 18/12. O novo visual fica disponível para avaliação de Henrique.

Passaram a verificação de tipos, lint, build, 6 testes unitários e 24 testes de navegador nos três perfis. A auditoria de dependências reportou zero vulnerabilidades. A conferência visual com mapa real cobriu 360 × 800, 390 × 844 e 1440 × 900, além de 720 × 450 para avaliar o espaço disponível com ampliação. Foram conferidos o alinhamento das divisórias, a seleção e remoção de filtros, o painel de pendências e o espaço dos controles acima da gaveta. O axe também verificou o menu de programa aberto em 360 e 1440 px, sem violações nos critérios automatizados de WCAG 2.0 e 2.1 A e AA.

Com o perfil móvel de laboratório descrito acima, o Lighthouse 13.9.0 registrou os resultados da tabela. As medianas foram 1,69 s de LCP e 2,65 s até completar o mapa-base.

| Rodada | LCP | Mapa-base completo | CLS | TBT |
| --- | --- | --- | --- | --- |
| 1 | 1,89 s | 2,82 s | 0,00012 | 0 ms |
| 2 | 1,69 s | 2,64 s | 0,00012 | 0 ms |
| 3 | 1,68 s | 2,65 s | 0,00012 | 0 ms |

A entrada móvel com busca totalizou 183 KB de JS e CSS em gzip. O painel acrescenta 24 KB ao abrir. A fonte local ocupa 36 KB e a imagem fornecida da marca, 135 KB. Os controles usam a Base UI e o Lucide já presentes no projeto.

## Legenda e ficha de local

Após a aprovação do painel de camadas, a legenda e a ficha receberam o mesmo padrão visual. Na build local `index-BBeoIwYl.js`, passaram tipos, lint, build, 6 testes unitários e 27 testes Playwright. O novo cenário percorre a legenda por teclado, retorna ao mapa, abre o Hospital Manoel de Abreu por clique e consulta suas fontes.

A conferência com mapa real cobriu 360 × 800, 390 × 844 e 1440 × 900, com verificações adicionais em 320 × 640 e 720 × 450. A legenda e a ficha com fontes abertas passaram na verificação automatizada do axe em 360 e 1440 px. Uma correção permitiu focar o conteúdo rolável da legenda pelo teclado. No celular, a ficha compacta limita a rolagem ao espaço visível e a ficha expandida dá acesso aos dados completos.

No mesmo perfil móvel e com o Lighthouse 13.9.0, as três rodadas tiveram LCP de 1,565 s, 1,596 s e 1,650 s. O mapa completou em 2,52 s, 2,73 s e 2,61 s. O CLS foi 0,00012 e o TBT foi 0 ms nas três rodadas. A entrada com busca somou 183 KB de JS e CSS em gzip e o painel acrescentou 24,34 KB.
