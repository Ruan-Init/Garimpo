// Tipos compartilhados por todos os módulos do Garimpo.
// Outros módulos importam daqui — não mude nomes nem assinaturas sem avisar.

// Status do lead no funil de prospecção.
export type StatusLead =
  | 'novo'
  | 'contatado'
  | 'respondendo'
  | 'qualificado'
  | 'handoff'
  | 'fechado'
  | 'descartado';

export interface Lead {
  id: string;
  nome: string;
  nicho: string;
  cidade: string;
  telefone?: string;
  whatsapp?: string;
  instagram?: string;
  website?: string | null;
  temSite: boolean;
  fonte: string;
  score: number;
  status: StatusLead;
  criadoEm: string;
  atualizadoEm: string;
  notas: string[];
}

export type Remetente = 'lead' | 'agente' | 'ruan';

export interface MensagemConversa {
  de: Remetente;
  texto: string;
  quando: string;
}

export type EstadoConversa =
  | 'aguardando_resposta'
  | 'conversando'
  | 'qualificando'
  | 'handoff'
  | 'encerrada';

export interface Conversa {
  leadId: string;
  mensagens: MensagemConversa[];
  estado: EstadoConversa;
  resumo?: string;
}

// Resumo entregue ao Ruan quando o lead está pronto para atendimento humano.
export interface Handoff {
  id: string;
  leadId: string;
  nomeEmpresa: string;
  contato: string;
  resumoConversa: string;
  oQueFalta: string;
  criadoEm: string;
}

// Oferta vendável. Preços em reais já confirmados pelo Ruan.
// Se algum preço ainda estiver pendente, precoMin/precoMax ficam null
// e precoPendente true — nunca inventar preço.
export interface Oferta {
  produto: string;
  descricao: string;
  precoMin: number | null;
  precoMax: number | null;
  moeda: string;
  precoPendente: boolean;
  pagamento?: string;
  observacao?: string;
}

export interface ConfigApp {
  cidade: string;
  nichos: string[];
  ofertas: Oferta[];
  limiteDiarioEnvios: number;
  pausaMinSeg: number;
  pausaMaxSeg: number;
  horarioInicio: string;
  horarioFim: string;
  diasSemana: number[];
}
