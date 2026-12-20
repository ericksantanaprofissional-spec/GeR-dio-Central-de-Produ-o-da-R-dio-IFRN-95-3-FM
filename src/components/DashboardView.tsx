import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { EpisodeRecord, ProgramId } from '../types';
import { PROGRAM_META } from '../lib/editorialRules';
import {
  BRAND_COPY,
  PICTOGRAM_LABELS,
  PROGRAM_BRAND,
  type PictogramName,
} from '../lib/brandTokens';
import { GeRadioPictogram } from './brand/GeRadioPictograms';
import {
  GeRadioHeroMosaic,
  GeRadioProgramAccentBand,
  GeRadioStripMosaic,
} from './brand/GeRadioMosaic';

interface DashboardViewProps {
  episodes: EpisodeRecord[];
  onStartNew: (programId: ProgramId) => void;
  onOpenEpisode: (episode: EpisodeRecord) => void;
  onOpenHistory: () => void;
}

const PROGRAM_ORDER: ProgramId[] = [
  'ifrn_assunto',
  'agende_se',
  'responde_repassa',
  'plano_sequencia',
];

const STATUS_LABELS: Record<EpisodeRecord['status'], string> = {
  rascunho: 'Rascunho',
  em_revisao: 'Em revisão',
  finalizado: 'Finalizado',
};

const ALL_PICTOGRAMS: PictogramName[] = [
  'microphone',
  'soundwaves',
  'antenna',
  'script',
  'calendar',
  'clapperboard',
  'dialogue',
  'question',
  'newspaper',
  'agenda',
  'ai_assist',
  'archive',
];

