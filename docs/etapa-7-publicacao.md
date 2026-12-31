# Etapa 7 — publicação e demonstração

Etapa aberta em 31/12/2026. O endereço público é [mapa-unesp-gray.vercel.app](https://mapa-unesp-gray.vercel.app/). O projeto está no espaço **Checkin's projects**, plano Hobby, com origem em `HenriqueSC23/mapa-unesp`, branch `main`. O [painel da Vercel](https://vercel.com/checkins-projects-d8e573d7/mapa-unesp) confirmou a primeira publicação como pronta no commit `ff0c077a7681b54c77699fa5a4f87f54e75c6c06`.

O push de `a8671aa2b3877284b8d79ed3adbfa346a2de9e87` gerou automaticamente a publicação `7nEQdr92tWkgzLDted3WgnjK7dfT`, confirmada como pronta na Vercel. Os seis testes de abertura pública foram repetidos nesta versão e passaram nos três perfis. O cadastro e a revisão em produção aguardam a conexão ao banco hospedado.

## Configuração de produção

O Supabase hospedado está conectado ao deploy de produção. O projeto `mapa-unesp` tem referência `kokywmstyzmnphkyzkit`, plano Free e região São Paulo (`sa-east-1`). A Data API está habilitada, com concessão automática de acesso a novas tabelas desativada.

A estrutura de `20261218103000_registros_campo.sql` foi aplicada pelo SQL Editor e registrada no histórico de migrações. O editor ofereceu habilitar RLS também nas tabelas administrativas. Essa alternativa foi aplicada e conferida no catálogo do PostgreSQL, com `relrowsecurity = true` em `public.registros_campo`, `app_privado.revisores` e `supabase_migrations.schema_migrations`. O reforço está versionado em `20261231173000_rls_administrativo.sql` e registrado no ambiente hospedado. O bucket `fotos-campo` está privado, com MIME `image/jpeg` e limite de 500.000 bytes.

O widget **Mapa UNESP** está no Turnstile, modo Managed, restrito ao hostname `mapa-unesp-gray.vercel.app`, sem pre-clearance. A chave pública foi configurada na Vercel e o segredo no Supabase Auth. Sessões anônimas e CAPTCHA estão ativos. A Site URL do Auth é `https://mapa-unesp-gray.vercel.app`. Nenhum segredo foi incluído no código ou nesta documentação.

O acesso de revisão será atribuído à conta permanente indicada pelo titular, em `app_privado.revisores`. Os convites e retornos de recuperação abrem o painel para a pessoa definir a própria senha após a validação da sessão pelo Auth. Um link sem sessão válida não autoriza acesso ou definição de senha.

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

A consulta administrativa confirmou `status = pendente`, `publicar_foto = false`, coordenadas aproximadamente `-22.331221, -49.057281` e JPEG de 16.495 bytes. O registro não representa um levantamento real. A aprovação pela interface hospedada continua pendente da ativação da conta revisora.

Sete verificações diretas na API hospedada passaram usando apenas a chave publicável, sem sessão.

| Verificação | Resultado |
| --- | --- |
| Procurar o registro pendente em `pontos_publicados` | HTTP 200, lista vazia. |
| Consultar `registros_campo` | HTTP 401. |
| Chamar `revisar_registro` | HTTP 401. |
| Baixar a foto pendente | HTTP 400, sem arquivo. |
| Emitir URL assinada para a foto | HTTP 400. |
| Listar o bucket | HTTP 200, lista vazia. |
| Criar sessão anônima sem CAPTCHA | HTTP 400, erro de CAPTCHA. |

O teste de abertura pública detectou uma referência ARIA transitória ao painel antes do carregamento do chunk. O fallback foi corrigido para manter o destino de `aria-controls` e anunciar o carregamento. Um novo teste retém o chunk e confere a referência antes de liberá-lo.

## Validação e critérios restantes

`npm run test:publicacao` verifica o endereço real, sem simular os tiles, nos perfis desktop Chromium, Android Chromium e iPhone WebKit. Confere resposta HTTP, idioma, mapa-base, acessibilidade automatizada, busca fora da prancha, ficha e ajuste do pino. Não envia registros e não substitui o teste em celular físico.

`npm run test:turnstile` confere o contrato da integração com respostas sintéticas. Os nove cenários passaram, abrangendo token ausente ou expirado, encaminhamento ao Auth, recuperação do script e renovação depois de erro. Esses testes não resolvem desafios reais e não comprovam a configuração da conta externa.

Resultados da preparação, com Node.js 24.11.1, Vite 8.4.4 e Supabase CLI 3.7.0, em 31/12/2026.

| Verificação | Resultado |
| --- | --- |
| Tipos, lint e build | Passaram. |
| Testes unitários | 11/11, incluindo identificação dos retornos de ativação. |
| Consulta local | 33/33, incluindo a referência ARIA durante o carregamento do painel. |
| Cadastro com Supabase local | 12/12. |
| Revisão e exibição com Supabase local | 15/15, incluindo convite real no Auth local, definição de senha, novo login e recusa de link sem sessão. |
| Contrato Turnstile simulado | 9/9. |
| Matriz de permissões local | 7/7. |
| Abertura no endereço público | 6/6, incluindo WebKit móvel, sem violação automatizada de acessibilidade. Repetidos após o deploy de `a8671aa`, todos passaram. |
| Auditoria de dependências | Sem vulnerabilidades altas ou críticas. Duas moderadas em dependências de desenvolvimento (`minimatch` e `@isaacs/nonrecursive-glob-match`). |

Uma execução concorrente perdeu arquivos de trace compartilhados. As saídas de consulta e cadastro foram separadas e as suítes foram repetidas em sequência, com todos os cenários aprovados. Os testes locais não comprovam as permissões do ambiente remoto. A medição final de desempenho, a restauração de exportação e a validação em celular físico permanecem abertas.

Para fechar a etapa, registrar evidência destes itens no ambiente hospedado.

- Conta revisora convidada, confirmada e com papel administrativo atribuído. Migração, URLs, sessões anônimas e CAPTCHA já foram configurados e conferidos.
- Buscar **Avenida Nações Unidas**, fora da prancha, ajustar o pino e enviar registro sintético com foto. Conferir estado pendente e ausência na consulta pública antes da aprovação.
- Aprovar pelo computador, conferindo autoria restrita e escolha explícita de publicação da foto. Reabrir o mapa em outro navegador e encontrar o ponto na categoria correspondente, sem dados de autoria.
- Rejeitar um segundo registro e aprovar outro mantendo a foto privada. Conferir acesso direto à API e Storage com visitante, participante comum e revisão.
- Repetir o roteiro em celular físico, com observação de usabilidade. A simulação móvel automatizada deve ser identificada como tal.
- Medir três rodadas de desempenho e envio no perfil definido no ciclo de validação, depois da conexão do backend.
- Conferir o consumo real de banco, arquivos e tráfego e recuperar uma exportação de teste em ambiente separado. A exportação deve incluir registros, vínculos de autoria necessários à recuperação e arquivos do bucket. Um dump do banco sozinho não conserva o conteúdo das fotos. Manter esses arquivos fora do Git.

## Operação gratuita

O mapa usa hospedagem estática no plano Hobby existente. O uso soma-se ao dos demais projetos do espaço. Na conta observada, o painel indicou aproximadamente 636 MB de transferência sobre 100 GB e 5,6 mil requisições sobre 1 milhão antes da publicação do mapa. Esses números são uma fotografia da conta e precisam ser conferidos novamente para a demonstração. O Hobby se destina a uso pessoal e não comercial. [Plano Hobby](https://vercel.com/docs/plans/hobby)

O dimensionamento inicial do Supabase permanece em [Etapa 4](etapa-4-supabase.md). O consumo do projeto hospedado só pode ser registrado após sua criação ou seleção. Adotar atenção a 80% das cotas e preservar cópias locais conforme a política da disciplina. Nenhum serviço pago ou domínio foi contratado.
