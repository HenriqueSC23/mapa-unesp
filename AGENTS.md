# Mapa UNESP

O projeto é um mapa web de Bauru (SP) para uma disciplina de Arquitetura da UNESP. Ele apoia a consulta a conjuntos habitacionais e equipamentos urbanos e o registro de observações de campo. Consulte o [plano do projeto](PLANO_MAPA_UNESP.md) para escopo, etapas e decisões técnicas.

## Regras do produto

- Permita navegar e registrar pontos em toda Bauru. Use a prancha da disciplina como fonte de uma camada temática e sinalize a cobertura do levantamento em cada área.
- Mantenha a interface em português do Brasil e funcional no navegador de celulares e computadores. Preserve o fluxo de campo de localizar o lugar, ajustar o pino, preencher o registro e enviá-lo para revisão.
- Preserve a origem dos dados. Identifique informações de fontes oficiais, da cartografia da disciplina e de contribuições de campo. Sinalize posições aproximadas e lacunas de cobertura. Respeite as licenças e atribuições cartográficas.
- Separe permissões de consulta, cadastro e revisão. Proteja a identidade de quem cadastrou e o acesso às fotos conforme as regras de publicação da disciplina. Mantenha credenciais e registros reais de campo fora do Git.
- Preserve o requisito de custo operacional zero para os fluxos essenciais. Avalie cotas, manutenção e possibilidade de exportar dados ao propor dependências ou serviços.

## Como trabalhar neste repositório

- Mantenha este arquivo focado em regras duradouras. Registre escolhas de arquitetura, comandos, etapas e pendências na documentação apropriada.
- Ao mudar um fluxo, verifique o comportamento pela interface que a turma usa e execute as verificações pertinentes disponíveis no repositório. Para alterações no mapa ou no cadastro, confira o impacto no celular e no computador.
