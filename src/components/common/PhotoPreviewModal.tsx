import React from 'react';
import { X, Download, Camera } from 'lucide-react';

interface PhotoPreviewModalProps {
  photoUrl: string | null;
  title?: string;
  subtitle?: string;
  onClose: () => void;
}

export const PhotoPreviewModal: React.FC<PhotoPreviewModalProps> = ({
  photoUrl,
  title = 'Transaction Proof Photo',
  subtitle,
  onClose,
}) => {
  if (!photoUrl) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl rounded-3xl border border-slate-700 bg-[#0B1528] text-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Camera className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={photoUrl}
              download={`skc-proof-${Date.now()}.jpg`}
              className="inline-flex items-center gap-1 rounded-full bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-[11px] font-semibold text-slate-200 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Image */}
        <div className="flex items-center justify-center bg-black/50 p-3 sm:p-4 max-h-[75vh] overflow-auto">
          <img
            src={photoUrl}
            alt={title}
            className="max-h-[68vh] w-auto rounded-2xl object-contain shadow-lg"
          />
        </div>
      </div>
    </div>
  );
};
