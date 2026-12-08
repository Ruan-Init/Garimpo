// Motor de conversa do Garimpo: chama um LLM compatível com a API da
// OpenAI (endpoint, chave e modelo por variáveis de ambiente) para gerar
// as respostas do agente de vendas e resumir conversas.
//
// Variáveis de ambiente:
//   AI_API_URL  - base da API (ex.: https://api.openai.com/v1)
//   AI_API_KEY  - chave da API (obrigatória; sem ela, erro claro em pt-BR)
//   AI_MODEL    - modelo (padrão: gpt-4o-mini)

import type { MensagemConversa } from '../types.js';
import { SYSTEM_PROMPT } from './prompts.js';

type Papel = 'system' | 'user' | 'assistant';
interface MensagemLLM {
  role: Papel;
  content: string;
}

// Mapeia o histórico da conversa para o formato da API:
// mensagem do lead vira 'user', do agente vira 'assistant'.
function mapearHistorico(historico: MensagemConversa[]): MensagemLLM[] {
  return historico.map((msg) => ({
    role: msg.de === 'agente' ? 'assistant' : 'user',
    content: msg.texto,
  }));
}

// Chamada única ao endpoint /chat/completions.
async function chamarLLM(mensagens: MensagemLLM[], temperatura = 0.7): Promise<string> {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'AI_API_KEY não configurada. Defina a variável de ambiente AI_API_KEY com a chave da API para o agente responder.',
    );
  }

  const baseUrl = (process.env.AI_API_URL ?? 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL ?? 'gpt-4o-mini';

  const resposta = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: mensagens,
      temperature: temperatura,
      max_tokens: 300,
    }),
  });

  if (!resposta.ok) {
    const detalhe = await resposta.text().catch(() => '');
    throw new Error(
      `A API de IA respondeu com erro (HTTP ${resposta.status}). ${detalhe}`.trim(),
    );
  }

  const dados: any = await resposta.json();
  const texto: string | undefined = dados?.choices?.[0]?.message?.content;
  if (!texto) {
    throw new Error('A API de IA não retornou nenhum texto na resposta.');
  }
  return texto.trim();
}

/**
 * Gera a próxima resposta do agente para o lead, com base no histórico
 * da conversa e na última mensagem recebida.
 */
export async function gerarResposta(
  historico: MensagemConversa[],
  mensagemLead: string,
): Promise<string> {
  const mensagens: MensagemLLM[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...mapearHistorico(historico),
    { role: 'user', content: mensagemLead },
  ];
  return chamarLLM(mensagens, 0.7);
}

/**
 * Resume a conversa em 3 a 5 linhas: o que o lead quer, prazo,
 * orçamento mencionado, objeções e o próximo passo.
 */
export async function resumirConversa(historico: MensagemConversa[]): Promise<string> {
  if (historico.length === 0) {
    return 'Conversa vazia — ainda não há mensagens para resumir.';
  }

  const conversaFormatada = historico
    .map((msg) => `${msg.de === 'agente' ? 'Agente' : 'Lead'}: ${msg.texto}`)
    .join('\n');

  const mensagens: MensagemLLM[] = [
    {
      role: 'system',
      content:
        'Você resume conversas de vendas no WhatsApp. Resuma em 3 a 5 linhas, cobrindo: ' +
        'o que o lead quer, prazo mencionado, orçamento mencionado, objeções levantadas ' +
        'e qual é o próximo passo. Seja direto, sem enrolar.',
    },
    { role: 'user', content: conversaFormatada },
  ];
  return chamarLLM(mensagens, 0.3);
}
