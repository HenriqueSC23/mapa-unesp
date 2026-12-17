# Etapa 1 — leitura cartográfica e amostra de Bauru

A amostra reúne **oito feições** para testar pontos, linhas e áreas no MVP. O índice de busca tem **dez entradas**, com locais dentro e fora do recorte da prancha. A cobertura detalhada da disciplina e o levantamento municipal completo ainda serão definidos.

- [Amostra cartográfica em GeoJSON](../dados/etapa-1/amostra-bauru.geojson)
- [Amostra do índice de busca em JSON](../dados/etapa-1/amostra-busca-bauru.json)

## O que a prancha permite extrair

A tabela da [prancha ARQHAB](../MAPA_OFICIAL_ARQHAB%20%2884.1%20x%2059.4%20cm%29.pdf) lista 24 conjuntos, numerados de 1 a 24, com nome, ano de implantação e programa (COHAB, INOCOOP ou MCMV). A legenda agrupa os conjuntos por década e identifica referências como escolas, hospital, capela, ferrovia, vias e um curso d’água sob o rótulo genérico **Rio**.

- **Numeração.** As marcações 26 e 27 aparecem no desenho sem linha correspondente na tabela. Os números 14, 18 e 19 constam na tabela, mas não foram localizados entre os rótulos legíveis do desenho. A amostra deixa essas correspondências em aberto.
- **Cores.** O desenho mostra os conjuntos nº 1 e 2, de 1968 na tabela, em tons alaranjados, e os nº 3 e 4, de 1978 e 1979, em vermelho. É preciso confirmar a relação entre contorno, tabela e legenda antes de aplicar as cores por década à camada digital.
- **Ano de implantação.** A tabela marca 2012 para os residenciais Água da Grama e Três Américas II. A Prefeitura registra a assinatura dos contratos dos imóveis em 2014. A diferença pode decorrer de marcos distintos do empreendimento. [Publicação da Prefeitura sobre os contratos](https://www2.bauru.sp.gov.br/Materia.aspx?n=15261)
- **Material de origem.** O PDF reúne uma imagem raster do mapa e elementos gráficos da prancha, sem georreferenciamento identificado na página. A imagem foi usada para a conferência cartográfica e a digitalização de um contorno. O arquivo vetorial original continua sendo a fonte preferida para o cadastro final.

## Fontes consultadas e uso previsto

| Fonte | O que foi possível usar ou confirmar |
| --- | --- |
| Prefeitura de Bauru e Geopixel Cidades | A página municipal aponta para o portal de geoprocessamento. A exportação pública das camadas temáticas e as condições de reutilização ainda não foram confirmadas. [Página municipal](https://www2.bauru.sp.gov.br/geoprocessamento/) · [Geoportal](https://bauru.geopixel.com.br/geopixelcidades3/) |
| Plano Diretor de Bauru | A base cartográfica da revisão inclui o Mapa 6.1 de habitação de interesse social, além de mapas de hidrografia, áreas verdes e parques. A Figura 29 serve para cruzar as fontes, e o vetor de origem pode ser solicitado à Prefeitura ou à equipe responsável. [Base cartográfica urbana e rural, Figura 29](https://sites.bauru.sp.gov.br/arquivos/website_planodiretor/2025/documentos/5945%20-%20PRODUTO%202A%20-%20BASE%20CARTOGR%C3%81FICA%20URBANA%20E%20RURAL%20ATUALIZADA%20-%20ABR%2025%20%28REV%29%20a.pdf) |
| OpenStreetMap | O recorte obtido pela API forneceu as geometrias de ruas, hidrografia, recintos de equipamentos, parque e pontos de referência para o alinhamento. Os arquivos registram os links dos elementos usados. O índice final poderá partir de um extrato aberto recortado para o município. [Dados abertos](https://download.geofabrik.de/south-america/brazil/sudeste/index.html) · [Atribuição e licença ODbL](https://www.openstreetmap.org/copyright) |
| IBGE | A malha de Bauru, código 3506003, foi usada para verificar a localização das geometrias e das entradas de busca. [Perfil do município](https://www.ibge.gov.br/cidades-e-estados/sp/bauru.html) · [Malha municipal em GeoJSON](https://servicodados.ibge.gov.br/api/v3/malhas/municipios/3506003?formato=application%2Fvnd.geo%2Bjson&qualidade=maxima) |
| Cadastros de equipamentos | Os registros de educação, saúde e lazer foram cruzados com as fontes respectivas. Para ampliar o levantamento de assistência social, a Prefeitura oferece um ponto de partida com o endereço do CRAS Nova Esperança. [E.E. Salvador Filardi](https://transparencia.educacao.sp.gov.br/Home/DetalhesEscola?codesc=25288) · [E.E. Irmã Arminda Sbrissia](https://www2.bauru.sp.gov.br/materia.aspx?n=45521) · [Famesp](https://www.famesp.org.br/hospital-manoel-de-abreu-hma/) · [Parques municipais](https://www2.bauru.sp.gov.br/semma/unidades_ambientais/parques.aspx) · [CRAS Nova Esperança](https://www2.bauru.sp.gov.br/materia.aspx?n=42707) |

## Feições incluídas

| Geometria | Feição | Relação com a prancha e precisão |
| --- | --- | --- |
| Ponto | E.E. Salvador Filardi | Dentro. Ponto no recinto escolar. A entrada e a numeração ainda precisam de conferência. |
| Ponto | E.E. Irmã Arminda Sbrissia | Dentro. Ponto no recinto associado à referência “Sbrissia” da legenda. |
| Ponto | Hospital Manoel de Abreu | Dentro. Ponto representativo do recinto, junto à Rua Salvador Filardi, 6-88. |
| Linha | Rua São Sebastião | Dentro. Trecho oeste do eixo viário definido no OpenStreetMap. |
| Linha | Ribeirão da Grama | Dentro. Um trecho do curso d’água mapeado pelo OpenStreetMap. A caracterização municipal usa “Córrego da Grama”. [Caracterização municipal, seção de hidrografia](https://www2.bauru.sp.gov.br/arquivos/arquivos_site/sec_meioambiente/plano_saneamento/Arquivos/Caracteriza%C3%A7%C3%A3o_Municipal.pdf#page=25) |
| Linha | Avenida Nações Unidas | Fora. Trecho de uma das pistas ao lado do Parque Vitória Régia. |
| Área | Núcleo Habitacional Edson Francisco da Silva (Bauru XVI) | Dentro. Conjunto nº 8, COHAB, 1985 conforme a tabela. Contorno digitalizado da prancha com alinhamento aproximado e situação `validar_contorno`. |
| Área | Parque Vitória Régia | Fora. Contorno de referência do OpenStreetMap cruzado com a identificação da Prefeitura. |

As coordenadas usam WGS 84, na ordem **longitude, latitude**. Os pontos de equipamentos representam o interior dos recintos, e as linhas representam os trechos descritos no arquivo. Os registros de amostra não incluem observações, fotos ou autoria da turma. Os dados do OpenStreetMap requerem a atribuição **© colaboradores do OpenStreetMap**. [Atribuição e licença](https://www.openstreetmap.org/copyright)

## Como a amostra foi conferida

O contorno do Bauru XVI foi digitalizado na renderização da prancha. Para posicioná-lo, foi usado um ajuste linear local pelos centros do Hospital Manoel de Abreu e da E.E. Irmã Arminda Sbrissia no OpenStreetMap. A sobreposição da rede viária foi inspecionada visualmente. Dois elementos ficaram como referências independentes, a E.E. Salvador Filardi e o campo de futebol mais próximo da Rua São Sebastião, com deslocamentos visuais estimados em cerca de 12 m e 24 m. Esses valores descrevem a conferência local e não estabelecem a precisão do perímetro. O contorno precisa ser comparado ao arquivo de origem ou a uma camada municipal apropriada.

O GeoJSON foi conferido quanto aos tipos de geometria, anéis fechados e sem auto-interseção, ordem das coordenadas, fontes e localização no município. Para abrir no QGIS, carregue [`amostra-bauru.geojson`](../dados/etapa-1/amostra-bauru.geojson) como arquivo vetorial e filtre por `categoria` ou por tipo de geometria.

O [índice de busca de amostra](../dados/etapa-1/amostra-busca-bauru.json) usa as oito feições e acrescenta dois bairros. Foram testados `Rua Sao Sebastiao`, `Bauru XVI` e `Jardim Rosa Branca` dentro da prancha, e `Avenida Nacoes Unidas` e `Vila Cidade Universitaria` fora dela. Cada entrada contém um ponto para centralizar o mapa. A base de busca de Bauru inteira depende da preparação do extrato municipal.

## O que validar com a professora

| Prioridade | Decisão |
| --- | --- |
| Para fechar a base de habitação | Solicitar o arquivo original da prancha, como projeto QGIS com as camadas, GeoPackage, shapefile ou desenho CAD georreferenciado. Confirmar o sistema de coordenadas, a autoria da cartografia e quais camadas podem ser reutilizadas e publicadas. |
| Para fechar o recorte inicial | Confirmar o primeiro território a levantar, o contorno de referência do Bauru XVI e se “casas” pede algum detalhamento de moradias além dos conjuntos. |
| Para montar a legenda | Identificar 26 e 27, localizar 14, 18 e 19 e reconciliar as cores com as décadas da tabela. Combinar qual marco representa o ano de implantação. |
| Para montar as fichas e camadas | Confirmar os nomes e a função das centralidades, incluindo ITE, as referências da ferrovia e os cursos d’água. Priorizar quais equipamentos precisam de endereço e entrada conferidos em campo. |
| Para preparar a demonstração | Definir quem fica com os papéis de consulta, envio e revisão e quais registros e fotos poderão ser usados na apresentação. |
