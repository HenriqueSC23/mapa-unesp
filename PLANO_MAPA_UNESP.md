# Plano de desenvolvimento do Mapa UNESP

## 1. Objetivo e primeira versão

Criar um mapa web interativo de Bauru (SP) para uma disciplina de Arquitetura da UNESP. A turma poderá localizar conjuntos habitacionais e equipamentos do entorno, combinar camadas e registrar observações de campo com foto. O mesmo endereço funcionará no navegador do celular e do computador.

**Bauru inteira deverá estar disponível para navegação, busca e cadastro desde a primeira versão.** O recorte da prancha é a primeira área de levantamento detalhado. Na demonstração, o perímetro do Bauru XVI aparece identificado como aproximado. O mapa deve indicar onde o levantamento da disciplina já foi realizado, para que a ausência de um equipamento cadastrado em uma área ainda em estudo seja interpretada corretamente.

No computador, o mapa terá um painel com busca, filtros, legenda e ficha do local selecionado. No celular, o mapa terá controles adequados ao toque, com busca e botão **Adicionar ponto** acessíveis. O objetivo de custo é **R$ 0 por mês para o piloto**, dentro das cotas gratuitas.

## 2. Camadas e consulta

| Camada | Conteúdo previsto |
| --- | --- |
| Habitação | Conjuntos habitacionais como áreas clicáveis, com cores por década conforme a legenda da prancha e filtros por década e programa. |
| Educação | Escolas e creches. |
| Assistência social | Centros de Referência de Assistência Social (CRAS). |
| Saúde | UBS, outras unidades de saúde e hospitais. |
| Espaços religiosos e comunitários | Igrejas, capelas e centros comunitários. |
| Espaços públicos | Praças, parques, quadras e áreas de lazer. |
| Hidrografia | Rios e córregos como linhas e nascentes como pontos. |
| Áreas ambientais | Fundos de vale e áreas verdes como áreas quando houver contornos disponíveis. |
| Sistema viário | Ruas e avenidas de referência, com a ferrovia identificada como elemento de mobilidade. |
| Problemas identificados pelos moradores | Registros ambientais, urbanos ou de infraestrutura. |
| Propostas de intervenção dos moradores | Sugestões de melhoria, com possibilidade de vincular a proposta ao problema correspondente quando houver relação. |

As categorias estarão disponíveis desde o piloto. Camadas incompletas devem indicar **levantamento em andamento** ou **levantamento pendente**, conforme o caso. Quem consulta poderá ligar várias camadas ao mesmo tempo e usar o atalho **Centralidades da prancha** para visualizar as referências já destacadas no material da disciplina.

A busca deve localizar equipamentos, ruas e bairros pelo nome, conforme a cobertura do índice, e abrir o resultado no mapa. A ficha de um conjunto exibe nome, ano de implantação, programa e fonte. A ficha de um equipamento exibe nome, tipo, endereço disponível e fonte. A ficha de um registro de campo exibe título, categoria, observação e foto, quando houver, de acordo com as permissões da turma.

## 3. Cadastro de pontos

O formulário será o mesmo para cadastrar um equipamento, relatar um problema ou sugerir uma intervenção. A pessoa toca em **Adicionar ponto**, marca o local no mapa e confirma a posição. Para se orientar, pode buscar uma rua ou equipamento ou usar a localização do celular e ajustar o pino.

| Campo | Regra inicial |
| --- | --- |
| Nome do local ou título | Obrigatório. Será o título mostrado no mapa. |
| Categoria e subcategoria | Categoria obrigatória. Mostrar as opções próprias de cada categoria quando existirem, como **Educação → Escola ou Creche**. |
| Observação | Breve descrição obrigatória para problemas e propostas. Opcional para os demais cadastros. |
| Foto do local | Uma foto opcional no piloto, tirada na hora ou escolhida da galeria, com prévia e compressão antes do envio. |
| Origem do relato | Quando aplicável, indicar se veio de um morador ou de uma observação da turma. |
| Quem registrou | Nome informado pela pessoa. A sessão anônima associa o registro ao envio, e o nome fica visível apenas à equipe revisora e à própria pessoa que o informou. |
| Localização, data e status | Preenchidos pelo sistema a partir do pino confirmado, da data de envio e do estado da revisão. |

A consulta e a contribuição ficam disponíveis a qualquer pessoa com o link, que será compartilhado com a turma. O cadastro cria uma sessão anônima ao enviar, sem pedir uma conta. A equipe designada para a revisão entra com conta própria e confere a localização, os dados e a foto. Após o envio, a pessoa recebe a confirmação **Registro enviado para revisão**. Apenas registros aprovados aparecem na consulta pública. A publicação da foto depende de uma escolha explícita na revisão. Na revisão, a equipe deve evitar expor rostos, placas e endereços residenciais. Antes de abrir contribuições diretas de moradores ou divulgar o mapa fora da turma, a disciplina deverá definir acesso às fotos, prazo de guarda e procedimento de retirada. [Etapa 4 e permissões](docs/etapa-4-supabase.md) · [Orientação da ANPD para fins acadêmicos](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-orientativo-tratamento-de-dados-pessoais-para-fins-academicos-e-para-a-realizacao-de-estudos-e-pesquisas)

