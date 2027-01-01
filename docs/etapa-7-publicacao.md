# Etapa 7 — publicação e demonstração

Etapa aberta em 31/12/2026. O endereço público é [mapa-unesp-gray.vercel.app](https://mapa-unesp-gray.vercel.app/). O projeto está no espaço **Checkin's projects**, plano Hobby, com origem em `HenriqueSC23/mapa-unesp`, branch `main`. O [painel da Vercel](https://vercel.com/checkins-projects-d8e573d7/mapa-unesp) confirmou a primeira publicação como pronta no commit `ff0c077a7681b54c77699fa5a4f87f54e75c6c06`.

A jornada inicial foi validada no frontend `6e08a6e`, com a migração `20261231180000_fotos_publicadas_info.sql` aplicada. A complementação em 01/01/2027 usou o frontend `646f58deab943e0a06d59c0618152f757d6cc4f8`, publicação `9ZtSUpiNuqEy1Fyc3JvbfwFuFnCj`, confirmada como pronta na Vercel. Incluiu dois envios em Samsung A17 com Chrome, revisão pelo computador, medição de três envios com foto e restauração de uma cópia do banco e dos arquivos em outro ambiente. Os resultados e os limites dessa validação estão abaixo.

## Configuração de produção

O Supabase hospedado está conectado ao deploy de produção. O projeto `mapa-unesp` tem referência `kokywmstyzmnphkyzkit`, plano Free e região São Paulo (`sa-east-1`). A Data API está habilitada, com concessão automática de acesso a novas tabelas desativada.

A estrutura de `20261218103000_registros_campo.sql` foi aplicada pelo SQL Editor e registrada no histórico de migrações. O editor ofereceu habilitar RLS também nas tabelas administrativas. Essa alternativa foi aplicada e conferida no catálogo do PostgreSQL, com `relrowsecurity = true` em `public.registros_campo`, `app_privado.revisores` e `supabase_migrations.schema_migrations`. O reforço está versionado em `20261231173000_rls_administrativo.sql` e registrado no ambiente hospedado. O bucket `fotos-campo` está privado, com MIME `image/jpeg` e limite de 500.000 bytes.

O widget **Mapa UNESP** está no Turnstile, modo Managed, restrito ao hostname `mapa-unesp-gray.vercel.app`, sem pre-clearance. A chave pública foi configurada na Vercel e o segredo no Supabase Auth. Sessões anônimas e CAPTCHA estão ativos. A Site URL do Auth é `https://mapa-unesp-gray.vercel.app`. Nenhum segredo foi incluído no código ou nesta documentação.

O acesso de revisão foi atribuído à conta permanente indicada pelo titular, em `app_privado.revisores`, conferindo UUID e e-mail. A pessoa ativou a conta e definiu a própria senha pelo convite. Os convites e retornos de recuperação abrem o painel para a definição da senha após a validação da sessão pelo Auth. Um link sem sessão válida não autoriza acesso ou definição de senha. Os identificadores da conta ficam fora do Git.

As três variáveis públicas abaixo estão configuradas no ambiente **Production** da Vercel. Um redeploy sem reutilização de cache incorporou a configuração, a partir do commit `6f43bd0`, publicação `23Ajm9Hofe81JWjZbmqwhK5SsiM4`.

| Variável | Valor esperado |
| --- | --- |
| `VITE_SUPABASE_URL` | URL HTTPS do projeto hospedado. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave publicável do mesmo projeto. |
| `VITE_TURNSTILE_SITE_KEY` | Chave pública do widget autorizado para o domínio publicado. |

O segredo do Turnstile fica exclusivamente nas configurações de CAPTCHA do Supabase Auth. Tokens administrativos, senha do banco e chave secreta do Supabase permanecem fora da Vercel e do bundle público. `.vercel/`, `.env.*` e `backups/` são ignorados pelo Git.

A integração do Turnstile carrega o script sob demanda nos formulários e envia o token ao Auth. Bloqueia o envio enquanto a verificação estiver incompleta ou expirada, apresenta recuperação quando o script falha e renova o desafio depois de tentativa malsucedida. A consulta inicial dispensa esse script. Um envio real com imagem foi aceito pelo Auth hospedado. A tentativa de criar sessão diretamente pela API sem CAPTCHA foi recusada. [CAPTCHA no Supabase](https://supabase.com/docs/guides/auth/auth-captcha) · [Renderização do Turnstile](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/)

## Jornada real e verificações de acesso

No navegador do computador, foi encontrada a **Avenida Nações Unidas**, cuja ficha indica estar fora da prancha. O pino foi ajustado pelo teclado. O registro **TESTE MVP 31-12 — ponto de demonstração** foi enviado com observação explícita de conteúdo sintético e imagem da marca destinada à demonstração. O site apresentou **Registro enviado para revisão**, protocolo `854526f6-22ee-4ccc-a630-d7c6a9c3eafd`.

A consulta administrativa confirmou inicialmente `status = pendente`, `publicar_foto = false`, coordenadas aproximadamente `-22.331221, -49.057281` e JPEG de 16.495 bytes. O registro não representa um levantamento real.

Antes da aprovação, sete verificações diretas na API hospedada passaram usando apenas a chave publicável, sem sessão.

| Verificação | Resultado |
| --- | --- |
| Procurar o registro pendente em `pontos_publicados` | HTTP 200, lista vazia. |
| Consultar `registros_campo` | HTTP 401. |
| Chamar `revisar_registro` | HTTP 401. |
| Baixar a foto pendente | HTTP 400, sem arquivo. |
| Emitir URL assinada para a foto | HTTP 400. |
| Listar o bucket | HTTP 200, lista vazia. |
| Criar sessão anônima sem CAPTCHA | HTTP 400, erro de CAPTCHA. |

A conta revisora abriu o registro na fila da interface publicada, conferiu a autoria restrita e marcou explicitamente a publicação da foto. Ao aprovar, a interface mostrou **Registro aprovado e disponível no mapa** e retirou o registro da fila de pendências. A consulta administrativa confirmou `aprovado` e `publicar_foto = true`.

Os testes públicos abriram contextos novos nos três perfis. Encontraram o título na busca, abriram a ficha como **Contribuição de campo aprovada**, carregaram a foto e desligaram e religaram a camada **Espaços públicos**. A resposta de `pontos_publicados` omitiu nome e identificadores de autoria e de revisão. A ficha manteve a origem e a indicação de estar fora do recorte. O axe não encontrou violações nos critérios automatizados WCAG 2.0 e 2.1 A e AA; não houve rolagem horizontal. As capturas foram conferidas em desktop e iPhone simulado e ficam em `test-results/publicacao/**/ficha-publica-aprovada.png`, fora do Git.

Um segundo registro sintético, **TESTE MVP 31-12 — rejeição**, protocolo `a3c01a10-78cd-4c44-9bc0-927bd3ce0312`, foi preparado administrativamente como pendente para exercitar a decisão pela interface. A revisão mostrou **Registro rejeitado**. O banco confirmou `rejeitado`, e uma consulta pública pelo protocolo retornou lista vazia.

Para conferir a retirada da autorização da foto, a administração alterou temporariamente apenas `publicar_foto` do primeiro registro sintético para `false`. O ponto continuou público, `foto_caminho` passou a `null`, e tanto o download quanto as informações do arquivo recusaram acesso público. A autorização foi restaurada para `true` e a foto voltou a abrir na ficha. Esse procedimento administrativo testa a restrição em produção; a aprovação mantendo foto privada pela interface é coberta pela suíte local.

Em uma segunda abertura do cadastro no navegador automatizado, o widget do CAPTCHA permaneceu vazio e o envio ficou bloqueado. O formulário sintético foi descartado sem criar registro. O envio inicial com CAPTCHA real e imagem funcionou. Na complementação foram concluídos dois envios no celular físico e três no Edge normal, conforme os resultados abaixo.

Na complementação, foi acrescentada recuperação para widget sem resposta: após 20 segundos, a interface mantém o envio bloqueado, informa a falha e oferece **Recarregar verificação**. Uma resposta válida posterior também libera o formulário. Os quatro cenários do contrato, nos três perfis, passaram em 12 testes. O CAPTCHA continua obrigatório. O envio automatizado sem interface foi interrompido antes da escrita quando não recebeu verificação; a medição real foi feita depois pelo Edge normal, com conclusões automáticas do widget real.

## Jornada em aparelho físico e aprovação com foto privada

O titular confirmou dois cadastros pelo **Samsung A17, Chrome**, em 01/01/2027, e adotou o dimensionamento de **30 participantes × 10 fotos**. O primeiro ponto, **Teste mvp celular**, protocolo `ebaa7ea6-0344-4129-9294-41045f71b0b8`, ficou na categoria Educação, dentro da prancha. A revisão abriu sua foto restrita e o aprovou pela interface, mantendo desmarcada a publicação da imagem. Na API sem sessão, o ponto apareceu sem autoria e com `foto_caminho = null`; download e informações da foto retornaram HTTP 400.

O segundo envio, **Teste celular nações unidas**, protocolo `93ca5833-6964-4f42-abe2-677971122eae`, completou o roteiro solicitado de busca e cadastro fora da prancha. A posição `-22.333620, -49.055506` está fora do recorte. O titular confirmou a conclusão do cadastro. A aprovação foi feita pelo computador na camada Sistema viário, também com a foto privada. A ficha pública identifica a cobertura fora da prancha.

A proteção entre participantes foi conferida no PostgreSQL hospedado em uma transação com `role = authenticated` e claims de outra sessão anônima já existente. Foram confirmados: ausência de papel de revisão, autoria alheia invisível, foto restrita invisível ao Storage e projeção pública acessível sem a foto. A tentativa de `revisar_registro` lançou `insufficient_privilege`, e a transação terminou em rollback. Isso confere a RLS e a função hospedadas; os testes completos com tokens reais de visitante, conta comum, autoria e revisão foram executados na API local e repetidos na recuperação. Nenhum token real foi copiado para os testes ou para o Git.

O teste físico é relatado pelo titular e conferido pelos registros recebidos; não houve observação presencial, filmagem, versão exata do Chrome ou medição do tempo de tarefa no aparelho. A observação da professora e de uma aluna prevista no [design de usabilidade](design-mvp.md) continua como aceite de uso da disciplina antes da demonstração à turma.

## Correção da entrega de fotos no Storage hospedado

A primeira consulta pública ao ponto aprovado revelou uma diferença entre o Storage local e o hospedado: antes de entregar os bytes, a borda hospedada faz uma consulta de informações com a operação `object.get_authenticated_info`. A política original autorizava somente `object.get_authenticated`; o arquivo existia e estava aprovado, mas a borda devolvia erro de arquivo inexistente.

A migração `20261231180000_fotos_publicadas_info.sql`, aplicada e registrada no histórico local e hospedado, acrescenta essa operação exclusivamente para os caminhos presentes em `pontos_publicados`. O bucket permanece privado. Fotos pendentes ou sem autorização pública continuam restritas, e visitantes continuam sem listagem e sem emissão de URLs assinadas. A resposta de informações do arquivo foi conferida sem campos `owner`, `owner_id` ou `ownerId` e sem dados de autoria. [Funções de operação do Storage](https://supabase.com/docs/guides/storage/schema/helper-functions) · [Controle de acesso](https://supabase.com/docs/guides/storage/security/access-control)

Depois da correção, os nove testes do endereço publicado passaram com a foto efetivamente carregada nos três perfis. A matriz local também passou nos sete testes, incluindo recusa das informações de fotos restritas. A política e a função temporárias usadas para diagnosticar a operação foram removidas do ambiente hospedado.

O teste de abertura pública detectou uma referência ARIA transitória ao painel antes do carregamento do chunk. O fallback foi corrigido para manter o destino de `aria-controls` e anunciar o carregamento. Um novo teste retém o chunk e confere a referência antes de liberá-lo.

## Validação e critérios restantes

`npm run test:publicacao` verifica o endereço real, sem simular os tiles, nos perfis desktop Chromium, Android Chromium e iPhone WebKit. Confere resposta HTTP, idioma, mapa-base, acessibilidade automatizada, busca fora da prancha, ficha e ajuste do pino. Com `MAPA_TESTE_REGISTRO_ID`, `MAPA_SUPABASE_URL` e `MAPA_SUPABASE_PUBLISHABLE_KEY`, também confere o ponto sintético aprovado, a imagem, a camada e as restrições da API e do Storage. A suíte faz apenas leitura e não substitui o teste em celular físico.

`npm run test:turnstile` confere o contrato da integração com respostas sintéticas. Os doze cenários passaram, abrangendo token ausente ou expirado, encaminhamento ao Auth, recuperação do script, widget sem resposta, reabertura do formulário e renovação depois de erro. Esses testes não resolvem desafios reais e não comprovam a configuração da conta externa.

Resultados da preparação de 31/12/2026 e da validação complementar de 01/01/2027, com Node.js 24.11.1, Vite 8.4.4 e Supabase CLI 3.7.0.

| Verificação | Resultado |
| --- | --- |
| Tipos, lint e build | Passaram. |
| Testes unitários | 11/11, incluindo identificação dos retornos de ativação. |
| Consulta local | 33/33, incluindo a referência ARIA durante o carregamento do painel. |
| Cadastro com Supabase local | 12/12. |
| Revisão e exibição com Supabase local | 15/15, incluindo convite real no Auth local, definição de senha, novo login e recusa de link sem sessão. |
| Contrato Turnstile simulado | 12/12, incluindo recuperação do widget sem resposta. |
| Matriz de permissões local | 7/7. |
| Consulta no endereço público | 12/12 em 44,2 s: abertura, cadastro sem envio, ponto com foto pública e ponto do celular fora da prancha com foto restrita, nos três perfis. Sem violações automatizadas de acessibilidade. |
| Revisão manual no endereço público | Aprovação com foto pública, aprovação dos dois envios do celular com foto privada e rejeição dos ensaios confirmadas. Retirada e restauração administrativa da autorização da foto conferidas. |
| Integridade e recuperação | 5/5 testes. Ensaio sintético com 142 registros e 109 fotos; cópia de produção com 4 registros e 3 fotos restaurada separadamente. |
| Auditoria de dependências | Sem vulnerabilidades altas ou críticas. Duas moderadas em dependências de desenvolvimento (`minimatch` e `@isaacs/nonrecursive-glob-match`). |

Uma execução concorrente perdeu arquivos de trace compartilhados. As saídas de consulta e cadastro foram separadas e as suítes foram repetidas em sequência, com todos os cenários aprovados. As evidências locais, hospedadas e relatadas pelo titular são identificadas separadamente nesta página.

## Desempenho do endereço publicado

Em 01/01/2027, foram feitas três rodadas do Lighthouse 13.9.0 em processos novos do Chromium, com cache frio, tela móvel de 412 × 823, download de 1,6 Mbps, upload de 1 Mbps, latência de 150 ms, CPU em 4× e `throttlingMethod = devtools`. O endereço de produção estava conectado ao Supabase hospedado e continha o ponto sintético aprovado.

| Rodada | LCP | Mapa-base completo | CLS | TBT |
| --- | --- | --- | --- | --- |
| 1 | 2,285 s | 3,274 s | 0,000123 | 22,64 ms |
| 2 | 2,093 s | 3,282 s | 0,000123 | 75,43 ms |
| 3 | 2,105 s | 3,079 s | 0,000123 | 50,13 ms |
| Mediana | **2,105 s** | **3,274 s** | **0,000123** | **50,13 ms** |

O carregamento passou nos limites do ciclo: LCP de até 2,5 s, mapa-base completo em até 4 s, CLS de até 0,10 e TBT de até 200 ms. O tempo do mapa usa a marca `mapa-consulta-pronto`, emitida quando todos os tiles iniciais carregam sem falhas; os controles e as camadas são verificados pela suíte funcional.

A transferência inicial de JavaScript e CSS foi de aproximadamente **192 KB**, incluindo o índice de busca carregado sob demanda, dentro do limite de 350 KB. Tiles ficaram em cerca de 157 KB, a fonte local em 36 KB e o GeoJSON em 40 KB nas rodadas com corpo observado. A primeira rodada encerrou a captura desse GeoJSON sem corpo registrado; isso não altera a marca dos tiles nem os tempos de pintura. Os relatórios completos e o resumo ficam em `test-results/desempenho-publicacao/`, fora do Git.

### Envio com foto

Três cadastros sintéticos reais pelo Edge normal, tela de 412 × 823, download de 1,6 Mbps, upload de 1 Mbps, latência de 150 ms e CPU em 4×. A imagem PNG sintética tinha 4.659.519 bytes e foi reduzida pela aplicação a JPEG de **366.219 bytes** em cada rodada. O widget real concluiu automaticamente antes do envio. A primeira rodada incluiu a criação de sessão anônima; as demais reutilizaram essa sessão, como ocorre no uso consecutivo.

| Rodada | Tempo até confirmação | Protocolo |
| --- | --- | --- |
| 1 | 5,844 s | `55f5ab9b-f99e-4bda-bd79-b8ddee860c99` |
| 2 | 4,937 s | `a2ec745e-95b9-4003-b4a6-ca7859655e8c` |
| 3 | 5,029 s | `130a3a72-121e-458c-9c6a-3d2ebf27cb2c` |

A mediana de **5,029 s** passou na meta de 10 s. O cronômetro vai do início da ação de envio à confirmação visível e inclui a ida e volta da automação. Preparação da imagem, preenchimento e espera pelo CAPTCHA ficam antes desse intervalo. Os três registros foram confirmados como pendentes e com foto privada e, depois, rejeitados pela revisão para não entrarem no mapa de demonstração. A fila terminou vazia. Rede, CPU e viewport foram restaurados após o ensaio. O resumo está em `test-results/desempenho-envio/resumo.json`, fora do Git.

## Recuperação do backup

O procedimento está em [Backup e recuperação](backup-recuperacao.md). `npm run test:backup` passou em cinco testes: leitura fiel do CSV, proteção dos vínculos e caminhos, recusa de arquivo ausente ou corrompido, bloqueio de destinos inadequados e recuperação integral em outro Supabase local. O ensaio sintético restaurou **142 registros, 109 fotos, 207 referências de contas, 82 associações de revisão e 56 pontos públicos**. A segunda tentativa de importar no destino preenchido foi recusada.

Também foi exportada uma cópia do ambiente hospedado, em **01/01/2027 às 19:24:26, UTC−3**, antes da aprovação do segundo envio do celular e dos três ensaios de desempenho. Essa fotografia continha **4 registros, 3 fotos, 3 referências de contas, 1 associação de revisão e 2 pontos públicos**. O CSV foi baixado pelo SQL Editor e todos os arquivos do inventário pelo Storage administrativo. O bucket permaneceu privado durante a operação.

O pacote íntegro está em `backups/producao-2027-01-01/pacote/`. Ele foi restaurado no projeto local separado `mapa-unesp-restauracao`, API `127.0.0.1:55321` e banco na porta 55322. Todos os campos dos registros e os bytes das fotos conferiram. A consulta pública, a revisão e a recusa de acesso a dados/fotos restritos foram verificadas. O relatório está em `backups/restauracao-producao-2027-01-01/resultado-restauracao.json`.

A cópia conserva identificadores e e-mails necessários aos vínculos; fica fora do Git, junto às fotos. O ensaio mantém os UUIDs de Auth, mas usa e-mails fictícios, bloqueia login e não importa senhas, hashes ou sessões. A recuperação das contas reais exige convite/definição de senha e a reconfiguração de Auth/CAPTCHA descritos no procedimento. Trata-se da recuperação dos dados do mapa, com escopo explícito; uma cópia completa da plataforma Auth exige também o procedimento administrativo oficial do Supabase.

## Aceite da demonstração

Os testes técnicos de cadastro, revisão, consulta, permissões, carregamento, envio e recuperação têm evidência registrada. O roteiro em celular físico foi realizado pelo titular e conferido no computador. Antes da demonstração da disciplina, permanece o aceite de usabilidade com professora e aluna previsto na referência de design: observar as tarefas, registrar hesitações/tempo e corrigir problemas encontrados. A avaliação técnica não substitui essa observação.

## Operação gratuita

O mapa usa hospedagem estática no plano Hobby existente. O uso soma-se ao dos demais projetos do espaço. Em 01/01/2027, o [painel de uso do espaço](https://vercel.com/checkins-projects-d8e573d7/~/usage) indicou **683,2 MB de transferência sobre 100 GB** e aproximadamente **6,5 mil requisições CDN**, nos últimos 30 dias. O [filtro do mapa](https://vercel.com/checkins-projects-d8e573d7/mapa-unesp/usage) indicou 27,82 MB e 789 requisições, sobre a cota compartilhada de 1 milhão. O Hobby se destina a uso pessoal e não comercial. [Plano Hobby](https://vercel.com/docs/plans/hobby)

Na mesma data, o [painel de uso do Supabase](https://supabase.com/dashboard/org/dquvigkazgfnkcqhbjad/usage), ciclo de 28/12/2026 a 28/01/2027, confirmou plano Free e nenhuma cota ultrapassada. O banco do mapa ocupava **25,95 MB**, diante de 0,5 GB por projeto. Storage aparecia como 0,00 GB diante de 1 GB e tráfego de saída como 0,00 GB diante de 5 GB, com mais 5 GB para tráfego servido do cache. Esses valores arredondados e sujeitos a atualização não significam ausência de arquivo: o JPEG sintético foi conferido diretamente com 16.495 bytes. A consulta de logs acumulava 4,45 GB sobre 100 GB. O painel informa atrasos de atualização de até uma hora para tráfego e até 24 horas para algumas métricas.

O titular confirmou o cenário da [Etapa 4](etapa-4-supabase.md): **30 pessoas × 10 fotos = 300 registros**, com até **150 MB** de arquivos no limite de 500 KB por foto, cerca de 15% de 1 GB. Dez downloads de cada foto totalizam até **1,5 GB**, antes do tráfego da API, dentro de 5 GB. Usando uma reserva de 10 KB de dados/índices por registro, mais 10 MB de margem para Auth e operação, a estimativa de banco fica abaixo de 40 MB a partir dos 25,95 MB observados. São hipóteses conservadoras de dimensionamento, a confirmar com o consumo do piloto, sem caracterizar uma cota garantida de downloads.

Verificar uso após cada saída de campo e lote de revisão. Pontos de atenção de 80%: banco em **400 MB**, arquivos em **800 MB**, tráfego de saída em **4 GB** por categoria, transferência Vercel em **80 GB** e **800 mil requisições CDN** no período aplicável. Quando uma cota se aproximar disso, interromper expansão do acervo e rever frequência de download/arquivamento com a disciplina; não contratar recursos automaticamente. Guardar a cópia após cada saída e revisão, conforme o procedimento de recuperação. Nenhum serviço pago ou domínio foi contratado.
