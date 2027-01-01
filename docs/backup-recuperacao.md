# Backup e recuperação dos dados do mapa

O backup operacional conserva os registros em todos os estados, os vínculos de autoria e revisão, a projeção pública, o inventário e os bytes das fotos. Usa as ferramentas já instaladas, sem serviço pago. O [setor de backup](../supabase/backup/README.md) reúne os comandos, a consulta SQL e os testes.

## Produzir uma cópia

1. Reservar um momento sem novas contribuições ou decisões de revisão para obter um conjunto consistente. No painel administrativo do Supabase, executar [exportar.sql](../supabase/backup/exportar.sql) e baixar o resultado completo em CSV. A consulta apenas lê dados; a célula `backup` contém o documento inteiro.
2. No Storage, baixar todos os objetos de `fotos-campo`. Conservar a estrutura `<UUID do registro>/foto.jpg` em uma pasta local. O download de uma foto restrita exige a sessão administrativa; mantê-la privada durante a operação.
3. Colocar a entrada em `backups/<data>/entrada/dados.csv` e as imagens em `backups/<data>/entrada/fotos/`. Essa árvore é ignorada pelo Git. Guardar também uma cópia do pacote fora do computador, sob controle do responsável da disciplina.
4. Empacotar e conferir o resultado:

```text
node supabase/backup/backup.mjs empacotar --dados backups/<data>/entrada/dados.csv --fotos backups/<data>/entrada/fotos --saida backups/<data>/pacote
node supabase/backup/backup.mjs verificar --backup backups/<data>/pacote
```

O pacote reúne `dados.json`, `fotos/`, uma cópia das migrações e `manifesto.json`. O manifesto registra tamanhos e hashes SHA-256. O empacotamento exige todos os arquivos do inventário, rejeita referências ausentes e exige o histórico de migrações correspondente. Conservar o pacote como uma unidade; hashes detectam corrupção, mas não substituem o controle de quem pode modificar a cópia.

Os dados contêm autoria restrita e e-mail da revisão para recuperação dos vínculos. Não enviar o pacote ao repositório público. A cópia omite senhas, hashes de senha, chaves, cookies e sessões. Também não exporta as configurações da conta Cloudflare, da Vercel ou do Supabase Auth. Essas configurações estão descritas na [etapa 7](etapa-7-publicacao.md).

## Ensaiar a restauração sem alterar produção

```text
node supabase/backup/backup.mjs preparar-local --backup backups/<data>/pacote --ambiente backups/ensaio-<data>
node supabase/backup/backup.mjs restaurar-local --backup backups/<data>/pacote --ambiente backups/ensaio-<data>
```

O destino obrigatório é `mapa-unesp-restauracao`, API em `127.0.0.1:55321` e PostgreSQL na porta 55322. O script recusa destino remoto, projeto local regular e tabelas preenchidas. Cria a estrutura pelas migrações do próprio pacote. A importação dos registros e vínculos ocorre em transação; os arquivos são enviados depois pela API de Storage local, que recria seus metadados.

A conferência compara todos os campos dos registros, as associações da revisão, a projeção pública e os bytes de cada foto. Testa visitante, uma conta comum e o papel de revisão recuperado. Fotos públicas devem abrir; fotos restritas devem recusar visitantes e outras contas. Uma segunda importação é recusada, preservando o conteúdo restaurado. O resultado fica em `resultado-restauracao.json`, na pasta do ambiente.

Se o processo falhar depois da importação do banco, o ensaio fica incompleto. Recriar somente esse destino descartável antes de repetir. O teste automatizado encerra e remove exclusivamente os contêineres do projeto de restauração que criou. O ensaio manual de produção conserva o ambiente para conferência.

As contas no ensaio preservam os UUIDs para manter as referências, mas usam e-mails fictícios, ficam sem senha e bloqueadas para login. Assim, credenciais reais não são replicadas para o ambiente de desenvolvimento. A função de revisão é conferida com os identificadores recuperados e claims locais, e o acesso de outra conta é testado pela API real do Auth local.

## Recuperar a operação após uma perda real

A recuperação de dados foi ensaiada no ambiente isolado; o comando fornecido recusa gravar em produção. O responsável deve recuperar primeiro em uma instância separada, validar a cópia e preparar o novo projeto com a mesma versão das migrações. Para reativar acessos, recriar as contas permanentes com os UUIDs conservados na cópia pela API administrativa do Auth e enviar os retornos de definição de senha pelo fluxo normal. As sessões anônimas de outro projeto não são transferíveis. Preservar seus UUIDs como referências históricas dos registros, mantendo protegida a autoria.

Antes de apontar o site para um projeto recuperado, configurar URLs, CAPTCHA, chave publicável, bucket privado e as associações de revisão. Repetir a matriz de acesso e a jornada de consulta/cadastro/revisão. A troca das variáveis públicas da Vercel exige nova publicação. A senha é definida pela própria pessoa revisora.

Para uma migração que também precise conservar todo o Supabase Auth, usar adicionalmente o procedimento oficial de dump e recuperação do banco e proteger essa cópia administrativa. O pacote do mapa não substitui um backup completo da plataforma. Backups do banco não incluem os bytes do Storage, que precisam ser conservados separadamente. [Backup e restauração pela CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) · [Escopo dos backups do Supabase](https://supabase.com/docs/guides/platform/backups)

## Rotina do piloto

Para 30 participantes e até 10 fotos por pessoa, produzir uma cópia depois de cada saída de campo e depois de cada lote de revisão, além de uma cópia antes de alterações no banco. Conferir os hashes, o total de registros/fotos e o horário da exportação. Guardar pelo menos uma cópia anterior até validar a nova. A frequência determina quantos registros recentes podem ficar fora de uma recuperação.

Henrique conserva a cópia inicial da demonstração. A disciplina deverá nomear o responsável pela guarda e continuidade entre semestres. A automação recorrente de exportações integra a manutenção; a recuperação e a integridade já fazem parte da verificação do MVP e da CI.
