import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Printer,
  RefreshCw,
  Save,
  XCircle,
} from 'lucide-react';
import type {
  EpisodeRecord,
  EpisodeStatus,
  RespondeRepassaForm,
  ValidationItem,
} from '../types';
import {
  canFinalizeEpisode,
  countSpokenWords,
  estimateDurationSeconds,
  formatDatePtBrExtenso,
  formatDuration,
  formatIfrnAssuntoDelivery,
  formatIsoDatePtBr,
} from '../lib/validators';
import { safeHref } from '../lib/urlSafety';
import { PROGRAM_META } from '../lib/editorialRules';
import { GeRadioPictogram } from './brand/GeRadioPictograms';

interface ScriptWorkspaceProps {
  episode: EpisodeRecord;
  validations: ValidationItem[];
  wordsPerMinute: number;
  isGenerating: boolean;
  onEpisodeChange: (next: EpisodeRecord) => void;
  onSave: (targetStatus?: EpisodeStatus) => void;
  onGenerate: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}

type InspectorTab = 'validacoes' | 'apoio' | 'fontes' | 'pendencias';

export function ScriptWorkspace({
  episode,
  validations,
  wordsPerMinute,
  isGenerating,
  onEpisodeChange,
  onSave,
  onGenerate,
  onNotify,
}: ScriptWorkspaceProps) {
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('validacoes');
  const [reviseInstruction, setReviseInstruction] = useState('');
  const [isRevising, setIsRevising] = useState(false);
  const [sectionKey, setSectionKey] = useState('');
  const [sectionInstruction, setSectionInstruction] = useState('');
  const [lastChangeSummary, setLastChangeSummary] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedDelivery, setCopiedDelivery] = useState(false);

  const spokenWords = useMemo(() => countSpokenWords(episode.scriptText), [episode.scriptText]);
  const estimatedSecs = useMemo(
    () => estimateDurationSeconds(episode.scriptText, wordsPerMinute),
    [episode.scriptText, wordsPerMinute]
  );
  const canFinalize = canFinalizeEpisode(validations);
  const errorCount = validations.filter((v) => !v.passed && v.severity === 'error').length;
  const warningCount = validations.filter((v) => !v.passed && v.severity === 'warning').length;

  const availableSections = useMemo(() => {
    const entries: Array<{ key: string; label: string; text: string }> = [];
    if (episode.sections) {
      const map: Record<string, string> = {
        titulo: 'Título',
        abertura: 'Abertura',
        lead: 'Lead',
        desenvolvimento: 'Desenvolvimento',
        fechamento: 'Fechamento',
        parte1: 'Parte 1 — Conteúdo principal',
        transicao: 'Transição',
        parte2: 'Parte 2 — Giro de notícias',
        encerramento: 'Encerramento',
      };
      Object.entries(episode.sections).forEach(([k, val]) => {
        if (val && val.trim()) {
          entries.push({ key: k, label: map[k] || k, text: val });
        }
      });
    }
    return entries;
  }, [episode.sections]);

  async function handleRevise(customInstruction?: string) {
    const instruction = (customInstruction || reviseInstruction).trim();
    if (!instruction || !episode.scriptText.trim()) {
      onNotify('Informe o que deseja revisar ou gere um roteiro primeiro.', 'error');
      return;
    }

    setIsRevising(true);
    setLastChangeSummary('');
    try {
      const resp = await fetch('/api/revise-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          programId: episode.programId,
          currentScript: episode.scriptText,
          instruction,
          wordsPerMinute,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Erro ao revisar roteiro.');

      onEpisodeChange({
        ...episode,
        scriptText: data.revisedText,
      });
      setLastChangeSummary(data.changeSummary || 'Revisão aplicada.');
      if (!customInstruction) setReviseInstruction('');
      onNotify('Revisão aplicada ao roteiro. Confira o texto antes de salvar.', 'success');
    } catch (err) {
      onNotify(
        err instanceof Error
          ? `${err.message} Seu texto anterior foi preservado.`
          : 'Erro de rede. Seu texto anterior foi preservado.',
        'error'
      );
    } finally {
      setIsRevising(false);
    }
  }

  async function handleRegenerateSection() {
    if (!sectionKey) {
      onNotify('Escolha qual seção deseja regenerar.', 'error');
      return;
    }
    const sec = availableSections.find((s) => s.key === sectionKey);
    if (!sec) return;
    if (!episode.scriptText.includes(sec.text.trim())) {
      await handleRevise(
        `Refaça apenas a parte referente a "${sec.label}"${
          sectionInstruction ? `: ${sectionInstruction}` : ', mantendo o restante idêntico.'
        }`
      );
      return;
    }

    setIsRevising(true);
    try {
      const resp = await fetch('/api/revise-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          programId: episode.programId,
          currentScript: episode.scriptText,
          selectedSectionName: sec.label,
          selectedSectionText: sec.text,
          instruction:
            sectionInstruction.trim() ||
            'Reescreva esta seção deixando a locução mais fluida e natural, sem alterar fatos.',
          wordsPerMinute,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Erro ao regenerar seção.');

      const replaced = episode.scriptText.replace(sec.text, data.revisedText);
      onEpisodeChange({
        ...episode,
        scriptText: replaced,
        sections: {
          ...episode.sections,
          [sec.key]: data.revisedText,
        },
      });
      setLastChangeSummary(`Seção "${sec.label}" atualizada: ${data.changeSummary}`);
      setSectionInstruction('');
      onNotify(`Seção "${sec.label}" regenerada sem alterar as demais partes.`, 'success');
    } catch (err) {
      onNotify(
        err instanceof Error
          ? `${err.message} O texto anterior foi mantido.`
          : 'Erro ao regenerar seção.',
        'error'
      );
    } finally {
      setIsRevising(false);
    }
  }

  function convertToUppercase() {
    if (!episode.scriptText.trim()) return;
    const updated = episode.scriptText
      .split('\n')
      .map((line) => line.toUpperCase())
      .join('\n');
    onEpisodeChange({ ...episode, scriptText: updated });
    onNotify('Texto convertido para letras maiúsculas.', 'success');
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(episode.scriptText);
      setCopied(true);
      onNotify('Roteiro copiado para a área de transferência.', 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Não foi possível copiar automaticamente. Selecione o texto e use Ctrl+C.', 'error');
    }
  }

  async function handleCopyDelivery() {
    try {
      await navigator.clipboard.writeText(formatIfrnAssuntoDelivery(episode));
      setCopiedDelivery(true);
      onNotify('Entrega completa (Título, Locução, 5W e Validade) copiada.', 'success');
      setTimeout(() => setCopiedDelivery(false), 1800);
    } catch {
      onNotify('Não foi possível copiar automaticamente. Use "Exportar .txt".', 'error');
    }
  }

  function handleDownloadTxt() {
    const progName = PROGRAM_META[episode.programId].name;
    let content = '';

    if (episode.programId === 'ifrn_assunto') {
      const blocks = [formatIfrnAssuntoDelivery(episode)];
      if (episode.consultedSources.length > 0) {
        blocks.push(
          '',
          'FONTES CONSULTADAS (USO EDITORIAL):',
          ...episode.consultedSources.map(
            (s) => `- ${s.title}${s.url ? ` (${s.url})` : ''}: ${s.supportedInfo}`
          )
        );
      }
      content = blocks.join('\n');
    } else {
      const lines = [
        `GeRádio — RÁDIO IFRN 95,3 FM — ${progName.toUpperCase()}`,
        `TÍTULO: ${episode.title || episode.themeOrSubject || 'SEM TÍTULO'}`,
        `STATUS: ${episode.status.toUpperCase().replace('_', ' ')}`,
        `DURAÇÃO ESTIMADA (${wordsPerMinute} ppm): ${formatDuration(estimatedSecs)}`,
      ];
      if (episode.validityDate) {
        lines.push(`DATA DE VALIDADE: ${formatIsoDatePtBr(episode.validityDate)}`);
      }
      lines.push('', '--- ROTEIRO DE LOCUÇÃO ---', '', episode.scriptText, '');

      if (episode.consultedSources.length > 0) {
        lines.push('--- FONTES CONSULTADAS ---');
        episode.consultedSources.forEach((s) => {
          lines.push(`- ${s.title}${s.url ? ` (${s.url})` : ''}: ${s.supportedInfo}`);
        });
      }
      content = lines.join('\n');
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `roteiro-${episode.programId}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Arquivo .txt exportado.', 'success');
  }

  function handleFinalizeClick() {
    if (!canFinalize) {
      setInspectorTab('validacoes');
      onNotify(
        `Não é possível finalizar enquanto houver ${errorCount} pendência(s) obrigatória(s).`,
        'error'
      );
      return;
    }
    onSave('finalizado');
  }

  const prog = PROGRAM_META[episode.programId];

  return (
    <section className="gr-card overflow-hidden">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E4D8] dark:border-[#255240] px-5 py-4">
        <div className="flex items-center gap-3">
          <GeRadioPictogram name="script" size={34} className="rounded-[4px]" />
          <div>
            <h2 className="text-base font-bold text-[#102C22] dark:text-[#F7F5EE]">
              Roteiro de Locução e Revisão
            </h2>
            <p className="mt-0.5 text-xs text-[#586F64] dark:text-[#9CB4A8] tabular-nums">
              {spokenWords} palavras faladas · Tempo estimado {formatDuration(estimatedSecs)} ({wordsPerMinute} ppm) · Meta: {prog.durationNote}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGenerate}
            disabled={isGenerating}
            className="gr-btn-primary px-3.5 py-2 text-xs disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isGenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <GeRadioPictogram name="ai_assist" size={16} className="rounded-[2px]" />
            )}
            {isGenerating ? 'Gerando...' : episode.scriptText ? 'Gerar novamente' : 'Gerar roteiro'}
          </button>

          <button
            type="button"
            onClick={() => onSave('rascunho')}
            className="gr-btn-secondary px-3 py-2 text-xs whitespace-nowrap shrink-0"
          >
            <Save className="h-3.5 w-3.5" />
            Salvar rascunho
          </button>

          <button
            type="button"
            onClick={handleFinalizeClick}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              canFinalize
                ? 'border border-[#2E8B3C] bg-[#2E8B3C]/12 text-[#174C36] dark:border-[#8BCF36] dark:bg-[#8BCF36]/15 dark:text-[#8BCF36] hover:bg-[#2E8B3C]/20'
                : 'border border-[#E53935]/40 bg-[#E53935]/10 text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#E53935]/20'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Finalizar ({errorCount > 0 ? `${errorCount} erro(s)` : 'Pronto'})
          </button>
        </div>
      </div>

      {/* Print-only clean studio header */}
      <div className="hidden print-only mb-4 border-b border-black pb-2">
        <div className="text-xs font-bold tracking-wide">
          {episode.programId === 'ifrn_assunto'
            ? 'GeRádio · IFRN É O ASSUNTO — RÁDIO IFRN 95,3 FM'
            : `GeRádio · RÁDIO IFRN 95,3 FM — ${prog.name.toUpperCase()}`}
        </div>
        <div className="text-lg font-bold mt-1">
          TÍTULO: {(episode.title || episode.themeOrSubject || 'SEM TÍTULO').toUpperCase()}
        </div>
        <div className="text-xs mt-1">
          Duração estimada: {formatDuration(estimatedSecs)}
          {episode.programId === 'ifrn_assunto'
            ? ` | DATA DE VALIDADE: ${formatDatePtBrExtenso(episode.validityDate)}`
            : episode.validityDate
              ? ` | Validade: ${formatIsoDatePtBr(episode.validityDate)}`
              : ''}
        </div>
      </div>

      {/* Split Workspace: Focused Editor (Left) + Inspector (Right) */}
      <div className="grid lg:grid-cols-[1.45fr_1fr]">
        {/* Editor Column — calm, distraction-free */}
        <div className="p-5 lg:border-r border-[#E8E4D8] dark:border-[#255240] space-y-4">
          {episode.programId === 'ifrn_assunto' && (
            <div className="no-print">
              <label htmlFor="script-title-input" className="gr-label text-[11px]">
                TÍTULO (curto, objetivo, em LETRAS MAIÚSCULAS)
              </label>
              <input
                id="script-title-input"
                type="text"
                value={episode.title}
                onChange={(e) => onEpisodeChange({ ...episode, title: e.target.value })}
                placeholder="Ex.: IFRN ABRE SELEÇÃO PARA MONITORIA DE MATEMÁTICA"
                className="gr-input font-mono text-xs font-semibold uppercase bg-[#FBF9F4] dark:bg-[#102C22]"
              />
            </div>
          )}

          <div className="no-print flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="script-editor-area"
              className="text-xs font-semibold text-[#374E44] dark:text-[#D4DFD8] whitespace-nowrap"
            >
              Locução (MAIÚSCULAS, / pausa, // fim)
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={convertToUppercase}
                className="rounded border border-[#DCD8CB] dark:border-[#255240] px-2 py-1 text-[11px] font-medium text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
              >
                MAIÚSCULAS
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded border border-[#DCD8CB] dark:border-[#255240] px-2 py-1 text-[11px] font-medium text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
              >
                {copied ? <Check className="h-3 w-3 text-[#2E8B3C] dark:text-[#8BCF36]" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
              {episode.programId === 'ifrn_assunto' && (
                <button
                  type="button"
                  onClick={() => void handleCopyDelivery()}
                  className="inline-flex items-center gap-1 rounded border border-[#174C36]/40 dark:border-[#8BCF36]/50 bg-[#174C36]/6 dark:bg-[#8BCF36]/12 px-2 py-1 text-[11px] font-semibold text-[#174C36] dark:text-[#8BCF36] hover:bg-[#174C36]/12"
                >
                  {copiedDelivery ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedDelivery ? 'Copiado!' : 'Copiar entrega'}
                </button>
              )}
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="inline-flex items-center gap-1 rounded border border-[#DCD8CB] dark:border-[#255240] px-2 py-1 text-[11px] font-medium text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
              >
                <Download className="h-3 w-3" />
                Exportar .txt
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 rounded border border-[#DCD8CB] dark:border-[#255240] px-2 py-1 text-[11px] font-medium text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
              >
                <Printer className="h-3 w-3" />
                Imprimir estúdio
              </button>
            </div>
          </div>

          <textarea
            id="script-editor-area"
            value={episode.scriptText}
            onChange={(e) => onEpisodeChange({ ...episode, scriptText: e.target.value })}
            rows={18}
            placeholder="Preencha os dados acima e clique em 'Gerar roteiro' ou escreva diretamente aqui..."
            className="print-script w-full rounded-md border border-[#DCD8CB] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#102C22] p-4 font-mono text-[13px] leading-[1.8] text-[#102C22] dark:text-[#F7F5EE] placeholder:text-[#586F64]/70 dark:placeholder:text-[#9CB4A8]/60 focus:border-[#2E8B3C] dark:focus:border-[#FFC629] focus:outline-none"
          />

          {/* Print-only 5W & validity block for IFRN É o Assunto */}
          {episode.programId === 'ifrn_assunto' && (
            <div className="hidden print-only mt-4 border-t border-black pt-3 text-xs space-y-1.5">
              <div className="font-bold">5W — ELEMENTOS DA NOTÍCIA</div>
              <div>WHO — QUEM: {episode.fiveW?.who?.trim() || 'NÃO INFORMADO'}</div>
              <div>WHAT — O QUÊ: {episode.fiveW?.what?.trim() || 'NÃO INFORMADO'}</div>
              <div>WHEN — QUANDO: {episode.fiveW?.when?.trim() || 'NÃO INFORMADO'}</div>
              <div>WHERE — ONDE: {episode.fiveW?.where?.trim() || 'NÃO INFORMADO'}</div>
              <div>WHY — POR QUÊ: {episode.fiveW?.why?.trim() || 'NÃO INFORMADO'}</div>
              <div className="pt-2 font-bold">
                DATA DE VALIDADE: {formatDatePtBrExtenso(episode.validityDate)}
              </div>
            </div>
          )}

          {lastChangeSummary && (
            <p className="no-print text-xs text-[#174C36] dark:text-[#8BCF36] bg-[#2E8B3C]/10 dark:bg-[#8BCF36]/12 border border-[#2E8B3C]/30 dark:border-[#8BCF36]/40 rounded-md px-3 py-2">
              Alteração aplicada: {lastChangeSummary}
            </p>
          )}

          {/* AI Quick Revision Bar */}
          <div className="no-print rounded-md border border-[#E8E4D8] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#102C22] dark:text-[#F7F5EE]">
                Revisar com assistência (sem alterar fatos)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Simplificar linguagem', cmd: 'Simplifique as frases longas para ficarem mais fáceis de ler em uma respiração, mantendo todos os fatos.' },
                  { label: 'Melhorar fluidez', cmd: 'Melhore o ritmo e a fluidez de locução mantendo todas as convenções (/ e //) e fatos.' },
                  ...(episode.programId === 'ifrn_assunto'
                    ? [
                        { label: 'Condensar (padrão rádio)', cmd: 'Condense o texto no padrão resumido e objetivo do IFRN é O Assunto, eliminando repetições e linguagem burocrática sem perder contexto essencial.' },
                      ]
                    : [
                        { label: 'Ajustar duração', cmd: `Ajuste o tamanho para ficar próximo da meta do programa (${prog.durationNote}) em ${wordsPerMinute} palavras por minuto, sem remover informações essenciais.` },
                      ]),
                  { label: 'Checar números por extenso', cmd: 'Verifique e escreva por extenso todos os números, datas, horários e valores destinados à locução (e 4005-0888 como QUATRO ZERO ZERO CINCO / ZERO OITO OITO OITO).' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={isRevising || !episode.scriptText.trim()}
                    onClick={() => void handleRevise(preset.cmd)}
                    className="rounded border border-[#DCD8CB] dark:border-[#255240] bg-white dark:bg-[#15362A] px-2.5 py-1 text-[11px] font-medium text-[#374E44] dark:text-[#D4DFD8] hover:border-[#2E8B3C] dark:hover:border-[#FFC629] hover:text-[#174C36] dark:hover:text-[#FFC629] disabled:opacity-45 transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={reviseInstruction}
                onChange={(e) => setReviseInstruction(e.target.value)}
                placeholder="Ex.: Deixe a transição para o giro mais natural..."
                className="gr-input flex-1 text-xs"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleRevise();
                  }
                }}
              />
              <button
                type="button"
                disabled={isRevising || !episode.scriptText.trim()}
                onClick={() => void handleRevise()}
                className="gr-btn-ink px-3.5 py-2 text-xs disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                {isRevising ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Revisar
              </button>
            </div>

            {/* Section-only regeneration */}
            {availableSections.length > 0 && (
              <div className="border-t border-[#E8E4D8] dark:border-[#255240] pt-3 grid gap-2 sm:grid-cols-[180px_1fr_auto]">
                <select
                  aria-label="Selecionar seção para regenerar"
                  value={sectionKey}
                  onChange={(e) => setSectionKey(e.target.value)}
                  className="gr-input text-xs py-1.5"
                >
                  <option value="">Regenerar seção...</option>
                  {availableSections.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={sectionInstruction}
                  onChange={(e) => setSectionInstruction(e.target.value)}
                  placeholder="Instrução para esta seção (opcional)"
                  className="gr-input text-xs py-1.5"
                />
                <button
                  type="button"
                  disabled={isRevising || !sectionKey}
                  onClick={() => void handleRegenerateSection()}
                  className="gr-btn-accent-outline px-3 py-1.5 text-xs disabled:opacity-45 whitespace-nowrap"
                >
                  Refazer seção
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Inspector Column */}
        <div className="no-print flex flex-col">
          <div
            className="flex border-b border-[#E8E4D8] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] px-3 pt-2 gap-1 overflow-x-auto"
            role="tablist"
          >
            {(
              [
                {
                  id: 'validacoes',
                  label: `Validações${errorCount > 0 ? ` (${errorCount})` : warningCount > 0 ? ` (!${warningCount})` : ''}`,
                },
                {
                  id: 'apoio',
                  label:
                    episode.programId === 'ifrn_assunto'
                      ? 'Bloco 5W'
                      : episode.programId === 'agende_se'
                        ? 'Serviço'
                        : episode.programId === 'responde_repassa'
                          ? 'Gabarito'
                          : 'Resumo',
                },
                {
                  id: 'fontes',
                  label: `Fontes (${episode.consultedSources.length})`,
                },
                {
                  id: 'pendencias',
                  label: `Pendências (${episode.pendingItems.length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={inspectorTab === tab.id}
                onClick={() => setInspectorTab(tab.id)}
                className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  inspectorTab === tab.id
                    ? 'border-[#174C36] text-[#174C36] dark:border-[#FFC629] dark:text-[#FFC629]'
                    : 'border-transparent text-[#586F64] dark:text-[#9CB4A8] hover:text-[#102C22] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[640px]">
            {inspectorTab === 'validacoes' && (
              <div className="space-y-2.5">
                {validations.map((v) => (
                  <div
                    key={v.id}
                    className={`rounded-md border p-3 text-xs ${
                      v.passed
                        ? 'border-[#2E8B3C]/30 bg-[#2E8B3C]/8 dark:border-[#8BCF36]/35 dark:bg-[#8BCF36]/10'
                        : v.severity === 'error'
                          ? 'border-[#E53935]/40 bg-[#E53935]/8 dark:bg-[#E53935]/15'
                          : 'border-[#FFC629]/60 bg-[#FFC629]/15 dark:bg-[#FFC629]/12'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {v.passed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#174C36] dark:text-[#8BCF36] mt-0.5" />
                      ) : v.severity === 'error' ? (
                        <XCircle className="h-4 w-4 shrink-0 text-[#C12724] dark:text-[#FF7875] mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-[#B54E00] dark:text-[#FFC629] mt-0.5" />
                      )}
                      <div>
                        <p className="font-semibold text-[#102C22] dark:text-[#F7F5EE]">{v.label}</p>
                        <p className="mt-0.5 text-[#374E44] dark:text-[#D4DFD8]">{v.message}</p>
                        {!v.passed && v.suggestion && (
                          <p className="mt-1 text-[11px] text-[#586F64] dark:text-[#9CB4A8]">Sugestão: {v.suggestion}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {inspectorTab === 'apoio' && episode.programId === 'ifrn_assunto' && (
              <div className="space-y-3">
                <p className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
                  Bloco 5W apresentado após o texto de locução. Quando não constar nas fontes, registre <strong>NÃO INFORMADO</strong>.
                </p>
                {(
                  [
                    { k: 'who', label: 'WHO — Quem' },
                    { k: 'what', label: 'WHAT — O quê' },
                    { k: 'when', label: 'WHEN — Quando' },
                    { k: 'where', label: 'WHERE — Onde' },
                    { k: 'why', label: 'WHY — Por quê' },
                  ] as const
                ).map(({ k, label }) => (
                  <div key={k}>
                    <label className="gr-label text-[11px]">{label}</label>
                    <textarea
                      rows={2}
                      value={episode.fiveW?.[k] || ''}
                      onChange={(e) =>
                        onEpisodeChange({
                          ...episode,
                          fiveW: {
                            who: episode.fiveW?.who || '',
                            what: episode.fiveW?.what || '',
                            when: episode.fiveW?.when || '',
                            where: episode.fiveW?.where || '',
                            why: episode.fiveW?.why || '',
                            [k]: e.target.value,
                          },
                        })
                      }
                      placeholder="NÃO INFORMADO"
                      className="gr-input text-xs py-1.5"
                    />
                  </div>
                ))}
                <div className="rounded-md border border-[#E8E4D8] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] p-3 text-xs">
                  <div className="text-[11px] font-semibold text-[#586F64] dark:text-[#9CB4A8]">
                    DATA DE VALIDADE (POR EXTENSO)
                  </div>
                  <div className="mt-1 font-mono text-[11px] font-semibold text-[#102C22] dark:text-[#F7F5EE]">
                    {formatDatePtBrExtenso(episode.validityDate)}
                  </div>
                </div>
              </div>
            )}

            {inspectorTab === 'apoio' && episode.programId === 'agende_se' && (
              <div className="space-y-2">
                <p className="text-xs text-[#586F64] dark:text-[#9CB4A8]">Quadro de serviço para conferência da produção:</p>
                {episode.serviceBoard && episode.serviceBoard.length > 0 ? (
                  <dl className="divide-y divide-[#E8E4D8] dark:divide-[#255240] border border-[#E8E4D8] dark:border-[#255240] rounded-md">
                    {episode.serviceBoard.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-[120px_1fr] gap-2 px-3 py-2 text-xs">
                        <dt className="font-semibold text-[#374E44] dark:text-[#9CB4A8]">{row.label}</dt>
                        <dd className="text-[#102C22] dark:text-[#F7F5EE]">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="text-xs text-[#586F64] dark:text-[#9CB4A8]">Gere a chamada para preencher o quadro de serviço.</p>
                )}
              </div>
            )}

            {inspectorTab === 'apoio' && episode.programId === 'responde_repassa' && (
              <div className="space-y-3">
                <p className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
                  Quadro de conferência separado do roteiro falado (respostas corretas e fontes):
                </p>
                {((episode.form as RespondeRepassaForm).perguntas || []).map((q, idx) => (
                  <div
                    key={idx}
                    className="rounded-md border border-[#E8E4D8] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] p-3 text-xs space-y-1.5"
                  >
                    <div className="font-bold text-[#102C22] dark:text-[#F7F5EE]">
                      Pergunta {idx + 1} ({idx === 0 ? 'Fácil' : 'Mais difícil'})
                    </div>
                    <p className="text-[#374E44] dark:text-[#D4DFD8]">{q.enunciado}</p>
                    <ul className="space-y-0.5 pt-1">
                      {(['A', 'B', 'C', 'D'] as const).map((letter) => (
                        <li
                          key={letter}
                          className={
                            q.correta === letter
                              ? 'font-bold text-[#174C36] dark:text-[#8BCF36]'
                              : 'text-[#586F64] dark:text-[#9CB4A8]'
                          }
                        >
                          LETRA {letter}: {q.alternativas[letter]}
                          {q.correta === letter ? ' — CORRETA' : ''}
                        </li>
                      ))}
                    </ul>
                    {q.justificativa && (
                      <p className="pt-1 text-[11px] text-[#374E44] dark:text-[#D4DFD8]">
                        <strong>Justificativa:</strong> {q.justificativa}
                      </p>
                    )}
                    {q.fonte && (
                      <p className="text-[11px] text-[#586F64] dark:text-[#9CB4A8]">Fonte: {q.fonte}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {inspectorTab === 'apoio' && episode.programId === 'plano_sequencia' && (
              <div className="space-y-2 text-xs text-[#374E44] dark:text-[#D4DFD8]">
                <p>
                  <strong className="text-[#102C22] dark:text-[#F7F5EE]">Notas editoriais:</strong>{' '}
                  {episode.editorialNotes || 'Abertura e encerramento são editáveis e não representam assinaturas oficiais aprovadas.'}
                </p>
                {episode.pronunciationGuides && episode.pronunciationGuides.length > 0 && (
                  <div className="border-t border-[#E8E4D8] dark:border-[#255240] pt-2">
                    <strong className="block mb-1 text-[#102C22] dark:text-[#F7F5EE]">Guia de pronúncia:</strong>
                    {episode.pronunciationGuides.map((g, idx) => (
                      <p key={idx}>
                        <span className="font-mono">{g.written}</span> → {g.spoken}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {inspectorTab === 'fontes' && (
              <div className="space-y-2.5">
                <p className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
                  Fontes consultadas (exibidas fora do texto falado):
                </p>
                {episode.consultedSources.length === 0 ? (
                  <p className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
                    Nenhuma fonte externa registrada neste roteiro.
                  </p>
                ) : (
                  episode.consultedSources.map((src, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-[#E8E4D8] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] p-3 text-xs space-y-1"
                    >
                      <div className="font-semibold text-[#102C22] dark:text-[#F7F5EE]">{src.title}</div>
                      <p className="text-[#374E44] dark:text-[#D4DFD8]">{src.supportedInfo}</p>
                      <div className="flex flex-wrap gap-x-2 text-[11px] text-[#586F64] dark:text-[#9CB4A8]">
                        {src.nature && <span>{src.nature}</span>}
                        {src.publishedDate && <span>Publicação: {src.publishedDate}</span>}
                        {src.eventDate && <span>Fato: {src.eventDate}</span>}
                        {src.location && <span>Localização: {src.location}</span>}
                      </div>
                      {safeHref(src.url) && (
                        <a
                          href={safeHref(src.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#174C36] dark:text-[#8BCF36] hover:underline"
                        >
                          Abrir fonte <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {inspectorTab === 'pendencias' && (
              <div className="space-y-2">
                {episode.pendingItems.length === 0 ? (
                  <p className="text-xs font-medium text-[#174C36] dark:text-[#8BCF36]">
                    Nenhuma pendência registrada.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {episode.pendingItems.map((item, idx) => (
                      <li
                        key={idx}
                        className="rounded-md border border-[#FFC629]/60 bg-[#FFC629]/15 dark:bg-[#FFC629]/12 p-2.5 text-xs text-[#6B4100] dark:text-[#FFE08A]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
                {episode.pronunciationGuides && episode.pronunciationGuides.length > 0 && (
                  <div className="border-t border-[#E8E4D8] dark:border-[#255240] pt-3">
                    <p className="text-xs font-semibold text-[#102C22] dark:text-[#F7F5EE] mb-1">
                      Apoio de pronúncia (e-mails/nomes)
                    </p>
                    {episode.pronunciationGuides.map((g, i) => (
                      <p key={i} className="text-xs text-[#374E44] dark:text-[#D4DFD8]">
                        {g.written} → <strong>{g.spoken}</strong>
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
