# Mapa UNESP

Mapa web para consulta e levantamento de campo em Bauru (SP), usado por uma disciplina de Arquitetura da UNESP.

MVP publicado em [mapa-unesp-gray.vercel.app](https://mapa-unesp-gray.vercel.app/), conectado ao Supabase. Cadastro com foto, revisão, consulta pública e recuperação de backup foram validados, incluindo envios em celular físico. A [etapa 7](docs/etapa-7-publicacao.md) registra evidências, cotas e o aceite de usabilidade da disciplina ainda previsto para a demonstração.

| Diretório | Responsabilidade |
| --- | --- |
| [`src/`](src/README.md) | Interface React e comportamento da aplicação. |
| [`dados/`](dados/README.md) | Cartografia e dados de referência para busca. |
| [`tests/`](tests/README.md) | Fluxos automatizados no navegador. |
| [`public/`](public/README.md) | Arquivos estáticos distribuídos com o site. |
| [`docs/`](docs/README.md) | Planejamento, design e critérios de validação. |
| [`supabase/`](supabase/README.md) | Banco de dados, permissões, fotos e testes da API local. |

## Rodar localmente

Use Node.js 22.13 ou superior na linha 22, ou Node.js 24 ou superior.

```text
npm ci
npm run dev
```

Abra o endereço informado pelo Vite. Os testes de qualidade podem ser executados com os comandos abaixo.

```text
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

Para o cadastro de campo, configure o Supabase local conforme o [resumo do setor](supabase/README.md). Com os serviços iniciados, `npm run test:cadastro` verifica os envios pelo navegador.

A revisão fica no botão **Revisão**, com uma conta autorizada pela equipe. `npm run test:revisao` confere aprovação, rejeição e consulta pública usando dados sintéticos locais.

O botão **Ajuda** abre os [guias de uso](docs/guias-uso.md), com passos para conhecer o mapa, cadastrar um ponto e revisar registros.
