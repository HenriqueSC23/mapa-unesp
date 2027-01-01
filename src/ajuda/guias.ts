import type { ContextoGuia, Percurso, VistaGuia } from './tipos'

export type Passo = { titulo: string; texto: string; alvo?: string; vista?: VistaGuia }
export const nomes: Record<Percurso, string> = {
  consulta: 'Conhecer o mapa', cadastro: 'Cadastrar um ponto', revisao: 'Revisar registros',
}

export function passosDoGuia(percurso: Percurso, contexto: ContextoGuia): Passo[] {
  if (percurso === 'consulta') return [
    { titulo: 'Busque um lugar em Bauru', alvo: '.search-form', vista: 'mapa', texto: 'Digite uma rua, bairro ou conjunto habitacional e escolha um resultado. Você pode consultar e cadastrar pontos em toda Bauru, inclusive fora da prancha.' },
    { titulo: 'Entenda o recorte', alvo: '.recorte-button', vista: 'mapa', texto: 'Este botão enquadra a prancha da disciplina. Ela é uma camada de referência: áreas fora do recorte também fazem parte do mapa, mas podem não ter levantamento.' },
    { titulo: 'Escolha as camadas', alvo: '.layer-list', vista: 'camadas', texto: 'Ative ou oculte categorias pelos controles de visibilidade. Os pontos de campo aprovados aparecem na categoria correspondente.' },
    { titulo: 'Filtre os conjuntos habitacionais', alvo: '.housing-filters', vista: 'camadas', texto: 'Combine década de implantação e programa para filtrar Habitação. Se um conjunto não aparecer, confira os filtros e a visibilidade da camada.' },
    { titulo: 'Consulte os símbolos', alvo: '.legend-list', vista: 'legenda', texto: 'A legenda explica cores, pontos, áreas e linhas. Ela também identifica os limites da prancha e os contornos aproximados.' },
    { titulo: 'Abra a ficha de um local', texto: 'Depois de concluir o guia, selecione um resultado da busca ou um elemento no mapa. A ficha mostra os dados disponíveis, a origem e a cobertura do levantamento. No celular, use “Expandir detalhes” para ler a ficha inteira.' },
    { titulo: 'Volte à ajuda quando precisar', alvo: '#abrir-ajuda', texto: 'Aqui você pode repetir este percurso ou abrir os guias de cadastro e revisão. Para contribuir, use “Adicionar ponto”. A consulta ao mapa não exige login.' },
  ]
  if (percurso === 'cadastro') {
    if (contexto.cadastro === 'sucesso') return [
      { titulo: 'Seu registro foi enviado', alvo: '.registration-message', texto: 'Guarde o protocolo exibido nesta tela. O registro fica pendente até a equipe revisora aprová-lo; ele ainda não aparece na consulta pública.' },
      { titulo: 'Depois da revisão', texto: 'Após a aprovação, o ponto aparece na categoria correspondente. A autoria permanece restrita à revisão e a foto só será pública se a equipe autorizar. Use “Voltar ao mapa” para continuar.' },
    ]
    return [
      ...(contexto.cadastro === 'dados' ? [] : [
        { titulo: 'Marque o local', alvo: '.registration-position', vista: 'cadastro' as const, texto: 'O cadastro começa pela localização. Depois do guia, use a busca, toque no mapa ou arraste o pino. “Usar minha localização” é opcional; sem permissão de GPS, você pode posicionar manualmente.' },
        { titulo: 'Ajuste o pino', alvo: '.registration-pin', vista: 'cadastro' as const, texto: 'Coloque a ponta do pino no local observado. Pelo teclado, foque o pino e use as setas. Confira as coordenadas e use “Confirmar local” para continuar. O guia vai mostrar o formulário sem enviar nada.' },
      ]),
      { titulo: 'Descreva o que encontrou', alvo: '#cadastro-titulo', vista: 'cadastro-dados', texto: 'Dê um título curto e reconhecível ao local. Preencha os campos marcados com asterisco. O formulário aberto pelo guia fica disponível para você preencher ao concluir.' },
      { titulo: 'Escolha a categoria', alvo: '#cadastro-categoria', vista: 'cadastro-dados', texto: 'Selecione a categoria que melhor representa o ponto. Quando disponível, informe também a subcategoria. A categoria determina a camada em que o ponto aprovado será exibido.' },
      { titulo: 'Registre a observação e a origem', alvo: '#cadastro-observacao', vista: 'cadastro-dados', texto: 'Descreva o que foi observado em campo e confira a origem da informação. Para corrigir a posição sem perder os campos preenchidos, use “Ajustar” no início do formulário.' },
      { titulo: 'Identificação protegida', alvo: '#cadastro-nome_autor', vista: 'cadastro-dados', texto: 'Informe quem está registrando. Essa identificação é restrita à equipe revisora e não aparece na ficha pública do mapa.' },
      { titulo: 'Inclua uma foto, se desejar', alvo: '.registration-photo', vista: 'cadastro-dados', texto: 'Você pode escolher uma imagem ou tirar uma foto no celular. A foto fica privada durante a revisão. A equipe decide separadamente se ela poderá ser publicada junto ao ponto.' },
      { titulo: 'Envie para revisão', alvo: '.registration-submit', vista: 'cadastro-dados', texto: 'Depois de concluir o guia, confira os dados, complete a verificação de segurança quando solicitada e use “Enviar para revisão”. Aguarde a confirmação e guarde o protocolo. Este guia não realiza o envio.' },
    ]
  }
  if (document.querySelector('.review-detail')) return [
    { titulo: 'Confira o registro', alvo: '.review-info', vista: 'revisao', texto: 'Leia a observação, a origem e a identificação restrita de quem enviou. Confira também o pino no mapa. A autoria não será exibida na consulta pública.' },
    ...(document.querySelector('.record-photo') ? [{ titulo: 'Examine a foto', alvo: '.record-photo', vista: 'revisao' as const, texto: 'Abra a imagem para conferir o local. O acesso durante a revisão é restrito à equipe. Ver a foto aqui não autoriza sua publicação.' }] : []),
    ...(document.querySelector('.photo-permission') ? [{ titulo: 'Decida sobre a publicação da foto', alvo: '.photo-permission', vista: 'revisao' as const, texto: 'Marque esta opção somente se a foto puder ser exibida publicamente. Você pode aprovar o ponto mantendo a foto privada. O guia mantém sua escolha atual.' }] : []),
    { titulo: 'Aprove ou rejeite com atenção', alvo: document.querySelector('.review-decision') ? '.review-decision' : '.review-status', vista: 'revisao', texto: 'Em um registro pendente, escolha “Aprovar” ou “Rejeitar” e confira a confirmação antes de concluir. O guia não escolhe nem confirma decisões. Registros já revisados mostram a situação atual.' },
    { titulo: 'Confira o resultado no mapa', texto: 'Depois de concluir a aprovação, abra o mapa e busque pelo título do registro. Confira a categoria, a localização e a foto, se autorizada. Registros pendentes ou rejeitados não aparecem na consulta pública.' },
  ]
  if (document.querySelector('.review-queue')) return [
    { titulo: 'Organize a fila', alvo: '.review-tabs', vista: 'revisao', texto: 'A equipe revisora pode alternar entre Pendentes, Aprovados e Rejeitados. Novos envios aguardam na aba Pendentes.' },
    { titulo: 'Encontre um registro', alvo: '.review-search', vista: 'revisao', texto: 'Busque um registro na fila ou use “Atualizar fila” para consultar novos envios. A lista e os dados de autoria são restritos à equipe.' },
    { titulo: 'Abra um item para conferir', alvo: document.querySelector('.review-list') ? '.review-list' : '.review-empty', vista: 'revisao', texto: 'Depois do guia, abra um registro da lista. Se a fila estiver vazia, ainda não há itens nesta situação. Com um registro aberto, volte à Ajuda e escolha este guia para conhecer os controles de revisão.' },
    { titulo: 'Publicação exige uma decisão', texto: 'No detalhe, confira os dados, a localização e a foto. A autorização da foto é separada da aprovação do ponto. A decisão pede confirmação e somente pontos aprovados aparecem no mapa público.' },
  ]
  return [
    { titulo: 'Acesso da equipe revisora', alvo: '#conteudo-consulta', vista: 'revisao', texto: 'A revisão exige uma conta autorizada pela equipe da disciplina. Entre com o e-mail e a senha definidos na ativação do convite. Receber este guia não concede acesso aos registros.' },
    { titulo: 'Primeiro acesso', texto: 'Se você recebeu um convite, abra o link do e-mail e defina sua senha. Se o link venceu ou sua conta não tem acesso, peça à equipe responsável para verificar a autorização. Não compartilhe sua senha.' },
    { titulo: 'Conferência e aprovação', texto: 'Após entrar, abra um item em Pendentes e confira os dados, a localização e a foto. A publicação da foto é opcional e separada da aprovação do ponto. Toda decisão pede confirmação.' },
    { titulo: 'Continue depois de entrar', texto: 'Conclua o guia para entrar na revisão. Depois, reabra Ajuda → Revisar registros para acompanhar a fila e os controles do registro aberto. Nenhum dado é enviado por este passo a passo.' },
  ]
}
