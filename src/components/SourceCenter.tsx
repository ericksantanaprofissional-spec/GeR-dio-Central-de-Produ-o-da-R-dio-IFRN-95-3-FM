import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  FactSheet,
  ProgramId,
  SourceItem,
  SourceProcessingStatus,
} from '../types';
import { safeHref } from '../lib/urlSafety';
import { ConfirmDialog } from './ConfirmDialog';
import { GeRadioPictogram } from './brand/GeRadioPictograms';

interface SourceCenterProps {
  programId: ProgramId;
  isBolsa?: boolean;
  sources: SourceItem[];
  factSheet: FactSheet;
  formContext: Record<string, unknown>;
  onSourcesChange: (next: SourceItem[]) => void;
  onFactSheetChange: (next: FactSheet) => void;
  onNotify: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}

type AddMode = 'link' | 'file' | 'text' | 'note';

function statusMeta(status: SourceProcessingStatus): {
  colorClass: string;
  Icon: typeof CheckCircle2;
} {
  switch (status) {
    case 'PROCESSADA':
      return { colorClass: 'text-[#174C36] dark:text-[#8BCF36]', Icon: CheckCircle2 };
    case 'PROCESSANDO':
      return { colorClass: 'text-[#0E5E94] dark:text-[#57B6F5]', Icon: Loader2 };
    case 'AGUARDANDO PROCESSAMENTO':
      return { colorClass: 'text-[#586F64] dark:text-[#9CB4A8]', Icon: RefreshCw };
    case 'REVISÃO NECESSÁRIA':
      return { colorClass: 'text-[#B54E00] dark:text-[#FFC629]', Icon: AlertTriangle };
    case 'ACESSO INDISPONÍVEL':
    case 'FORMATO NÃO SUPORTADO':
      return { colorClass: 'text-[#C12724] dark:text-[#FF7875]', Icon: XCircle };
  }
}

