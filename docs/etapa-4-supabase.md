# Etapa 4 — Supabase e permissões

Henrique definiu o acesso por link para o piloto. A consulta não cria sessão. Ao cadastrar, o Supabase Auth inicia uma sessão anônima que permite repetir o envio e protege a autoria. A revisão usa conta permanente com permissão atribuída pelo administrador do projeto. O nome informado no registro permanece restrito; a publicação da foto exige escolha explícita da revisão.

## Matriz de acesso

| Operação | Visitante sem sessão | Participante anônimo ou conta comum | Revisão |
| --- | --- | --- | --- |
| Consultar ponto aprovado | Sim | Sim | Sim |
| Criar e enviar registro próprio | Sessão necessária | Sim | Sim |
| Ler rascunhos ou registros pendentes de outra pessoa | Não | Não | Somente os enviados |
| Consultar autoria de outra pessoa | Não | Não | Somente os enviados |
| Enviar foto para registro próprio | Não | Durante o rascunho | Durante rascunho próprio |
| Consultar foto de outra pessoa | Apenas se publicada | Apenas se publicada | Registro enviado ou foto publicada |
| Aprovar ou rejeitar registro | Não | Não | Sim |

## Estrutura e publicação

O banco define as categorias do plano e valida título, autoria, coordenadas, observação obrigatória para problemas/propostas e limites de texto. A API cria o rascunho e relaciona o registro à sessão. Depois da foto opcional, `enviar_registro` altera o estado para pendente com bloqueio de linha. Repetir a mesma solicitação retorna seu estado sem duplicar o registro. O bucket `fotos-campo` verifica tamanho de até 500.000 bytes e MIME declarado `image/jpeg`; o caminho é o UUID do registro. O objeto fica imutável após o upload. A troca de foto depois do upload exige outro rascunho. A etapa de cadastro validará a decodificação da imagem, fará a compressão e mostrará a prévia.

A consulta lê `pontos_publicados`, uma projeção com campos explícitos de registros aprovados, sem nome e identificadores de autoria. O bucket permanece privado, inclusive para fotos aprovadas; a política só permite a leitura do arquivo de uma foto marcada para publicação. A revisão usa a tabela com RLS e uma função de aprovação/rejeição. A associação ao papel de revisão é mantida exclusivamente pelo administrador do banco. [Sessões anônimas](https://supabase.com/docs/guides/auth/auth-anonymous) · [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Controle de acesso do Storage](https://supabase.com/docs/guides/storage/security/access-control)

## Operação gratuita

O Supabase Free disponibiliza 500 MB de banco, 1 GB de arquivos, 5 GB de egress e 5 GB de egress em cache. Como referência, 30 estudantes enviando 10 fotos de 500 KB ocupariam no máximo 150 MB de arquivos, cerca de 15% da cota. Essa estimativa é um cenário de dimensionamento; o tamanho real da turma e a frequência de envio devem ser conferidos antes da demonstração. Acompanhar também downloads de fotos. [Plano gratuito](https://supabase.com/pricing)

No projeto hospedado, ativar sessões anônimas e a proteção gratuita de CAPTCHA/Turnstile recomendada pelo Supabase para reduzir abuso, considerando o limite por IP para a rede da faculdade. Atribuir a revisão somente a contas confirmadas pelo responsável e configurar as URLs da aplicação. A sessão local não é vinculada a um e-mail e sua continuidade depende do armazenamento no navegador. [Proteção contra abuso em sessões anônimas](https://supabase.com/docs/guides/auth/auth-anonymous#abuse-prevention-and-rate-limits)

## Validação

A implementação e os testes usam Supabase CLI 3.7.0, PostgreSQL 17 e SDK JavaScript 2.120.1, em Docker local, com dados sintéticos. A migração foi recriada com `npx supabase db reset --local`. A configuração para as telas seguintes usa `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`, documentadas em `.env.example`.

- `npm run test:permissoes`: 7/7 testes (seis cenários da matriz e o teste agregador), com chamadas reais às APIs Auth, banco e Storage. Foram recusados acesso entre participantes, alterações nos campos protegidos, sessão vencida, MIME e tamanho inválidos, sobrescrita de foto, aprovação indevida, consulta de metadados e emissão de URL assinada por visitante. A aprovação com foto pública, aprovação com foto privada, rejeição, envio sem foto e envio concorrente idempotente passaram.
- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` e `npm run test:e2e -- --workers=2`: passaram os 6 testes unitários e 21 testes em navegador acumulados. Os arquivos JS/CSS iniciais e seus hashes permaneceram iguais aos da etapa 3, mantendo aplicável a medição de desempenho já aprovada. A etapa atual acrescenta a infraestrutura e as permissões, sem alteração da interface.
- `npm audit --audit-level=high`: zero vulnerabilidades reportadas. A inspeção do código e do bundle não encontrou chaves privilegiadas ou JWTs. Arquivos de configuração privada e logs são ignorados pelo Git. O workflow de qualidade passou a incluir a matriz local de permissões.

**Etapa aprovada localmente em 18/12/2026.** A integração com as telas de cadastro é a próxima entrega. A criação de um projeto Supabase Free hospedado, configuração do CAPTCHA, associação das contas reais e validação do endereço publicado ficam para a etapa de publicação.