export function DashboardView({
  episodes,
  onStartNew,
  onOpenEpisode,
  onOpenHistory,
}: DashboardViewProps) {
  const recent = [...episodes]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 6);

  return (
    <div className="space-y-10">
      {/* Expressive Brand Hero with Modular Geometric Mosaic */}
      <section className="grid gap-8 lg:grid-cols-[1.08fr_1fr] items-stretch">
        <div className="flex flex-col justify-between gap-6 py-1">
          <div className="space-y-4">
            <p className="font-display text-xs font-bold tracking-[0.16em] text-[#174C36] dark:text-[#FFC629]">
              {BRAND_COPY.subtitle}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.05] text-[#102C22] dark:text-[#F7F5EE]">
              Produção radiofônica com clareza, fontes e ritmo de estúdio.
            </h1>
            <p className="max-w-xl text-sm sm:text-base text-[#374E44] dark:text-[#D4DFD8] leading-relaxed">
              Crie, revise e valide roteiros dos quatro programas da emissora em uma plataforma guiada pelas diretrizes editoriais oficiais e pela rastreabilidade de documentos.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onStartNew('plano_sequencia')}
                className="gr-btn-primary px-5 py-2.5 text-sm whitespace-nowrap shrink-0"
              >
                Novo Plano Sequência
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenHistory}
                className="gr-btn-secondary px-4 py-2.5 text-sm whitespace-nowrap shrink-0"
              >
                Abrir biblioteca ({episodes.length})
              </button>
            </div>
            <p className="font-display text-xs font-bold tracking-[0.1em] text-[#586F64] dark:text-[#9CB4A8]">
              {BRAND_COPY.slogan}
            </p>
          </div>
        </div>

        {/* Poster-grade GeRádio Mosaic Anchor */}
        <div className="flex items-stretch">
          <GeRadioHeroMosaic onSelectProgram={onStartNew} />
        </div>
      </section>

      {/* Four Program Modules — Distinct color identity & geometric pictogram tile */}
      <section aria-labelledby="modules-title" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#DCD8CB] dark:border-[#255240] pb-3">
          <h2 id="modules-title" className="text-xl font-bold text-[#102C22] dark:text-[#F7F5EE]">
            Programas da emissora
          </h2>
          <span className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
            4 módulos editoriais independentes
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {PROGRAM_ORDER.map((programId) => {
            const meta = PROGRAM_META[programId];
            const brand = PROGRAM_BRAND[programId];
            const count = episodes.filter((e) => e.programId === programId).length;

            return (
              <article
                key={programId}
                className={`group flex flex-col justify-between overflow-hidden rounded-lg border border-[#DCD8CB] dark:border-[#255240] bg-white dark:bg-[#15362A] transition-colors ${brand.cardHoverClass}`}
              >
                <GeRadioProgramAccentBand programId={programId} height={8} />

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <GeRadioPictogram
                        name={brand.pictogram}
                        size={60}
                        className="rounded-[4px] transition-transform duration-200 group-hover:scale-[1.03]"
                        title={meta.name}
                      />
                      <span className="text-xs text-[#586F64] dark:text-[#9CB4A8] tabular-nums text-right">
                        {meta.durationNote}
                      </span>
                    </div>

                    <div>
                      <p className={`text-xs font-bold tracking-wide ${brand.textClass}`}>
                        {brand.editorialLabel}
                        {meta.isNew ? ' · Novidade' : ''}
                      </p>
                      <h3 className="mt-1 text-xl font-extrabold tracking-tight text-[#102C22] dark:text-[#F7F5EE]">
                        {meta.name}
                      </h3>
                      <p className="mt-2 text-sm text-[#374E44] dark:text-[#D4DFD8] leading-relaxed">
                        {meta.shortDesc}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#E8E4D8] dark:border-[#255240] pt-4">
                    <span className="text-xs text-[#586F64] dark:text-[#9CB4A8] tabular-nums">
                      {count === 0
                        ? 'Nenhuma produção salva'
                        : `${count} produção(ões) salva(s)`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onStartNew(programId)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${brand.buttonClass}`}
                    >
                      Novo roteiro
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Recent Drafts / History */}
      <section aria-labelledby="recent-title" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id="recent-title" className="text-xl font-bold text-[#102C22] dark:text-[#F7F5EE]">
            Rascunhos recentes e histórico
          </h2>
          <button
            type="button"
            onClick={onOpenHistory}
            className="text-xs font-semibold text-[#174C36] dark:text-[#8BCF36] hover:underline whitespace-nowrap"
          >
            Abrir biblioteca completa
          </button>
        </div>

        <div className="gr-card overflow-hidden">
          {recent.length === 0 ? (
            <div className="p-8 text-center space-y-4">
              <div className="mx-auto max-w-md overflow-hidden rounded-md border border-[#DCD8CB] dark:border-[#255240]">
                <GeRadioStripMosaic tiles={['microphone', 'script', 'soundwaves', 'agenda', 'clapperboard']} />
              </div>
              <p className="text-sm text-[#586F64] dark:text-[#9CB4A8]">
                Nenhum roteiro salvo ainda. Escolha um programa acima para iniciar a primeira produção.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8E4D8] dark:divide-[#255240]">
              {recent.map((ep) => {
                const brand = PROGRAM_BRAND[ep.programId];
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => onOpenEpisode(ep)}
                    className="flex w-full items-center gap-3.5 px-5 py-3.5 text-left hover:bg-[#FBF9F4] dark:hover:bg-[#1B4234]/60 transition-colors"
                  >
                    <GeRadioPictogram
                      name={brand.pictogram}
                      size={36}
                      className="rounded-[4px] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-[#102C22] dark:text-[#F7F5EE]">
                        {ep.title || ep.themeOrSubject || 'Roteiro sem título'}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#586F64] dark:text-[#9CB4A8] tabular-nums">
                        <span className={`font-semibold ${brand.textClass}`}>
                          {PROGRAM_META[ep.programId].name}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            ep.status === 'finalizado'
                              ? 'text-[#174C36] dark:text-[#8BCF36] font-semibold'
                              : ep.status === 'em_revisao'
                                ? 'text-[#B54E00] dark:text-[#FFC629] font-semibold'
                                : 'text-[#374E44] dark:text-[#D4DFD8]'
                          }
                        >
                          {STATUS_LABELS[ep.status]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{ep.sources.length} fonte(s)</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Atualizado em {new Date(ep.updatedAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#174C36] dark:text-[#8BCF36] shrink-0">
                      Continuar
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <p className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
          Os roteiros e fontes desta versão ficam salvos localmente neste navegador (sem sincronização automática entre dispositivos). Exporte um backup JSON em Configurações quando precisar.
        </p>
      </section>

      {/* Visual Identity System Ribbon — GeRádio 12 Geometric Pictograms */}
      <section aria-labelledby="identity-strip-title" className="space-y-3 pt-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="identity-strip-title" className="text-sm font-bold text-[#102C22] dark:text-[#F7F5EE]">
            Linguagem visual do GeRádio
          </h2>
          <span className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
            12 pictogramas geométricos da Rádio IFRN 95,3 FM
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 overflow-hidden rounded-lg border border-[#DCD8CB] dark:border-[#255240]">
          {ALL_PICTOGRAMS.map((name) => (
            <div
              key={name}
              title={PICTOGRAM_LABELS[name]}
              className="aspect-square overflow-hidden"
            >
              <GeRadioPictogram
                name={name}
                size="100%"
                className="h-full w-full"
                title={PICTOGRAM_LABELS[name]}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
