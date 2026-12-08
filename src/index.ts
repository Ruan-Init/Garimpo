#!/usr/bin/env node
/**
 * Garimpo — CLI principal.
 *
 * Agente de IA que prospecta clientes para o Ruan (dev Front-End) vender
 * sites e landing pages. Fluxo: garimpar → enviar → escutar → handoff.
 *
 * Comandos:
 *   garimpar [--nicho X] [--nicho Y] [--cidade C] [--limite N]
 *   enviar [--limite N]
 *   escutar
 *   status
 *   ajuda
 *
 * Sem argumentos, mostra a ajuda.
 *
 * Configuração de operação (nichos, cidade, limite diário, pausas e
 * horário) vem de ./config.js — veja o README.md.
 */

import { carregarConfig } from './config.js';
import {
  carregarConversas,
  carregarLeads,
  listarHandoffs,
  salvarConversas,
  salvarLeads,
} from './store.js';
import { garimpar } from './prospecting/index.js';
import { primeiraAbordagem } from './outreach/templates.js';
import {
  dentroDoHorario,
  podeEnviarHoje,
  proximaPausaMs,
  selecionarProximos,
} from './outreach/queue.js';
import {
  conectarWhatsApp,
  enviarMensagemWhatsApp,
  escutarMensagens,
  normalizarNumero,
} from './outreach/sender.js';
import { gerarResposta, resumirConversa } from './conversation/engine.js';
import { sinaisDeDesistencia } from './conversation/closer.js';
import {
  detectarIntencaoFechamento,
  devePararDeResponder,
  registrarHandoffConversa,
} from './handoff/index.js';
import { notificarRuan } from './handoff/notify.js';
import type {
  ConfigApp,
  Conversa,
  Lead,
  MensagemConversa,
  Remetente,
} from './types.js';

const NOME_REMETENTE = 'Ruan';

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function numeroDoLead(lead: Lead): string {
  return lead.whatsapp ?? lead.telefone ?? '';
}

/**
 * Compara dois números de WhatsApp depois de normalizar (DDI + DDD +
 * número). Assim "(61) 99999-8888" casa com "5561999998888".
 */
function mesmoNumero(a: string, b: string): boolean {
  const na = normalizarNumero(a);
  const nb = normalizarNumero(b);
  return na !== '' && na === nb;
}

/** Parse simples de argumentos: --chave valor (valor pode se repetir). */
function parseArgs(argv: string[]): {
  comando: string;
  opcoes: Record<string, string[]>;
} {
  const [comando = 'ajuda', ...resto] = argv;
  const opcoes: Record<string, string[]> = {};

  for (let i = 0; i < resto.length; i++) {
    const arg = resto[i];
    if (!arg.startsWith('--')) continue;
    const chave = arg.slice(2);
    const proximo = resto[i + 1];
    const valor =
      proximo !== undefined && !proximo.startsWith('--') ? resto[++i] : 'true';
    (opcoes[chave] ??= []).push(valor);
  }

  return { comando, opcoes };
}

function numeroOpcao(
  opcoes: Record<string, string[]>,
  chave: string,
): number | undefined {
  const raw = opcoes[chave]?.[0];
  if (raw === undefined) return undefined;
  const n = parseInt(raw, 10);
  return Number.isNaN(n) ? undefined : n;
}

/** Busca a conversa de um lead ou cria uma nova (uma conversa por lead). */
function buscarOuCriarConversa(
  conversas: Conversa[],
  lead: Lead,
): Conversa {
  const existente = conversas.find((c) => c.leadId === lead.id);
  if (existente) return existente;

  const nova: Conversa = {
    leadId: lead.id,
    mensagens: [],
    estado: 'aguardando_resposta',
    resumo: '',
  };
  conversas.push(nova);
  return nova;
}

function registrarMensagem(
  conversa: Conversa,
  de: Remetente,
  texto: string,
): void {
  const mensagem: MensagemConversa = {
    de,
    texto,
    quando: new Date().toISOString(),
  };
  conversa.mensagens.push(mensagem);
}

