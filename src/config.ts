// Carrega a configuração do app: arquivos em config/ + variáveis do .env.
// Se algum arquivo ou variável faltar, usa os valores padrão — o app não quebra.
import 'dotenv/config';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import type { ConfigApp, Oferta } from './types.js';

// Raiz do projeto (um nível acima de src/).
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const PASTA_CONFIG = join(RAIZ, 'config');

function lerJson<T>(caminho: string, padrao: T): T {
  try {
    if (!existsSync(caminho)) return padrao;
    return JSON.parse(readFileSync(caminho, 'utf-8')) as T;
  } catch {
    return padrao;
  }
}

function numeroEnv(nome: string, padrao: number): number {
  const valor = Number(process.env[nome]);
  return Number.isFinite(valor) && valor > 0 ? valor : padrao;
}

/** Ofertas do config/offer.json, normalizadas para o tipo Oferta. */
export function carregarOfertas(): Oferta[] {
  const bruto = lerJson<{ ofertas?: Array<Record<string, unknown>> }>(
    join(PASTA_CONFIG, 'offer.json'),
    { ofertas: [] },
  );
  const lista = Array.isArray(bruto.ofertas) ? bruto.ofertas : [];
  return lista.map((o) => ({
    produto: String(o.produto ?? ''),
    descricao: String(o.descricao ?? ''),
    precoMin: typeof o.precoMin === 'number' ? o.precoMin : null,
    precoMax: typeof o.precoMax === 'number' ? o.precoMax : null,
    moeda: String(o.moeda ?? 'BRL'),
    precoPendente: o.precoPendente !== false,
    pagamento: typeof o.pagamento === 'string' ? o.pagamento : undefined,
    observacao: typeof o.observacao === 'string' ? o.observacao : undefined,
  }));
}

/** Nichos-alvo do config/niches.json. */
export function carregarNichos(): string[] {
  const bruto = lerJson<{ nichos?: string[] }>(join(PASTA_CONFIG, 'niches.json'), {});
  return Array.isArray(bruto.nichos) ? bruto.nichos : [];
}

/** Textos-base das mensagens do config/messages.json. */
export function carregarMensagens(): Record<string, string> {
  return lerJson<Record<string, string>>(join(PASTA_CONFIG, 'messages.json'), {});
}

/** Configuração completa do app, com padrões quando .env ou config faltar. */
export function carregarConfig(): ConfigApp {
  const nichos = lerJson<{ cidade?: string; nichos?: string[] }>(
    join(PASTA_CONFIG, 'niches.json'),
    {},
  );

  return {
    cidade: process.env.CIDADE_PADRAO ?? nichos.cidade ?? 'Brasília/DF',
    nichos: Array.isArray(nichos.nichos) ? nichos.nichos : [],
    ofertas: carregarOfertas(),
    limiteDiarioEnvios: numeroEnv('LIMITE_DIARIO_ENVIOS', 15),
    pausaMinSeg: numeroEnv('PAUSA_MIN_SEG', 60),
    pausaMaxSeg: numeroEnv('PAUSA_MAX_SEG', 180),
    horarioInicio: process.env.HORARIO_INICIO ?? '09:00',
    horarioFim: process.env.HORARIO_FIM ?? '18:00',
    diasSemana: [1, 2, 3, 4, 5],
  };
}
