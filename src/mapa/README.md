# Mapa de consulta

Mapa.tsx integra Leaflet, câmera, camadas vetoriais, atribuição e estado do mapa-base. dados.ts fornece as categorias, as geometrias da amostra e as regras de busca e filtragem. O índice urbano é carregado no navegador sob demanda. Busca.tsx implementa a seleção acessível com o Combobox da Base UI. Painel.tsx carrega sob demanda e organiza camadas, filtros e ficha no Sheet de desktop e no Drawer móvel. A aplicação coordena foco e seleção em ../App.tsx e comunica à câmera a altura que o painel ocupa no celular.

A URL dos tiles pode ser configurada pela variável VITE_MAP_TILE_URL. A configuração padrão usa OpenStreetMap e exige preservar a atribuição visível. Consulte os [dados](../../dados/README.md) e o [ciclo de validação](../../docs/ciclo-validacao-mvp.md).
