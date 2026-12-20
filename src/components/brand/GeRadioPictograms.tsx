import React from 'react';
import { BRAND_COLORS, type PictogramName } from '../../lib/brandTokens';

interface PictogramProps {
  name: PictogramName;
  size?: number | string;
  className?: string;
  /** Optional custom background override for mosaic color rhythm */
  bgOverride?: string;
  title?: string;
}

/**
 * Família exclusiva de 12 pictogramas geométricos modulares do GeRádio.
 * Construídos em malha quadrada 64x64 com formas puras (círculos, arcos,
 * semicírculos, diagonais e módulos retangulares), inspirados na identidade
 * modular de estúdios criativos e projetos de podcast.
 */
export function GeRadioPictogram({
  name,
  size = 48,
  className = '',
  bgOverride,
  title,
}: PictogramProps) {
  const c = BRAND_COLORS;
  const dimension = typeof size === 'number' ? size : undefined;
  const a11yProps = title
    ? { role: 'img' as const, 'aria-label': title }
    : { 'aria-hidden': true as const };

  return (
    <svg
      width={dimension}
      height={dimension}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      {...a11yProps}
    >
      {title ? <title>{title}</title> : null}

      {/* 1. MICROFONE — Produção e locução */}
      {name === 'microphone' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.forest} />
          <path d="M0 0h32v32L0 64z" fill={c.deep} />
          <rect x="23" y="10" width="18" height="27" rx="9" fill={c.yellow} />
          <rect x="23" y="24" width="18" height="4" fill={c.forest} />
          <rect x="23" y="18" width="18" height="3" fill={c.forest} />
          <path
            d="M15 30a17 17 0 0 0 34 0h-6a11 11 0 0 1-22 0z"
            fill={c.lime}
          />
          <rect x="29" y="46" width="6" height="9" fill={c.lime} />
          <rect x="20" y="52" width="24" height="5" fill={c.cyan} />
        </>
      )}

      {/* 2. ONDAS SONORAS — Transmissão */}
      {name === 'soundwaves' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.cyan} />
          <circle cx="14" cy="32" r="7" fill={c.deep} />
          <path
            d="M25 18a20 20 0 0 1 0 28l-4.5-4.5a13.5 13.5 0 0 0 0-19z"
            fill={c.deep}
          />
          <path
            d="M35 10a31 31 0 0 1 0 44l-5-5a24 24 0 0 0 0-34z"
            fill={c.forest}
          />
          <path
            d="M46 4a42 42 0 0 1 0 56l-5.5-4.8a34.5 34.5 0 0 0 0-46.4z"
            fill={c.yellow}
          />
          <circle cx="14" cy="32" r="2.5" fill={c.lime} />
        </>
      )}

      {/* 3. ANTENA — Radiofrequência */}
      {name === 'antenna' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.deep} />
          <path d="M0 64L32 32H64V64Z" fill={c.forest} />
          <path d="M20 56L32 24L44 56H37L32 41L27 56Z" fill={c.cream} />
          <rect x="24" y="45" width="16" height="4" fill={c.lime} />
          <circle cx="32" cy="20" r="6" fill={c.red} />
          <path d="M18 11a18 18 0 0 0 0 18l4.5-4.5a12 12 0 0 1 0-9z" fill={c.cyan} />
          <path d="M46 11a18 18 0 0 1 0 18l-4.5-4.5a12 12 0 0 0 0-9z" fill={c.yellow} />
        </>
      )}

      {/* 4. DOCUMENTO — Roteiros */}
      {name === 'script' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.green} />
          <path d="M0 0h64L0 64z" fill={c.forest} />
          <path d="M15 9h24l10 10v36H15z" fill={c.cream} />
          <path d="M39 9l10 10H39z" fill={c.yellow} />
          <rect x="22" y="25" width="20" height="4" fill={c.deep} />
          <rect x="22" y="33" width="16" height="4" fill={c.green} />
          <rect x="22" y="41" width="20" height="4" fill={c.blue} />
          <path d="M39 48l7-7" stroke={c.red} strokeWidth="3.5" strokeLinecap="square" />
        </>
      )}

      {/* 5. CALENDÁRIO — Programação */}
      {name === 'calendar' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.blue} />
          <path d="M32 0h32v64H32z" fill={c.deep} />
          <rect x="10" y="16" width="44" height="38" fill={c.cream} />
          <rect x="10" y="16" width="44" height="11" fill={c.orange} />
          <rect x="18" y="9" width="6" height="12" fill={c.yellow} />
          <rect x="40" y="9" width="6" height="12" fill={c.yellow} />
          <rect x="17" y="33" width="8" height="7" fill={c.blue} />
          <rect x="28" y="33" width="8" height="7" fill={c.cyan} />
          <rect x="39" y="33" width="8" height="7" fill={c.forest} />
          <rect x="17" y="43" width="8" height="7" fill={c.forest} />
          <rect x="28" y="43" width="19" height="7" fill={c.red} />
        </>
      )}

      {/* 6. CLAQUETE — Plano Sequência */}
      {name === 'clapperboard' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.red} />
          <path d="M0 40L64 0V64H0Z" fill={c.deep} />
          <rect x="10" y="25" width="44" height="29" fill={c.cream} />
          <rect x="10" y="25" width="44" height="6" fill={c.yellow} />
          <g transform="rotate(-11 10 22)">
            <rect x="9" y="13" width="45" height="10" fill={c.yellow} />
            <path d="M16 13h7l-4 10h-7z" fill={c.deep} />
            <path d="M30 13h7l-4 10h-7z" fill={c.deep} />
            <path d="M44 13h7l-4 10h-7z" fill={c.deep} />
          </g>
          <path d="M27 36l13 7.5L27 51z" fill={c.red} />
        </>
      )}

      {/* 7. BALÕES DE DIÁLOGO — Interação */}
      {name === 'dialogue' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.orange} />
          <path d="M0 0h64v32H0z" fill={c.yellow} />
          <path d="M8 10h30v21H22l-8 8v-8H8z" fill={c.deep} />
          <circle cx="17" cy="20.5" r="2.8" fill={c.cyan} />
          <circle cx="24" cy="20.5" r="2.8" fill={c.lime} />
          <circle cx="31" cy="20.5" r="2.8" fill={c.yellow} />
          <path d="M26 30h30v21h-8v8l-8-8H26z" fill={c.forest} />
          <rect x="33" y="37" width="16" height="3.5" fill={c.cream} />
          <rect x="33" y="43" width="10" height="3.5" fill={c.yellow} />
        </>
      )}

      {/* 8. INTERROGAÇÃO — Responde ou Repassa */}
      {name === 'question' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.yellow} />
          <path d="M0 0h64v64z" fill={c.orange} />
          <path
            d="M19 23c0-7.5 6-13 13.5-13S46 15.2 46 22.5c0 6.2-4.2 9.4-8.2 11.4-2.5 1.3-3.3 2.5-3.3 5.1v2h-8v-3.2c0-5 2.4-8 6.8-10.2 3.2-1.6 4.7-2.9 4.7-5.1 0-2.7-2.2-4.8-5.5-4.8-3.4 0-5.7 2.2-5.7 5.3z"
            fill={c.deep}
          />
          <rect x="26.5" y="45" width="9" height="9" fill={c.deep} />
          <circle cx="14" cy="50" r="5" fill={c.cream} />
          <circle cx="51" cy="14" r="4.5" fill={c.forest} />
        </>
      )}

      {/* 9. JORNAL / MANCHETE — IFRN É o Assunto */}
      {name === 'newspaper' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.forest} />
          <circle cx="64" cy="0" r="38" fill={c.green} />
          <rect x="9" y="10" width="46" height="44" fill={c.cream} />
          <rect x="9" y="10" width="46" height="10" fill={c.deep} />
          <rect x="14" y="13.5" width="22" height="3" fill={c.lime} />
          <rect x="42" y="13.5" width="8" height="3" fill={c.yellow} />
          <rect x="14" y="25" width="17" height="14" fill={c.green} />
          <circle cx="22.5" cy="32" r="4" fill={c.yellow} />
          <rect x="35" y="25" width="15" height="3.5" fill={c.deep} />
          <rect x="35" y="31" width="15" height="3.5" fill={c.deep} />
          <rect x="35" y="37" width="11" height="3.5" fill={c.orange} />
          <rect x="14" y="43" width="36" height="3.5" fill={c.deep} />
          <rect x="14" y="48.5" width="26" height="2.5" fill={c.green} />
        </>
      )}

      {/* 10. AGENDA — Agende-se */}
      {name === 'agenda' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.blue} />
          <path d="M0 64A64 64 0 0 1 64 0v64z" fill={c.deep} opacity="0.28" />
          <rect x="11" y="14" width="42" height="40" fill={c.cream} />
          <rect x="11" y="14" width="42" height="10" fill={c.cyan} />
          <rect x="18" y="8" width="5" height="11" fill={c.yellow} />
          <rect x="41" y="8" width="5" height="11" fill={c.yellow} />
          <circle cx="22" cy="34" r="4.5" fill={c.blue} />
          <rect x="30" y="31.5" width="16" height="5" fill={c.deep} />
          <circle cx="22" cy="46" r="4.5" fill={c.orange} />
          <rect x="30" y="43.5" width="12" height="5" fill={c.forest} />
        </>
      )}

      {/* 11. INTELIGÊNCIA ARTIFICIAL — Assistência na produção (prisma de sinal geométrico) */}
      {name === 'ai_assist' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.deep} />
          <path d="M32 4v56" stroke={c.forest} strokeWidth="6" />
          <path d="M4 32h56" stroke={c.forest} strokeWidth="6" />
          <rect x="16" y="16" width="32" height="32" fill={c.cyan} />
          <rect x="23" y="23" width="18" height="18" fill={c.deep} />
          <circle cx="32" cy="32" r="6" fill={c.yellow} />
          <rect x="28" y="8" width="8" height="8" fill={c.lime} />
          <rect x="28" y="48" width="8" height="8" fill={c.lime} />
          <rect x="8" y="28" width="8" height="8" fill={c.orange} />
          <rect x="48" y="28" width="8" height="8" fill={c.orange} />
        </>
      )}

      {/* 12. ARQUIVOS — Documentos e fontes de referência */}
      {name === 'archive' && (
        <>
          <rect width="64" height="64" fill={bgOverride || c.lime} />
          <path d="M0 0h64v32H0z" fill={c.forest} />
          <path d="M8 14h20l6 6h22v32H8z" fill={c.cream} />
          <rect x="13" y="24" width="38" height="5" fill={c.yellow} />
          <rect x="13" y="33" width="38" height="4" fill={c.blue} />
          <rect x="13" y="41" width="24" height="4" fill={c.deep} />
          <circle cx="46" cy="43" r="4.5" fill={c.red} />
        </>
      )}
    </svg>
  );
}
