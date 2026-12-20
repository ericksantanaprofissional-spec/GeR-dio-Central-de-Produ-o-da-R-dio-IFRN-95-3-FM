import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  onClose: () => void;
  children?: ReactNode;
  actions: ReactNode;
}

export function ConfirmDialog({
  open,
  title,
  description,
  onClose,
  children,
  actions,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C22]/55 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-lg border border-[#DCD8CB] dark:border-[#255240] bg-white dark:bg-[#15362A] shadow-2xl">
        {/* Compact modular brand bar */}
        <div aria-hidden="true" className="grid grid-cols-4 h-1 w-full">
          <span className="bg-[#2E8B3C]" />
          <span className="bg-[#147CC1]" />
          <span className="bg-[#FFC629]" />
          <span className="bg-[#E53935]" />
        </div>
        <div className="flex items-start justify-between gap-4 border-b border-[#E8E4D8] dark:border-[#255240] px-5 py-4">
          <div>
            <h2 id="dialog-title" className="font-display text-base font-bold text-[#102C22] dark:text-[#F7F5EE]">
              {title}
            </h2>
            <p className="mt-1 text-sm text-[#374E44] dark:text-[#D4DFD8]">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="rounded-md p-1.5 text-[#586F64] dark:text-[#9CB4A8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234] hover:text-[#102C22] dark:hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children && <div className="px-5 py-4">{children}</div>}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E8E4D8] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] px-5 py-3">
          {actions}
        </div>
      </div>
    </div>
  );
}