/** Marca o lead com um novo status, atualizando a data de modificação. */
function marcarLead(lead: Lead, status: Lead['status']): void {
  lead.status = status;
  lead.atualizadoEm = new Date().toISOString();
}

// ---------------------------------------------------------------------------
// Comandos
// ---------------------------------------------------------------------------

function mostrarAjuda(): void {
  console.log(`
Garimpo — prospecção de clientes para sites e landing pages

Uso: npm start -- <comando> [opções]

Comandos:
  garimpar [--nicho X] [--cidade C] [--limite N]
      Busca empresas do nicho na cidade e salva como leads.
      Sem --nicho, usa os nichos da configuração. Sem --limite, 10 por nicho.
      Precisa da GOOGLE_PLACES_API_KEY no .env.
      Ex.: npm start -- garimpar --nicho "salão de beleza" --nicho "clínica odontológica" --limite 15

  enviar [--limite N]
      Conecta o WhatsApp e envia a primeira abordagem para os próximos
      leads, respeitando o limite diário, as pausas e o horário de envio.
      Ex.: npm start -- enviar --limite 20

  escutar
      Conecta o WhatsApp e fica ouvindo as respostas. Responde com a IA,
      registra handoff quando o lead quer fechar e marca como descartado
      quando ele desiste. Para encerrar: Ctrl+C.

  status
      Mostra quantos leads há por status, os handoffs pendentes e os
      próximos leads da fila de envio.

  ajuda
      Mostra esta ajuda.
`);
}

/**
 * garimpar: busca empresas e salva os leads novos.
 * O módulo de prospecting já deduplica e salva sozinho — aqui só
 * chamamos e relatamos o resultado.
 */
async function cmdGarimpar(
  opcoes: Record<string, string[]>,
  config: ConfigApp,
): Promise<void> {
  const nichos =
    opcoes.nicho && opcoes.nicho.length > 0 ? opcoes.nicho : config.nichos;
  const cidade = opcoes.cidade?.[0] ?? config.cidade;
  const limite = numeroOpcao(opcoes, 'limite') ?? 10;

  if (nichos.length === 0) {
    console.error(
      'Nenhum nicho informado. Passe --nicho "nome do nicho" (pode repetir) ' +
        'ou confirme os nichos-alvo na configuração (config/niches.json).',
    );
    process.exitCode = 1;
    return;
  }

  console.log(
    `Garimpando ${nichos.length} nicho(s) em ${cidade} (até ${limite} por nicho)...`,
  );
  const novos = await garimpar(nichos, cidade, limite);
  const total = carregarLeads().length;

  console.log(
    `${novos.length} lead(s) novo(s) salvo(s). Total na base: ${total}.`,
  );
}

