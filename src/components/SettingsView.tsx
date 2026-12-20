import React, { useRef } from 'react';
import { Download, Moon, Save, Sun, Upload } from 'lucide-react';
import type { AppSettings } from '../types';
import { exportWorkspaceJson, importWorkspaceJson } from '../lib/storage';
import { BRAND_COLORS, BRAND_COPY } from '../lib/brandTokens';
import { GeRadioLogo } from './brand/GeRadioLogo';
import { GeRadioPictogram } from './brand/GeRadioPictograms';

interface SettingsViewProps {
  settings: AppSettings;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSaveSettings: (next: AppSettings) => void;
  onWorkspaceImported: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}

const PALETTE_SWATCHES = [
  { name: 'Verde profundo', hex: BRAND_COLORS.deep },
  { name: 'Verde institucional', hex: BRAND_COLORS.forest },
  { name: 'Verde vivo', hex: BRAND_COLORS.green },
  { name: 'Verde-limão', hex: BRAND_COLORS.lime },
  { name: 'Amarelo', hex: BRAND_COLORS.yellow },
  { name: 'Laranja', hex: BRAND_COLORS.orange },
  { name: 'Vermelho', hex: BRAND_COLORS.red },
  { name: 'Azul', hex: BRAND_COLORS.blue },
  { name: 'Ciano', hex: BRAND_COLORS.cyan },
  { name: 'Creme', hex: BRAND_COLORS.cream },
];

