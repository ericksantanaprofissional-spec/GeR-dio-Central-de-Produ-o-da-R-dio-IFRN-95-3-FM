import React, { useMemo, useState } from 'react';
import { Copy, FolderOpen, Search, Trash2, FileText } from 'lucide-react';
import type { EpisodeRecord, EpisodeStatus, ProgramId } from '../types';
import { PROGRAM_META } from '../lib/editorialRules';
import { ConfirmDialog } from './ConfirmDialog';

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
      <div className="border-b border-[#E2E6E1] pb-4">
        <h1 className="text-2xl font-bold text-[#141816]">Biblioteca e Histórico</h1>
        <p className="mt-1 text-sm text-[#525B55]">
          Consulte, filtre, duplique ou abra roteiros salvos e seus materiais de referência. Armazenamento local neste navegador.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 md:grid-cols-[1fr_200px_170px_160px] rounded-lg border border-[#DDE1DC] bg-white p-4">
        <div>
          <label htmlFor="hist-search" className="block text-xs font-semibold text-[#343C37] mb-1">
            Buscar por tema, título ou trecho
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#8A928C]" />
            <input
              id="hist-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar produções..."
              className="w-full rounded-md border border-[#CFD5CE] pl-9 pr-3 py-2 text-sm text-[#141816] focus:border-[#0D6B3A] focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label htmlFor="hist-prog" className="block text-xs font-semibold text-[#343C37] mb-1">
            Programa
          </label>
          <select
            id="hist-prog"
            value={programFilter}
            onChange={(e) => setProgramFilter(e.target.value as ProgramId | 'todos')}
            className="w-full rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-sm text-[#141816]"
          >
            <option value="todos">Todos os programas</option>
            <option value="ifrn_assunto">IFRN É o Assunto</option>
            <option value="agende_se">Agende-se</option>
            <option value="responde_repassa">Responde ou Repassa</option>
            <option value="plano_sequencia">Plano Sequência</option>
          </select>
        </div>
        <div>
          <label htmlFor="hist-status" className="block text-xs font-semibold text-[#343C37] mb-1">
            Status
          </label>
          <select
            id="hist-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as EpisodeStatus | 'todos')}
            className="w-full rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-sm text-[#141816]"
          >
            <option value="todos">Todos</option>
            <option value="rascunho">Rascunho</option>
            <option value="em_revisao">Em revisão</option>
            <option value="finalizado">Finalizado</option>
          </select>
        </div>
        <div>
          <label htmlFor="hist-date" className="block text-xs font-semibold text-[#343C37] mb-1">
            Data
          </label>
          <input
            id="hist-date"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-sm text-[#141816] tabular-nums"
          />
        </div>
      </div>

      {/* Table (Desktop) & Cards (Mobile) */}
      <div className="rounded-lg border border-[#DDE1DC] bg-white overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#68726B]">
            Nenhum roteiro encontrado com os filtros aplicados.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-[#E5E8E4] bg-[#FAFBF9] text-xs font-semibold text-[#525B55]">
                  <tr>
                    <th className="px-4 py-3">Título / Tema</th>
                    <th className="px-4 py-3">Programa</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Fontes</th>
                    <th className="px-4 py-3">Criação / Alteração</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFED]">
                  {filtered.map((ep) => (
                    <tr key={ep.id} className="hover:bg-[#FAFBF9]">
                      <td className="px-4 py-3 font-medium text-[#141816] max-w-xs truncate">
                        {ep.title || ep.themeOrSubject || 'Roteiro sem título'}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#3C443F] whitespace-nowrap">
                        {PROGRAM_META[ep.programId].name}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        <span
                          className={
                            ep.status === 'finalizado'
                              ? 'font-semibold text-[#0D6B3A]'
                              : ep.status === 'em_revisao'
                                ? 'font-semibold text-[#B45309]'
                                : 'text-[#525B55]'
                          }
                        >
                          {STATUS_LABELS[ep.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums">
                        <button
                          type="button"
                          onClick={() => setSourcesTarget(ep)}
                          className="inline-flex items-center gap-1 text-[#0D6B3A] hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {ep.sources.length}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#68726B] tabular-nums whitespace-nowrap">
                        {new Date(ep.createdAt).toLocaleDateString('pt-BR')} ·{' '}
                        {new Date(ep.updatedAt).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenEpisode(ep)}
                            aria-label={`Abrir ${ep.title || ep.themeOrSubject}`}
                            className="inline-flex items-center gap-1 rounded border border-[#CFD5CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141816] hover:bg-[#F2F4F1]"
                          >
                            <FolderOpen className="h-3.5 w-3.5" />
                            Abrir
                          </button>
                          <button
                            type="button"
                            onClick={() => setDupTarget(ep)}
                            aria-label={`Duplicar ${ep.title || ep.themeOrSubject}`}
                            className="rounded p-1.5 text-[#525B55] hover:bg-[#ECEFED]"
                            title="Duplicar produção"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ep)}
                            aria-label={`Excluir ${ep.title || ep.themeOrSubject}`}
                            className="rounded p-1.5 text-[#B91C1C] hover:bg-[#FEE2E2]/60"
                            title="Excluir"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[#ECEFED] md:hidden">
              {filtered.map((ep) => (
                <div key={ep.id} className="p-4 space-y-2.5">
                  <div className="text-sm font-semibold text-[#141816] break-words">
                    {ep.title || ep.themeOrSubject || 'Roteiro sem título'}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#68726B] tabular-nums">
                    <span className="font-medium text-[#3C443F]">{PROGRAM_META[ep.programId].name}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        ep.status === 'finalizado'
                          ? 'font-semibold text-[#0D6B3A]'
                          : ep.status === 'em_revisao'
                            ? 'font-semibold text-[#B45309]'
                            : 'text-[#525B55]'
                      }
                    >
                      {STATUS_LABELS[ep.status]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setSourcesTarget(ep)}
                      className="text-[#0D6B3A] underline"
                    >
                      {ep.sources.length} fonte(s)
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-[#68726B] tabular-nums">
                      Atualizado em {new Date(ep.updatedAt).toLocaleDateString('pt-BR')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenEpisode(ep)}
                        className="inline-flex items-center gap-1 rounded border border-[#CFD5CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141816]"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        Abrir
                      </button>
                      <button
                        type="button"
                        onClick={() => setDupTarget(ep)}
                        aria-label={`Duplicar ${ep.title || ep.themeOrSubject}`}
                        className="rounded border border-[#E2E6E1] p-1.5 text-[#525B55]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(ep)}
                        aria-label={`Excluir ${ep.title || ep.themeOrSubject}`}
                        className="rounded border border-[#EBC8C8] p-1.5 text-[#B91C1C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Duplicate dialog — MUST ask whether to duplicate sources */}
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
              className="rounded-md px-3 py-2 text-xs font-medium text-[#525B55] hover:bg-[#ECEFED]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (dupTarget) onDuplicate(dupTarget, false);
                setDupTarget(null);
              }}
              className="rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-xs font-semibold text-[#141816] hover:bg-[#F2F4F1]"
            >
              Duplicar sem fontes
            </button>
            <button
              type="button"
              onClick={() => {
                if (dupTarget) onDuplicate(dupTarget, true);
                setDupTarget(null);
              }}
              className="rounded-md bg-[#0D6B3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09522C]"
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
              className="rounded-md px-3 py-2 text-xs font-medium text-[#525B55] hover:bg-[#ECEFED]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (deleteTarget) onDelete(deleteTarget.id);
                setDeleteTarget(null);
              }}
              className="rounded-md bg-[#B91C1C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#991B1B]"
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
            className="rounded-md bg-[#141816] px-4 py-2 text-xs font-semibold text-white"
          >
            Fechar
          </button>
        }
      >
        {sourcesTarget && sourcesTarget.sources.length === 0 ? (
          <p className="text-xs text-[#68726B]">Nenhuma fonte vinculada a este roteiro.</p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {sourcesTarget?.sources.map((src) => (
              <div key={src.id} className="rounded-md border border-[#E2E6E1] p-3 text-xs space-y-1">
                <div className="font-semibold text-[#141816]">{src.title}</div>
                <div className="text-[#68726B]">
                  {src.type} · {src.status}
                  {src.url ? ` · ${src.url}` : ''}
                </div>
                {src.extractedText && (
                  <p className="text-[#3C443F] line-clamp-3">{src.extractedText}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
