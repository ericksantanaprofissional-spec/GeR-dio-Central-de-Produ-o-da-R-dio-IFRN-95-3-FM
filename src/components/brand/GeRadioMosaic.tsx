import React from 'react';
import {
  BRAND_COLORS,
  BRAND_COPY,
  PROGRAM_BRAND,
  type PictogramName,
} from '../../lib/brandTokens';
import type { ProgramId } from '../../types';
import { GeRadioLogo } from './GeRadioLogo';
import { GeRadioPictogram } from './GeRadioPictograms';

/**
 * Mosaico Hero assimétrico do GeRádio — inspirado diretamente na composição
 * modular quadrada da identidade visual de referência:
 * Um grande bloco amarelo com o logotipo GeRádio ancorado por 8 pictogramas
 * geométricos exclusivos do universo da Rádio IFRN 95,3 FM.
 */
export function GeRadioHeroMosaic({
  onSelectProgram,
}: {
  onSelectProgram?: (programId: ProgramId) => void;
}) {
  return (
    <div
      className="grid grid-cols-4 gap-0 w-full overflow-hidden rounded-lg border border-[#102C22]/15 dark:border-[#255240]"
      aria-label="Mosaico geométrico da identidade GeRádio"
    >
      {/* Top-left vertical column: 2 tiles */}
      <div className="flex flex-col">
        <button
          type="button"
          onClick={() => onSelectProgram?.('ifrn_assunto')}
          title="Abrir IFRN É o Assunto"
          className="group relative aspect-square overflow-hidden focus-visible:z-10"
        >
          <GeRadioPictogram
            name="newspaper"
            size="100%"
            className="h-full w-full transition-transform duration-200 group-hover:scale-105"
          />
        </button>
        <div className="aspect-square overflow-hidden">
          <GeRadioPictogram name="soundwaves" size="100%" className="h-full w-full" />
        </div>
      </div>

      {/* Main 3x2 Yellow Brand Anchor Block */}
      <div className="col-span-3 bg-[#FFC629] p-5 sm:p-8 flex flex-col justify-between relative overflow-hidden">
        {/* Subtle modular geometric corner echo */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none absolute -right-6 -top-6 h-32 w-32 sm:h-44 sm:w-44"
          fill="none"
        >
          <path d="M120 0v120H0A120 120 0 0 1 120 0z" fill="#FF8A24" opacity="0.28" />
          <circle cx="96" cy="24" r="14" fill="#E53935" opacity="0.85" />
          <rect x="64" y="88" width="22" height="22" fill="#174C36" opacity="0.22" />
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-4">
          <span className="font-display text-[11px] sm:text-xs font-bold tracking-[0.18em] text-[#102C22]">
            {BRAND_COPY.subtitle}
          </span>
        </div>

        <div className="relative z-10 my-3 sm:my-4">
          <GeRadioLogo variant="stacked" tone="yellow" />
        </div>

        <div className="relative z-10 flex flex-wrap items-end justify-between gap-3">
          <p className="font-display text-xs sm:text-sm font-bold tracking-[0.08em] text-[#102C22]">
            {BRAND_COPY.slogan}
          </p>
          <p className="text-[11px] sm:text-xs font-medium text-[#102C22]/85 max-w-[26ch] sm:text-right leading-snug">
            {BRAND_COPY.tagline}
          </p>
        </div>
      </div>

      {/* Bottom modular tile row: 4 iconic program/radio pictograms */}
      <button
        type="button"
        onClick={() => onSelectProgram?.('agende_se')}
        title="Abrir Agende-se"
        className="group aspect-square overflow-hidden focus-visible:z-10"
      >
        <GeRadioPictogram
          name="agenda"
          size="100%"
          className="h-full w-full transition-transform duration-200 group-hover:scale-105"
        />
      </button>

      <button
        type="button"
        onClick={() => onSelectProgram?.('responde_repassa')}
        title="Abrir Responde ou Repassa"
        className="group aspect-square overflow-hidden focus-visible:z-10"
      >
        <GeRadioPictogram
          name="question"
          size="100%"
          className="h-full w-full transition-transform duration-200 group-hover:scale-105"
        />
      </button>

      <button
        type="button"
        onClick={() => onSelectProgram?.('plano_sequencia')}
        title="Abrir Plano Sequência"
        className="group aspect-square overflow-hidden focus-visible:z-10"
      >
        <GeRadioPictogram
          name="clapperboard"
          size="100%"
          className="h-full w-full transition-transform duration-200 group-hover:scale-105"
        />
      </button>

      <div className="aspect-square overflow-hidden">
        <GeRadioPictogram name="microphone" size="100%" className="h-full w-full" />
      </div>
    </div>
  );
}

/**
 * Faixa modular geométrica horizontal reutilizável (rodapés, divisores de seção,
 * estados vazios ou banner institucional).
 */
export function GeRadioStripMosaic({
  tiles = ['microphone', 'newspaper', 'soundwaves', 'agenda', 'antenna', 'question', 'ai_assist', 'clapperboard', 'archive', 'dialogue'],
  tileClassName = 'h-12 w-full',
  className = '',
}: {
  tiles?: PictogramName[];
  tileClassName?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`grid overflow-hidden ${className}`}
      style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}
    >
      {tiles.map((t, i) => (
        <div key={`${t}-${i}`} className="aspect-square overflow-hidden">
          <GeRadioPictogram name={t} size="100%" className={`h-full w-full ${tileClassName}`} />
        </div>
      ))}
    </div>
  );
}

/**
 * Bloco geométrico modular compacto para identificar visualmente cada um dos
 * quatro programas em seus cards e cabeçalhos (3 cores da paleta do módulo).
 */
export function GeRadioProgramAccentBand({
  programId,
  height = 8,
  className = '',
}: {
  programId: ProgramId;
  height?: number;
  className?: string;
}) {
  const [c1, c2, c3] = PROGRAM_BRAND[programId].bandColors;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 12"
      preserveAspectRatio="none"
      style={{ height }}
      className={`w-full block ${className}`}
    >
      <rect width="360" height="12" fill={c1} />
      <polygon points="180,0 360,0 360,12 150,12" fill={c2} />
      <rect x="296" y="0" width="64" height="12" fill={c3} />
    </svg>
  );
}

/**
 * Composição decorativa de canto modular (semicírculo + diagonal + quadrado)
 * usada com discrição no cabeçalho dos módulos de produção.
 */
export function GeRadioCornerMotif({
  programId,
  className = '',
}: {
  programId: ProgramId;
  className?: string;
}) {
  const [c1, c2, c3] = PROGRAM_BRAND[programId].bandColors;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 40"
      fill="none"
      className={`shrink-0 ${className}`}
    >
      <rect x="0" y="0" width="40" height="40" fill={c1} />
      <circle cx="20" cy="40" r="20" fill={c3} />
      <rect x="40" y="0" width="40" height="40" fill={c2} />
      <path d="M40 0h40L40 40z" fill={c1} opacity="0.55" />
      <rect x="80" y="0" width="40" height="40" fill={BRAND_COLORS.deep} />
      <path d="M80 40a28 28 0 0 1 28-28v28z" fill={c3} />
    </svg>
  );
}