/** enviar: primeira abordagem para os próximos leads, com freios. */
async function cmdEnviar(
  opcoes: Record<string, string[]>,
  config: ConfigApp,
): Promise<void> {
  const limite =
    numeroOpcao(opcoes, 'limite') ?? config.limiteDiarioEnvios;

  if (!dentroDoHorario(config)) {
    console.error(
      `Fora do horário de envio (${config.horarioInicio}–${config.horarioFim}, ` +
        'segunda a sexta). O Garimpo só envia mensagens no horário permitido, ' +
        'para não incomodar os leads de madrugada.',
    );
    process.exitCode = 1;
    return;
  }

  const leads = carregarLeads();
  if (leads.length === 0) {
    console.error(
      'Nenhum lead na base. Rode primeiro: npm start -- garimpar --nicho "seu nicho"',
    );
    process.exitCode = 1;
    return;
  }

  if (!podeEnviarHoje(leads, limite)) {
    console.log(
      `Limite diário de ${limite} envio(s) já atingido hoje. Tente novamente amanhã.`,
    );
    return;
  }

  const proximos = selecionarProximos(leads, limite);
  if (proximos.length === 0) {
    console.log('Nenhum lead novo na fila para enviar hoje.');
    return;
  }

  let sock: unknown;
  try {
    sock = await conectarWhatsApp();
  } catch (erro) {
    console.error(
      'Não consegui conectar o WhatsApp. Na primeira execução, escaneie o QR Code ' +
        'com o WhatsApp do Ruan; se o erro persistir, apague a pasta da sessão ' +
        '(WHATSAPP_SESSION_DIR, padrão ./auth_info) e tente de novo.',
    );
    console.error(erro instanceof Error ? erro.message : erro);
    process.exitCode = 1;
    return;
  }

  const conversas = carregarConversas();
  let enviados = 0;

  for (const lead of proximos) {
    const numero = numeroDoLead(lead);
    if (!numero) {
      console.warn(`Pulando ${lead.nome}: sem número de WhatsApp.`);
      continue;
    }

    try {
      const texto = primeiraAbordagem(lead, NOME_REMETENTE);
      await enviarMensagemWhatsApp(sock, numero, texto);

      // 'contatado' + atualizadoEm de hoje: é assim que o limite
      // diário (podeEnviarHoje) conta os envios do dia.
      marcarLead(lead, 'contatado');
      const conversa = buscarOuCriarConversa(conversas, lead);
      registrarMensagem(conversa, 'agente', texto);
      salvarLeads(leads);
      salvarConversas(conversas);
      enviados++;
      console.log(`Enviado para ${lead.nome} (${numero}).`);

      if (enviados < proximos.length) {
        const pausa = proximaPausaMs(config.pausaMinSeg, config.pausaMaxSeg);
        console.log(
          `Pausa de ${Math.round(pausa / 1000)}s antes do próximo...`,
        );
        await sleep(pausa);
      }
    } catch (erro) {
      console.error(
        `Falha ao enviar para ${lead.nome}:`,
        erro instanceof Error ? erro.message : erro,
      );
    }
  }

  console.log(
    `Envio finalizado: ${enviados} de ${proximos.length} mensagem(ns) enviada(s).`,
  );
}

/** escutar: ouve respostas e conduz a conversa até o handoff. */
async function cmdEscutar(): Promise<void> {
  if (!process.env.AI_API_KEY) {
    console.error(
      'Falta a AI_API_KEY no .env. Sem a chave da API de IA o agente não ' +
        'consegue responder os leads. Veja o README.md para configurar.',
    );
    process.exitCode = 1;
    return;
  }

  let sock: unknown;
  try {
    sock = await conectarWhatsApp();
  } catch (erro) {
    console.error(
      'Não consegui conectar o WhatsApp. Na primeira execução, escaneie o QR Code ' +
        'com o WhatsApp do Ruan; se o erro persistir, apague a pasta da sessão ' +
        '(WHATSAPP_SESSION_DIR, padrão ./auth_info) e tente de novo.',
    );
    console.error(erro instanceof Error ? erro.message : erro);
    process.exitCode = 1;
    return;
  }

  console.log('Ouvindo respostas no WhatsApp... (Ctrl+C para parar)');

  escutarMensagens(sock, async (numero: string, texto: string) => {
    try {
      const leads = carregarLeads();
      const lead = leads.find((l) => mesmoNumero(numeroDoLead(l), numero));
      if (!lead) {
        console.log(`Mensagem de número desconhecido (${numero}), ignorando.`);
        return;
      }

      const conversas = carregarConversas();
      const conversa = buscarOuCriarConversa(conversas, lead);

      if (devePararDeResponder(conversa)) {
        console.log(
          `Ignorando mensagem de ${lead.nome}: conversa em handoff/encerrada — é o Ruan quem responde agora.`,
        );
        return;
      }

      registrarMensagem(conversa, 'lead', texto);
      conversa.estado = 'conversando';
      marcarLead(lead, 'respondendo');

      // 1) Quer fechar? Para tudo e chama o Ruan — sem responder o lead.
      if (detectarIntencaoFechamento(texto)) {
        const handoff = registrarHandoffConversa(lead, conversa);
        marcarLead(lead, 'handoff');
        salvarLeads(leads);
        await notificarRuan(handoff);
        console.log(
          `Handoff registrado: ${lead.nome} quer fechar. O Ruan assume daqui.`,
        );
        return;
      }

      // 2) Desistiu? Marca como descartado e para, sem responder.
      if (sinaisDeDesistencia(texto)) {
        conversa.estado = 'encerrada';
        marcarLead(lead, 'descartado');
        salvarLeads(leads);
        salvarConversas(conversas);
        console.log(`${lead.nome} desistiu — marcado como descartado.`);
        return;
      }

      // 3) Conversa normal: a IA responde e a resposta é enviada.
      const resposta = await gerarResposta(conversa.mensagens, texto);
      await enviarMensagemWhatsApp(sock, numero, resposta);
      registrarMensagem(conversa, 'agente', resposta);

      // Atualiza o resumo de tempos em tempos (a cada 5 mensagens).
      if (conversa.mensagens.length % 5 === 0 || !conversa.resumo) {
        try {
          conversa.resumo = await resumirConversa(conversa.mensagens);
        } catch (erro) {
          console.warn(
            'Não consegui atualizar o resumo da conversa:',
            erro instanceof Error ? erro.message : erro,
          );
        }
      }

      salvarLeads(leads);
      salvarConversas(conversas);
      console.log(`Respondido ${lead.nome}.`);
    } catch (erro) {
      console.error(
        'Erro ao processar mensagem recebida:',
        erro instanceof Error ? erro.message : erro,
      );
    }
  });

  // Mantém o processo vivo até o usuário encerrar com Ctrl+C.
  process.on('SIGINT', () => {
    console.log('\nEncerrando a escuta. Até mais!');
    process.exit(0);
  });
}

