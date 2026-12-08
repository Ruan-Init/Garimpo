// Fila de envio do outreach: limite diário, pausas e horário de envio.
// A ideia é parecer humano e não tomar bloqueio: poucos envios por dia,
// com pausa entre eles e só dentro do horário comercial.

import type { ConfigApp, Lead } from '../types.js';

// Compara só ano/mês/dia, ignorando a hora.
function ehHoje(data: string | Date): boolean {
  const d = new Date(data);
  const hoje = new Date();
  return (
    d.getFullYear() === hoje.getFullYear() &&
    d.getMonth() === hoje.getMonth() &&
    d.getDate() === hoje.getDate()
  );
}

/**
 * Pode enviar hoje? Conta quantos leads já foram marcados como
 * 'contatado' com atualizadoEm de hoje e compara com o limite diário.
 */
export function podeEnviarHoje(leads: Lead[], limiteDiario: number): boolean {
  const enviadosHoje = leads.filter(
    (lead) => lead.status === 'contatado' && ehHoje(lead.atualizadoEm),
  ).length;
  return enviadosHoje < limiteDiario;
}

/** Pausa aleatória entre minSeg e maxSeg (em milissegundos). */
export function proximaPausaMs(minSeg: number, maxSeg: number): number {
  const min = Math.min(minSeg, maxSeg);
  const max = Math.max(minSeg, maxSeg);
  return Math.floor(Math.random() * (max - min + 1) * 1000) + min * 1000;
}

// "08:30" -> 510 minutos desde a meia-noite.
function minutosDoDia(horario: string): number {
  const [horas, minutos] = horario.split(':').map(Number);
  return horas * 60 + (minutos ?? 0);
}

/**
 * Estamos dentro do horário de envio? Verifica o dia da semana e o
 * horário (horarioInicio/horarioFim da config).
 * Se a config trouxer `diasSemana` (0 = domingo ... 6 = sábado), usa ela;
 * senão, assume segunda a sexta.
 */
export function dentroDoHorario(config: ConfigApp, agora: Date = new Date()): boolean {
  const dias = (config as ConfigApp & { diasSemana?: number[] }).diasSemana ?? [1, 2, 3, 4, 5];
  if (!dias.includes(agora.getDay())) return false;

  const agoraMin = agora.getHours() * 60 + agora.getMinutes();
  return (
    agoraMin >= minutosDoDia(config.horarioInicio) &&
    agoraMin < minutosDoDia(config.horarioFim)
  );
}

/**
 * Próximos leads a abordar: só os 'novo', ordenados por score
 * (maior primeiro), limitados à quantidade pedida.
 */
export function selecionarProximos(leads: Lead[], quantidade: number): Lead[] {
  return [...leads]
    .filter((lead) => lead.status === 'novo')
    .sort((a, b) => b.score - a.score)
    .slice(0, quantidade);
}
