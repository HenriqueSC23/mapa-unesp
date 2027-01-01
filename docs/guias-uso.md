# Guias interativos de uso

O botão **Ajuda**, disponível no computador e no celular, abre três percursos. Um convite discreto é apresentado na primeira visita e pode ser dispensado. A ajuda permanece acessível depois disso.

| Percurso | Conteúdo |
| --- | --- |
| Conhecer o mapa | Busca em toda Bauru, recorte da prancha, camadas, filtros de habitação, legenda e abertura de fichas. |
| Cadastrar um ponto | Posicionamento e ajuste do pino, campos, autoria restrita, foto opcional, envio e protocolo. Adapta-se ao formulário já aberto ou à confirmação de envio. |
| Revisar registros | Orientação de acesso para quem ainda não entrou; fila para a equipe autenticada; dados, foto e decisão quando há um registro aberto. |

Os popups usam **Próximo**, **Voltar**, progresso, **Concluir guia** e fechamento por botão ou Escape. O foco retorna a Ajuda. O guia é de apresentação: durante os passos, os controles destacados não recebem ações. Ao fechar, a pessoa pode usar a plataforma normalmente.

## Comportamento e privacidade

O cadastro aberto conserva campos, foto, pino e UUID. A ajuda pode abrir o formulário para explicar os campos, mas não cria ou envia registros. Com um cadastro em andamento, os outros percursos ficam indisponíveis até concluir ou fechar o cadastro. A confirmação de descarte deve ser resolvida antes de iniciar qualquer percurso.

A revisão conserva o registro aberto e a escolha de publicação da foto. O guia não autentica, concede permissões, altera a situação ou confirma decisões. Seus textos são estáticos; dados pessoais não são inseridos nos popups.

Apenas a preferência de dispensar o convite é salva no navegador (`mapa-unesp-convite-ajuda-v1`). Não há coleta de métricas ou serviço adicional. A ajuda funciona também sem acesso ao localStorage.

## Biblioteca e manutenção

[Driver.js](https://driverjs.com/docs/configuration), versão 1.14.0, licença MIT, sem dependências transitivas. A biblioteca e os estilos do catálogo carregam sob demanda, ao abrir Ajuda. O Vite inclui a licença em `dist/licencas.md`. Não há mudança no Supabase, nas permissões ou no custo de operação.

`src/ajuda/guias.ts` concentra textos e seletores. Ao alterar um controle explicado, atualizar o passo correspondente e os testes. As transições esperam o painel renderizar; se um alvo não ficar disponível, o catálogo informa que não foi possível continuar e mantém o preenchimento.

## Validação

Implementação identificada pelo commit [`b8ecb32`](https://github.com/HenriqueSC23/mapa-unesp/commit/b8ecb32). Verificação em 01/01/2027, Windows, Node 24.11.1, React 19.3.1, Vite 8.4.4 e Playwright 1.66.0. Os testes usam a build de produção, Chromium no computador e Android simulado e WebKit no iPhone simulado. Os fluxos autenticados usam somente contas e registros sintéticos no Supabase local.

| Verificação | Resultado |
| --- | --- |
| Tipos, lint e build | Aprovados. |
| `npm test` | 11 testes aprovados. |
| `npm run test:e2e -- --workers=3` | 44 de 45 na primeira execução. O teste antigo de combinação de filtros no WebKit excedeu 30 s sob execução paralela; a repetição isolada com `--last-failed --workers=1` passou em 8,9 s. Todos os 12 cenários novos de ajuda passaram. |
| `npm run test:revisao -- --workers=2` | 18 testes aprovados, incluindo os três cenários novos da fila e do detalhe com foto. O registro permaneceu pendente e a autorização da foto foi preservada. |
| `npm run test:cadastro -- --workers=2` | 12 testes aprovados: envio sem foto, compressão de imagem, recuperação de falhas sem duplicação, localização e preservação do formulário. |
| `npm run test:turnstile -- --workers=2` | 12 testes aprovados: bloqueio sem verificação, expiração, falha e recuperação do widget e proteção do login da revisão. |
| Acessibilidade automatizada | Nenhuma violação WCAG A/AA detectada pelo axe no catálogo e no popup de consulta nos três perfis. Escape fecha somente o guia e retorna o foco à Ajuda. |
| Preservação do cadastro | Campos e prévia da foto mantidos após abrir, concluir e reabrir o guia; nenhuma chamada de escrita ao Auth, banco ou Storage durante o percurso. |
| Revisão visual | Catálogo e guia conferidos em 1440 × 900, 1101 × 800, 990 × 800, 820 × 800, 761 × 800, 720 × 450, 560 × 360 e 320 × 640. Cabeçalho sem sobreposição ou rolagem horizontal, inclusive com Ficha selecionada. Busca com pelo menos 131 px nesses cenários. |
| Carregamento | Chunk próprio da ajuda: 20,13 KB de JS e 2,68 KB de CSS em gzip, carregados somente ao abrir Ajuda. O teste confirma que não há pedido desse JS na consulta inicial. |
| Dependências | `npm audit --omit=dev --audit-level=high`: nenhuma vulnerabilidade nas dependências de produção. Licença MIT do Driver.js incluída no build. |

As capturas de revisão ficam em `test-results/revisao/`; as da conferência visual, em `test-results/ajuda-visual/`. São evidências locais, fora do Git. Os tiles foram simulados ou bloqueados para conferir o layout sem depender do mapa-base. A tela 720 × 450 verifica a área útil equivalente a uma janela 1440 × 900 com zoom de 200%; não é uma medição do zoom do navegador.

Os percursos não substituem o aceite de usabilidade com a professora e uma aluna previsto na [etapa 7](etapa-7-publicacao.md).
