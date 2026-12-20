import React from 'react';
import { BRAND_COLORS, BRAND_COPY } from '../../lib/brandTokens';

interface GeRadioLogoProps {
  variant?: 'full' | 'compact' | 'stacked' | 'icon';
  tone?: 'auto' | 'light' | 'dark' | 'yellow' | 'green';
  showSubtitle?: boolean;
  showSlogan?: boolean;
  iconSize?: number;
  className?: string;
}

/**
 * Símbolo geométrico exclusivo do GeRádio:
 * Combina microfone, ondas de transmissão e módulos geométricos da emissora.
 * Zero ícones genéricos de IA.
 */
export function GeRadioMark({
  size = 40,
  tone = 'auto',
  className = '',
}: {
  size?: number;
  tone?: 'auto' | 'light' | 'dark' | 'yellow' | 'green';
  className?: string;
}) {
  const c = BRAND_COLORS;
  const bg =
    tone === 'yellow'
      ? c.deep
      : tone === 'green'
        ? c.cream
        : tone === 'dark'
          ? c.yellow
          : c.deep;
  const corner =
    tone === 'yellow'
      ? c.forest
      : tone === 'green'
        ? c.lime
        : tone === 'dark'
          ? c.orange
          : c.forest;
  const micBody =
    tone === 'green' || tone === 'dark' ? c.deep : c.yellow;
  const arc =
    tone === 'dark' ? c.deep : c.cyan;
  const stand =
    tone === 'green' ? c.forest : tone === 'dark' ? c.forest : c.lime;
  const signalDot = c.red;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="64" height="64" fill={bg} />
      {/* Modular diagonal split echoing the visual identity */}
      <path d="M0 0h34v30L0 64z" fill={corner} />
      {/* Broadcast wave arcs (right side) */}
      <path
        d="M40 16a18 18 0 0 1 11 16"
        stroke={arc}
        strokeWidth="4.5"
        strokeLinecap="square"
      />
      <path
        d="M40 7a27 27 0 0 1 17 25"
        stroke={tone === 'dark' ? c.deep : c.yellow}
        strokeWidth="3.5"
        strokeLinecap="square"
      />
      {/* Stylized capsule microphone */}
      <rect x="19" y="13" width="16" height="26" rx="8" fill={micBody} />
      <rect x="19" y="21" width="16" height="2.8" fill={bg} opacity="0.5" />
      <rect x="19" y="27" width="16" height="2.8" fill={bg} opacity="0.5" />
      {/* Cradle & stem */}
      <path
        d="M12 31a15 15 0 0 0 30 0h-5.2a9.8 9.8 0 0 1-19.6 0z"
        fill={stand}
      />
      <rect x="24.5" y="45" width="5" height="8" fill={stand} />
      <rect x="17" y="51" width="20" height="4.5" fill={arc} />
      {/* ON AIR signal node */}
      <circle cx="51" cy="49" r="5" fill={signalDot} />
    </svg>
  );
}

/**
 * Logotipo GeRádio com contraste tipográfico expressivo (inspirado na
 * referência: peso extra-bold geométrico + peso leve contemporâneo).
 */
export function GeRadioLogo({
  variant = 'full',
  tone = 'auto',
  showSubtitle = false,
  showSlogan = false,
  iconSize,
  className = '',
}: GeRadioLogoProps) {
  const geColor =
    tone === 'yellow'
      ? 'text-[#102C22]'
      : tone === 'green' || tone === 'dark'
        ? 'text-[#FFFFFF]'
        : tone === 'light'
          ? 'text-[#102C22]'
          : 'text-[#102C22] dark:text-[#FFFFFF]';

  const radioColor =
    tone === 'yellow'
      ? 'text-[#102C22]'
      : tone === 'green'
        ? 'text-[#FFC629]'
        : tone === 'dark'
          ? 'text-[#FFC629]'
          : tone === 'light'
            ? 'text-[#174C36]'
            : 'text-[#174C36] dark:text-[#8BCF36]';

  const subColor =
    tone === 'yellow'
      ? 'text-[#102C22]/80'
      : tone === 'green' || tone === 'dark'
        ? 'text-[#F7F5EE]/80'
        : tone === 'light'
          ? 'text-[#374E44]'
          : 'text-[#586F64] dark:text-[#9CB4A8]';

  const sloganColor =
    tone === 'yellow'
      ? 'text-[#102C22]'
      : tone === 'green' || tone === 'dark'
        ? 'text-[#8BCF36]'
        : tone === 'light'
          ? 'text-[#174C36]'
          : 'text-[#174C36] dark:text-[#FFC629]';

  if (variant === 'icon') {
    return <GeRadioMark size={iconSize || 40} tone={tone} className={className} />;
  }

  if (variant === 'stacked') {
    return (
      <div className={`flex flex-col items-start select-none ${className}`}>
        <div className="font-display leading-[0.88] tracking-[-0.04em]">
          <span className={`block text-5xl sm:text-6xl font-extrabold ${geColor}`}>
            Ge
          </span>
          <span className={`block text-4xl sm:text-5xl font-light ${radioColor}`}>
            Rádio
          </span>
        </div>
        {showSubtitle && (
          <span className={`mt-3 font-display text-[11px] font-bold tracking-[0.18em] ${subColor}`}>
            {BRAND_COPY.subtitle}
          </span>
        )}
        {showSlogan && (
          <span className={`mt-1.5 font-display text-xs font-semibold tracking-[0.08em] ${sloganColor}`}>
            {BRAND_COPY.slogan}
          </span>
        )}
      </div>
    );
  }

  const markPx = iconSize ?? (variant === 'compact' ? 34 : 40);

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <GeRadioMark size={markPx} tone={tone} />
      <span className="flex flex-col leading-none min-w-0">
        <span
          className={`font-display tracking-[-0.03em] whitespace-nowrap ${
            variant === 'compact' ? 'text-xl' : 'text-[22px]'
          }`}
        >
          <span className={`font-extrabold ${geColor}`}>Ge</span>
          <span className={`font-normal ${radioColor}`}>Rádio</span>
        </span>
        {showSubtitle && (
          <span
            className={`mt-1 font-display text-[10px] font-semibold tracking-[0.12em] whitespace-nowrap tabular-nums ${subColor}`}
          >
            {BRAND_COPY.subtitle}
          </span>
        )}
        {showSlogan && (
          <span
            className={`mt-0.5 font-display text-[10px] font-bold tracking-[0.06em] whitespace-nowrap ${sloganColor}`}
          >
            {BRAND_COPY.slogan}
          </span>
        )}
      </span>
    </span>
  );
}
