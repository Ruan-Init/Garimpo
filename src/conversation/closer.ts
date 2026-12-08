// Closer do Garimpo: detecta quando o lead quer fechar negócio
// (hora de passar para o Ruan) e quando ele desistiu (hora de parar
// de insistir). Regras simples por padrões de texto — errar para o
// lado conservador: só é "fechamento" quando o sinal é claro.

// Sinais claros de intenção de fechar: pedir orçamento fechado, reunião,
// contrato, pagamento ou dizer que quer fechar / que pode começar.
const PADROES_FECHAMENTO: RegExp[] = [
  /quero fechar/i,
  /vamos fechar/i,
  /bora fechar/i,
  /\bfechado\b/i,
  /\bfechamos\b/i,
  /pode começar/i,
  /pode iniciar/i,
  /me manda o contrato/i,
  /manda o contrato/i,
  /qual o valor pra fechar/i,
  /valor pra fechar/i,
  /orçamento fechado/i,
  /fechar (o )?contrato/i,
  /assinar (o )?contrato/i,
  /como (eu )?pago/i,
  /manda (o )?pix/i,
  /qual (é|e) (o )?pix/i,
  /quero contratar/i,
  /vamos adiante/i,
  /pode fazer (o site|a landing|a loja)?/i,
  /(marcar|agendar) (uma )?(reunião|call|ligação|videochamada)/i,
  /quando (a gente|você|voce) (pode )?começa/i,
];

// Sinais de desistência: o lead pede para parar de mandar mensagem.
const PADROES_DESISTENCIA: RegExp[] = [
  /não tenho interesse/i,
  /sem interesse/i,
  /não quero/i,
  /nao quero/i,
  /não me (mande|envie|chame|procure)/i,
  /para de mandar/i,
  /pare de mandar/i,
  /para de enviar/i,
  /pare de enviar/i,
  /me remove/i,
  /me tira (daí|dai|dessa lista)/i,
  /remov(a|er|e meu)/i,
  /não enche/i,
  /sai fora/i,
  /não me perturbe/i,
];

/**
 * Retorna true só quando há sinal claro de intenção de fechamento.
 * Curiosidade ("qual o preço?", "me fala mais") NÃO conta como fechar.
 */
export function detectarIntencaoFechamento(texto: string): boolean {
  return PADROES_FECHAMENTO.some((padrao) => padrao.test(texto));
}

/** Retorna true quando o lead sinaliza que não quer mais ser contatado. */
export function sinaisDeDesistencia(texto: string): boolean {
  return PADROES_DESISTENCIA.some((padrao) => padrao.test(texto));
}
