import React, { useMemo, useState } from 'react';
import { Copy, FolderOpen, Search, Trash2, FileText } from 'lucide-react';
import type { EpisodeRecord, EpisodeStatus, ProgramId } from '../types';
import { PROGRAM_META } from '../lib/editorialRules';
import { PROGRAM_BRAND } from '../lib/brandTokens';
import { ConfirmDialog } from './ConfirmDialog';
import { GeRadioPictogram } from './brand/GeRadioPictograms';
import { GeRadioStripMosaic } from './brand/GeRadioMosaic';

interface HistoryViewProps {
  episodes: EpisodeRecord[];
  onOpenEpisode: (episode: EpisodeRecord) => void;
  onDuplicate: (episode: EpisodeRecord, includeSources: boolean) => void;
  onDelete: (id: string) => void;
}

const STATUS_LABELS: Record<EpisodeStatus, string> = {
  rascunho: 'Rascunho',
  em_revisao: 'Em revisão',
  finalizado: 'Finalizado',
};

export function HistoryView({
  episodes,
  onOpenEpisode,
  onDuplicate,
  onDelete,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState<ProgramId | 'todos'>('todos');
  const [statusFilter, setStatusFilter] = useState<EpisodeStatus | 'todos'>('todos');
  const [dateFilter, setDateFilter] = useState('');
  const [dupTarget, setDupTarget] = useState<EpisodeRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EpisodeRecord | null>(null);
  const [sourcesTarget, setSourcesTarget] = useState<EpisodeRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...episodes]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter((ep) => {
        if (programFilter !== 'todos' && ep.programId !== programFilter) return false;
        if (statusFilter !== 'todos' && ep.status !== statusFilter) return false;
        if (dateFilter && !ep.updatedAt.startsWith(dateFilter) && !ep.createdAt.startsWith(dateFilter)) {
          return false;
        }
        if (q) {
          const hay = `${ep.title} ${ep.themeOrSubject} ${ep.scriptText}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [episodes, search, programFilter, statusFilter, dateFilter]);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#DCD8CB] dark:border-[#255240] pb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <GeRadioPictogram name="archive" size={44} className="rounded-[4px]" />
          <div>
            <h1 className="text-2xl font-extrabold text-[#102C22] dark:text-[#F7F5EE]">
              Biblioteca e Histórico
            </h1>
            <p className="mt-0.5 text-sm text-[#586F64] dark:text-[#9CB4A8]">
              Consulte, filtre, duplique ou abra roteiros salvos e seus materiais de referência. Armazenamento local neste navegador.
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold text-[#586F64] dark:text-[#9CB4A8] tabular-nums">
          {filtered.length} de {episodes.length} produção(ões)
        </span>
      </div>

      {/* Filters */}
      <div className="gr-card grid gap-3 md:grid-cols-[1fr_200px_170px_160px] p-4">
        <div>
          <label htmlFor="hist-search" className="gr-label">
            Buscar por tema, título ou trecho
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#586F64] dark:text-[#9CB4A8]" />
            <input
              id="hist-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar produções..."
              className="gr-input pl-9"
            />
          </div>
        </div>
        <div>
          <label htmlFor="hist-prog" className="gr-label">
            Programa
          </label>
          <select
            id="hist-prog"
            value={programFilter}
            onChange={(e) => setProgramFilter(e.target.value as ProgramId | 'todos')}
            className="gr-input"
          >
            <option value="todos">Todos os programas</option>
            <option value="ifrn_assunto">IFRN É o Assunto</option>
            <option value="agende_se">Agende-se</option>
            <option value="responde_repassa">Responde ou Repassa</option>
            <option value="plano_sequencia">Plano Sequência</option>
          </select>
        </div>
        <div>
          <label htmlFor="hist-status" className="gr-label">
            Status
          </label>
          <select
            id="hist-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as EpisodeStatus | 'todos')}
            className="gr-input"
          >
            <option value="todos">Todos</option>
            <option value="rascunho">Rascunho</option>
            <option value="em_revisao">Em revisão</option>
            <option value="finalizado">Finalizado</option>
          </select>
        </div>
        <div>
          <label htmlFor="hist-date" className="gr-label">
            Data
          </label>
          <input
            id="hist-date"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="gr-input tabular-nums"
          />
        </div>
      </div>

      {/* Table (Desktop) & Cards (Mobile) */}
      <div className="gr-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center space-y-4">
            <div className="mx-auto max-w-sm overflow-hidden rounded-md border border-[#DCD8CB] dark:border-[#255240]">
              <GeRadioStripMosaic tiles={['archive', 'script', 'microphone', 'soundwaves', 'antenna']} />
            </div>
            <p className="text-sm text-[#586F64] dark:text-[#9CB4A8]">
              Nenhum roteiro encontrado com os filtros aplicados.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-[#E8E4D8] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] text-xs font-semibold text-[#586F64] dark:text-[#9CB4A8]">
                  <tr>
                    <th className="px-4 py-3">Título / Tema</th>
                    <th className="px-4 py-3">Programa</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Fontes</th>
                    <th className="px-4 py-3">Criação / Alteração</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E4D8] dark:divide-[#255240]">
                  {filtered.map((ep) => {
                    const brand = PROGRAM_BRAND[ep.programId];
                    return (
                      <tr key={ep.id} className="hover:bg-[#FBF9F4] dark:hover:bg-[#1B4234]/50 transition-colors">
                        <td className="px-4 py-3 font-medium text-[#102C22] dark:text-[#F7F5EE] max-w-xs truncate">
                          {ep.title || ep.themeOrSubject || 'Roteiro sem título'}
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            <GeRadioPictogram name={brand.pictogram} size={22} className="rounded-[3px]" />
                            <span className={`font-semibold ${brand.textClass}`}>
                              {PROGRAM_META[ep.programId].name}
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          <span
                            className={
                              ep.status === 'finalizado'
                                ? 'font-semibold text-[#174C36] dark:text-[#8BCF36]'
                                : ep.status === 'em_revisao'
                                  ? 'font-semibold text-[#B54E00] dark:text-[#FFC629]'
                                  : 'text-[#374E44] dark:text-[#D4DFD8]'
                            }
                          >
                            {STATUS_LABELS[ep.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums">
                          <button
                            type="button"
                            onClick={() => setSourcesTarget(ep)}
                            className="inline-flex items-center gap-1 font-semibold text-[#174C36] dark:text-[#8BCF36] hover:underline"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            {ep.sources.length}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#586F64] dark:text-[#9CB4A8] tabular-nums whitespace-nowrap">
                          {new Date(ep.createdAt).toLocaleDateString('pt-BR')} ·{' '}
                          {new Date(ep.updatedAt).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenEpisode(ep)}
                              aria-label={`Abrir ${ep.title || ep.themeOrSubject}`}
                              className="gr-btn-secondary px-2.5 py-1.5 text-xs"
                            >
                              <FolderOpen className="h-3.5 w-3.5" />
                              Abrir
                            </button>
                            <button
                              type="button"
                              onClick={() => setDupTarget(ep)}
                              aria-label={`Duplicar ${ep.title || ep.themeOrSubject}`}
                              className="rounded-md p-1.5 text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
                              title="Duplicar produção"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(ep)}
                              aria-label={`Excluir ${ep.title || ep.themeOrSubject}`}
                              className="rounded-md p-1.5 text-[#C12724] dark:text-[#FF7875] hover:bg-[#E53935]/10"
                              title="Excluir"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[#E8E4D8] dark:divide-[#255240] md:hidden">
              {filtered.map((ep) => {
                const brand = PROGRAM_BRAND[ep.programId];
                return (
                  <div key={ep.id} className="p-4 space-y-2.5">
                    <div className="flex items-start gap-3">
                      <GeRadioPictogram name={brand.pictogram} size={32} className="rounded-[4px] mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-[#102C22] dark:text-[#F7F5EE] break-words">
                          {ep.title || ep.themeOrSubject || 'Roteiro sem título'}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#586F64] dark:text-[#9CB4A8] tabular-nums">
                          <span className={`font-semibold ${brand.textClass}`}>
                            {PROGRAM_META[ep.programId].name}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              ep.status === 'finalizado'
                                ? 'font-semibold text-[#174C36] dark:text-[#8BCF36]'
                                : ep.status === 'em_revisao'
                                  ? 'font-semibold text-[#B54E00] dark:text-[#FFC629]'
                                  : 'text-[#374E44] dark:text-[#D4DFD8]'
                            }
                          >
                            {STATUS_LABELS[ep.status]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => setSourcesTarget(ep)}
                            className="text-[#174C36] dark:text-[#8BCF36] font-medium underline"
                          >
                            {ep.sources.length} fonte(s)
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-[#586F64] dark:text-[#9CB4A8] tabular-nums">
                        Atualizado em {new Date(ep.updatedAt).toLocaleDateString('pt-BR')}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenEpisode(ep)}
                          className="gr-btn-secondary px-2.5 py-1.5 text-xs"
                        >
                          <FolderOpen className="h-3.5 w-3.5" />
                          Abrir
                        </button>
                        <button
                          type="button"
                          onClick={() => setDupTarget(ep)}
                          aria-label={`Duplicar ${ep.title || ep.themeOrSubject}`}
                          className="rounded-md border border-[#DCD8CB] dark:border-[#255240] p-1.5 text-[#374E44] dark:text-[#D4DFD8]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ep)}
                          aria-label={`Excluir ${ep.title || ep.themeOrSubject}`}
                          className="rounded-md border border-[#E53935]/40 p-1.5 text-[#C12724] dark:text-[#FF7875]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Duplicate dialog — asks whether to duplicate sources */}
      <ConfirmDialog
        open={Boolean(dupTarget)}
        title="Duplicar produção"
        description={`Você está duplicando "${dupTarget?.title || dupTarget?.themeOrSubject || 'Roteiro'}". Deseja copiar também os materiais de referência vinculados (${dupTarget?.sources.length || 0} fonte(s))?`}
        onClose={() => setDupTarget(null)}
        actions={
          <>
            <button
              type="button"
              onClick={() => setDupTarget(null)}
              className="rounded-md px-3 py-2 text-xs font-medium text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (dupTarget) onDuplicate(dupTarget, false);
                setDupTarget(null);
              }}
              className="gr-btn-secondary px-3 py-2 text-xs"
            >
              Duplicar sem fontes
            </button>
            <button
              type="button"
              onClick={() => {
                if (dupTarget) onDuplicate(dupTarget, true);
                setDupTarget(null);
              }}
              className="gr-btn-primary px-3.5 py-2 text-xs"
            >
              Duplicar com fontes
            </button>
          </>
        }
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir roteiro"
        description={`Tem certeza que deseja excluir permanentemente "${deleteTarget?.title || deleteTarget?.themeOrSubject || 'Roteiro'}"? Esta ação não pode ser desfeita.`}
        onClose={() => setDeleteTarget(null)}
        actions={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-md px-3 py-2 text-xs font-medium text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (deleteTarget) onDelete(deleteTarget.id);
                setDeleteTarget(null);
              }}
              className="rounded-md bg-[#E53935] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C12724]"
            >
              Excluir definitivamente
            </button>
          </>
        }
      />

      {/* View attached sources modal */}
      <ConfirmDialog
        open={Boolean(sourcesTarget)}
        title="Fontes vinculadas ao roteiro"
        description={sourcesTarget?.title || sourcesTarget?.themeOrSubject || ''}
        onClose={() => setSourcesTarget(null)}
        actions={
          <button
            type="button"
            onClick={() => setSourcesTarget(null)}
            className="gr-btn-ink px-4 py-2 text-xs"
          >
            Fechar
          </button>
        }
      >
        {sourcesTarget && sourcesTarget.sources.length === 0 ? (
          <p className="text-xs text-[#586F64] dark:text-[#9CB4A8]">Nenhuma fonte vinculada a este roteiro.</p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {sourcesTarget?.sources.map((src) => (
              <div
                key={src.id}
                className="rounded-md border border-[#E8E4D8] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] p-3 text-xs space-y-1"
              >
                <div className="font-semibold text-[#102C22] dark:text-[#F7F5EE]">{src.title}</div>
                <div className="text-[#586F64] dark:text-[#9CB4A8]">
                  {src.type} · {src.status}
                  {src.url ? ` · ${src.url}` : ''}
                </div>
                {src.extractedText && (
                  <p className="text-[#374E44] dark:text-[#D4DFD8] line-clamp-3">{src.extractedText}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
