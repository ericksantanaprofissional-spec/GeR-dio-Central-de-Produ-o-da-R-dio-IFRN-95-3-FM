import type { ProgramId } from '../types';

export const BRAND_COLORS = {
  deep: '#102C22',
  forest: '#174C36',
  green: '#2E8B3C',
  lime: '#8BCF36',
  yellow: '#FFC629',
  orange: '#FF8A24',
  red: '#E53935',
  blue: '#147CC1',
  cyan: '#16C6B2',
  cream: '#F7F5EE',
  white: '#FFFFFF',
} as const;

export const BRAND_COPY = {
  name: 'GeRádio',
  subtitle: 'RÁDIO IFRN · 95,3 FM',
  slogan: 'SUA IDEIA. SEU ROTEIRO. NO AR.',
  tagline: 'Plataforma inteligente de produção radiofônica',
} as const;

export type PictogramName =
  | 'microphone'
  | 'soundwaves'
  | 'antenna'
  | 'script'
  | 'calendar'
  | 'clapperboard'
  | 'dialogue'
  | 'question'
  | 'newspaper'
  | 'agenda'
  | 'ai_assist'
  | 'archive';

export interface ProgramBrandToken {
  id: ProgramId;
  pictogram: PictogramName;
  /** Primary expressive accent (used in mosaics, CTA buttons, card accents) */
  accentHex: string;
  /** Accessible dark text color on light surfaces */
  textClass: string;
  /** Button classes with WCAG AA contrast */
  buttonClass: string;
  /** Subtle border highlight on hover */
  cardHoverClass: string;
  /** Top geometric band colors for modular program card header */
  bandColors: [string, string, string];
  /** Dark surface accent dot/highlight */
  tileBg: string;
  /** Soft wash for active sidebar or subtle highlight */
  softSurfaceClass: string;
  /** Short editorial category label */
  editorialLabel: string;
}

export const PROGRAM_BRAND: Record<ProgramId, ProgramBrandToken> = {
  ifrn_assunto: {
    id: 'ifrn_assunto',
    pictogram: 'newspaper',
    accentHex: BRAND_COLORS.green,
    textClass: 'text-[#174C36] dark:text-[#8BCF36]',
    buttonClass:
      'bg-[#174C36] text-white hover:bg-[#102C22] dark:bg-[#8BCF36] dark:text-[#102C22] dark:hover:bg-[#A0DC50]',
    cardHoverClass: 'hover:border-[#2E8B3C] dark:hover:border-[#8BCF36]',
    bandColors: [BRAND_COLORS.forest, BRAND_COLORS.green, BRAND_COLORS.lime],
    tileBg: BRAND_COLORS.forest,
    softSurfaceClass: 'bg-[#2E8B3C]/10 dark:bg-[#8BCF36]/15',
    editorialLabel: 'Jornalismo e informação',
  },
  agende_se: {
    id: 'agende_se',
    pictogram: 'agenda',
    accentHex: BRAND_COLORS.blue,
    textClass: 'text-[#0E5E94] dark:text-[#57B6F5]',
    buttonClass:
      'bg-[#147CC1] text-white hover:bg-[#0E5E94] dark:bg-[#147CC1] dark:text-white dark:hover:bg-[#1E92DF]',
    cardHoverClass: 'hover:border-[#147CC1] dark:hover:border-[#16C6B2]',
    bandColors: [BRAND_COLORS.blue, BRAND_COLORS.cyan, BRAND_COLORS.deep],
    tileBg: BRAND_COLORS.blue,
    softSurfaceClass: 'bg-[#147CC1]/10 dark:bg-[#147CC1]/20',
    editorialLabel: 'Agenda e serviço',
  },
  responde_repassa: {
    id: 'responde_repassa',
    pictogram: 'question',
    accentHex: BRAND_COLORS.orange,
    textClass: 'text-[#B54E00] dark:text-[#FFC629]',
    buttonClass:
      'bg-[#102C22] text-[#FFC629] hover:bg-[#174C36] dark:bg-[#FFC629] dark:text-[#102C22] dark:hover:bg-[#FFD45A]',
    cardHoverClass: 'hover:border-[#FF8A24] dark:hover:border-[#FFC629]',
    bandColors: [BRAND_COLORS.yellow, BRAND_COLORS.orange, BRAND_COLORS.deep],
    tileBg: BRAND_COLORS.yellow,
    softSurfaceClass: 'bg-[#FF8A24]/12 dark:bg-[#FFC629]/15',
    editorialLabel: 'Perguntas e respostas',
  },
  plano_sequencia: {
    id: 'plano_sequencia',
    pictogram: 'clapperboard',
    accentHex: BRAND_COLORS.red,
    textClass: 'text-[#C12724] dark:text-[#FF7875]',
    buttonClass:
      'bg-[#E53935] text-white hover:bg-[#C12724] dark:bg-[#E53935] dark:text-white dark:hover:bg-[#F0524E]',
    cardHoverClass: 'hover:border-[#E53935] dark:hover:border-[#FF8A24]',
    bandColors: [BRAND_COLORS.red, BRAND_COLORS.yellow, BRAND_COLORS.deep],
    tileBg: BRAND_COLORS.red,
    softSurfaceClass: 'bg-[#E53935]/10 dark:bg-[#E53935]/20',
    editorialLabel: 'Cinema em duas partes',
  },
};

export const PICTOGRAM_LABELS: Record<PictogramName, string> = {
  microphone: 'Microfone',
  soundwaves: 'Ondas sonoras',
  antenna: 'Radiofrequência',
  script: 'Roteiros',
  calendar: 'Programação',
  clapperboard: 'Plano Sequência',
  dialogue: 'Interação',
  question: 'Responde ou Repassa',
  newspaper: 'IFRN É o Assunto',
  agenda: 'Agende-se',
  ai_assist: 'Assistência IA',
  archive: 'Fontes e arquivos',
};
