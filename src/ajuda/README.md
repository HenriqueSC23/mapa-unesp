# Guias de uso

`Ajuda.tsx` abre o catálogo e coordena os popups com Driver.js (MIT), carregado sob demanda pelo `App.tsx`. `guias.ts` contém textos próprios em português e alvos das telas reais. `tipos.ts` define o contrato de navegação e a preferência local do convite inicial. `ajuda.css` aplica a identidade ARQ HAB.

Há percursos para consulta, cadastro e revisão. O de cadastro acompanha a etapa atual e conserva o mesmo formulário montado, inclusive campos e foto. O de revisão reconhece login, fila e registro aberto. Navegar nos guias não envia formulários nem confirma decisões. Escape fecha somente o guia e o foco retorna a Ajuda.

O convite usa apenas uma preferência no navegador, sem telemetria. A ajuda continua funcionando se o armazenamento local estiver indisponível. A biblioteca não exige serviço externo nem acrescenta dependências transitivas.

`tests/ajuda.spec.ts` cobre os três perfis de navegador. `tests/revisao.spec.ts` também verifica a ajuda com uma conta revisora e um registro sintético no Supabase local. Decisões, evidências e limitações estão em [Guias de uso](../../docs/guias-uso.md).
