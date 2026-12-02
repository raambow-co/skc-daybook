import React, { useState } from 'react';
import { KeyRound, Check, X, ShieldCheck } from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';

export const SaveLoginPrompt: React.FC = () => {
  const {
    showSaveLoginPrompt,
    activeEmployee,
    activeRole,
    saveLoginDetails,
    dismissSaveLoginPrompt,
  } = useAccounting();

  const [justSaved, setJustSaved] = useState(false);

  if (!showSaveLoginPrompt && !justSaved) return null;

  const handleSave = () => {
    saveLoginDetails();
    setJustSaved(true);
    setTimeout(() => {
      setJustSaved(false);
    }, 2200);
  };

  return (
    <div className="fixed bottom-20 left-3 right-3 lg:bottom-5 lg:left-auto lg:right-5 z-50 lg:w-full lg:max-w-sm animate-in slide-in-from-bottom-4 fade-in duration-300">
      <div className="relative overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0B1528] p-4 text-white shadow-2xl">
        {/* Subtle ambient accent */}
        <div className="pointer-events-none absolute -top-12 -right-12 h-28 w-28 rounded-full bg-blue-500/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 h-24 w-24 rounded-full bg-emerald-500/15 blur-2xl" />

        {justSaved ? (
          <div className="relative flex items-center gap-3 py-1">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-400">
              <Check className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-white">Login Saved!</p>
              <p className="text-[11px] text-slate-300">
                You will stay signed in as <strong className="text-white">{activeEmployee.name}</strong> when you reopen the app.
              </p>
            </div>
          </div>
        ) : (
          <div className="relative space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white shadow-sm">
                  <KeyRound className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-extrabold tracking-wide text-white">
                      Save Login Details?
                    </h4>
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                    Stay signed in as{' '}
                    <strong className="text-white">{activeEmployee.name}</strong> ({activeRole}) even if you close and reopen the app.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={dismissSaveLoginPrompt}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-0.5">
              <button
                type="button"
                onClick={dismissSaveLoginPrompt}
                className="rounded-full border border-slate-700 bg-slate-800/80 hover:bg-slate-800 px-3.5 py-1.5 text-[11px] font-semibold text-slate-300 transition-colors cursor-pointer"
              >
                Not Now
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 px-4 py-1.5 text-[11px] font-bold text-white shadow-md transition-all cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Save Login</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
