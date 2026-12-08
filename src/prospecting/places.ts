// Garimpo de empresas no Google Places API (New) — Text Search.
// Precisa da GOOGLE_PLACES_API_KEY no .env. Sem a chave, o código
// lança um erro claro em pt-BR — não faz chamada nenhuma sem ela.
//
// A Places API (Legacy) não pode mais ser ativada em projetos novos do
// Google Cloud desde outubro de 2026, por isso usamos o endpoint novo:
// POST https://places.googleapis.com/v1/places:searchText
// com a chave no header X-Goog-Api-Key.
import 'dotenv/config';

export interface EmpresaPlaces {
  nome: string;
  telefone?: string;
  website?: string | null;
  endereco?: string;
  avaliacao?: number;
}

interface PlacesNewPlace {
  displayName?: { text?: string; languageCode?: string };
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  types?: string[];
  location?: { latitude?: number; longitude?: number };
}

interface PlacesNewSearchTextResponse {
  places?: PlacesNewPlace[];
  nextPageToken?: string;
}

// Campos pedidos à Places API (New): só os que o app usa.
const FIELD_MASK = [
  'places.displayName',
  'places.formattedAddress',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
  'places.websiteUri',
  'places.rating',
  'places.types',
  'places.location',
].join(',');

// A Text Search (New) devolve no máximo 20 lugares por página.
const TAMANHO_PAGINA = 20;
const MAX_PAGINAS = 3;

/**
 * Busca empresas de um nicho numa cidade no Google Places (New, Text Search).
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
        'Crie a chave no Google Cloud Console (Places API (New)) e coloque em GOOGLE_PLACES_API_KEY= no .env.',
    );
  }

  const consulta = `${nicho} em ${cidade}`;
  const empresas: EmpresaPlaces[] = [];
  let pageToken: string | undefined;

  for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
    const resposta = await fetch(
      'https://places.googleapis.com/v1/places:searchText',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': chave,
          'X-Goog-FieldMask': FIELD_MASK,
        },
        body: JSON.stringify({
          textQuery: consulta,
          languageCode: 'pt-BR',
          pageSize: TAMANHO_PAGINA,
          ...(pageToken ? { pageToken } : {}),
        }),
      },
    );

    if (!resposta.ok) {
      const detalhe = await lerMensagemErro(resposta);
      throw new Error(
        `Google Places (New) respondeu com erro HTTP ${resposta.status} ao buscar "${consulta}"${detalhe}.`,
      );
    }

    const dados = (await resposta.json()) as PlacesNewSearchTextResponse;

    for (const lugar of dados.places ?? []) {
      empresas.push({
        nome: lugar.displayName?.text ?? '',
        telefone:
          lugar.nationalPhoneNumber ?? lugar.internationalPhoneNumber,
        website: lugar.websiteUri ?? null,
        endereco: lugar.formattedAddress,
        avaliacao: lugar.rating,
      });
    }

    pageToken = dados.nextPageToken;
    if (!pageToken) break;
  }

  return empresas;
}

// Extrai a mensagem de erro do corpo JSON da Places API (New), se houver.
async function lerMensagemErro(resposta: Response): Promise<string> {
  try {
    const corpo = (await resposta.json()) as { error?: { message?: string } };
    return corpo.error?.message ? `: ${corpo.error.message}` : '';
  } catch {
    return '';
  }
}