export function SourceCenter({
  programId,
  isBolsa,
  sources,
  factSheet,
  formContext,
  onSourcesChange,
  onFactSheetChange,
  onNotify,
}: SourceCenterProps) {
  const [addMode, setAddMode] = useState<AddMode>('link');
  const [linkInput, setLinkInput] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteUrl, setPasteUrl] = useState('');
  const [pasteContent, setPasteContent] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [extractingFacts, setExtractingFacts] = useState(false);
  const [previewSource, setPreviewSource] = useState<SourceItem | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedProcessedCount = sources.filter(
    (s) =>
      s.selectedForGeneration &&
      s.extractedText.trim().length > 0 &&
      s.status !== 'ACESSO INDISPONÍVEL' &&
      s.status !== 'FORMATO NÃO SUPORTADO'
  ).length;

  async function processLink(rawUrl: string, customTitle?: string, existingId?: string) {
    const url = rawUrl.trim();
    if (!url) {
      onNotify('Informe o endereço (URL) antes de adicionar.', 'error');
      return;
    }

    const itemId = existingId || `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const draftItem: SourceItem = {
      id: itemId,
      type: 'link',
      title: customTitle?.trim() || url,
      url,
      addedAt: new Date().toISOString(),
      status: 'PROCESSANDO',
      statusMessage: 'Acessando endereço e extraindo conteúdo...',
      extractedText: '',
      selectedForGeneration: true,
    };

    const nextList = existingId
      ? sources.map((s) => (s.id === existingId ? draftItem : s))
      : [draftItem, ...sources];
    onSourcesChange(nextList);
    setLinkInput('');
    setLinkTitle('');
    setReplaceTargetId(null);

    try {
      const resp = await fetch('/api/sources/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Erro ao processar URL.');
      }

      const updatedItem: SourceItem = {
        ...draftItem,
        title: customTitle?.trim() || data.title || url,
        url: data.url || url,
        accessedAt: data.accessedAt || new Date().toISOString(),
        sourceNature: data.sourceNature || 'nao_identificada',
        status: data.status as SourceProcessingStatus,
        statusMessage: data.statusMessage,
        extractedText: data.extractedText || '',
        summary: data.summary || '',
        pageOrSectionNotes: data.pageOrSectionNotes,
        warnings: data.warnings || [],
        selectedForGeneration:
          data.status === 'PROCESSADA' || data.status === 'REVISÃO NECESSÁRIA',
      };

      onSourcesChange(nextList.map((s) => (s.id === itemId ? updatedItem : s)));
      onNotify(
        updatedItem.status === 'PROCESSADA'
          ? 'Link acessado e lido com sucesso.'
          : `Link registrado como ${updatedItem.status}.`,
        updatedItem.status === 'PROCESSADA' ? 'success' : 'info'
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Falha de rede ao acessar o link.';
      const failedItem: SourceItem = {
        ...draftItem,
        status: 'ACESSO INDISPONÍVEL',
        statusMessage: message,
        warnings: ['Use "Colar texto" ou "Anexar arquivo" como alternativa.'],
        selectedForGeneration: false,
      };
      onSourcesChange(nextList.map((s) => (s.id === itemId ? failedItem : s)));
      onNotify(message, 'error');
    }
  }

  async function processFile(file: File, existingId?: string) {
    const itemId = existingId || `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const draftItem: SourceItem = {
      id: itemId,
      type: 'file',
      title: file.name,
      fileName: file.name,
      fileMimeType: file.type,
      fileSize: file.size,
      addedAt: new Date().toISOString(),
      status: 'PROCESSANDO',
      statusMessage: 'Extraindo texto do arquivo...',
      extractedText: '',
      selectedForGeneration: true,
    };

    const nextList = existingId
      ? sources.map((s) => (s.id === existingId ? draftItem : s))
      : [draftItem, ...sources];
    onSourcesChange(nextList);
    setReplaceTargetId(null);

    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          const commaIdx = result.indexOf(',');
          resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
        };
        reader.onerror = () => reject(new Error('Não foi possível ler o arquivo no navegador.'));
        reader.readAsDataURL(file);
      });

      const resp = await fetch('/api/sources/parse-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || '',
          base64Data,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Falha ao enviar arquivo.');
      }

      const updatedItem: SourceItem = {
        ...draftItem,
        accessedAt: data.accessedAt || new Date().toISOString(),
        status: data.status as SourceProcessingStatus,
        statusMessage: data.statusMessage,
        extractedText: data.extractedText || '',
        summary: data.summary || '',
        warnings: data.warnings || [],
        sourceNature: 'equipe',
        selectedForGeneration:
          data.status === 'PROCESSADA' || data.status === 'REVISÃO NECESSÁRIA',
      };

      onSourcesChange(nextList.map((s) => (s.id === itemId ? updatedItem : s)));
      onNotify(
        updatedItem.status === 'PROCESSADA'
          ? `Arquivo "${file.name}" processado.`
          : `Arquivo marcado como ${updatedItem.status}.`,
        updatedItem.status === 'PROCESSADA' ? 'success' : 'info'
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao processar arquivo.';
      onSourcesChange(
        nextList.map((s) =>
          s.id === itemId
            ? {
                ...draftItem,
                status: 'REVISÃO NECESSÁRIA',
                statusMessage: message,
                selectedForGeneration: false,
              }
            : s
        )
      );
      onNotify(message, 'error');
    }
  }

  function handleAddPastedText() {
    const content = pasteContent.trim();
    if (!content) {
      onNotify('Cole o texto de referência antes de adicionar.', 'error');
      return;
    }
    const newItem: SourceItem = {
      id: replaceTargetId || `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'text',
      title: pasteTitle.trim() || `Texto colado (${new Date().toLocaleDateString('pt-BR')})`,
      url: pasteUrl.trim() || undefined,
      addedAt: new Date().toISOString(),
      accessedAt: new Date().toISOString(),
      sourceNature: 'equipe',
      status: 'PROCESSADA',
      statusMessage: `Texto fornecido pela equipe (${content.length} caracteres).`,
      extractedText: content,
      summary: content.slice(0, 260),
      selectedForGeneration: true,
      warnings: [],
    };
    const nextList = replaceTargetId
      ? sources.map((s) => (s.id === replaceTargetId ? newItem : s))
      : [newItem, ...sources];
    onSourcesChange(nextList);
    setPasteTitle('');
    setPasteUrl('');
    setPasteContent('');
    setReplaceTargetId(null);
    onNotify('Texto adicionado às fontes do episódio.', 'success');
  }

  function handleAddNote() {
    const content = noteContent.trim();
    if (!content) {
      onNotify('Escreva uma observação antes de adicionar.', 'error');
      return;
    }
    const newItem: SourceItem = {
      id: `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'note',
      title: noteTitle.trim() || 'Observação da equipe',
      addedAt: new Date().toISOString(),
      sourceNature: 'equipe',
      status: 'PROCESSADA',
      statusMessage: 'Nota editorial da equipe.',
      extractedText: content,
      summary: content.slice(0, 240),
      selectedForGeneration: true,
    };
    onSourcesChange([newItem, ...sources]);
    setNoteTitle('');
    setNoteContent('');
    onNotify('Observação editorial adicionada.', 'success');
  }

  async function handleExtractFacts() {
    const usable = sources.filter(
      (s) =>
        s.selectedForGeneration &&
        s.extractedText.trim().length > 0 &&
        s.status !== 'ACESSO INDISPONÍVEL' &&
        s.status !== 'FORMATO NÃO SUPORTADO'
    );
    if (usable.length === 0) {
      onNotify('Selecione ao menos uma fonte processada para extrair a ficha de apuração.', 'error');
      return;
    }

    setExtractingFacts(true);
    try {
      const resp = await fetch('/api/sources/extract-facts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          programId,
          isBolsa,
          sources: usable.map((s) => ({
            id: s.id,
            title: s.title,
            type: s.type,
            url: s.url,
            extractedText: s.extractedText,
            pageOrSectionNotes: s.pageOrSectionNotes,
            sourceNature: s.sourceNature,
          })),
          formContext,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Erro ao extrair ficha de apuração.');
      }
      const nextSheet: FactSheet = {
        extractedAt: data.extractedAt || new Date().toISOString(),
        fields: (data.fields || []).map((f: Record<string, string>, idx: number) => ({
          id: `fact-${Date.now()}-${idx}`,
          key: f.key || `campo_${idx}`,
          label: f.label || 'Informação',
          value: f.value || '',
          sourceTitle: f.sourceTitle || '',
          sourceExcerpt: f.sourceExcerpt || '',
          category: (f.category as FactSheet['fields'][0]['category']) || 'fato',
          confirmed: true,
        })),
        divergences: (data.divergences || []).map((d: Record<string, unknown>, idx: number) => ({
          id: `div-${Date.now()}-${idx}`,
          fieldLabel: String(d.fieldLabel || 'Divergência'),
          description: String(d.description || ''),
          sources: Array.isArray(d.sources)
            ? (d.sources as Array<{ sourceTitle: string; value: string }>)
            : [],
        })),
        datesSummary: data.datesSummary || undefined,
        missingCritical: Array.isArray(data.missingCritical) ? data.missingCritical : [],
      };
      onFactSheetChange(nextSheet);
      onNotify(
        `Ficha de apuração atualizada (${nextSheet.fields.length} item(ns) identificado(s)).`,
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao extrair ficha.', 'error');
    } finally {
      setExtractingFacts(false);
    }
  }

  return (
    <section
      className="gr-card overflow-hidden"
      aria-labelledby="sources-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E4D8] dark:border-[#255240] px-5 py-4">
        <div className="flex items-center gap-3">
          <GeRadioPictogram name="archive" size={34} className="rounded-[4px]" />
          <div>
            <h2 id="sources-heading" className="text-base font-bold text-[#102C22] dark:text-[#F7F5EE]">
              Fontes e Materiais de Referência
            </h2>
            <p className="mt-0.5 text-xs text-[#586F64] dark:text-[#9CB4A8] tabular-nums">
              {sources.length} material(is) neste episódio · {selectedProcessedCount} selecionado(s) para geração
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExtractFacts}
          disabled={extractingFacts || selectedProcessedCount === 0}
          className="gr-btn-accent-outline px-3.5 py-2 text-xs disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          {extractingFacts ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <GeRadioPictogram name="ai_assist" size={16} className="rounded-[2px]" />
          )}
          {extractingFacts ? 'Extraindo ficha...' : 'Extrair ficha de apuração'}
        </button>
      </div>

      {/* Add Source Segmented Selector */}
      <div className="border-b border-[#E8E4D8] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] px-5 py-4">
        <div
          className="mb-3 inline-flex flex-wrap gap-1 rounded-md border border-[#DCD8CB] dark:border-[#255240] bg-[#EFECE3] dark:bg-[#102C22] p-1"
          role="tablist"
          aria-label="Formas de adicionar fonte"
        >
          {(
            [
              { id: 'link', label: 'Adicionar link', Icon: Link2 },
              { id: 'file', label: 'Anexar arquivo', Icon: Upload },
              { id: 'text', label: 'Colar texto', Icon: ClipboardPaste },
              { id: 'note', label: 'Observação', Icon: MessageSquarePlus },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={addMode === id}
              onClick={() => setAddMode(id)}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                addMode === id
                  ? 'bg-white dark:bg-[#174C36] text-[#102C22] dark:text-[#FFC629] shadow-xs'
                  : 'text-[#374E44] dark:text-[#9CB4A8] hover:text-[#102C22] dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {replaceTargetId && (
          <div className="mb-3 flex items-center justify-between rounded-md border border-[#FFC629]/50 bg-[#FFC629]/15 dark:bg-[#FFC629]/10 px-3 py-2 text-xs text-[#6B4100] dark:text-[#FFE08A]">
            <span>Substituindo fonte selecionada. Envie o novo conteúdo abaixo.</span>
            <button
              type="button"
              onClick={() => setReplaceTargetId(null)}
              className="font-semibold underline"
            >
              Cancelar
            </button>
          </div>
        )}

        {addMode === 'link' && (
          <div className="grid gap-3 md:grid-cols-[1fr_220px_auto]">
            <div>
              <label htmlFor="source-link-url" className="gr-label">
                Endereço público (notícia, edital, página institucional ou PDF)
              </label>
              <input
                id="source-link-url"
                type="url"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder="https://portal.ifrn.edu.br/..."
                className="gr-input"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void processLink(linkInput, linkTitle, replaceTargetId || undefined);
                  }
                }}
              />
            </div>
            <div>
              <label htmlFor="source-link-title" className="gr-label">
                Identificação (opcional)
              </label>
              <input
                id="source-link-title"
                type="text"
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                placeholder="Ex.: Edital 12/2026"
                className="gr-input"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => void processLink(linkInput, linkTitle, replaceTargetId || undefined)}
                className="gr-btn-primary w-full md:w-auto px-4 py-2 text-sm whitespace-nowrap shrink-0"
              >
                Buscar e ler
              </button>
            </div>
          </div>
        )}

        {addMode === 'file' && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const files = Array.from(e.dataTransfer.files || []);
              if (files.length > 0) {
                void processFile(files[0], replaceTargetId || undefined);
              }
            }}
            className={`flex flex-col items-center justify-center rounded-md border border-dashed px-6 py-7 text-center transition-colors ${
              isDragging
                ? 'border-[#16C6B2] bg-[#16C6B2]/10'
                : 'border-[#C7C2B4] dark:border-[#2F644F] bg-white dark:bg-[#15362A]'
            }`}
          >
            <Upload className="h-6 w-6 text-[#174C36] dark:text-[#16C6B2] mb-2" />
            <p className="text-sm font-medium text-[#102C22] dark:text-[#F7F5EE]">
              Arraste um arquivo aqui ou selecione do computador
            </p>
            <p className="mt-1 text-xs text-[#586F64] dark:text-[#9CB4A8]">
              Suporte confiável: PDF, DOCX, TXT, MD, CSV, JSON e HTML (até 8 MB). Outros formatos serão sinalizados.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,.csv,.json,.html,.htm"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void processFile(f, replaceTargetId || undefined);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="gr-btn-secondary mt-3 px-4 py-2 text-xs"
            >
              Escolher arquivo
            </button>
          </div>
        )}

        {addMode === 'text' && (
          <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label htmlFor="paste-title" className="gr-label">
                  Título / identificação do material
                </label>
                <input
                  id="paste-title"
                  type="text"
                  value={pasteTitle}
                  onChange={(e) => setPasteTitle(e.target.value)}
                  placeholder="Ex.: Trecho do edital ou e-mail institucional"
                  className="gr-input"
                />
              </div>
              <div>
                <label htmlFor="paste-url" className="gr-label">
                  URL original (opcional)
                </label>
                <input
                  id="paste-url"
                  type="url"
                  value={pasteUrl}
                  onChange={(e) => setPasteUrl(e.target.value)}
                  placeholder="https://..."
                  className="gr-input"
                />
              </div>
            </div>
            <div>
              <label htmlFor="paste-body" className="gr-label">
                Conteúdo copiado
              </label>
              <textarea
                id="paste-body"
                rows={4}
                value={pasteContent}
                onChange={(e) => setPasteContent(e.target.value)}
                placeholder="Cole aqui o texto do edital, comunicado, notícia ou página que não pôde ser lida diretamente..."
                className="gr-input"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddPastedText}
                className="gr-btn-primary px-4 py-2 text-xs"
              >
                Adicionar texto como fonte
              </button>
            </div>
          </div>
        )}

        {addMode === 'note' && (
          <div className="space-y-3">
            <div>
              <label htmlFor="note-title" className="gr-label">
                Assunto da observação
              </label>
              <input
                id="note-title"
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Ex.: Orientação de conferência"
                className="gr-input"
              />
            </div>
            <div>
              <label htmlFor="note-body" className="gr-label">
                Observação para a produção
              </label>
              <textarea
                id="note-body"
                rows={2}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Ex.: Priorizar informações do item 4 do edital retificado e conferir prazo de inscrição."
                className="gr-input"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddNote}
                className="gr-btn-primary px-4 py-2 text-xs"
              >
                Salvar observação
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Sources List */}
      <div className="divide-y divide-[#E8E4D8] dark:divide-[#255240]">
        {sources.length === 0 ? (
          <div className="px-5 py-6 text-center text-sm text-[#586F64] dark:text-[#9CB4A8]">
            Nenhuma fonte adicionada a este episódio ainda. Você pode adicionar vários links, PDFs, arquivos DOCX, textos colados ou observações.
          </div>
        ) : (
          sources.map((src) => {
            const { colorClass, Icon } = statusMeta(src.status);
            const href = safeHref(src.url);
            const canSelect =
              src.extractedText.trim().length > 0 &&
              src.status !== 'ACESSO INDISPONÍVEL' &&
              src.status !== 'FORMATO NÃO SUPORTADO';

            return (
              <div
                key={src.id}
                className="px-5 py-3.5 hover:bg-[#FBF9F4] dark:hover:bg-[#1B4234]/40 transition-colors"
              >
                <div className="flex flex-wrap items-start gap-3">
                  <label className="mt-1 flex items-center cursor-pointer" title="Usar na geração do roteiro">
                    <input
                      type="checkbox"
                      checked={src.selectedForGeneration && canSelect}
                      disabled={!canSelect}
                      onChange={(e) =>
                        onSourcesChange(
                          sources.map((s) =>
                            s.id === src.id
                              ? { ...s, selectedForGeneration: e.target.checked }
                              : s
                          )
                        )
                      }
                      aria-label={`Usar fonte "${src.title}" na geração`}
                      className="h-4 w-4 accent-[#174C36] dark:accent-[#8BCF36] rounded"
                    />
                  </label>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-sm font-semibold text-[#102C22] dark:text-[#F7F5EE] break-words">
                        {src.title}
                      </span>
                      <span className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
                        {src.type === 'link'
                          ? 'Link'
                          : src.type === 'file'
                            ? 'Arquivo'
                            : src.type === 'text'
                              ? 'Texto colado'
                              : 'Observação'}
                        {src.sourceNature === 'oficial'
                          ? ' · Fonte institucional/oficial'
                          : src.sourceNature === 'equipe'
                            ? ' · Enviada pela equipe'
                            : ''}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className={`inline-flex items-center gap-1 font-semibold ${colorClass}`}>
                        <Icon
                          className={`h-3.5 w-3.5 ${
                            src.status === 'PROCESSANDO' ? 'animate-spin' : ''
                          }`}
                        />
                        {src.status}
                      </span>
                      <span className="text-[#B8B3A4] dark:text-[#2F644F]" aria-hidden="true">·</span>
                      <span className="text-[#586F64] dark:text-[#9CB4A8] tabular-nums">
                        {new Date(src.addedAt).toLocaleDateString('pt-BR')}
                      </span>
                      {href && (
                        <>
                          <span className="text-[#B8B3A4] dark:text-[#2F644F]" aria-hidden="true">·</span>
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#174C36] dark:text-[#8BCF36] hover:underline truncate max-w-xs"
                          >
                            Abrir original
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </>
                      )}
                    </div>

                    {src.statusMessage && (
                      <p className="mt-1 text-xs text-[#374E44] dark:text-[#D4DFD8]">{src.statusMessage}</p>
                    )}

                    {src.warnings && src.warnings.length > 0 && (
                      <div className="mt-1.5 space-y-0.5 text-xs text-[#B54E00] dark:text-[#FFC629]">
                        {src.warnings.map((w, i) => (
                          <p key={i}>Atenção: {w}</p>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewSource(src)}
                      aria-label={`Visualizar conteúdo de ${src.title}`}
                      className="rounded-md p-2 text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
                      title="Visualizar prévia"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    {src.type === 'link' && src.url && (
                      <button
                        type="button"
                        onClick={() => void processLink(src.url!, src.title, src.id)}
                        aria-label={`Reprocessar ${src.title}`}
                        className="rounded-md p-2 text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
                        title="Tentar ler novamente"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setReplaceTargetId(src.id);
                        setAddMode(src.type === 'file' ? 'file' : src.type === 'text' ? 'text' : 'link');
                      }}
                      aria-label={`Substituir ${src.title}`}
                      className="rounded-md px-2 py-1 text-xs font-medium text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
                    >
                      Substituir
                    </button>
                    <button
                      type="button"
                      onClick={() => onSourcesChange(sources.filter((s) => s.id !== src.id))}
                      aria-label={`Remover fonte ${src.title}`}
                      className="rounded-md p-2 text-[#C12724] dark:text-[#FF7875] hover:bg-[#E53935]/10"
                      title="Remover"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Editable Fact Sheet */}
      {(factSheet.fields.length > 0 ||
        factSheet.divergences.length > 0 ||
        (factSheet.missingCritical && factSheet.missingCritical.length > 0)) && (
        <div className="border-t border-[#DCD8CB] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] px-5 py-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#102C22] dark:text-[#F7F5EE]">
                Ficha de Apuração Editável (conferência antes da geração)
              </h3>
              <p className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
                Corrija ou remova qualquer dado extraído antes de gerar o roteiro.
              </p>
            </div>
            {factSheet.extractedAt && (
              <span className="text-xs text-[#586F64] dark:text-[#9CB4A8] tabular-nums">
                Extraída em {new Date(factSheet.extractedAt).toLocaleString('pt-BR')}
              </span>
            )}
          </div>

          {factSheet.datesSummary &&
            Object.values(factSheet.datesSummary).some(Boolean) && (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5 border-y border-[#E8E4D8] dark:border-[#255240] py-3 text-xs">
                <div>
                  <span className="text-[#586F64] dark:text-[#9CB4A8] block">Publicação</span>
                  <span className="font-medium text-[#102C22] dark:text-[#F7F5EE]">
                    {factSheet.datesSummary.publicationDate || 'Não informada'}
                  </span>
                </div>
                <div>
                  <span className="text-[#586F64] dark:text-[#9CB4A8] block">Evento / fato</span>
                  <span className="font-medium text-[#102C22] dark:text-[#F7F5EE]">
                    {factSheet.datesSummary.eventDate || 'Não informada'}
                  </span>
                </div>
                <div>
                  <span className="text-[#586F64] dark:text-[#9CB4A8] block">Início inscrições</span>
                  <span className="font-medium text-[#102C22] dark:text-[#F7F5EE]">
                    {factSheet.datesSummary.registrationStart || 'Não informada'}
                  </span>
                </div>
                <div>
                  <span className="text-[#586F64] dark:text-[#9CB4A8] block">Prazo final</span>
                  <span className="font-medium text-[#102C22] dark:text-[#F7F5EE]">
                    {factSheet.datesSummary.registrationEnd || 'Não informada'}
                  </span>
                </div>
                <div>
                  <span className="text-[#586F64] dark:text-[#9CB4A8] block">Resultado</span>
                  <span className="font-medium text-[#102C22] dark:text-[#F7F5EE]">
                    {factSheet.datesSummary.resultDate || 'Não informada'}
                  </span>
                </div>
              </div>
            )}

          {factSheet.divergences.length > 0 && (
            <div className="rounded-md border border-[#FF8A24]/50 bg-[#FFC629]/15 dark:bg-[#FF8A24]/15 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#7A3400] dark:text-[#FFE08A]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Divergências detectadas entre fontes — decisão editorial necessária
              </div>
              {factSheet.divergences.map((div) => (
                <div key={div.id} className="text-xs text-[#6B4100] dark:text-[#F7E8BD] space-y-1 border-t border-[#FF8A24]/30 pt-2">
                  <p className="font-semibold">{div.fieldLabel}: {div.description}</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {div.sources.map((sv, idx) => (
                      <li key={idx}>
                        <span className="font-medium">{sv.sourceTitle}:</span> {sv.value}
                      </li>
                    ))}
                  </ul>
                  <input
                    type="text"
                    value={div.resolution || ''}
                    onChange={(e) =>
                      onFactSheetChange({
                        ...factSheet,
                        divergences: factSheet.divergences.map((d) =>
                          d.id === div.id ? { ...d, resolution: e.target.value } : d
                        ),
                      })
                    }
                    placeholder="Registre qual versão a equipe decidiu adotar..."
                    className="gr-input mt-1 text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          {factSheet.fields.length > 0 && (
            <div className="divide-y divide-[#E8E4D8] dark:divide-[#255240] rounded-md border border-[#E8E4D8] dark:border-[#255240] bg-white dark:bg-[#15362A]">
              {factSheet.fields.map((field) => (
                <div key={field.id} className="grid gap-2 p-3 md:grid-cols-[170px_1fr_auto] items-start">
                  <div>
                    <span className="text-xs font-semibold text-[#102C22] dark:text-[#F7F5EE] block">{field.label}</span>
                    {field.sourceTitle && (
                      <span className="text-[11px] text-[#586F64] dark:text-[#9CB4A8] block truncate" title={field.sourceTitle}>
                        Fonte: {field.sourceTitle}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={field.value}
                      onChange={(e) =>
                        onFactSheetChange({
                          ...factSheet,
                          fields: factSheet.fields.map((f) =>
                            f.id === field.id ? { ...f, value: e.target.value } : f
                          ),
                        })
                      }
                      aria-label={`Valor para ${field.label}`}
                      className="gr-input text-xs py-1.5"
                    />
                    {field.sourceExcerpt && (
                      <p className="text-[11px] text-[#586F64] dark:text-[#9CB4A8]">Trecho: “{field.sourceExcerpt}”</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onFactSheetChange({
                        ...factSheet,
                        fields: factSheet.fields.filter((f) => f.id !== field.id),
                      })
                    }
                    aria-label={`Remover fato ${field.label}`}
                    className="rounded p-1.5 text-[#586F64] dark:text-[#9CB4A8] hover:text-[#C12724] dark:hover:text-[#FF7875]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {factSheet.missingCritical && factSheet.missingCritical.length > 0 && (
            <div className="text-xs text-[#B54E00] dark:text-[#FFC629] space-y-1">
              <p className="font-semibold">Informações não localizadas nas fontes (INFORMAÇÃO PENDENTE):</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {factSheet.missingCritical.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Preview Modal */}
      <ConfirmDialog
        open={Boolean(previewSource)}
        title={previewSource?.title || 'Prévia da fonte'}
        description={
          previewSource
            ? `${previewSource.status}${
                previewSource.accessedAt
                  ? ` · Acessada em ${new Date(previewSource.accessedAt).toLocaleString('pt-BR')}`
                  : ''
              }`
            : ''
        }
        onClose={() => setPreviewSource(null)}
        actions={
          <button
            type="button"
            onClick={() => setPreviewSource(null)}
            className="gr-btn-ink px-4 py-2 text-xs"
          >
            Fechar prévia
          </button>
        }
      >
        {previewSource && (
          <div className="space-y-3">
            {previewSource.url && safeHref(previewSource.url) && (
              <a
                href={safeHref(previewSource.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#174C36] dark:text-[#8BCF36] hover:underline break-all"
              >
                <FileText className="h-3.5 w-3.5 shrink-0" />
                {previewSource.url}
              </a>
            )}
            {previewSource.summary && (
              <div className="text-xs text-[#374E44] dark:text-[#D4DFD8] bg-[#FBF9F4] dark:bg-[#122F24] rounded p-3 border border-[#E8E4D8] dark:border-[#255240]">
                <strong className="block mb-1 text-[#102C22] dark:text-[#F7F5EE]">Resumo identificado</strong>
                {previewSource.summary}
              </div>
            )}
            <div>
              <span className="block text-xs font-semibold text-[#102C22] dark:text-[#F7F5EE] mb-1">
                Conteúdo extraído ({previewSource.extractedText.length} caracteres)
              </span>
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-md border border-[#E8E4D8] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#102C22] p-3 font-mono text-xs text-[#102C22] dark:text-[#F7F5EE]">
                {previewSource.extractedText || 'Nenhum texto pôde ser extraído desta fonte.'}
              </pre>
            </div>
          </div>
        )}
      </ConfirmDialog>
    </section>
  );
}
