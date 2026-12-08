// Templates de mensagem de prospecção (outreach) do Garimpo.
// Tom: pt-BR natural, como o Ruan fala — curto, direto, sem cara de robô.
// Nunca citar preço aqui: a primeira abordagem é só puxar conversa.

import type { Lead } from '../types.js';

// Hash simples e estável do nome da empresa: a mesma empresa sempre
// recebe a mesma versão, mas empresas diferentes variam entre as 3.
function hashNome(nome: string): number {
  let hash = 0;
  for (const ch of nome) {
    hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  }
  return hash;
}

/**
 * Primeira abordagem no WhatsApp (máx. ~500 caracteres).
 * Personalizada com o nome da empresa e o nicho, mencionando algo
 * observado (ex.: ainda não ter um site). Assina como Ruan.
 */
export function primeiraAbordagem(lead: Lead, nomeRemetente = 'Ruan'): string {
  const empresa = lead.nome;
  const nicho = lead.nicho;

  const versoes = [
    `Oi, tudo bem? Aqui é o ${nomeRemetente}, sou desenvolvedor front-end aqui de Brasília. Vi que a ${empresa} ainda não tem um site e pensei em falar com vocês — eu crio sites e landing pages para ${nicho}. Se fizer sentido, te mostro uns projetos meus.`,

    `Olá! Sou o ${nomeRemetente}, dev front-end de Brasília. Dei uma olhada na ${empresa} e percebi que vocês ainda não têm um site — eu trabalho criando sites e landing pages para o ramo de ${nicho}. Quer que eu te mostre como ficaria um pra vocês?`,

    `Oi! Aqui é o ${nomeRemetente}, desenvolvedor aqui de Brasília. Achei a ${empresa} e vi que vocês ainda não têm um site. Eu faço sites e landing pages para ${nicho} — se tiver interesse, te mando meu portfólio pra dar uma olhada, sem compromisso.`,
  ];

  return versoes[hashNome(empresa) % versoes.length];
}

/**
 * Follow-up leve após ~2 dias sem resposta. Sem pressão,
 * só relembra a conversa e deixa a porta aberta.
 */
export function followup(lead: Lead): string {
  return (
    `Oi, tudo bem? Passando só pra retomar nossa conversa — falei com a ${lead.nome} ` +
    `outro dia sobre criar um site pra vocês. Se não for o momento, sem problema nenhum, ` +
    `mas se quiser dar uma olhada no meu trabalho, é só me chamar. Valeu!`
  );
}

/**
 * Resposta com o portfólio, para quando o lead pedir exemplos.
 * Kainde e PMS Enterprise são projetos reais do Ruan — sem inventar detalhes.
 */
export function respostaPortfolio(): string {
  return (
    `Claro! Dá uma olhada no meu portfólio: https://portfolio-ruan-five.vercel.app/ — ` +
    `lá tem o site que fiz para a Kainde, empresa de soluções em TI, e o PMS Enterprise, ` +
    `um sistema de gestão que desenvolvi. Se curtir o estilo, me fala o que você precisa que eu te passo uma ideia de como ficaria o seu.`
  );
}
