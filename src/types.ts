export type ProgramId =
  | 'ifrn_assunto'
  | 'agende_se'
  | 'responde_repassa'
  | 'plano_sequencia';

export type EpisodeStatus = 'rascunho' | 'em_revisao' | 'finalizado';

export type SourceType = 'link' | 'file' | 'text' | 'note';

export type SourceProcessingStatus =
  | 'AGUARDANDO PROCESSAMENTO'
  | 'PROCESSANDO'
  | 'PROCESSADA'
  | 'ACESSO INDISPONÍVEL'
  | 'FORMATO NÃO SUPORTADO'
  | 'REVISÃO NECESSÁRIA';

export interface SourceItem {
  id: string;
  type: SourceType;
  title: string;
  url?: string;
  fileName?: string;
  fileMimeType?: string;
  fileSize?: number;
  addedAt: string;
  accessedAt?: string;
  sourceNature?: 'oficial' | 'jornalistica' | 'equipe' | 'nao_identificada';
  status: SourceProcessingStatus;
  statusMessage?: string;
  extractedText: string;
  summary?: string;
  pageOrSectionNotes?: string;
  selectedForGeneration: boolean;
  warnings?: string[];
}

export interface FactField {
  id: string;
  key: string;
  label: string;
  value: string;
  sourceId?: string;
  sourceTitle?: string;
  sourceExcerpt?: string;
  category: 'fato' | 'data' | 'bolsa' | 'evento' | 'divergencia';
  confirmed: boolean;
}

export interface SourceDivergence {
  id: string;
  fieldLabel: string;
  description: string;
  sources: Array<{ sourceTitle: string; value: string }>;
  resolution?: string;
}

export interface FactSheet {
  extractedAt?: string;
  fields: FactField[];
  divergences: SourceDivergence[];
  datesSummary?: {
    publicationDate?: string;
    eventDate?: string;
    registrationStart?: string;
    registrationEnd?: string;
    resultDate?: string;
  };
  missingCritical?: string[];
}

export interface ConsultedSourceRef {
  sourceId?: string;
  title: string;
  url?: string;
  fileName?: string;
  location?: string;
  supportedInfo: string;
  nature?: string;
  publishedDate?: string;
  eventDate?: string;
}

export interface FiveWBlock {
  who: string;
  what: string;
  when: string;
  where: string;
  why: string;
}

export interface IfrnAssuntoForm {
  pauta: string;
  oQue: string;
  quem: string;
  quando: string;
  onde: string;
  porQue: string;
  informacoesComplementares: string;
  dataValidade: string;
  isBolsa: boolean;
  bolsaCampus?: string;
  bolsaSetor?: string;
  bolsaPublico?: string;
  bolsaRequisitos?: string;
  bolsaVagas?: string;
  bolsaValor?: string;
  bolsaDuracao?: string;
  bolsaDocumentos?: string;
  bolsaPeriodoInscricao?: string;
  bolsaFormaInscricao?: string;
  bolsaEtapas?: string;
  bolsaCanais?: string;
  duracaoAlvoSegundos?: number;
}

export interface AgendeSeForm {
  nomeOficial: string;
  descricao: string;
  dataOuPeriodo: string;
  dataEventoInicioIso: string;
  dataEventoFimIso: string;
  horario: string;
  local: string;
  formato: 'presencial' | 'remoto' | 'hibrido' | 'nao_informado';
  publicoAlvo: string;
  organizacao: string;
  prazoInscricao: string;
  prazoInscricaoIso: string;
  formaInscricao: string;
  linkOficial: string;
  gratuidadeOuValor: string;
  doacaoContrapartida: string;
  certificado: string;
  contatoAdicional: string;
  dataLimiteVeiculacao: string;
  aberturaPersonalizada: string;
  encerramentoPersonalizado: string;
  duracaoAlvoSegundos?: number;
}

export interface QuizQuestion {
  enunciado: string;
  alternativas: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correta: 'A' | 'B' | 'C' | 'D';
  justificativa: string;
  fonte?: string;
}

