import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Film,
  HelpCircle,
  History,
  LayoutDashboard,
  Menu,
  Newspaper,
  Radio,
  Settings,
  X,
} from 'lucide-react';
import type {
  AgendeSeForm,
  AppSettings,
  AppView,
  EpisodeRecord,
  EpisodeStatus,
  IfrnAssuntoForm,
  PlanoSequenciaForm,
  ProgramId,
  RespondeRepassaForm,
} from './types';
import { PROGRAM_META } from './lib/editorialRules';
import {
  createEmptyEpisode,
  deleteEpisode,
  duplicateEpisode,
  loadEpisodes,
  loadSettings,
  saveSettings,
  upsertEpisode,
} from './lib/storage';
import { canFinalizeEpisode, validateEpisode } from './lib/validators';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { SourceCenter } from './components/SourceCenter';
import { ScriptWorkspace } from './components/ScriptWorkspace';
import {
  AgendeSeFormPanel,
  IfrnAssuntoFormPanel,
  RespondeRepassaFormPanel,
} from './components/ProgramForms';
import { PlanoSequenciaPanel } from './components/PlanoSequenciaPanel';
import { ConfirmDialog } from './components/ConfirmDialog';

interface ToastState {
  message: string;
  tone: 'info' | 'error' | 'success';
}

const PROGRAM_IDS: ProgramId[] = [
  'ifrn_assunto',
  'agende_se',
  'responde_repassa',
  'plano_sequencia',
];

const NAV_ICONS: Record<ProgramId, typeof Newspaper> = {
  ifrn_assunto: Newspaper,
  agende_se: Calendar,
  responde_repassa: HelpCircle,
  plano_sequencia: Film,
};

const STATUS_LABELS: Record<EpisodeStatus, string> = {
  rascunho: 'Rascunho',
  em_revisao: 'Em revisão',
  finalizado: 'Finalizado',
};

