import React from 'react';
import { ArrowRight, Calendar, Film, HelpCircle, Newspaper } from 'lucide-react';
import type { EpisodeRecord, ProgramId } from '../types';
import { PROGRAM_META } from '../lib/editorialRules';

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

const PROGRAM_ICONS: Record<ProgramId, typeof Newspaper> = {
  ifrn_assunto: Newspaper,
  agende_se: Calendar,
  responde_repassa: HelpCircle,
  plano_sequencia: Film,
};

const STATUS_LABELS: Record<EpisodeRecord['status'], string> = {
  rascunho: 'Rascunho',
  em_revisao: 'Em revisão',
  finalizado: 'Finalizado',
};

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
    <div className="space-y-8">
      {/* Institutional Hero Heading */}
      <section className="space-y-2 border-b border-[#E2E6E1] pb-6">
        <p className="text-xs font-semibold tracking-wider text-[#0D6B3A]">
          RÁDIO IFRN 95,3 FM
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#141816] sm:text-4xl">
          Central de Produção — Gerador de Roteiros
        </h1>
        <p className="max-w-2xl text-sm text-[#525B55] leading-relaxed">
          Selecione um programa para iniciar um roteiro com base nas diretrizes editoriais oficiais, anexar fontes de referência para conferência e validar as regras de locução antes de ir ao ar.
        </p>
      </section>

      {/* Four Program Modules */}
      <section aria-labelledby="modules-title" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="modules-title" className="text-lg font-bold text-[#141816]">
            Programas da emissora
          </h2>
          <span className="text-xs text-[#68726B]">4 módulos independentes</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {PROGRAM_ORDER.map((programId) => {
            const meta = PROGRAM_META[programId];
            const Icon = PROGRAM_ICONS[programId];
            const count = episodes.filter((e) => e.programId === programId).length;
            const isFeatured = Boolean(meta.isNew);

            return (
              <div
                key={programId}
                className={`flex flex-col justify-between rounded-lg border p-6 transition-colors ${
                  isFeatured
                    ? 'border-[#0D6B3A]/60 bg-[#F3F8F5]'
                    : 'border-[#DDE1DC] bg-white hover:border-[#BFC7BF]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs font-semibold">
                      <Icon
                        className={`h-4 w-4 ${
                          isFeatured ? 'text-[#0D6B3A]' : 'text-[#525B55]'
                        }`}
                      />
                      <span className={isFeatured ? 'text-[#0D6B3A]' : 'text-[#5E6760]'}>
                        {meta.tagline}
                      </span>
                    </div>
                    <span className="text-xs text-[#68726B] tabular-nums">
                      {meta.durationNote}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-[#141816]">{meta.name}</h3>
                    <p className="mt-1.5 text-sm text-[#4A534D] leading-relaxed">
                      {meta.shortDesc}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#E3E7E2] pt-4">
                  <span className="text-xs text-[#68726B] tabular-nums">
                    {count === 0
                      ? 'Nenhuma produção salva'
                      : `${count} produção(ões) salva(s)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartNew(programId)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isFeatured
                        ? 'bg-[#0D6B3A] text-white hover:bg-[#09522C]'
                        : 'bg-[#141816] text-white hover:bg-[#2A312D]'
                    }`}
                  >
                    Novo roteiro
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Drafts / History */}
      <section aria-labelledby="recent-title" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id="recent-title" className="text-lg font-bold text-[#141816]">
            Rascunhos recentes e histórico
          </h2>
          <button
            type="button"
            onClick={onOpenHistory}
            className="text-xs font-semibold text-[#0D6B3A] hover:underline whitespace-nowrap"
          >
            Abrir biblioteca completa
          </button>
        </div>

        <div className="rounded-lg border border-[#DDE1DC] bg-white overflow-hidden">
          {recent.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#68726B]">
              Nenhum roteiro salvo ainda. Escolha um programa acima para iniciar a primeira produção.
            </div>
          ) : (
            <div className="divide-y divide-[#ECEFED]">
              {recent.map((ep) => (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => onOpenEpisode(ep)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-[#FAFBF9] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[#141816]">
                      {ep.title || ep.themeOrSubject || 'Roteiro sem título'}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#68726B] tabular-nums">
                      <span className="font-medium text-[#3C443F]">
                        {PROGRAM_META[ep.programId].name}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          ep.status === 'finalizado'
                            ? 'text-[#0D6B3A] font-semibold'
                            : ep.status === 'em_revisao'
                              ? 'text-[#B45309] font-semibold'
                              : 'text-[#525B55]'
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
                  <span className="text-xs font-semibold text-[#0D6B3A] shrink-0">
                    Continuar
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <p className="text-xs text-[#68726B]">
          Os roteiros e fontes desta versão ficam salvos localmente neste navegador (sem sincronização automática entre dispositivos). Você pode exportar um backup JSON em Configurações.
        </p>
      </section>
    </div>
  );
}
