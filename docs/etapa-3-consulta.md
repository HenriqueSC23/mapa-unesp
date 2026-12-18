# Etapa 3 — prévia do mapa de consulta

A consulta funciona por link com a navegação em Bauru, busca local, camadas, filtros de habitação, legenda e fichas. O recorte da prancha está delineado e o Bauru XVI aparece como contorno aproximado. O [índice urbano](../dados/consulta/README.md) complementa a amostra com 2.195 referências de busca. Se o mapa-base detalhado demora ou falha, a consulta carrega uma referência vetorial local.

## Refinamento da consulta

A consulta usa Base UI, a mesma base dos componentes shadcn escolhidos. O Combobox fica no cabeçalho, e o Sheet com camadas e fichas fica à esquerda no computador. No celular, o Drawer com alça abre compacto ou expandido. A câmera considera a altura do painel para manter a seleção e a atribuição à vista. Os filtros ativos podem ser removidos individualmente. Consulte a [referência de design](design-mvp.md) para as demais decisões e referências.

## Verificação local

- Verificação de tipos, lint e build de produção concluídos. Vitest passou nos 6 testes, incluindo as 30 consultas do teste de tempo de busca.
- Playwright passou nos 18 testes em desktop, Android simulado e iPhone simulado. Foram cobertos busca dentro e fora da prancha, identificação do contorno aproximado, filtros, atribuição, falha dos tiles, acessibilidade automatizada, navegação por teclado na busca e no mapa, retorno de foco, expansão da ficha e posição da feição em relação ao painel. Os testes usam tiles simulados para manter a execução reproduzível.
- Uma conferência visual separada abriu a prévia com tiles reais em 360 × 800, 390 × 844 e 1440 × 900, sem erros JavaScript ou rolagem horizontal. A auditoria de dependências reportou zero vulnerabilidades conhecidas.

| Medida móvel | Resultado | Meta |
| --- | --- | --- |
| LCP | 2,68 s | ≤ 2,50 s |
| Tempo até completar o mapa-base detalhado | 2,66 s | ≤ 4,00 s |
| CLS | 0,00 | ≤ 0,10 |
| TBT | 27 ms | ≤ 200 ms |
| JS e CSS iniciais, incluindo o Combobox | 182 KB gzip | ≤ 350 KB |

Os tempos são medianas de três execuções do Lighthouse com cache frio, 1,6 Mbps de download, 1 Mbps de upload, 150 ms de latência e CPU em 4×. O LCP ficou entre 2,67 s e 2,77 s na build revisada. A entrada com CSS é de 133 KB gzip, a busca e seu módulo compartilhado acrescentam 49 KB e o Sheet ou Drawer acrescenta 15 KB quando carregado. A faixa do LCP reflete, entre outros fatores, o tempo de resposta dos tiles externos.

## Situação da etapa

A etapa permanece em revisão. Os fluxos da consulta passaram nos testes. A etapa fica aberta até a avaliação visual de Henrique e o cumprimento da meta de LCP de 2,50 s. O alinhamento de acesso e moderação dos registros continua reservado para antes da integração com o Supabase.