function isProgramView(view: AppView): view is ProgramId {
  return (
    view === 'ifrn_assunto' ||
    view === 'agende_se' ||
    view === 'responde_repassa' ||
    view === 'plano_sequencia'
  );
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [episodes, setEpisodes] = useState<EpisodeRecord[]>(() => loadEpisodes());
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [activeEpisode, setActiveEpisode] = useState<EpisodeRecord | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [pendingNav, setPendingNav] = useState<(() => void) | null>(null);

  const notify = useCallback(
    (message: string, tone: 'info' | 'error' | 'success' = 'info') => {
      setToast({ message, tone });
      window.setTimeout(() => {
        setToast((curr) => (curr?.message === message ? null : curr));
      }, 4200);
    },
    []
  );

  const activeValidations = useMemo(() => {
    if (!activeEpisode) return [];
    return validateEpisode(activeEpisode, settings.wordsPerMinute);
  }, [activeEpisode, settings.wordsPerMinute]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeView]);

  function runWithUnsavedGuard(action: () => void) {
    if (isProgramView(activeView) && isDirty) {
      setPendingNav(() => action);
      return;
    }
    action();
  }

  function startNewEpisode(programId: ProgramId) {
    runWithUnsavedGuard(() => {
      const fresh = createEmptyEpisode(programId, settings);
      setActiveEpisode(fresh);
      setActiveView(programId);
      setIsDirty(false);
      setMobileMenuOpen(false);
    });
  }

  function openExistingEpisode(ep: EpisodeRecord) {
    runWithUnsavedGuard(() => {
      setActiveEpisode(JSON.parse(JSON.stringify(ep)));
      setActiveView(ep.programId);
      setIsDirty(false);
      setMobileMenuOpen(false);
    });
  }

  function navigateTo(view: AppView) {
    if (view === activeView) {
      setMobileMenuOpen(false);
      return;
    }
    if (isProgramView(view)) {
      // If switching to another program, start fresh or confirm unsaved
      startNewEpisode(view);
      return;
    }
    runWithUnsavedGuard(() => {
      setActiveView(view);
      setIsDirty(false);
      setMobileMenuOpen(false);
    });
  }

  function handleEpisodeChange(next: EpisodeRecord) {
    // Sync title / themeOrSubject / validityDate helpers from module forms
    let title = next.title;
    let themeOrSubject = next.themeOrSubject;
    let validityDate = next.validityDate;

    if (next.programId === 'ifrn_assunto') {
      const f = next.form as IfrnAssuntoForm;
      themeOrSubject = f.pauta || themeOrSubject;
      validityDate = f.dataValidade || '';
      if (!title && f.pauta) title = f.pauta.toUpperCase();
    } else if (next.programId === 'agende_se') {
      const f = next.form as AgendeSeForm;
      themeOrSubject = f.nomeOficial || themeOrSubject;
      validityDate = f.dataLimiteVeiculacao || '';
      if (!title && f.nomeOficial) title = f.nomeOficial.toUpperCase();
    } else if (next.programId === 'responde_repassa') {
      const f = next.form as RespondeRepassaForm;
      themeOrSubject = f.tema || themeOrSubject;
      if (!title && f.tema) title = f.tema.toUpperCase();
    } else if (next.programId === 'plano_sequencia') {
      const f = next.form as PlanoSequenciaForm;
      themeOrSubject =
        f.formatoParte1 === 'filme' ? f.filmeTitulo || themeOrSubject : f.temaCentral || themeOrSubject;
      if (!title && themeOrSubject) title = themeOrSubject.toUpperCase();
    }

    setActiveEpisode({
      ...next,
      title,
      themeOrSubject,
      validityDate,
    });
    setIsDirty(true);
  }

  function handleSaveEpisode(targetStatus?: EpisodeStatus): boolean {
    if (!activeEpisode) return false;
    let nextStatus: EpisodeStatus = targetStatus || activeEpisode.status;
    if (nextStatus === 'finalizado') {
      const vals = validateEpisode(activeEpisode, settings.wordsPerMinute);
      if (!canFinalizeEpisode(vals)) {
        notify('Não foi possível finalizar: existem pendências obrigatórias na validação.', 'error');
        return false;
      }
    } else if (activeEpisode.status === 'finalizado' && !targetStatus) {
      nextStatus = 'em_revisao';
    }

    const toSave: EpisodeRecord = {
      ...activeEpisode,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    const nextList = upsertEpisode(toSave);
    setEpisodes(nextList);
    setActiveEpisode(toSave);
    setIsDirty(false);
    notify(
      nextStatus === 'finalizado'
        ? 'Roteiro validado e salvo como FINALIZADO.'
        : 'Roteiro salvo localmente neste navegador.',
      'success'
    );
    return true;
  }

  async function handleGenerateScript() {
    if (!activeEpisode) return;
    const usableSources = activeEpisode.sources.filter(
      (s) =>
        s.selectedForGeneration &&
        s.extractedText.trim().length > 0 &&
        s.status !== 'ACESSO INDISPONÍVEL' &&
        s.status !== 'FORMATO NÃO SUPORTADO'
    );

    setIsGenerating(true);
    try {
      const resp = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          programId: activeEpisode.programId,
          form: activeEpisode.form,
          sources: usableSources.map((s) => ({
            id: s.id,
            title: s.title,
            type: s.type,
            url: s.url,
            fileName: s.fileName,
            sourceNature: s.sourceNature,
            extractedText: s.extractedText,
          })),
          factSheet: activeEpisode.factSheet,
          wordsPerMinute: settings.wordsPerMinute,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Erro ao gerar o roteiro.');
      }

      const nextEp: EpisodeRecord = {
        ...activeEpisode,
        title: data.title || activeEpisode.title || activeEpisode.themeOrSubject,
        scriptText: data.scriptText || activeEpisode.scriptText,
        sections: data.sections || activeEpisode.sections,
        fiveW: data.fiveW || activeEpisode.fiveW,
        serviceBoard: data.serviceBoard || activeEpisode.serviceBoard,
        pendingItems: Array.isArray(data.pendingItems) ? data.pendingItems : [],
        consultedSources: Array.isArray(data.consultedSources)
          ? data.consultedSources
          : [],
        pronunciationGuides: Array.isArray(data.pronunciationGuides)
          ? data.pronunciationGuides
          : [],
        editorialNotes: data.editorialNotes || activeEpisode.editorialNotes,
        status: 'em_revisao',
      };

      if (
        activeEpisode.programId === 'ifrn_assunto' &&
        data.suggestedValidityDate &&
        !(activeEpisode.form as IfrnAssuntoForm).dataValidade
      ) {
        nextEp.form = {
          ...(activeEpisode.form as IfrnAssuntoForm),
          dataValidade: data.suggestedValidityDate,
        };
        nextEp.validityDate = data.suggestedValidityDate;
      }

      if (activeEpisode.programId === 'responde_repassa' && Array.isArray(data.perguntas)) {
        nextEp.form = {
          ...(activeEpisode.form as RespondeRepassaForm),
          perguntas: data.perguntas.slice(0, 2) as RespondeRepassaForm['perguntas'],
        };
        nextEp.quizConference = {
          perguntas: data.perguntas.slice(0, 2) as RespondeRepassaForm['perguntas'] &
            NonNullable<RespondeRepassaForm['perguntas']>,
        };
      }

      setActiveEpisode(nextEp);
      setIsDirty(true);
      notify('Roteiro gerado! Revise as validações e as fontes consultadas.', 'success');
    } catch (err) {
      notify(
        err instanceof Error
          ? `${err.message} Seu conteúdo anterior foi preservado.`
          : 'Erro de comunicação. Seu conteúdo anterior foi preservado.',
        'error'
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function handleSaveSettings(next: AppSettings) {
    setSettings(next);
    saveSettings(next);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#E5E8E4] px-5 py-4">
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#0D6B3A] text-white shrink-0">
            <Radio className="h-4 w-4" />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-sm font-extrabold tracking-tight text-[#141816] whitespace-nowrap">
              Rádio IFRN
            </span>
            <span className="block text-[11px] font-medium text-[#5E6760] whitespace-nowrap tabular-nums">
              95,3 FM · Roteiros
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Fechar menu"
          className="rounded p-1 text-[#525B55] hover:bg-[#ECEFED] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Menu principal">
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              activeView === 'dashboard'
                ? 'bg-[#0D6B3A]/10 text-[#09522C] font-semibold'
                : 'text-[#3C443F] hover:bg-[#EEF1ED]'
            }`}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            Painel inicial
          </button>
        </div>

        <div className="space-y-1">
          <div className="px-3 text-xs font-semibold text-[#68726B] pb-1">
            Programas
          </div>
          {PROGRAM_IDS.map((pid) => {
            const Icon = NAV_ICONS[pid];
            const meta = PROGRAM_META[pid];
            const isActive = activeView === pid;
            return (
              <button
                key={pid}
                type="button"
                onClick={() => navigateTo(pid)}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#0D6B3A]/10 text-[#09522C] font-semibold'
                    : 'text-[#3C443F] hover:bg-[#EEF1ED] font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{meta.name}</span>
                </span>
                {meta.isNew && (
                  <span className="text-[11px] font-semibold text-[#0D6B3A] shrink-0">
                    Novo
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="space-y-0.5 border-t border-[#E7EAE6] pt-4">
          <button
            type="button"
            onClick={() => navigateTo('history')}
            className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              activeView === 'history'
                ? 'bg-[#0D6B3A]/10 text-[#09522C] font-semibold'
                : 'text-[#3C443F] hover:bg-[#EEF1ED]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <History className="h-4 w-4 shrink-0" />
              Histórico
            </span>
            <span className="text-xs text-[#68726B] tabular-nums">{episodes.length}</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('settings')}
            className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              activeView === 'settings'
                ? 'bg-[#0D6B3A]/10 text-[#09522C] font-semibold'
                : 'text-[#3C443F] hover:bg-[#EEF1ED]'
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            Configurações
          </button>
        </div>
      </nav>

      <div className="border-t border-[#E5E8E4] px-5 py-3 text-[11px] text-[#68726B]">
        Diretrizes editoriais v1.2 · Local
      </div>
    </div>
  );

  const currentBreadcrumb = isProgramView(activeView)
    ? PROGRAM_META[activeView].name
    : activeView === 'history'
      ? 'Biblioteca e Histórico'
      : activeView === 'settings'
        ? 'Configurações'
        : 'Central de Produção';

  return (
    <div className="min-h-screen flex bg-[#F6F7F5] text-[#141816]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-[248px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#DDE1DC] bg-white z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-white h-full border-r border-[#DDE1DC] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[248px]">
        {/* Top Bar — 56px sticky (under 15% mobile viewport cap) */}
        <header className="no-print sticky top-0 z-10 h-14 flex items-center justify-between gap-4 border-b border-[#DDE1DC] bg-white/95 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu de navegação"
              className="rounded-md p-1.5 text-[#3C443F] hover:bg-[#EEF1ED] lg:hidden shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              {isProgramView(activeView) && (
                <button
                  type="button"
                  onClick={() => navigateTo('dashboard')}
                  aria-label="Voltar ao painel inicial"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#525B55] hover:text-[#141816] whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Painel</span>
                </button>
              )}
              {isProgramView(activeView) && (
                <span className="text-[#C1C8C0]" aria-hidden="true">/</span>
              )}
              <span className="font-semibold text-[#141816] truncate whitespace-nowrap">
                {currentBreadcrumb}
              </span>
              {activeEpisode && isProgramView(activeView) && (
                <span className="hidden sm:inline text-xs text-[#68726B] whitespace-nowrap shrink-0">
                  · {STATUS_LABELS[activeEpisode.status]}
                  {isDirty ? ' (alterações não salvas)' : ''}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isProgramView(activeView) && activeEpisode ? (
              <button
                type="button"
                onClick={() => handleSaveEpisode('rascunho')}
                className="rounded-md bg-[#0D6B3A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#09522C] transition-colors whitespace-nowrap shrink-0"
              >
                Salvar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startNewEpisode('plano_sequencia')}
                className="rounded-md bg-[#0D6B3A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#09522C] transition-colors whitespace-nowrap shrink-0"
              >
                Novo Plano Sequência
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeView === 'dashboard' && (
            <DashboardView
              episodes={episodes}
              onStartNew={startNewEpisode}
              onOpenEpisode={openExistingEpisode}
              onOpenHistory={() => navigateTo('history')}
            />
          )}

          {activeView === 'history' && (
            <HistoryView
              episodes={episodes}
              onOpenEpisode={openExistingEpisode}
              onDuplicate={(ep, includeSources) => {
                const { created, list } = duplicateEpisode(ep, includeSources);
                setEpisodes(list);
                setActiveEpisode(created);
                setActiveView(created.programId);
                setIsDirty(false);
                notify(
                  includeSources
                    ? 'Produção duplicada com suas fontes de referência.'
                    : 'Produção duplicada sem fontes (seleção limpa).',
                  'success'
                );
              }}
              onDelete={(id) => {
                const next = deleteEpisode(id);
                setEpisodes(next);
                if (activeEpisode?.id === id) setActiveEpisode(null);
                notify('Roteiro excluído.', 'info');
              }}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onWorkspaceImported={() => {
                setEpisodes(loadEpisodes());
                setSettings(loadSettings());
              }}
              onNotify={notify}
            />
          )}

          {isProgramView(activeView) && activeEpisode && (
            <div className="space-y-6">
              {/* Program Header */}
              <div className="no-print border-b border-[#E2E6E1] pb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#0D6B3A]">
                    {PROGRAM_META[activeView].tagline}
                  </p>
                  <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#141816]">
                    {PROGRAM_META[activeView].name}
                  </h1>
                  <p className="mt-1 text-sm text-[#525B55] max-w-2xl">
                    {PROGRAM_META[activeView].shortDesc}
                  </p>
                </div>
                <div className="text-xs text-[#5E6760] tabular-nums">
                  Status: <strong className="text-[#141816]">{STATUS_LABELS[activeEpisode.status]}</strong> · {PROGRAM_META[activeView].durationNote}
                </div>
              </div>

              {/* Module-Specific Form */}
              <div className="no-print">
                {activeView === 'ifrn_assunto' && (
                  <IfrnAssuntoFormPanel
                    form={activeEpisode.form as IfrnAssuntoForm}
                    onChange={(nextForm) =>
                      handleEpisodeChange({ ...activeEpisode, form: nextForm })
                    }
                  />
                )}
                {activeView === 'agende_se' && (
                  <AgendeSeFormPanel
                    form={activeEpisode.form as AgendeSeForm}
                    onChange={(nextForm) =>
                      handleEpisodeChange({ ...activeEpisode, form: nextForm })
                    }
                  />
                )}
                {activeView === 'responde_repassa' && (
                  <RespondeRepassaFormPanel
                    form={activeEpisode.form as RespondeRepassaForm}
                    onChange={(nextForm) =>
                      handleEpisodeChange({ ...activeEpisode, form: nextForm })
                    }
                    onNotify={notify}
                  />
                )}
                {activeView === 'plano_sequencia' && (
                  <PlanoSequenciaPanel
                    form={activeEpisode.form as PlanoSequenciaForm}
                    onChange={(nextForm) =>
                      handleEpisodeChange({ ...activeEpisode, form: nextForm })
                    }
                    onNotify={notify}
                  />
                )}
              </div>

              {/* Reusable Sources Center */}
              <div className="no-print">
                <SourceCenter
                  programId={activeView}
                  isBolsa={
                    activeView === 'ifrn_assunto'
                      ? (activeEpisode.form as IfrnAssuntoForm).isBolsa
                      : undefined
                  }
                  sources={activeEpisode.sources}
                  factSheet={activeEpisode.factSheet}
                  formContext={activeEpisode.form as unknown as Record<string, unknown>}
                  onSourcesChange={(nextSources) =>
                    handleEpisodeChange({ ...activeEpisode, sources: nextSources })
                  }
                  onFactSheetChange={(nextSheet) =>
                    handleEpisodeChange({ ...activeEpisode, factSheet: nextSheet })
                  }
                  onNotify={notify}
                />
              </div>

              {/* Shared Script Result, AI Revision, Validation & Export */}
              <ScriptWorkspace
                episode={activeEpisode}
                validations={activeValidations}
                wordsPerMinute={settings.wordsPerMinute}
                isGenerating={isGenerating}
                onEpisodeChange={handleEpisodeChange}
                onSave={handleSaveEpisode}
                onGenerate={() => void handleGenerateScript()}
                onNotify={notify}
              />
            </div>
          )}
        </main>
      </div>

      {/* Unsaved changes dialog */}
      <ConfirmDialog
        open={Boolean(pendingNav)}
        title="Alterações não salvas"
        description="Você tem alterações neste roteiro que ainda não foram salvas. Deseja salvar antes de sair?"
        onClose={() => setPendingNav(null)}
        actions={
          <>
            <button
              type="button"
              onClick={() => setPendingNav(null)}
              className="rounded-md px-3 py-2 text-xs font-medium text-[#525B55] hover:bg-[#ECEFED]"
            >
              Continuar editando
            </button>
            <button
              type="button"
              onClick={() => {
                const fn = pendingNav;
                setPendingNav(null);
                setIsDirty(false);
                if (fn) fn();
              }}
              className="rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
            >
              Sair sem salvar
            </button>
            <button
              type="button"
              onClick={() => {
                handleSaveEpisode('rascunho');
                const fn = pendingNav;
                setPendingNav(null);
                if (fn) fn();
              }}
              className="rounded-md bg-[#0D6B3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09522C]"
            >
              Salvar e sair
            </button>
          </>
        }
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-4 right-4 z-50 max-w-sm rounded-md border px-4 py-3 text-xs font-medium shadow-lg ${
            toast.tone === 'error'
              ? 'border-[#EBC8C8] bg-[#FEF2F2] text-[#991B1B]'
              : toast.tone === 'success'
                ? 'border-[#B6DCC3] bg-[#F0F9F3] text-[#09522C]'
                : 'border-[#CFD5CE] bg-white text-[#141816]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
