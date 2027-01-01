# Aplicação React

`main.tsx` monta `App.tsx` no navegador. `styles.css` define a tipografia, as cores da ARQ HAB e os controles de consulta descritos na [referência de design](../docs/design-mvp.md). O build passa pelo TypeScript e pelo Vite. Para instalação e testes, veja o [resumo da raiz](../README.md).

O [cadastro](cadastro/README.md) é carregado ao abrir **Adicionar ponto** e usa as mesmas superfícies e controles da consulta.

A [ajuda](ajuda/README.md) oferece percursos guiados para consulta, cadastro e revisão. O catálogo e Driver.js carregam somente ao abrir **Ajuda**. Os guias acompanham as telas reais sem enviar formulários ou tomar decisões.

A [revisão](revisao/README.md) usa sessão própria e o mesmo painel. `configuracao.ts` resolve a configuração pública do serviço. `supabase.ts` cria os clientes autenticados sob demanda. A leitura de pontos aprovados usa a projeção pública, sem carregar a sessão de revisão.

`VerificacaoHumana.tsx` carrega o widget Turnstile somente ao abrir um formulário, quando `VITE_TURNSTILE_SITE_KEY` estiver configurada. O segredo de validação fica no Supabase Auth. A consulta inicial dispensa o script do widget.

Se o widget ficar sem resposta por 20 segundos, o formulário mantém o envio bloqueado e oferece recarregar a verificação. Concluir o desafio posteriormente também recupera o formulário.

Durante o carregamento do painel, o fallback de `App.tsx` conserva o destino de `aria-controls` e anuncia o andamento às tecnologias assistivas.
