# Mapa de consulta

O painel de camadas associa cada linha a uma caixa de seleção com aparência de interruptor. Os filtros de década e programa usam Select da Base UI. Os dois tipos de controle atualizam o estado em `App.tsx`. A legenda e as fichas compartilham os ícones das camadas. As formas e as cores da legenda vêm de `dados.ts`.

`registros.ts` lê a projeção pública `pontos_publicados` por páginas e converte os registros aprovados em feições. `usePublicados.ts` atualiza a consulta ao voltar à aba, depois de uma decisão e pelo botão em Camadas. A busca, as contagens e a legenda incluem as contribuições. `FotoRegistro.tsx` carrega a foto sob demanda e usa a sessão revisora apenas na conferência restrita.

`Mapa.tsx` também posiciona o pino do [cadastro](../cadastro/README.md), com clique, arraste e setas do teclado. `Painel.tsx` compartilha a estrutura responsiva do cadastro e o controle `CampoSelect`.

Mapa.tsx integra Leaflet, câmera, camadas vetoriais, atribuição e estado do mapa-base. dados.ts fornece as categorias, as geometrias da amostra e as regras de busca e filtragem. O índice urbano é carregado no navegador sob demanda. Busca.tsx implementa a seleção acessível com o Combobox da Base UI. Painel.tsx carrega sob demanda e organiza camadas, filtros e ficha no Sheet de desktop e no Drawer móvel. A aplicação coordena foco e seleção em ../App.tsx e comunica à câmera a altura que o painel ocupa no celular.

A URL dos tiles pode ser configurada pela variável VITE_MAP_TILE_URL. A configuração padrão usa OpenStreetMap e exige preservar a atribuição visível. `vite.config.ts` antecipa apenas o tile central que aparece na vista inicial dos celulares em retrato, com teste de regressão em `tests/abertura.spec.ts`. Ao alterar os limites iniciais, o layout ou a fonte de tiles, confira essa regra. Consulte os [dados](../../dados/README.md) e o [ciclo de validação](../../docs/ciclo-validacao-mvp.md).
