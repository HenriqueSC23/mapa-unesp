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