## 4. Fontes e preparação cartográfica

- **Prancha da disciplina.** A tabela lista 24 conjuntos, com número, nome, ano e programa. O desenho também mostra os números 26 e 27. A identificação dessas áreas e a correspondência entre contornos, numeração e legenda devem ser conferidas com a professora. [Mapa oficial da disciplina](MAPA_OFICIAL_ARQHAB%20%2884.1%20x%2059.4%20cm%29.pdf)
- **QGIS e AutoCAD.** Pedir o arquivo geográfico original e confirmar seu sistema de coordenadas. Se houver um arquivo do AutoCAD, verificar se os contornos podem ser reaproveitados. Se a prancha em PDF for a única fonte, georreferenciar a imagem no QGIS, digitalizar os contornos e testar o alinhamento com pontos de controle independentes. Indicar limites aproximados nas fichas. Usar GeoPackage para edição e GeoJSON para publicar as camadas estáticas. [Georreferenciador do QGIS](https://docs.qgis.org/testing/en/docs/user_manual/working_with_raster/georeferencer.html)
- **Prefeitura de Bauru.** Consultar o geoprocessamento municipal e as listas das secretarias para validar nomes, endereços e equipamentos. Verificar a disponibilidade e as condições de reutilização das camadas vetoriais. Guardar a fonte, a data de verificação e, quando relevante, a precisão da geometria ou da localização. [Geoprocessamento](https://www2.bauru.sp.gov.br/geoprocessamento/) · [Mapas digitais](https://www2.bauru.sp.gov.br/seplan/mapas_digitais.aspx) · [Educação infantil](https://www2.bauru.sp.gov.br/educacao/ensino_infantil.aspx) · [UBS](https://www2.bauru.sp.gov.br/saude/ubs.aspx)
- **OpenStreetMap.** Usar como mapa-base para a cidade inteira, com atribuição visível. No piloto, usar os tiles públicos conforme a política do serviço e manter o endereço da fonte configurável. Preparar um índice de busca de Bauru com dados abertos e cadastros verificados da disciplina, para buscar pelo nome sem tarifa por consulta. A cobertura de números, endereços e estabelecimentos depende dos dados disponíveis. [Política de tiles](https://operations.osmfoundation.org/policies/tiles/) · [Dados abertos do Sudeste](https://download.geofabrik.de/south-america/brazil/sudeste/index.html)
- **Google Maps.** Se for útil na ficha, incluir **Abrir no Google Maps** a partir das coordenadas do cadastro. O link dispensa chave de API. As fichas usam os dados verificados da disciplina e das demais fontes previstas. [Links do Google Maps](https://developers.google.com/maps/documentation/urls/get-started)

## 5. Arquitetura aprovada, publicação e manutenção

| Componente | Decisão para o MVP |
| --- | --- |
| Aplicação web | **React com TypeScript e Vite** para uma interface responsiva em português, acessada pelo navegador. |
| Mapa | **Leaflet** para navegação, camadas, seleção de elementos e posicionamento do pino. O OpenStreetMap fornece o mapa-base de Bauru. |
| Cartografia e busca | QGIS para preparar as camadas. GeoJSON para as feições de referência autorizadas para distribuição. Índice preparado para Bauru, consultado no navegador, para busca por nome de ruas, bairros e equipamentos. |
| GitHub | Repositório público `HenriqueSC23/mapa-unesp`, com `main` como branch de produção. O repositório guarda o código e os materiais destinados à publicação. Os registros de campo e as fotos ficam no Supabase. |
| Vercel Hobby | Hospedar o site gerado pelo Vite em um novo projeto no espaço que Henrique já usa. O site será publicado em um endereço `vercel.app`, com deploys a partir de `main`. O uso do mapa soma-se ao dos demais projetos do espaço. |
| Supabase Free | Supabase Auth para login, PostgreSQL para registros e permissões, e Storage privado para fotos. O plano inclui 500 MB de banco e 1 GB de arquivos e pode pausar o projeto após um período de inatividade. |

Os pontos de campo serão armazenados no Supabase com latitude e longitude. As regras de acesso devem ser aplicadas no banco e no armazenamento, inclusive ao acessar os dados diretamente pela API. A autoria fica restrita. A consulta pública lê os campos moderados dos registros aprovados e as fotos autorizadas pela revisão. [Controle de acesso a linhas no Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Permissões do Storage](https://supabase.com/docs/guides/storage/security/access-control)

O piloto usará os planos gratuitos e o endereço fornecido pela Vercel. A Vercel Hobby se destina a uso pessoal e não comercial e tem restrições para deploys de repositórios privados de organizações. Caso a UNESP assuma a operação, reavaliar a titularidade e a hospedagem. [Vite na Vercel](https://vercel.com/docs/frameworks/frontend/vite) · [Plano Hobby](https://vercel.com/docs/plans/hobby) · [Integração Git](https://vercel.com/docs/git) · [Plano gratuito do Supabase](https://supabase.com/pricing)

A manutenção inclui acompanhar as cotas, carregar fotos completas sob demanda e exportar periodicamente os pontos e arquivos autorizados. Antes do recesso, a equipe deve definir quem acompanha o projeto e conserva os dados para o próximo semestre. Se o armazenamento se aproximar do limite, priorizar miniaturas na consulta e arquivar fotos de semestres encerrados conforme a política de guarda da disciplina. [Pausa de projetos gratuitos do Supabase](https://supabase.com/docs/guides/platform/free-project-pausing)

## 6. Etapas de implementação do MVP

| Ordem | Etapa e entrega | Critério de aceite |
| --- | --- | --- |
| 1 | **Preparar os dados e validar o recorte.** Identificar a fonte cartográfica, preparar uma amostra de pontos, linhas e áreas e reunir os dados para a busca municipal. Anotar pendências da prancha e separar as feições já verificadas. | A amostra está alinhada, tem fonte e indicação de precisão. O índice inclui locais dentro e fora do recorte da prancha. |
| 2 | **Montar a base da aplicação.** Inicializar o projeto React, TypeScript e Vite, preparar a configuração local e versionar no GitHub. Montar a estrutura da tela desktop e mobile. | O projeto compila e abre nos dois tamanhos de tela. A configuração necessária para rodar o projeto está documentada no repositório. |
| 3 | **Implementar o mapa de consulta.** Integrar Leaflet, o mapa-base, a busca, as fichas e os controles de camadas, incluindo legenda, filtros e indicação de cobertura. | No celular e no computador, a pessoa encontra um local fora da prancha, combina camadas e abre a ficha de uma feição verificada. |
| 4 | **Preparar o Supabase e as permissões.** Definir sessões anônimas, conta de revisão, esquema dos registros, estados da revisão e armazenamento privado. Versionar as mudanças de esquema do banco junto ao projeto. | Contas de teste têm apenas os acessos previstos. Uma pessoa sem autorização fica sem acesso a pendências, autoria de outras pessoas e fotos restritas, inclusive pela API. |
| 5 | **Implementar o cadastro de pontos.** Permitir marcar ou ajustar o pino, usar a localização do celular quando disponível, preencher o formulário e enviar uma foto opcional. | No teste de campo, é possível marcar um ponto manualmente mesmo com a localização do navegador desativada. O envio persiste como pendente, com ou sem foto, e a interface diferencia sucesso de falha. |
| 6 | **Implementar a revisão e a exibição.** Criar a fila da equipe revisora e mostrar os registros aprovados nas camadas correspondentes. | A equipe consegue abrir e aprovar o registro pendente. Um integrante da turma encontra o ponto aprovado na camada certa, com os campos permitidos. |
| 7 | **Publicar e preparar a demonstração.** Importar o projeto do GitHub na Vercel, configurar o acesso ao Supabase e testar a versão publicada em um celular e um computador reais. | O roteiro de demonstração funciona no endereço `vercel.app`, as permissões são verificadas e o consumo cabe nas cotas gratuitas. |

**Roteiro de demonstração.** Buscar uma rua fora da prancha, ajustar o pino e enviar um registro com foto pelo celular. Em seguida, aprovar o registro no computador com uma conta revisora e reencontrá-lo na camada correta com uma conta da turma.

A primeira etapa e a preparação da base web podem avançar em paralelo. O fluxo de cadastro e revisão depende das permissões do Supabase. A ampliação do acervo por bairros, a rotina de exportação e a continuidade entre semestres ficam na etapa de manutenção após a demonstração.

O [registro da etapa 1](docs/etapa-1-cartografia.md) reúne a leitura da prancha, as fontes consultadas, a amostra cartográfica, o índice de busca de amostra e as pendências de validação.

O [ciclo de implementação e validação](docs/ciclo-validacao-mvp.md) detalha os pré-requisitos, as verificações obrigatórias, os limites de desempenho e a evidência necessária para avançar. A [referência de design](docs/design-mvp.md) descreve os fluxos e os critérios de revisão da interface.

**Pendências para a próxima reunião.** Confirmar o primeiro recorte de levantamento, verificar a origem da cartografia e as marcações sem correspondência na tabela, decidir se “casas” exige observação de moradias individuais e designar quem revisará os registros e cuidará da continuidade após o semestre.
