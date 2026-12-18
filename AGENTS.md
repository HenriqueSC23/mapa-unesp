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
- Use o [ciclo de implementação e validação](docs/ciclo-validacao-mvp.md) para planejar e encerrar cada etapa. Avance somente quando os testes e as validações aplicáveis passarem, com evidência registrada.
- Mantenha um `README.md` curto em cada pasta versionada que represente um setor do projeto. Leia primeiro os resumos da pasta afetada, de seus diretórios-pai e das dependências que a mudança realmente toca. Mantenha os resumos atualizados junto com as mudanças.
- Para mudanças na interface, use a [referência de design e usabilidade](docs/design-mvp.md) e verifique os fluxos no celular e no computador.
