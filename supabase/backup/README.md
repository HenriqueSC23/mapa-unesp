# Backup e recuperação do mapa

`exportar.sql` gera uma cópia dos registros, da projeção pública, das associações de revisão, dos identificadores de contas referenciadas e do inventário de fotos. Execute como administrador no SQL Editor e exporte a coluna `backup` em CSV ou JSON. O arquivo inclui autoria restrita e deve ficar em `backups/`, fora do Git. Senhas, hashes, sessões e chaves de API não são exportados.

Baixe também todos os arquivos do bucket privado `fotos-campo`, preservando `<uuid>/foto.jpg`. A consulta SQL não contém os bytes das imagens. `backup.mjs` empacota os dados e as fotos com hashes SHA-256 e uma cópia das migrações. Recusa arquivos ausentes, adulterados ou caminhos fora do pacote.

```text
node supabase/backup/backup.mjs empacotar --dados backups/entrada/dados.csv --fotos backups/entrada/fotos --saida backups/copia
node supabase/backup/backup.mjs verificar --backup backups/copia
node supabase/backup/backup.mjs restaurar-local --backup backups/copia --ambiente backups/ensaio
```

A restauração automatizada aceita exclusivamente o projeto local descartável `mapa-unesp-restauracao`, com API em `127.0.0.1:55321`, banco na porta 55322 e tabelas do mapa vazias. O comando `preparar-local --backup backups/copia --ambiente backups/ensaio` cria a configuração e inicia esse ambiente com as migrações do pacote. O banco regular de desenvolvimento e a produção são recusados como destino. Uma falha interrompe o ensaio; o destino deve ser recriado antes de repetir uma importação parcial.

As contas importadas no ensaio conservam os UUIDs para os vínculos de autoria e revisão, mas usam endereços locais fictícios, sem senha, e ficam bloqueadas para login. Esta é uma recuperação dos dados do mapa, não uma cópia das credenciais ou das configurações do Supabase Auth. Em uma recuperação real, a equipe precisa configurar Auth/CAPTCHA/URLs e reativar as contas permanentes por convite com os identificadores preservados. As sessões anônimas antigas não são transferidas entre projetos.

`exportar-local` usa somente o Supabase local regular e serve ao teste de integração. `npm run test:backup` exporta o ambiente sintético local, recupera em outro projeto e confere registros, vínculos, bytes das fotos, projeção pública e permissões. Os resultados e os pacotes ficam fora do Git. Consulte o [procedimento operacional](../../docs/backup-recuperacao.md) para uso no piloto.