export function SettingsView({
  settings,
  theme,
  onToggleTheme,
  onSaveSettings,
  onWorkspaceImported,
  onNotify,
}: SettingsViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  function handleExportBackup() {
    const json = exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-geradio-ifrn-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Backup exportado em JSON.', 'success');
  }

  async function handleImportBackup(file: File) {
    try {
      const text = await file.text();
      const { count } = importWorkspaceJson(text);
      onWorkspaceImported();
      onNotify(`Backup restaurado com ${count} produção(ões).`, 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Arquivo de backup inválido.',
        'error'
      );
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="border-b border-[#DCD8CB] dark:border-[#255240] pb-4 flex items-center gap-3.5">
        <GeRadioPictogram name="antenna" size={44} className="rounded-[4px]" />
        <div>
          <h1 className="text-2xl font-extrabold text-[#102C22] dark:text-[#F7F5EE]">
            Configurações da Produção
          </h1>
          <p className="mt-0.5 text-sm text-[#586F64] dark:text-[#9CB4A8]">
            Ajuste aparência, ritmo de locução e modelos editáveis de abertura e encerramento.
          </p>
        </div>
      </div>

      {/* Appearance & Brand System Preview */}
      <section className="gr-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#102C22] dark:text-[#F7F5EE]">
              Aparência (Modo claro e escuro)
            </h2>
            <p className="mt-0.5 text-xs text-[#586F64] dark:text-[#9CB4A8]">
              Claro em creme (#F7F5EE) ou escuro em verde profundo (#102C22) com cores de identidade preservadas.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CB] dark:border-[#255240] bg-[#EFECE3] dark:bg-[#102C22] p-1">
            <button
              type="button"
              onClick={() => {
                if (theme !== 'light') onToggleTheme();
              }}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                theme === 'light'
                  ? 'bg-white text-[#102C22] shadow-xs'
                  : 'text-[#9CB4A8] hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Claro
            </button>
            <button
              type="button"
              onClick={() => {
                if (theme !== 'dark') onToggleTheme();
              }}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                theme === 'dark'
                  ? 'bg-[#174C36] text-[#FFC629] shadow-xs'
                  : 'text-[#374E44] hover:text-[#102C22]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Escuro
            </button>
          </div>
        </div>

        {/* Institutional Lockup Preview */}
        <div className="grid gap-3 sm:grid-cols-2 border-t border-[#E8E4D8] dark:border-[#255240] pt-4">
          <div className="rounded-md bg-[#F7F5EE] border border-[#DCD8CB] p-4 flex flex-col justify-between gap-2">
            <GeRadioLogo variant="full" tone="light" showSubtitle showSlogan iconSize={38} />
          </div>
          <div className="rounded-md bg-[#102C22] border border-[#255240] p-4 flex flex-col justify-between gap-2">
            <GeRadioLogo variant="full" tone="dark" showSubtitle showSlogan iconSize={38} />
          </div>
        </div>

        {/* Palette Swatches */}
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-[#586F64] dark:text-[#9CB4A8]">
            Paleta institucional · {BRAND_COPY.name} · {BRAND_COPY.subtitle}
          </p>
          <div className="grid grid-cols-5 sm:grid-cols-10 overflow-hidden rounded-md border border-[#DCD8CB] dark:border-[#255240]">
            {PALETTE_SWATCHES.map((s) => (
              <div
                key={s.hex}
                title={`${s.name} (${s.hex})`}
                className="h-7"
                style={{ backgroundColor: s.hex }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Locution & Opening Templates */}
      <section className="gr-card p-5 space-y-5">
        <div>
          <label htmlFor="set-wpm" className="gr-label">
            Ritmo de locução padrão (palavras por minuto):{' '}
            <span className="tabular-nums text-[#174C36] dark:text-[#FFC629]">
              {settings.wordsPerMinute} ppm
            </span>
          </label>
          <input
            id="set-wpm"
            type="range"
            min={110}
            max={190}
            step={5}
            value={settings.wordsPerMinute}
            onChange={(e) =>
              onSaveSettings({ ...settings, wordsPerMinute: Number(e.target.value) })
            }
            className="w-full accent-[#174C36] dark:accent-[#8BCF36]"
          />
          <p className="text-xs text-[#586F64] dark:text-[#9CB4A8] mt-1">
            Padrão recomendado para rádio informativo em português: 140 a 150 palavras por minuto.
          </p>
        </div>

        <div className="border-t border-[#E8E4D8] dark:border-[#255240] pt-4 space-y-3">
          <h2 className="text-sm font-bold text-[#102C22] dark:text-[#F7F5EE]">
            Sugestões editáveis de abertura e encerramento
          </h2>
          <p className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
            Conforme as diretrizes v1.2, Agende-se e Plano Sequência ainda não possuem frases oficiais aprovadas. Os campos abaixo são apenas modelos configuráveis da equipe.
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="set-ag-open" className="gr-label">
                Abertura padrão — Agende-se (opcional)
              </label>
              <textarea
                id="set-ag-open"
                rows={2}
                value={settings.defaultAgendeSeOpening}
                onChange={(e) =>
                  onSaveSettings({ ...settings, defaultAgendeSeOpening: e.target.value })
                }
                className="gr-input"
              />
            </div>
            <div>
              <label htmlFor="set-ag-close" className="gr-label">
                Encerramento padrão — Agende-se (opcional)
              </label>
              <textarea
                id="set-ag-close"
                rows={2}
                value={settings.defaultAgendeSeClosing}
                onChange={(e) =>
                  onSaveSettings({ ...settings, defaultAgendeSeClosing: e.target.value })
                }
                className="gr-input"
              />
            </div>
            <div>
              <label htmlFor="set-ps-open" className="gr-label">
                Sugestão de abertura — Plano Sequência
              </label>
              <textarea
                id="set-ps-open"
                rows={2}
                value={settings.defaultPlanoSequenciaOpening}
                onChange={(e) =>
                  onSaveSettings({ ...settings, defaultPlanoSequenciaOpening: e.target.value })
                }
                className="gr-input"
              />
            </div>
            <div>
              <label htmlFor="set-ps-close" className="gr-label">
                Sugestão de encerramento — Plano Sequência
              </label>
              <textarea
                id="set-ps-close"
                rows={2}
                value={settings.defaultPlanoSequenciaClosing}
                onChange={(e) =>
                  onSaveSettings({ ...settings, defaultPlanoSequenciaClosing: e.target.value })
                }
                className="gr-input"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onNotify('Configurações salvas neste navegador.', 'success')}
              className="gr-btn-primary px-4 py-2 text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              Confirmar configurações
            </button>
          </div>
        </div>
      </section>

      {/* Storage Transparency & Backup */}
      <section className="gr-card p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#102C22] dark:text-[#F7F5EE]">
          Armazenamento local e backup
        </h2>
        <p className="text-xs text-[#374E44] dark:text-[#D4DFD8] leading-relaxed">
          Nesta versão, todos os roteiros, rascunhos, fontes processadas e preferências são armazenados diretamente no navegador atual (<strong>localStorage</strong>). Os dados <strong>não</strong> são sincronizados automaticamente entre dispositivos. Use os botões abaixo para exportar ou restaurar um backup completo em JSON.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={handleExportBackup}
            className="gr-btn-secondary px-3.5 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar backup JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImportBackup(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="gr-btn-secondary px-3.5 py-2 text-xs"
          >
            <Upload className="h-3.5 w-3.5" />
            Restaurar backup JSON
          </button>
        </div>
      </section>
    </div>
  );
}
