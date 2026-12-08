// Orquestra o garimpo: busca empresas no Google Places, avalia a
// presença online de cada uma, deduplica e salva os leads novos.
import { buscarEmpresasPlaces } from './places.js';
import { avaliarPresencaOnline, normalizarTelefone } from './scoring.js';
import { carregarLeads, salvarLeads } from '../store.js';
import type { Lead } from '../types.js';

function gerarIdLead(): string {
  return `lead_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Garimpa empresas de um ou mais nichos numa cidade e salva os leads novos.
 * Deduplica por telefone (quando houver) ou por nome + nicho, comparando
 * com os leads já salvos e com os achados desta mesma rodada.
 * Retorna só os leads novos que foram salvos.
 */
export async function garimpar(
  nichos: string[],
  cidade: string,
  limitePorNicho = 10,
): Promise<Lead[]> {
  const existentes = carregarLeads();
  const telefonesVistos = new Set(
    existentes.map((l) => l.telefone ?? '').filter(Boolean),
  );
  const nomesVistos = new Set(
    existentes.map((l) => `${l.nome.toLowerCase()}|${l.nicho.toLowerCase()}`),
  );

  const novos: Lead[] = [];
  const agora = new Date().toISOString();

  for (const nicho of nichos) {
    const empresas = await buscarEmpresasPlaces(nicho, cidade);

    for (const empresa of empresas.slice(0, limitePorNicho)) {
      if (!empresa.nome) continue;

      const telefone = empresa.telefone
        ? normalizarTelefone(empresa.telefone)
        : undefined;
      const chaveNome = `${empresa.nome.toLowerCase()}|${nicho.toLowerCase()}`;

      // Deduplica: mesmo telefone ou mesmo nome no mesmo nicho já visto.
      if ((telefone && telefonesVistos.has(telefone)) || nomesVistos.has(chaveNome)) {
        continue;
      }

      const presenca = avaliarPresencaOnline({ website: empresa.website });

      const lead: Lead = {
        id: gerarIdLead(),
        nome: empresa.nome,
        nicho,
        cidade,
        telefone,
        whatsapp: telefone,
        website: empresa.website ?? null,
        temSite: presenca.temSite,
        fonte: 'google_places',
        score: presenca.score,
        status: 'novo',
        criadoEm: agora,
        atualizadoEm: agora,
        notas: [presenca.motivo],
      };

      novos.push(lead);
      if (telefone) telefonesVistos.add(telefone);
      nomesVistos.add(chaveNome);
    }
  }

  if (novos.length > 0) {
    salvarLeads([...existentes, ...novos]);
  }

  return novos;
}
