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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-lg border border-[#D8DDD7] bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E8E4] px-5 py-4">
          <div>
            <h2 id="dialog-title" className="text-base font-bold text-[#141816]">
              {title}
            </h2>
            <p className="mt-1 text-sm text-[#525B55]">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="rounded-md p-1.5 text-[#68726B] hover:bg-[#F2F4F1] hover:text-[#141816] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children && <div className="px-5 py-4">{children}</div>}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E8E4] bg-[#F9FAF8] px-5 py-3 rounded-b-lg">
          {actions}
        </div>
      </div>
    </div>
  );
}
