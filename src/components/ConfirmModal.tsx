import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-white/[0.12] bg-[#131822] p-5 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg border border-[#FF4D6D]/45 bg-[#FF4D6D]/18 p-2 text-[#FF4D6D] shrink-0">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <h2 id="confirm-modal-title" className="font-display text-base font-semibold text-white">
              {title}
            </h2>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">{description}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-white/[0.1] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.05]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BE123C] transition-colors"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
