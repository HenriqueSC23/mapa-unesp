# Design e usabilidade do Mapa UNESP

O mapa é a área principal de trabalho. A interface deve ajudar a pessoa a encontrar um lugar, entender as camadas e registrar um ponto sem perder o contexto geográfico. A direção proposta é a de um atlas de campo, com superfícies neutras, tipografia legível e cor reservada à cartografia, à seleção e às ações.

## Identidade ARQ HAB

A marca fornecida pela disciplina ocupa o canto esquerdo do cabeçalho e identifica a aba do navegador. A interface usa DM Sans, fonte geométrica servida localmente. Os títulos e as ações usam pesos mais fortes. Os textos secundários usam cinza quente sobre fundo claro.

O laranja da marca (`#fc5100`) sublinha a aba ativa. Os interruptores usam um tom mais escuro (`#e84900`), com marca de seleção e mudança de posição para indicar visibilidade. Textos de ação e foco usam `#ab3600`. As categorias mantêm as cores cartográficas e os símbolos da legenda.

No painel, alinhar títulos, descrições e controles à mesma margem de 24 px no computador e 18 px no celular. As divisórias das seções ocupam toda a largura. Cada linha de visibilidade pode ser acionada por inteiro. Os filtros de década e programa usam Select da Base UI com rótulo persistente, valor e indicação da opção selecionada. Escape fecha a lista e devolve o foco ao filtro.

Na legenda, repetir a ordem e os ícones de Camadas. Mostrar a forma no mapa com seu nome e uma amostra gráfica. Agrupar os limites e as décadas em seções próprias. O traçado de contorno aproximado também identifica essa condição na ficha.

Na ficha, mostrar a categoria e o tipo abaixo do nome quando disponíveis. Destacar implantação e programa dos conjuntos, ou o endereço ou trecho dos demais locais. Manter cobertura, precisão e fontes legíveis em linhas próprias. No celular, abrir com um resumo e permitir expandir para consultar todos os dados e links.

O cadastro usa o mesmo painel. Na localização, a gaveta compacta deixa o mapa acessível para mover o pino. Após confirmar o local, a gaveta abre o formulário. O painel mostra campos rotulados, selects personalizados, prévia da foto e andamento do envio. Após uma falha, os dados da tentativa ficam preservados e bloqueados para que a confirmação reutilize o mesmo registro. O fechamento durante o preenchimento pede confirmação.

A revisão organiza a fila em Pendentes, Aprovados e Rejeitados, com busca por título, atualização e paginação. A ficha reúne a observação, a posição no mapa, a origem e a autoria restrita. A foto abre sob demanda. Aprovar e rejeitar exigem confirmação, e publicar a foto depende de uma opção inicialmente desmarcada. As fichas públicas identificam a contribuição de campo, sua origem e a posição conferida.

A ajuda usa um catálogo simples de percursos e popups com a mesma tipografia, superfícies e cores da ARQ HAB. Os passos destacam controles reais, mostram progresso e podem ser fechados sem sair do formulário. No celular, o botão Ajuda fica ao lado da busca; no computador, junto dos controles do cabeçalho. Os [guias de uso](guias-uso.md) detalham o comportamento e a validação.

## Estrutura das telas

| Tela | No celular | No computador |
| --- | --- | --- |
| Consulta | Mapa em destaque, busca acessível, controle de camadas, legenda sob demanda e botão **Adicionar ponto**. A ficha abre em painel inferior com resumo inicial, expansão para detalhes e fechamento com retorno de foco. | Combobox no cabeçalho e Sheet à esquerda para camadas, legenda e detalhes. A ficha mantém o lugar selecionado no mapa. |
| Cadastro | Confirmar o local, ajustar o pino e abrir o formulário. Mostrar prévia da foto e confirmação de envio. Manter o preenchimento ao corrigir um campo ou repetir um envio que falhou. | Reutilizar a mesma sequência e os mesmos rótulos, com mapa e formulário acessíveis pelo teclado. |
| Revisão | Fila e ficha legíveis em tela estreita, inclusive sem a foto. | Fila com título, categoria e situação. A ficha reúne localização, observação e foto para apoiar a decisão. |

## Critérios para a revisão visual

