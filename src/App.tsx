import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  History,
  LayoutDashboard,
  Menu,
  Moon,
  Settings,
  Sun,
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
import { BRAND_COPY, PROGRAM_BRAND } from './lib/brandTokens';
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
import { GeRadioLogo } from './components/brand/GeRadioLogo';
import { GeRadioPictogram } from './components/brand/GeRadioPictograms';
import {
  GeRadioCornerMotif,
  GeRadioProgramAccentBand,
} from './components/brand/GeRadioMosaic';

interface ToastState {
  message: string;
  tone: 'info' | 'error' | 'success';
}

const THEME_STORAGE_KEY = 'geradio_theme_v1';

const PROGRAM_IDS: ProgramId[] = [
  'ifrn_assunto',
  'agende_se',
  'responde_repassa',
  'plano_sequencia',
];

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

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (document.documentElement.classList.contains('dark')) return 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getInitialTheme());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [episodes, setEpisodes] = useState<EpisodeRecord[]>(() => loadEpisodes());
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [activeEpisode, setActiveEpisode] = useState<EpisodeRecord | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [pendingNav, setPendingNav] = useState<(() => void) | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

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
        ? 'Roteiro validado e salvo como finalizado.'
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
      {/* Brand Header */}
      <div className="border-b border-[#DCD8CB] dark:border-[#255240] px-4 py-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="text-left focus-visible:rounded"
          aria-label="Ir para o painel inicial do GeRádio"
        >
          <GeRadioLogo variant="compact" showSubtitle iconSize={38} />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Fechar menu"
          className="rounded-md p-1.5 text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Modular 4-color accent bar */}
      <div aria-hidden="true" className="grid grid-cols-4 h-1 w-full shrink-0">
        <span className="bg-[#2E8B3C]" />
        <span className="bg-[#147CC1]" />
        <span className="bg-[#FFC629]" />
        <span className="bg-[#E53935]" />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Menu principal">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors whitespace-nowrap ${
              activeView === 'dashboard'
                ? 'bg-[#174C36] text-white dark:bg-[#8BCF36] dark:text-[#102C22] font-semibold'
                : 'text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234] font-medium'
            }`}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            Painel inicial
          </button>
        </div>

        <div className="space-y-1">
          <div className="px-3 text-[11px] font-semibold tracking-wide text-[#586F64] dark:text-[#9CB4A8] pb-1">
            Programas
          </div>
          {PROGRAM_IDS.map((pid) => {
            const meta = PROGRAM_META[pid];
            const brand = PROGRAM_BRAND[pid];
            const isActive = activeView === pid;
            return (
              <button
                key={pid}
                type="button"
                onClick={() => navigateTo(pid)}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#EFECE3] dark:bg-[#1B4234] text-[#102C22] dark:text-[#FFFFFF] font-semibold'
                    : 'text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3]/70 dark:hover:bg-[#1B4234]/70 font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <GeRadioPictogram
                    name={brand.pictogram}
                    size={26}
                    className="rounded-[4px]"
                  />
                  <span className="truncate">{meta.name}</span>
                </span>
                {meta.isNew && (
                  <span className="text-[10px] font-bold text-[#C12724] dark:text-[#FFC629] shrink-0">
                    Novo
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="space-y-1 border-t border-[#E8E4D8] dark:border-[#255240] pt-4">
          <button
            type="button"
            onClick={() => navigateTo('history')}
            className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition-colors whitespace-nowrap ${
              activeView === 'history'
                ? 'bg-[#174C36] text-white dark:bg-[#8BCF36] dark:text-[#102C22] font-semibold'
                : 'text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234] font-medium'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <History className="h-4 w-4 shrink-0" />
              Histórico
            </span>
            <span
              className={`text-xs tabular-nums ${
                activeView === 'history'
                  ? 'text-white/85 dark:text-[#102C22]/80'
                  : 'text-[#586F64] dark:text-[#9CB4A8]'
              }`}
            >
              {episodes.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('settings')}
            className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors whitespace-nowrap ${
              activeView === 'settings'
                ? 'bg-[#174C36] text-white dark:bg-[#8BCF36] dark:text-[#102C22] font-semibold'
                : 'text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234] font-medium'
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            Configurações
          </button>
        </div>
      </nav>

      {/* Theme Toggle & Institutional Footer */}
      <div className="border-t border-[#DCD8CB] dark:border-[#255240] px-4 py-3.5 space-y-3">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
          className="flex w-full items-center justify-between gap-2 rounded-md border border-[#DCD8CB] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#102C22] px-3 py-2 text-xs font-semibold text-[#102C22] dark:text-[#F7F5EE] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234] transition-colors"
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5 text-[#FFC629]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[#174C36]" />
            )}
            {theme === 'dark' ? 'Modo escuro' : 'Modo claro'}
          </span>
          <span className="text-[11px] font-medium text-[#586F64] dark:text-[#9CB4A8]">
            Alternar
          </span>
        </button>

        <div className="text-[10px] font-medium tracking-[0.06em] text-[#586F64] dark:text-[#9CB4A8] leading-snug">
          <div className="font-display font-bold text-[#174C36] dark:text-[#8BCF36]">
            {BRAND_COPY.slogan}
          </div>
          <div className="mt-0.5">Diretrizes editoriais v1.2 · Local</div>
        </div>
      </div>
    </div>
  );

  const currentBreadcrumb = isProgramView(activeView)
    ? PROGRAM_META[activeView].name
    : activeView === 'history'
      ? 'Biblioteca e Histórico'
      : activeView === 'settings'
        ? 'Configurações'
        : 'Painel de Produção';

  const activeProgramBrand = isProgramView(activeView) ? PROGRAM_BRAND[activeView] : null;

  return (
    <div className="min-h-screen flex bg-[#F7F5EE] dark:bg-[#102C22] text-[#102C22] dark:text-[#F7F5EE] transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-[258px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#DCD8CB] dark:border-[#255240] bg-[#FFFFFF] dark:bg-[#122F24] z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#102C22]/55 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[84vw] bg-[#FFFFFF] dark:bg-[#122F24] h-full border-r border-[#DCD8CB] dark:border-[#255240] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[258px]">
        {/* Top Bar — 56px sticky (under 15% mobile viewport cap) */}
        <header className="no-print sticky top-0 z-10 h-14 flex items-center justify-between gap-4 border-b border-[#DCD8CB] dark:border-[#255240] bg-[#F7F5EE]/95 dark:bg-[#102C22]/95 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu de navegação"
              className="rounded-md p-1.5 text-[#102C22] dark:text-[#F7F5EE] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234] lg:hidden shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              {isProgramView(activeView) && (
                <button
                  type="button"
                  onClick={() => navigateTo('dashboard')}
                  aria-label="Voltar ao painel inicial"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#586F64] dark:text-[#9CB4A8] hover:text-[#102C22] dark:hover:text-white whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Painel</span>
                </button>
              )}
              {isProgramView(activeView) && (
                <span className="text-[#C5C0B0] dark:text-[#2D624D]" aria-hidden="true">/</span>
              )}
              <span className="font-display font-bold text-[#102C22] dark:text-[#F7F5EE] truncate whitespace-nowrap">
                {currentBreadcrumb}
              </span>
              {activeEpisode && isProgramView(activeView) && (
                <span className="hidden sm:inline text-xs text-[#586F64] dark:text-[#9CB4A8] whitespace-nowrap shrink-0">
                  · {STATUS_LABELS[activeEpisode.status]}
                  {isDirty ? ' (não salvo)' : ''}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              className="rounded-md border border-[#DCD8CB] dark:border-[#255240] bg-white dark:bg-[#15362A] p-2 text-[#102C22] dark:text-[#FFC629] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234] transition-colors lg:hidden shrink-0"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {isProgramView(activeView) && activeEpisode ? (
              <button
                type="button"
                onClick={() => handleSaveEpisode('rascunho')}
                className="gr-btn-primary px-3.5 py-2 text-xs whitespace-nowrap shrink-0"
              >
                Salvar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startNewEpisode('plano_sequencia')}
                className="gr-btn-primary px-3.5 py-2 text-xs whitespace-nowrap shrink-0"
              >
                Novo roteiro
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
              theme={theme}
              onToggleTheme={toggleTheme}
              onSaveSettings={handleSaveSettings}
              onWorkspaceImported={() => {
                setEpisodes(loadEpisodes());
                setSettings(loadSettings());
              }}
              onNotify={notify}
            />
          )}

          {isProgramView(activeView) && activeEpisode && activeProgramBrand && (
            <div className="space-y-6">
              {/* Program Header — expressive identity strip, calm writing area below */}
              <div className="no-print gr-card overflow-hidden">
                <GeRadioProgramAccentBand programId={activeView} height={6} />
                <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <GeRadioPictogram
                      name={activeProgramBrand.pictogram}
                      size={52}
                      className="rounded-[4px] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className={`text-xs font-bold tracking-wide ${activeProgramBrand.textClass}`}>
                        {activeProgramBrand.editorialLabel}
                      </p>
                      <h1 className="mt-0.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#102C22] dark:text-[#F7F5EE]">
                        {PROGRAM_META[activeView].name}
                      </h1>
                      <p className="mt-0.5 text-xs sm:text-sm text-[#586F64] dark:text-[#9CB4A8] max-w-2xl">
                        {PROGRAM_META[activeView].shortDesc}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right text-xs text-[#586F64] dark:text-[#9CB4A8] tabular-nums">
                      <div>
                        Status:{' '}
                        <strong className="text-[#102C22] dark:text-[#F7F5EE]">
                          {STATUS_LABELS[activeEpisode.status]}
                        </strong>
                      </div>
                      <div className="mt-0.5">{PROGRAM_META[activeView].durationNote}</div>
                    </div>
                    <GeRadioCornerMotif programId={activeView} className="hidden md:block h-10 w-[120px] rounded-[3px] overflow-hidden" />
                  </div>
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
              className="rounded-md px-3 py-2 text-xs font-medium text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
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
              className="rounded-md border border-[#E53935]/40 bg-white dark:bg-[#15362A] px-3 py-2 text-xs font-semibold text-[#C12724] dark:text-[#FF7875] hover:bg-[#E53935]/10"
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
              className="gr-btn-primary px-3.5 py-2 text-xs"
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
          className={`no-print fixed bottom-4 right-4 z-50 max-w-sm rounded-md border px-4 py-3 text-xs font-semibold shadow-lg ${
            toast.tone === 'error'
              ? 'border-[#E53935]/50 bg-[#FEF2F2] text-[#991B1B] dark:bg-[#3B1717] dark:text-[#FCA5A5] dark:border-[#E53935]/60'
              : toast.tone === 'success'
                ? 'border-[#2E8B3C]/40 bg-[#EDF7F0] text-[#102C22] dark:bg-[#174C36] dark:text-[#F7F5EE] dark:border-[#8BCF36]/50'
                : 'border-[#DCD8CB] bg-white text-[#102C22] dark:bg-[#15362A] dark:text-[#F7F5EE] dark:border-[#255240]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