/**
 * status: panorama da base de leads, handoffs e fila.
 * O Handoff não tem campo de status — todo handoff registrado está
 * aguardando o Ruan até ele resolver fora do app.
 */
function cmdStatus(): void {
  const leads = carregarLeads();
  const handoffs = listarHandoffs();

  const porStatus = new Map<string, number>();
  for (const lead of leads) {
    porStatus.set(lead.status, (porStatus.get(lead.status) ?? 0) + 1);
  }

  console.log(`\nLeads: ${leads.length} no total`);
  if (porStatus.size === 0) {
    console.log(
      '  (nenhum lead ainda — rode: npm start -- garimpar --nicho "seu nicho")',
    );
  } else {
    for (const [status, quantidade] of [...porStatus.entries()].sort()) {
      console.log(`  ${status}: ${quantidade}`);
    }
  }

  console.log(`\nHandoffs aguardando o Ruan: ${handoffs.length}`);
  for (const h of handoffs) {
    console.log(`  - ${h.nomeEmpresa} (${h.contato})`);
  }

  const proximos = selecionarProximos(leads, 5);
  console.log('\nPróximos da fila de envio:');
  if (proximos.length === 0) {
    console.log('  (fila vazia)');
  } else {
    for (const lead of proximos) {
      console.log(`  - ${lead.nome} (${numeroDoLead(lead) || 'sem número'})`);
    }
  }
  console.log('');
}

// ---------------------------------------------------------------------------
// Entrada
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const { comando, opcoes } = parseArgs(process.argv.slice(2));

  try {
    const config = carregarConfig();

    switch (comando) {
      case 'garimpar':
        await cmdGarimpar(opcoes, config);
        break;
      case 'enviar':
        await cmdEnviar(opcoes, config);
        break;
      case 'escutar':
        await cmdEscutar();
        break;
      case 'status':
        cmdStatus();
        break;
      case 'ajuda':
      case 'help':
      case '--help':
      case '-h':
        mostrarAjuda();
        break;
      default:
        console.error(`Comando desconhecido: "${comando}".`);
        mostrarAjuda();
        process.exitCode = 1;
    }
  } catch (erro) {
    console.error(
      'O Garimpo parou com um erro:',
      erro instanceof Error ? erro.message : erro,
    );
    process.exitCode = 1;
  }
}

void main();
