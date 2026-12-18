import React, { useRef } from 'react';
import { Download, Save, Upload } from 'lucide-react';
import type { AppSettings } from '../types';
import { exportWorkspaceJson, importWorkspaceJson } from '../lib/storage';

interface SettingsViewProps {
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => void;
  onWorkspaceImported: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}

const inputClass =
  'w-full rounded-md border border-[#CFD5CE] bg-white px-3 py-2 text-sm text-[#141816] focus:border-[#0D6B3A] focus:outline-none';
const labelClass = 'block text-xs font-semibold text-[#343C37] mb-1';

export function SettingsView({
  settings,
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
    a.download = `backup-radio-ifrn-${new Date().toISOString().slice(0, 10)}.json`;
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
      <div className="border-b border-[#E2E6E1] pb-4">
        <h1 className="text-2xl font-bold text-[#141816]">Configurações da Produção</h1>
        <p className="mt-1 text-sm text-[#525B55]">
          Ajuste o ritmo de locução usado nos cálculos de duração e modelos editáveis de abertura e encerramento.
        </p>
      </div>

      <section className="rounded-lg border border-[#DDE1DC] bg-white p-5 space-y-5">
        <div>
          <label htmlFor="set-wpm" className={labelClass}>
            Ritmo de locução padrão (palavras por minuto):{' '}
            <span className="tabular-nums text-[#0D6B3A]">{settings.wordsPerMinute} ppm</span>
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
            className="w-full accent-[#0D6B3A]"
          />
          <p className="text-xs text-[#68726B] mt-1">
            Padrão recomendado para rádio informativo em português: 140 a 150 palavras por minuto.
          </p>
        </div>

        <div className="border-t border-[#E5E8E4] pt-4 space-y-3">
          <h2 className="text-sm font-bold text-[#141816]">
            Sugestões editáveis de abertura e encerramento
          </h2>
          <p className="text-xs text-[#68726B]">
            Conforme as diretrizes v1.2, Agende-se e Plano Sequência ainda não possuem frases oficiais aprovadas. Os campos abaixo são apenas modelos configuráveis da equipe.
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="set-ag-open" className={labelClass}>
                Abertura padrão — Agende-se (opcional)
              </label>
              <textarea
                id="set-ag-open"
                rows={2}
                value={settings.defaultAgendeSeOpening}
                onChange={(e) =>
                  onSaveSettings({ ...settings, defaultAgendeSeOpening: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="set-ag-close" className={labelClass}>
                Encerramento padrão — Agende-se (opcional)
              </label>
              <textarea
                id="set-ag-close"
                rows={2}
                value={settings.defaultAgendeSeClosing}
                onChange={(e) =>
                  onSaveSettings({ ...settings, defaultAgendeSeClosing: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="set-ps-open" className={labelClass}>
                Sugestão de abertura — Plano Sequência
              </label>
              <textarea
                id="set-ps-open"
                rows={2}
                value={settings.defaultPlanoSequenciaOpening}
                onChange={(e) =>
                  onSaveSettings({ ...settings, defaultPlanoSequenciaOpening: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="set-ps-close" className={labelClass}>
                Sugestão de encerramento — Plano Sequência
              </label>
              <textarea
                id="set-ps-close"
                rows={2}
                value={settings.defaultPlanoSequenciaClosing}
                onChange={(e) =>
                  onSaveSettings({ ...settings, defaultPlanoSequenciaClosing: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onNotify('Configurações salvas neste navegador.', 'success')}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0D6B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09522C]"
            >
              <Save className="h-3.5 w-3.5" />
              Confirmar configurações
            </button>
          </div>
        </div>
      </section>

      {/* Storage Transparency & Backup */}
      <section className="rounded-lg border border-[#DDE1DC] bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#141816]">Armazenamento local e backup</h2>
        <p className="text-xs text-[#525B55] leading-relaxed">
          Nesta versão, todos os roteiros, rascunhos, fontes processadas e preferências são armazenados diretamente no navegador atual (<strong>localStorage</strong>). Os dados <strong>não</strong> são sincronizados automaticamente entre dispositivos. Use os botões abaixo para exportar ou restaurar um backup completo em JSON.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CFD5CE] bg-white px-3.5 py-2 text-xs font-semibold text-[#141816] hover:bg-[#F5F7F4]"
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
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CFD5CE] bg-white px-3.5 py-2 text-xs font-semibold text-[#141816] hover:bg-[#F5F7F4]"
          >
            <Upload className="h-3.5 w-3.5" />
            Restaurar backup JSON
          </button>
        </div>
      </section>
    </div>
  );
}
