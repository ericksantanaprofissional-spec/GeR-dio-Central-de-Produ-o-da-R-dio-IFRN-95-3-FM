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
  Sparkles,
} from 'lucide-react';
import type {
  FactSheet,
  ProgramId,
  SourceItem,
  SourceProcessingStatus,
} from '../types';
import { safeHref } from '../lib/urlSafety';
import { ConfirmDialog } from './ConfirmDialog';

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
      return { colorClass: 'text-[#0D6B3A]', Icon: CheckCircle2 };
    case 'PROCESSANDO':
      return { colorClass: 'text-[#1D4ED8]', Icon: Loader2 };
    case 'AGUARDANDO PROCESSAMENTO':
      return { colorClass: 'text-[#525B55]', Icon: RefreshCw };
    case 'REVISÃO NECESSÁRIA':
      return { colorClass: 'text-[#B45309]', Icon: AlertTriangle };
    case 'ACESSO INDISPONÍVEL':
    case 'FORMATO NÃO SUPORTADO':
      return { colorClass: 'text-[#B91C1C]', Icon: XCircle };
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
      className="rounded-lg border border-[#DDE1DC] bg-white"
      aria-labelledby="sources-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7EAE6] px-5 py-4">
        <div>
          <h2 id="sources-heading" className="text-base font-bold text-[#141816]">
            Fontes e Materiais de Referência
          </h2>
          <p className="mt-0.5 text-xs text-[#5E6760] tabular-nums">
            {sources.length} material(is) neste episódio · {selectedProcessedCount} selecionado(s) para geração
          </p>
        </div>

        <button
          type="button"
          onClick={handleExtractFacts}
          disabled={extractingFacts || selectedProcessedCount === 0}
          className="inline-flex items-center gap-2 rounded-md border border-[#0D6B3A] bg-white px-3.5 py-2 text-xs font-semibold text-[#0D6B3A] hover:bg-[#0D6B3A]/5 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          {extractingFacts ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          {extractingFacts ? 'Extraindo ficha...' : 'Extrair ficha de apuração'}
        </button>
      </div>

      {/* Add Source Segmented Selector */}
      <div className="border-b border-[#E7EAE6] bg-[#FAFBF9] px-5 py-4">
        <div
          className="mb-3 inline-flex flex-wrap gap-1 rounded-md border border-[#DCE0DB] bg-[#EEF1ED] p-1"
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
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                addMode === id
                  ? 'bg-white text-[#141816] shadow-xs'
                  : 'text-[#525B55] hover:text-[#141816]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {replaceTargetId && (
          <div className="mb-3 flex items-center justify-between rounded-md bg-[#FEF3C7]/70 px-3 py-2 text-xs text-[#92400E]">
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
              <label htmlFor="source-link-url" className="block text-xs font-medium text-[#3C443F] mb-1">
                Endereço público (notícia, edital, página institucional ou PDF)
              </label>
              <input
                id="source-link-url"
                type="url"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder="https://portal.ifrn.edu.br/..."
                className="w-full rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-sm text-[#141816] placeholder:text-[#8A928C] focus:border-[#0D6B3A] focus:outline-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void processLink(linkInput, linkTitle, replaceTargetId || undefined);
                  }
                }}
              />
            </div>
            <div>
              <label htmlFor="source-link-title" className="block text-xs font-medium text-[#3C443F] mb-1">
                Identificação (opcional)
              </label>
              <input
                id="source-link-title"
                type="text"
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                placeholder="Ex.: Edital 12/2026"
                className="w-full rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-sm text-[#141816] placeholder:text-[#8A928C] focus:border-[#0D6B3A] focus:outline-none"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => void processLink(linkInput, linkTitle, replaceTargetId || undefined)}
                className="w-full md:w-auto rounded-md bg-[#0D6B3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09522C] transition-colors whitespace-nowrap shrink-0"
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
                ? 'border-[#0D6B3A] bg-[#0D6B3A]/5'
                : 'border-[#C5CCC4] bg-white'
            }`}
          >
            <Upload className="h-6 w-6 text-[#525B55] mb-2" />
            <p className="text-sm font-medium text-[#141816]">
              Arraste um arquivo aqui ou selecione do computador
            </p>
            <p className="mt-1 text-xs text-[#68726B]">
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
              className="mt-3 rounded-md border border-[#CFD5CE] bg-[#F7F8F6] px-4 py-2 text-xs font-semibold text-[#141816] hover:bg-[#ECEFED] transition-colors"
            >
              Escolher arquivo
            </button>
          </div>
        )}

        {addMode === 'text' && (
          <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label htmlFor="paste-title" className="block text-xs font-medium text-[#3C443F] mb-1">
                  Título / identificação do material
                </label>
                <input
                  id="paste-title"
                  type="text"
                  value={pasteTitle}
                  onChange={(e) => setPasteTitle(e.target.value)}
                  placeholder="Ex.: Trecho do edital ou e-mail institucional"
                  className="w-full rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-sm text-[#141816] focus:border-[#0D6B3A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="paste-url" className="block text-xs font-medium text-[#3C443F] mb-1">
                  URL original (opcional)
                </label>
                <input
                  id="paste-url"
                  type="url"
                  value={pasteUrl}
                  onChange={(e) => setPasteUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-sm text-[#141816] focus:border-[#0D6B3A] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="paste-body" className="block text-xs font-medium text-[#3C443F] mb-1">
                Conteúdo copiado
              </label>
              <textarea
                id="paste-body"
                rows={4}
                value={pasteContent}
                onChange={(e) => setPasteContent(e.target.value)}
                placeholder="Cole aqui o texto do edital, comunicado, notícia ou página que não pôde ser lida diretamente..."
                className="w-full rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-sm text-[#141816] focus:border-[#0D6B3A] focus:outline-none"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddPastedText}
                className="rounded-md bg-[#0D6B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09522C] transition-colors"
              >
                Adicionar texto como fonte
              </button>
            </div>
          </div>
        )}

        {addMode === 'note' && (
          <div className="space-y-3">
            <div>
              <label htmlFor="note-title" className="block text-xs font-medium text-[#3C443F] mb-1">
                Assunto da observação
              </label>
              <input
                id="note-title"
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Ex.: Orientação de conferência"
                className="w-full rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-sm text-[#141816] focus:border-[#0D6B3A] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="note-body" className="block text-xs font-medium text-[#3C443F] mb-1">
                Observação para a produção
              </label>
              <textarea
                id="note-body"
                rows={2}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Ex.: Priorizar informações do item 4 do edital retificado e conferir prazo de inscrição."
                className="w-full rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-sm text-[#141816] focus:border-[#0D6B3A] focus:outline-none"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddNote}
                className="rounded-md bg-[#0D6B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09522C] transition-colors"
              >
                Salvar observação
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Sources List */}
      <div className="divide-y divide-[#ECEFED]">
        {sources.length === 0 ? (
          <div className="px-5 py-6 text-center text-sm text-[#68726B]">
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
              <div key={src.id} className="px-5 py-3.5 hover:bg-[#FAFBF9] transition-colors">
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
                      className="h-4 w-4 accent-[#0D6B3A] rounded border-[#B8C0B8]"
                    />
                  </label>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-sm font-semibold text-[#141816] break-words">
                        {src.title}
                      </span>
                      <span className="text-xs text-[#68726B]">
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
                      <span className="text-[#9BA39D]" aria-hidden="true">·</span>
                      <span className="text-[#68726B] tabular-nums">
                        {new Date(src.addedAt).toLocaleDateString('pt-BR')}
                      </span>
                      {href && (
                        <>
                          <span className="text-[#9BA39D]" aria-hidden="true">·</span>
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#0D6B3A] hover:underline truncate max-w-xs"
                          >
                            Abrir original
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </>
                      )}
                    </div>

                    {src.statusMessage && (
                      <p className="mt-1 text-xs text-[#525B55]">{src.statusMessage}</p>
                    )}

                    {src.warnings && src.warnings.length > 0 && (
                      <div className="mt-1.5 space-y-0.5 text-xs text-[#B45309]">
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
                      className="rounded-md p-2 text-[#525B55] hover:bg-[#ECEFED] hover:text-[#141816]"
                      title="Visualizar prévia"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    {src.type === 'link' && src.url && (
                      <button
                        type="button"
                        onClick={() => void processLink(src.url!, src.title, src.id)}
                        aria-label={`Reprocessar ${src.title}`}
                        className="rounded-md p-2 text-[#525B55] hover:bg-[#ECEFED] hover:text-[#141816]"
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
                      className="rounded-md px-2 py-1 text-xs font-medium text-[#525B55] hover:bg-[#ECEFED] hover:text-[#141816]"
                    >
                      Substituir
                    </button>
                    <button
                      type="button"
                      onClick={() => onSourcesChange(sources.filter((s) => s.id !== src.id))}
                      aria-label={`Remover fonte ${src.title}`}
                      className="rounded-md p-2 text-[#B91C1C] hover:bg-[#FEE2E2]/60"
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
        <div className="border-t border-[#DCE0DB] bg-[#FAFBF9] px-5 py-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#141816]">
                Ficha de Apuração Editável (conferência antes da geração)
              </h3>
              <p className="text-xs text-[#68726B]">
                Corrija ou remova qualquer dado extraído antes de gerar o roteiro.
              </p>
            </div>
            {factSheet.extractedAt && (
              <span className="text-xs text-[#68726B] tabular-nums">
                Extraída em {new Date(factSheet.extractedAt).toLocaleString('pt-BR')}
              </span>
            )}
          </div>

          {factSheet.datesSummary &&
            Object.values(factSheet.datesSummary).some(Boolean) && (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5 border-y border-[#E2E6E1] py-3 text-xs">
                <div>
                  <span className="text-[#68726B] block">Publicação</span>
                  <span className="font-medium text-[#141816]">
                    {factSheet.datesSummary.publicationDate || 'Não informada'}
                  </span>
                </div>
                <div>
                  <span className="text-[#68726B] block">Evento / fato</span>
                  <span className="font-medium text-[#141816]">
                    {factSheet.datesSummary.eventDate || 'Não informada'}
                  </span>
                </div>
                <div>
                  <span className="text-[#68726B] block">Início inscrições</span>
                  <span className="font-medium text-[#141816]">
                    {factSheet.datesSummary.registrationStart || 'Não informada'}
                  </span>
                </div>
                <div>
                  <span className="text-[#68726B] block">Prazo final</span>
                  <span className="font-medium text-[#141816]">
                    {factSheet.datesSummary.registrationEnd || 'Não informada'}
                  </span>
                </div>
                <div>
                  <span className="text-[#68726B] block">Resultado</span>
                  <span className="font-medium text-[#141816]">
                    {factSheet.datesSummary.resultDate || 'Não informada'}
                  </span>
                </div>
              </div>
            )}

          {factSheet.divergences.length > 0 && (
            <div className="rounded-md border border-[#F59E0B]/40 bg-[#FFFBEB] p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Divergências detectadas entre fontes — decisão editorial necessária
              </div>
              {factSheet.divergences.map((div) => (
                <div key={div.id} className="text-xs text-[#78350F] space-y-1 border-t border-[#FDE68A] pt-2">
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
                    className="mt-1 w-full rounded border border-[#E5C07B] bg-white px-2.5 py-1.5 text-xs text-[#141816]"
                  />
                </div>
              ))}
            </div>
          )}

          {factSheet.fields.length > 0 && (
            <div className="divide-y divide-[#E5E8E4] rounded-md border border-[#E2E6E1] bg-white">
              {factSheet.fields.map((field) => (
                <div key={field.id} className="grid gap-2 p-3 md:grid-cols-[170px_1fr_auto] items-start">
                  <div>
                    <span className="text-xs font-semibold text-[#141816] block">{field.label}</span>
                    {field.sourceTitle && (
                      <span className="text-[11px] text-[#68726B] block truncate" title={field.sourceTitle}>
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
                      className="w-full rounded border border-[#D4DAD3] px-2.5 py-1.5 text-xs text-[#141816] focus:border-[#0D6B3A] focus:outline-none"
                    />
                    {field.sourceExcerpt && (
                      <p className="text-[11px] text-[#68726B]">Trecho: “{field.sourceExcerpt}”</p>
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
                    className="rounded p-1.5 text-[#8A928C] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {factSheet.missingCritical && factSheet.missingCritical.length > 0 && (
            <div className="text-xs text-[#B45309] space-y-1">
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
            className="rounded-md bg-[#141816] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A312D]"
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
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D6B3A] hover:underline break-all"
              >
                <FileText className="h-3.5 w-3.5 shrink-0" />
                {previewSource.url}
              </a>
            )}
            {previewSource.summary && (
              <div className="text-xs text-[#3C443F] bg-[#F5F7F4] rounded p-3">
                <strong className="block mb-1 text-[#141816]">Resumo identificado</strong>
                {previewSource.summary}
              </div>
            )}
            <div>
              <span className="block text-xs font-semibold text-[#141816] mb-1">
                Conteúdo extraído ({previewSource.extractedText.length} caracteres)
              </span>
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-md border border-[#E2E6E1] bg-[#FAFBF9] p-3 font-mono text-xs text-[#2B332E]">
                {previewSource.extractedText || 'Nenhum texto pôde ser extraído desta fonte.'}
              </pre>
            </div>
          </div>
        )}
      </ConfirmDialog>
    </section>
  );
}
