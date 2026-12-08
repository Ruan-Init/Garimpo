/**
 * Handoff — o ponto em que o agente para e o Ruan assume.
 *
 * Regra de ouro do Garimpo: quando o lead demonstra intenção de fechar,
 * o agente NÃO negocia preço, prazo ou pagamento sozinho. Ele registra o
 * handoff, avisa o Ruan e para de responder aquele lead.
 *
 * Sobre a detecção de fechamento: a lógica canônica vive em
 * ./conversation/closer.js (detectarIntencaoFechamento) e é reexportada
 * daqui, para não existir duplicada em dois lugares. Quem quiser saber
 * se o lead quer fechar importa destaqui ou do closer — dá no mesmo.
 */

import {
  carregarConversas,
  registrarHandoff,
  salvarConversas,
} from '../store.js';
import { detectarIntencaoFechamento } from '../conversation/closer.js';
import type { Conversa, Handoff, Lead, MensagemConversa } from '../types.js';

export { detectarIntencaoFechamento };

/**
 * Monta o resumo da conversa a partir das últimas mensagens, quando a
 * conversa ainda não tem um resumo gerado pela IA.
 */
function resumirUltimasMensagens(
  mensagens: MensagemConversa[],
  maxMensagens = 5,
  maxCaracteres = 500,
): string {
  if (mensagens.length === 0) return 'Sem mensagens registradas.';
  const ultimas = mensagens.slice(-maxMensagens);
  const texto = ultimas.map((m) => `${m.de}: ${m.texto}`).join(' | ');
  return texto.length > maxCaracteres
    ? texto.slice(0, maxCaracteres) + '…'
    : texto;
}

/** Marca a conversa como 'handoff' no store (e no objeto em memória). */
function marcarConversaComoHandoff(conversa: Conversa): void {
  conversa.estado = 'handoff';
  const conversas = carregarConversas();
  const idx = conversas.findIndex((c) => c.leadId === conversa.leadId);
  if (idx >= 0) {
    conversas[idx] = conversa;
  } else {
    conversas.push(conversa);
  }
  salvarConversas(conversas);
}

/**
 * Registra o handoff de uma conversa: monta o Handoff, salva via store,
 * marca a conversa com estado 'handoff' e devolve o Handoff criado.
 *
 * A partir daqui o agente não responde mais esse lead — quem assume é
 * o Ruan (ver `devePararDeResponder` e o comando `escutar`).
 */
export function registrarHandoffConversa(
  lead: Lead,
  conversa: Conversa,
): Handoff {
  const resumo = conversa.resumo?.trim()
    ? conversa.resumo
    : resumirUltimasMensagens(conversa.mensagens);

  const handoff: Handoff = {
    id: `handoff-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    leadId: lead.id,
    nomeEmpresa: lead.nome,
    contato: lead.whatsapp ?? lead.telefone ?? '',
    resumoConversa: resumo,
    oQueFalta:
      'Ruan assume a conversa para fechar: confirmar preço final, prazo e pagamento',
    criadoEm: new Date().toISOString(),
  };

  registrarHandoff(handoff);
  marcarConversaComoHandoff(conversa);
  return handoff;
}

/**
 * Diz se o agente deve parar de responder uma conversa.
 * True quando o estado é 'handoff' (Ruan assumiu) ou 'encerrada'
 * (lead desistiu ou conversa finalizada).
 */
export function devePararDeResponder(conversa: Conversa): boolean {
  return conversa.estado === 'handoff' || conversa.estado === 'encerrada';
}
