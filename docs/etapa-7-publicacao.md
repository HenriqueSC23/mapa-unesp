# Etapa 7 — publicação e demonstração

Etapa aberta em 31/12/2026. O endereço público é [mapa-unesp-gray.vercel.app](https://mapa-unesp-gray.vercel.app/). O projeto está no espaço **Checkin's projects**, plano Hobby, com origem em `HenriqueSC23/mapa-unesp`, branch `main`. O [painel da Vercel](https://vercel.com/checkins-projects-d8e573d7/mapa-unesp) confirmou a primeira publicação como pronta no commit `ff0c077a7681b54c77699fa5a4f87f54e75c6c06`.

O push de `a8671aa2b3877284b8d79ed3adbfa346a2de9e87` gerou automaticamente a publicação `7nEQdr92tWkgzLDted3WgnjK7dfT`, confirmada como pronta na Vercel. Os seis testes de abertura pública foram repetidos nesta versão e passaram nos três perfis. O cadastro e a revisão em produção aguardam a conexão ao banco hospedado.

## Configuração de produção

O primeiro deploy publica a cartografia e a interface. O Supabase hospedado ainda não foi conectado. O acesso ao painel está autenticado. O formulário do novo projeto foi preparado como `mapa-unesp`, plano Free, região São Paulo (`sa-east-1`), com Data API habilitada e concessão automática de acesso a novas tabelas desativada. A criação aguarda a definição da senha do banco pelo titular. Nenhuma migração foi aplicada em um banco remoto e nenhuma conta revisora hospedada foi criada nesta etapa.

O widget **Mapa UNESP** foi criado no Turnstile, modo Managed, restrito ao hostname `mapa-unesp-gray.vercel.app`, sem pre-clearance. As chaves permanecem no painel da Cloudflare. A chave pública será configurada na Vercel e o segredo no Supabase Auth após a criação do banco. Nenhum segredo foi incluído no código ou nesta documentação.

Depois do acesso à conta, criar ou selecionar um projeto **Free** destinado ao mapa, preferencialmente na região de São Paulo. Aplicar a migração versionada, conferir RLS, projeção pública e bucket privado `fotos-campo`. Habilitar sessões anônimas no Auth e definir a URL do site publicado. Atribuir o papel de revisão somente à conta permanente designada pela equipe, em `app_privado.revisores`.

Configurar estas variáveis públicas na Vercel e gerar um novo deploy.

| Variável | Valor esperado |
| --- | --- |
| `VITE_SUPABASE_URL` | URL HTTPS do projeto hospedado. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave publicável do mesmo projeto. |
| `VITE_TURNSTILE_SITE_KEY` | Chave pública do widget autorizado para o domínio publicado. |

O segredo do Turnstile fica exclusivamente nas configurações de CAPTCHA do Supabase Auth. Tokens administrativos, senha do banco e chave secreta do Supabase permanecem fora da Vercel e do bundle público. `.vercel/`, `.env.*` e `backups/` são ignorados pelo Git.

A integração do Turnstile carrega o script sob demanda nos formulários e envia o token ao Auth. Bloqueia o envio enquanto a verificação estiver incompleta ou expirada, apresenta recuperação quando o script falha e renova o desafio depois de tentativa malsucedida. A consulta inicial dispensa esse script. A configuração real do widget e a validação pelo Auth hospedado continuam pendentes. [CAPTCHA no Supabase](https://supabase.com/docs/guides/auth/auth-captcha) · [Renderização do Turnstile](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/)

## Validação e critérios restantes

`npm run test:publicacao` verifica o endereço real, sem simular os tiles, nos perfis desktop Chromium, Android Chromium e iPhone WebKit. Confere resposta HTTP, idioma, mapa-base, acessibilidade automatizada, busca fora da prancha, ficha e ajuste do pino. Não envia registros e não substitui o teste em celular físico.

`npm run test:turnstile` confere o contrato da integração com respostas sintéticas. Os nove cenários passaram, abrangendo token ausente ou expirado, encaminhamento ao Auth, recuperação do script e renovação depois de erro. Esses testes não resolvem desafios reais e não comprovam a configuração da conta externa.

Resultados da preparação, com Node.js 24.11.1, Vite 8.4.4 e Supabase CLI 3.7.0, em 31/12/2026.

| Verificação | Resultado |
| --- | --- |
| Tipos, lint e build | Passaram. |
| Testes unitários | 10/10. |
| Consulta local | 30/30 nos três perfis. |
| Cadastro com Supabase local | 12/12. |
| Revisão e exibição com Supabase local | 9/9. |
| Contrato Turnstile simulado | 9/9. |
| Matriz de permissões local | 7/7. |
| Abertura no endereço público | 6/6, incluindo WebKit móvel, sem violação automatizada de acessibilidade. Repetidos após o deploy de `a8671aa`, todos passaram. |
| Auditoria de dependências | Sem vulnerabilidades altas ou críticas. Duas moderadas em dependências de desenvolvimento (`minimatch` e `@isaacs/nonrecursive-glob-match`). |

Uma execução concorrente perdeu arquivos de trace compartilhados. As saídas de consulta e cadastro foram separadas e as suítes foram repetidas em sequência, com todos os cenários aprovados. Os testes locais não comprovam as permissões do ambiente remoto. A medição final de desempenho, a restauração de exportação e a validação em celular físico permanecem abertas.

Para fechar a etapa, registrar evidência destes itens no ambiente hospedado.

- Migração, URLs e sessões anônimas configuradas, com CAPTCHA ativo e conta revisora confirmada.
- Buscar **Avenida Nações Unidas**, fora da prancha, ajustar o pino e enviar registro sintético com foto. Conferir estado pendente e ausência na consulta pública antes da aprovação.
- Aprovar pelo computador, conferindo autoria restrita e escolha explícita de publicação da foto. Reabrir o mapa em outro navegador e encontrar o ponto na categoria correspondente, sem dados de autoria.
- Rejeitar um segundo registro e aprovar outro mantendo a foto privada. Conferir acesso direto à API e Storage com visitante, participante comum e revisão.
- Repetir o roteiro em celular físico, com observação de usabilidade. A simulação móvel automatizada deve ser identificada como tal.
- Medir três rodadas de desempenho e envio no perfil definido no ciclo de validação, depois da conexão do backend.
- Conferir o consumo real de banco, arquivos e tráfego e recuperar uma exportação de teste em ambiente separado. A exportação deve incluir registros, vínculos de autoria necessários à recuperação e arquivos do bucket. Um dump do banco sozinho não conserva o conteúdo das fotos. Manter esses arquivos fora do Git.

## Operação gratuita

O mapa usa hospedagem estática no plano Hobby existente. O uso soma-se ao dos demais projetos do espaço. Na conta observada, o painel indicou aproximadamente 636 MB de transferência sobre 100 GB e 5,6 mil requisições sobre 1 milhão antes da publicação do mapa. Esses números são uma fotografia da conta e precisam ser conferidos novamente para a demonstração. O Hobby se destina a uso pessoal e não comercial. [Plano Hobby](https://vercel.com/docs/plans/hobby)

O dimensionamento inicial do Supabase permanece em [Etapa 4](etapa-4-supabase.md). O consumo do projeto hospedado só pode ser registrado após sua criação ou seleção. Adotar atenção a 80% das cotas e preservar cópias locais conforme a política da disciplina. Nenhum serviço pago ou domínio foi contratado.
