/**
 * Notificação de handoff para o Ruan.
 *
 * Quando um lead demonstra intenção de fechar, o Ruan precisa saber na
 * hora — é ele quem assume a conversa. A notificação tem três canais,
 * nesta ordem:
 *
 *   1. Console: sempre. Um bloco destacado, impossível de passar
 *      despercebido no terminal onde o app está rodando.
 *   2. Webhook: se NOTIFY_WEBHOOK_URL estiver configurada no .env, faz
 *      um POST com o JSON do handoff (ex.: para avisar no WhatsApp do
 *      Ruan via automação). Erro aqui nunca quebra o app — só loga.
 *   3. Arquivo: garante que o handoff está salvo em data/handoffs.json
 *      (via registrarHandoff), caso ainda não esteja lá.
 */

import { listarHandoffs, registrarHandoff } from '../store.js';
import type { Handoff } from '../types.js';

/** Imprime o bloco destacado do handoff no console. */
function imprimirBlocoHandoff(h: Handoff): void {
  const linha = '='.repeat(60);
  console.log(`\n${linha}`);
  console.log('🔔 HANDOFF — O RUAN PRECISA ASSUMIR ESSA CONVERSA');
  console.log(linha);
  console.log(`Empresa : ${h.nomeEmpresa}`);
  console.log(`Contato : ${h.contato}`);
  console.log(`Resumo  : ${h.resumoConversa}`);
  console.log(`Falta   : ${h.oQueFalta}`);
  console.log(`${linha}\n`);
}

/** Envia o handoff para o webhook, se configurado. Nunca lança erro. */
async function enviarWebhook(h: Handoff): Promise<void> {
  const url = process.env.NOTIFY_WEBHOOK_URL;
  if (!url) return;

  try {
    const resposta = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(h),
    });
    if (!resposta.ok) {
      console.warn(
        `[handoff] Webhook respondeu HTTP ${resposta.status} — o handoff continua salvo localmente em data/handoffs.json.`,
      );
    }
  } catch (erro) {
    console.warn(
      '[handoff] Não consegui avisar pelo webhook (o handoff continua salvo localmente):',
      erro instanceof Error ? erro.message : erro,
    );
  }
}

/** Salva o handoff no store, só se ele ainda não estiver lá. */
function salvarSeNovo(h: Handoff): void {
  const jaExiste = listarHandoffs().some((existente) => existente.id === h.id);
  if (!jaExiste) {
    registrarHandoff(h);
  }
}

/**
 * Notifica o Ruan sobre um handoff: bloco no console, webhook
 * (se configurado) e garantia de que está salvo em data/handoffs.json.
 */
export async function notificarRuan(handoff: Handoff): Promise<void> {
  imprimirBlocoHandoff(handoff);
  await enviarWebhook(handoff);
  salvarSeNovo(handoff);
}

/**
 * Texto curto em pt-BR, pronto para colar no WhatsApp do Ruan quando
 * um lead estiver pronto para fechar.
 */
export function formatarResumoHandoff(h: Handoff): string {
  return (
    `Lead quente para fechar: ${h.nomeEmpresa} (${h.contato}). ` +
    `Resumo: ${h.resumoConversa} ` +
    `${h.oQueFalta}.`
  );
}
