// Garimpo de empresas no Google Places API (Text Search).
// Precisa da GOOGLE_PLACES_API_KEY no .env. Sem a chave, o código
// lança um erro claro em pt-BR — não faz chamada nenhuma sem ela.
import 'dotenv/config';

export interface EmpresaPlaces {
  nome: string;
  telefone?: string;
  website?: string | null;
  endereco?: string;
  avaliacao?: number;
}

interface PlacesTextSearchResponse {
  results?: Array<{
    name?: string;
    formatted_phone_number?: string;
    website?: string;
    formatted_address?: string;
    rating?: number;
  }>;
  status?: string;
  error_message?: string;
}

/**
 * Busca empresas de um nicho numa cidade no Google Places (Text Search).
 * Retorna nome, telefone, website, endereço e avaliação de cada empresa.
 * @throws Erro em pt-BR se GOOGLE_PLACES_API_KEY não estiver configurada.
 */
export async function buscarEmpresasPlaces(
  nicho: string,
  cidade: string,
): Promise<EmpresaPlaces[]> {
  const chave = process.env.GOOGLE_PLACES_API_KEY;
  if (!chave) {
    throw new Error(
      'Falta configurar a GOOGLE_PLACES_API_KEY no arquivo .env para buscar empresas no Google Places. ' +
        'Crie a chave no Google Cloud Console (Places API) e coloque em GOOGLE_PLACES_API_KEY= no .env.',
    );
  }

  const consulta = `${nicho} em ${cidade}`;
  const url =
    'https://maps.googleapis.com/maps/api/place/textsearch/json' +
    `?query=${encodeURIComponent(consulta)}` +
    `&language=pt-BR&key=${encodeURIComponent(chave)}`;

  const resposta = await fetch(url);
  if (!resposta.ok) {
    throw new Error(
      `Google Places respondeu com erro HTTP ${resposta.status} ao buscar "${consulta}".`,
    );
  }

  const dados = (await resposta.json()) as PlacesTextSearchResponse;
  if (dados.status && dados.status !== 'OK' && dados.status !== 'ZERO_RESULTS') {
    throw new Error(
      `Google Places retornou status ${dados.status} ao buscar "${consulta}"` +
        (dados.error_message ? `: ${dados.error_message}` : '.'),
    );
  }

  return (dados.results ?? []).map((r) => ({
    nome: r.name ?? '',
    telefone: r.formatted_phone_number,
    website: r.website ?? null,
    endereco: r.formatted_address,
    avaliacao: r.rating,
  }));
}
