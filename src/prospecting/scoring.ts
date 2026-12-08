// Scoring de empresas garimpadas: quanto maior o score, maior a prioridade.
// A lógica é simples: quem não tem site é o melhor alvo para vender um site.

export interface PresencaOnline {
  temSite: boolean;
  score: number;
  motivo: string;
}

/**
 * Avalia a presença online de uma empresa e dá um score de 0 a 100.
 * - Sem site: prioridade alta (80–100) — é o alvo ideal.
 * - Com site, mas sem Instagram: prioridade média (40–59).
 * - Com site (e Instagram): prioridade baixa (0–39).
 */
export function avaliarPresencaOnline(empresa: {
  website?: string | null;
  instagram?: string;
}): PresencaOnline {
  const temSite = Boolean(empresa.website && empresa.website.trim() !== '');
  const temInstagram = Boolean(empresa.instagram && empresa.instagram.trim() !== '');

  if (!temSite) {
    return {
      temSite: false,
      score: 90,
      motivo: 'Sem site — prioridade alta para prospecção.',
    };
  }

  if (!temInstagram) {
    return {
      temSite: true,
      score: 50,
      motivo: 'Tem site, mas sem Instagram — prioridade média.',
    };
  }

  return {
    temSite: true,
    score: 20,
    motivo: 'Já tem site e Instagram — prioridade baixa.',
  };
}

/**
 * Normaliza um telefone para o formato usado no WhatsApp.
 * Deixa só os dígitos, adiciona +55 e o DDD 61 (Brasília) se faltar.
 * Ex.: "(61) 99999-8888" -> "+5561999998888"; "999998888" -> "+5561999998888".
 */
export function normalizarTelefone(telefone: string, dddPadrao = '61'): string {
  let digitos = telefone.replace(/\D/g, '');

  // Tira o código do país se já vier com 55 na frente.
  if (digitos.startsWith('55') && digitos.length > 11) {
    digitos = digitos.slice(2);
  }

  // Adiciona o DDD padrão quando vier só o número (8 ou 9 dígitos).
  if (digitos.length <= 9) {
    digitos = dddPadrao + digitos;
  }

  return `+55${digitos}`;
}