- Cada tela tem uma ação principal identificável. Os textos nomeiam ações, dados, instruções necessárias e estados concretos. Espaçamento, ícones, tipografia e controles seguem as mesmas regras entre telas.
- O mapa permanece legível quando há sobreposição de camadas. Se uma cor tiver significado, a legenda também o comunica por texto e, quando útil, por contorno ou símbolo. As cores por década seguem a legenda validada com a professora.
- Em tela estreita, busca, camadas, legenda, ação principal, atribuição e mensagens podem ser operadas e lidas sem cortes. Todos os campos têm rótulos e mensagens de erro associadas. Os controles principais no celular têm pelo menos 44 × 44 px de área de toque.
- A navegação por teclado tem ordem previsível e foco visível. A pessoa consegue buscar, abrir uma ficha, marcar o local e enviar pelo teclado. A revisão manual inclui contraste, zoom do navegador em 200%, estados de erro e retorno do foco ao fechar painéis.
- Revisar as telas em 360 × 800, 390 × 844 e 1440 × 900. Conferir consulta, cadastro e revisão conforme a etapa. Conferir também carregamento, busca vazia, acesso restrito e falha de rede nos fluxos em que esses estados existem. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

Na etapa de consulta, enviar o endereço da prévia local para Henrique avaliar as telas de celular e computador. Na demonstração, observar a professora e uma aluna enquanto encontram um local fora da prancha, combinam camadas e enviam um registro. Cada pessoa deve concluir as três tarefas sem que o facilitador precise indicar o caminho. Registrar o tempo e os pontos de hesitação de cada tarefa. Ajustar problemas observados e repetir as tarefas afetadas.

## Decisões a partir das referências

- **Consulta.** O Combobox da Base UI mantém busca e sugestões no cabeçalho, com lista destacada, estado vazio e seleção pelo teclado. No computador, o Sheet à esquerda usa a composição do shadcn com cabeçalho, botão de fechar e corpo rolável. No celular, o Drawer usa alça e dois tamanhos, ajusta a vista do mapa e mantém o lugar selecionado visível. Ao fechar, o foco volta ao controle de origem. [Combobox](https://ui.shadcn.com/docs/components/base/combobox) · [Drawer](https://ui.shadcn.com/docs/components/base/drawer) · [Sheet](https://ui.shadcn.com/docs/components/base/sheet) · [Padrão WAI de combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
- **Filtros e hierarquia.** Separar a visibilidade das camadas dos filtros de ano e programa. Identificar filtros ativos junto aos controles e permitir removê-los individualmente. Manter a tipografia e os fundos neutros, com símbolos da legenda consistentes e precisão identificada na própria ficha. [Untitled UI Filter Bars](https://www.untitledui.com/react/components/filter-bars) · [Shadcnblocks Inventory 4, referência visual Pro](https://www.shadcnblocks.com/component/data-table/data-table-inventory-4) · [21st.dev Location](https://21st.dev/community/components/s/location) · [Refero Styles](https://styles.refero.design/)
- **Etapa 5, cadastro.** Após confirmar ou ajustar o pino, oferecer seleção de foto por botão, prévia, ação de troca e mensagens de erro junto ao campo. Conferir acesso pelo teclado e seleção pela câmera ou pela galeria. [Referência Create UI Dropzone](https://createui.co/docs/components/dropzone)
- **Etapa 6, revisão.** Organizar a fila por situação e mostrar título, categoria e situação em cada entrada. No celular, priorizar leitura em lista e acesso direto à ficha de revisão. Avaliar o Radix Dialog apenas para uma confirmação modal que precise de gerenciamento específico de foco. [Shadcn UI Kit Table 6](https://shadcnuikit.com/blocks/dashboard-ui/tables) · [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog)

A consulta usa os mesmos primitivos da variante Base do shadcn. O pacote MIT @base-ui/react fornece Combobox, Dialog para o Sheet e Drawer. A escolha cobre destaque de opções, controle de foco, dispensa por Escape e níveis da gaveta. O estilo foi escrito no CSS do projeto. Sheet e Drawer são não modais para manter o mapa operável. O bloco Pro de filtros serve de referência visual. [Base UI e licença](https://github.com/mui/base-ui#license) · [Licença do Lucide](https://lucide.dev/license)

O pacote acrescenta cinco dependências declaradas no próprio pacote, incluindo as usadas em posicionamento do Combobox. São @babel/runtime, @base-ui/utils, @floating-ui/react-dom, @floating-ui/utils e use-sync-external-store. O Vite publica os avisos reunidos em licencas.md. A busca carrega em um módulo separado. O painel é carregado ao abrir camadas, legenda ou ficha. O impacto da mudança está no [relatório da etapa](etapa-3-consulta.md).
