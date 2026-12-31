# Etapa 6 — revisão e exibição dos registros

A etapa 5 foi publicada na `main` no commit `5b9975c74737e333da3c4056216e84afb7f9d5ec`. O workflow de qualidade desse commit concluiu com sucesso. A etapa 6 acrescenta a revisão e os pontos de campo aprovados à consulta.

## Acesso e decisões

O botão **Revisão** abre o acesso da equipe. A conta entra com e-mail e senha e precisa estar autorizada na tabela privada `app_privado.revisores`. O papel é conferido por `e_revisor`, além das políticas do banco aplicadas em cada operação. A revisão usa uma sessão própria, preservando a sessão de contribuição no mesmo navegador. Ao sair, a fila e a ficha restritas são retiradas da interface.

A fila permite consultar pendentes, aprovados e rejeitados, buscar pelo título, atualizar e navegar em páginas de 30 registros. A ficha mostra o título, a categoria, a posição no mapa, a observação, a origem, a autoria restrita e a data de envio. A foto é carregada sob demanda.

A aprovação ou rejeição exige confirmação. A opção de publicar a foto começa desmarcada a cada registro. A função `revisar_registro` decide somente um registro pendente, protegendo a decisão contra revisões concorrentes. Se uma resposta se perder, a aplicação confere o estado e a escolha de publicação da foto no banco antes de confirmar o sucesso. Uma decisão diferente pede atualização da fila.

## Consulta pública

O mapa lê exclusivamente `pontos_publicados`, com a chave pública e sem sessão de participante ou de revisão. A projeção omite nome e identificadores de autoria. Os registros aprovados entram na busca, nas contagens e nas respectivas camadas, como pontos identificados por cor e categoria. As fichas indicam a contribuição de campo, sua origem, data, observação e precisão. As cores da cartografia da disciplina e sua sinalização de cobertura continuam disponíveis.

A foto pública é baixada somente ao tocar em **Ver foto do local** e somente quando a revisão a autorizou. O bucket permanece privado e as políticas de leitura continuam no Storage. A ficha restrita usa a sessão revisora. Os objetos locais de imagem são liberados ao sair da ficha.

A leitura pública é paginada por identificador para respeitar o limite de resposta da API. A atualização ocorre ao voltar à aba, após uma decisão e pelo botão em Camadas. Uma falha de rede exibe a opção de atualizar, preservando a cartografia de referência.

## Validação local

Ambiente com Node.js 24.11.1, Vite 8.4.4, Supabase CLI 3.7.0, PostgreSQL 17 e SDK 2.120.1. A migração da etapa 4 atende ao fluxo de revisão e à projeção pública. Os testes usam contas, fotos e registros sintéticos locais.

- Tipos, lint, build e 10 testes unitários passaram.
- A suíte de revisão passou nos três perfis, com 9 testes de navegador. Foram conferidos aprovação com foto publicada, aprovação com foto restrita, rejeição, ausência de publicação antes da aprovação, conta comum recusada, fila com erro e vazia, saída da conta e recuperação de resposta perdida após a decisão.
- A consulta foi conferida em outra sessão, com busca pelo título e ponto na categoria correta. A projeção pública foi verificada sem campos de autoria. A foto publicada abriu pela consulta pública, enquanto as restritas recusaram leitura.
- Os 12 testes acumulados de cadastro e os 7 testes da matriz de permissões passaram. A auditoria de dependências reportou zero vulnerabilidades.
- A suíte da consulta passou em 30 testes, incluindo a recuperação da leitura pública quando o serviço falha.
- O axe conferiu a ficha de revisão com a foto aberta em desktop, Android simulado e WebKit com perfil de iPhone, sem violações automatizadas nos critérios WCAG 2.0 e 2.1 A e AA.

A conferência visual abriu login, fila, ficha e confirmação em 1440 × 900, 390 × 844 e 360 × 800, com larguras adicionais de 320, 720 e 900 px. Os painéis mantiveram a leitura e a rolagem interna, sem rolagem horizontal da página.

## Desempenho

Três rodadas do Lighthouse 13.9.0 na build `index-B6YSLOFl.js`, com a configuração pública local dos testes, cache frio, perfil móvel de 412 × 823, 1,6 Mbps de download, 1 Mbps de upload, 150 ms de latência, CPU em 4× e `throttlingMethod=devtools`.

| Rodada | LCP | Mapa-base completo | CLS | TBT |
| --- | --- | --- | --- | --- |
| 1 | 1,71 s | 2,78 s | 0,00012 | 0 ms |
| 2 | 1,74 s | 2,69 s | 0,00012 | 7,62 ms |
| 3 | 1,77 s | 2,70 s | 0,00012 | 0 ms |

A mediana foi 1,74 s de LCP e 2,70 s até completar o mapa-base. A entrada com busca soma aproximadamente 186 KB de JS e CSS em gzip. O SDK de autenticação permanece em um módulo carregado sob demanda. A leitura dos registros aprovados usa fetch e dispensa o SDK no carregamento inicial.

## Configuração para o piloto

As contas reais da revisão e o Supabase hospedado ficam para a publicação. A associação dos revisores é feita pelo administrador, usando o UUID confirmado da conta. Os testes locais atribuem o papel somente aos usuários sintéticos que criam. As credenciais privilegiadas ficam fora da interface e do Git.

A jornada final em aparelhos reais, o CAPTCHA, as cotas gratuitas e a recuperação de exportação continuam na etapa 7.
