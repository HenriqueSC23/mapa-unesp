# Etapa 5 — cadastro de pontos

O cadastro usa a identidade ARQ HAB e o painel responsivo da consulta. **Adicionar ponto** abre o posicionamento do pino. É possível usar a busca, tocar no mapa, arrastar o marcador ou ajustá-lo pelas setas do teclado. A localização do navegador é opcional. Depois de confirmar o local, o formulário recebe título, categoria, tipo, observação, origem, autoria restrita e uma foto opcional.

## Fotos e envio

São aceitos JPEG, PNG e WebP de até 20 MB. A imagem é decodificada no navegador, desenhada em Canvas e convertida para JPEG de até 500.000 bytes. A pessoa pode visualizar, trocar ou remover a foto antes de enviar. A câmera tem uma opção própria no celular.

A aplicação usa a sessão Supabase existente ou cria uma sessão anônima ao enviar. Cada cadastro mantém um UUID durante as tentativas. O cliente verifica o estado do registro, cria o rascunho, envia a foto e chama `enviar_registro`. A confirmação mostra **Registro enviado para revisão** e o protocolo. O ponto fica pendente para a etapa 6.

Se uma resposta se perder após a gravação, a nova tentativa recupera o mesmo registro. Se o upload já existir, o cliente compara os bytes recebidos antes de concluir. Os campos e a foto ficam preservados e bloqueados após iniciar o envio, para manter os dados da tentativa consistentes. A edição do formulário e o ajuste do pino são possíveis antes desse momento. Fechar durante o preenchimento pede confirmação. O preenchimento permanece em memória enquanto o cadastro estiver aberto. O navegador alerta ao sair da página.

## Ambiente e testes

Configuração pública em `.env.local`, conforme `.env.example`. A validação usa Supabase CLI 3.7.0, PostgreSQL 17, SDK 2.120.1, Node.js 24.11.1 e dados sintéticos. O Docker e os serviços do Supabase local precisam estar iniciados. Ao abrir a prévia pelo IP do computador, uma URL Supabase configurada como loopback usa o mesmo IP para alcançar a API local.

`npm run test:cadastro` gera uma build com as credenciais públicas locais e executa o fluxo em Chromium desktop, Android simulado e WebKit com perfil de iPhone. A suíte de consulta continua usando `npm run test:e2e`. A matriz do banco é executada com `npm run test:permissoes`.

Os cenários de cadastro verificam localização negada e encontrada, ajuste por setas e arraste, validação de campos, observação obrigatória, preservação ao ajustar a posição, desistência do fechamento, envio sem foto, decodificação e compressão, recusa de formato e tamanho inválidos, respostas perdidas no upload e no envio e confirmação de um único registro pendente pelo acesso da própria pessoa.

## Limites da validação

Os testes e as medições desta etapa usam o Supabase local. A hospedagem, o CAPTCHA, os revisores reais e a jornada em aparelhos reais no endereço publicado fazem parte da etapa 7. A revisão dos pontos e a exibição dos aprovados são a etapa 6.

## Evidências locais

O trabalho parte do commit `a180aeb`, publicado antes do cadastro. A versão de validação usa a entrada `index-CF3f-G1G.js`. Passaram verificação de tipos, lint, build, 8 testes unitários, 27 testes da consulta e 12 testes de cadastro no navegador. A matriz local de permissões passou nos 7 testes. A auditoria de dependências reportou zero vulnerabilidades.

A revisão visual cobriu 1440 × 900, 390 × 844 e 360 × 800, com verificações adicionais em 320 × 640 e 720 × 450. O axe conferiu os estados de localização e formulário preenchido em desktop e WebKit móvel, sem violações automatizadas de WCAG 2.0 e 2.1 A e AA. Foi corrigida uma disputa de foco ao abrir o painel para preservar a interação de quem já começou a operar um controle.

No perfil móvel do ciclo de validação, com 1,6 Mbps de download, 1 Mbps de upload, latência de 150 ms e CPU em 4×, três envios com uma foto JPEG sintética de 405.519 bytes confirmaram em 4,60 s, 4,53 s e 4,62 s. A mediana foi 4,60 s. Os três registros foram consultados no banco com estado pendente.

O Lighthouse 13.9.0 mediu o carregamento na build `index-Di0VGONW.js`, antes do ajuste final de foco. Os resultados ficaram dentro das metas.

| Rodada | LCP | Mapa-base completo | CLS | TBT |
| --- | --- | --- | --- | --- |
| 1 | 1,79 s | 2,68 s | 0,00012 | 0 ms |
| 2 | 1,82 s | 2,76 s | 0,00012 | 0 ms |
| 3 | 1,91 s | 2,87 s | 0,00012 | 0 ms |

Na build final, entrada, busca e CSS somam cerca de 184 KB em gzip. O painel acrescenta 24,49 KB. O módulo de cadastro e seu CSS acrescentam 63,34 KB quando a pessoa abre o cadastro. O SDK Supabase já fazia parte das dependências do projeto.