export interface RespondeRepassaForm {
  tema: string;
  areaCategoria: string;
  pausaPerguntaDois: 5 | 6;
  deixaFinal:
    | 'VOLTAMOS À PROGRAMAÇÃO DA RÁDIO IFRN 95,3 FM.'
    | 'DE VOLTA AO ESTÚDIO.';
  observacoes: string;
  perguntas?: [QuizQuestion, QuizQuestion];
}

export type PlanoSequenciaPart1Format = 'filme' | 'tematico';

export interface CinemaNewsItem {
  id: string;
  selected: boolean;
  titulo: string;
  notaRadiofonica: string;
  porqueImporta: string;
  fonteNome: string;
  fonteUrl?: string;
  dataPublicacao?: string;
  dataAcontecimento?: string;
  atualizacaoPosterior?: string;
  origem: 'pesquisa_web' | 'equipe';
  divergencia?: string;
}

export interface PlanoSequenciaForm {
  formatoParte1: PlanoSequenciaPart1Format;
  // Formato A — Filme em destaque
  filmeTitulo: string;
  filmeAno: string;
  filmeDirecao: string;
  filmePais: string;
  filmeGenero: string;
  filmeDuracao: string;
  filmeElenco: string;
  filmeSinopse: string;
  filmeAspectos: string;
  filmeOpiniaoCritica: string;
  filmeRecomendacao: string;
  filmeSpoilers: 'sem_spoilers' | 'com_aviso' | 'autorizado';
  // Formato B — Episódio temático
  temaCentral: string;
  temaRecorte: string;
  temaFormato: 'lista' | 'ranking' | 'selecao_comentada' | 'comparacao' | 'analise';
  temaQuantidadeItens: string;
  temaCriterios: string;
  temaObras: string;
  temaArgumentos: string;
  // Parte 2 — Giro semanal (obrigatório)
  semanaInicio: string;
  semanaFim: string;
  noticias: CinemaNewsItem[];
  giroAviso?: string;
  giroOrigemResumo?: 'pesquisa_web' | 'somente_equipe' | 'misto' | 'vazio';
  // Estrutura editável e tempo
  aberturaEditavel: string;
  transicaoEditavel: string;
  encerramentoEditavel: string;
  tempoParte1Segundos: number;
  tempoParte2Segundos: number;
}

export interface ScriptSections {
  titulo?: string;
  abertura?: string;
  lead?: string;
  desenvolvimento?: string;
  fechamento?: string;
  parte1?: string;
  transicao?: string;
  parte2?: string;
  encerramento?: string;
}

export interface ValidationItem {
  id: string;
  label: string;
  passed: boolean;
  severity: 'error' | 'warning';
  message: string;
  suggestion?: string;
}

export interface EpisodeRecord {
  id: string;
  programId: ProgramId;
  title: string;
  themeOrSubject: string;
  status: EpisodeStatus;
  createdAt: string;
  updatedAt: string;
  isTestSample?: boolean;
  sources: SourceItem[];
  factSheet: FactSheet;
  form:
    | IfrnAssuntoForm
    | AgendeSeForm
    | RespondeRepassaForm
    | PlanoSequenciaForm;
  scriptText: string;
  sections?: ScriptSections;
  fiveW?: FiveWBlock;
  serviceBoard?: Array<{ label: string; value: string }>;
  pendingItems: string[];
  consultedSources: ConsultedSourceRef[];
  pronunciationGuides?: Array<{ written: string; spoken: string }>;
  quizConference?: {
    perguntas: [QuizQuestion, QuizQuestion];
  };
  validityDate?: string;
  editorialNotes?: string;
  aiOriginNotice?: string;
}

export interface AppSettings {
  wordsPerMinute: number;
  defaultAgendeSeOpening: string;
  defaultAgendeSeClosing: string;
  defaultPlanoSequenciaOpening: string;
  defaultPlanoSequenciaClosing: string;
}

export type AppView =
  | 'dashboard'
  | 'ifrn_assunto'
  | 'agende_se'
  | 'responde_repassa'
  | 'plano_sequencia'
  | 'history'
  | 'settings';
