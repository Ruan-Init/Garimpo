// Persistência simples em JSON na pasta data/ (raiz do projeto).
// Leitura tolerante: arquivo inexistente ou corrompido vira lista vazia.
// Escrita atômica: grava num arquivo temporário e renomeia por cima.
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import type { Conversa, Handoff, Lead } from './types.js';

const PASTA_DADOS = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');

/** Caminho da pasta data/ (cria se não existir). */
export function caminhoDados(): string {
  mkdirSync(PASTA_DADOS, { recursive: true });
  return PASTA_DADOS;
}

function caminhoArquivo(nome: string): string {
  caminhoDados();
  return join(PASTA_DADOS, nome);
}

function lerLista<T>(nome: string): T[] {
  try {
    const caminho = caminhoArquivo(nome);
    if (!existsSync(caminho)) return [];
    const dados = JSON.parse(readFileSync(caminho, 'utf-8')) as unknown;
    return Array.isArray(dados) ? (dados as T[]) : [];
  } catch {
    return [];
  }
}

function salvarLista<T>(nome: string, itens: T[]): void {
  const caminho = caminhoArquivo(nome);
  const temporario = `${caminho}.tmp`;
  writeFileSync(temporario, JSON.stringify(itens, null, 2), 'utf-8');
  renameSync(temporario, caminho);
}

export function carregarLeads(): Lead[] {
  return lerLista<Lead>('leads.json');
}

export function salvarLeads(leads: Lead[]): void {
  salvarLista('leads.json', leads);
}

export function carregarConversas(): Conversa[] {
  return lerLista<Conversa>('conversas.json');
}

export function salvarConversas(conversas: Conversa[]): void {
  salvarLista('conversas.json', conversas);
}

export function registrarHandoff(handoff: Handoff): void {
  const handoffs = listarHandoffs();
  handoffs.push(handoff);
  salvarLista('handoffs.json', handoffs);
}

export function listarHandoffs(): Handoff[] {
  return lerLista<Handoff>('handoffs.json');
}
