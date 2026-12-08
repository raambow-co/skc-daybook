import React, { useState, useEffect } from 'react';
import { Wallet, Building, CheckCircle2, X, Calendar } from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { BranchName } from '@/data/mockEmployees';
import { formatDateToIndian, getTodayISO } from '@/utils/formatters';

export const DailyOpeningCashModal: React.FC = () => {
  const {
    activeRole,
    activeEmployee,
    effectiveBranch,
    dailyOpeningCashMap,
    needsDailyOpeningCash,
    isOpeningCashPromptOpen,
    closeDailyOpeningCashPrompt,
    setDailyOpeningCash,
  } = useAccounting();

  const isOpen = needsDailyOpeningCash || isOpeningCashPromptOpen;
  const todayIso = getTodayISO();

  const [selectedBranch, setSelectedBranch] = useState<BranchName>(
    effectiveBranch === 'Chintalapudi' ? 'Chintalapudi' : 'Eluru'
  );
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [amountInput, setAmountInput] = useState<string>('0');

  useEffect(() => {
    if (!isOpen) return;
    const targetBranch: BranchName =
      effectiveBranch === 'Chintalapudi' ? 'Chintalapudi' : 'Eluru';
    setSelectedBranch(targetBranch);
    setSelectedDate(todayIso);
    const existing = dailyOpeningCashMap[todayIso]?.[targetBranch];
    setAmountInput(existing !== undefined ? String(existing) : '0');
  }, [isOpen, effectiveBranch, dailyOpeningCashMap, todayIso]);

  if (!isOpen) return null;

  const handleBranchChange = (br: BranchName) => {
    setSelectedBranch(br);
    const existing = dailyOpeningCashMap[selectedDate]?.[br];
    setAmountInput(existing !== undefined ? String(existing) : '0');
  };

  const handleDateChange = (newDate: string) => {
    if (!newDate) return;
    const clamped = newDate > todayIso ? todayIso : newDate;
    setSelectedDate(clamped);
    const existing = dailyOpeningCashMap[clamped]?.[selectedBranch];
    setAmountInput(existing !== undefined ? String(existing) : '0');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amountInput);
    setDailyOpeningCash(selectedBranch, isNaN(numeric) || numeric < 0 ? 0 : numeric, selectedDate);
  };

  const presets = [
    { label: '₹0 (All in Bank)', value: 0 },
    { label: '₹500', value: 500 },
    { label: '₹1,000', value: 1000 },
    { label: '₹2,000', value: 2000 },
    { label: '₹5,000', value: 5000 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-blue-100 bg-gradient-to-r from-[#0B1528] to-blue-800 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-black tracking-tight">
                {selectedDate === todayIso ? "Today's Opening Cash" : 'Opening Cash (Back Date)'}
              </h2>
              <p className="text-[11px] text-blue-200 font-mono">
                {formatDateToIndian(selectedDate)} &bull; {activeEmployee.name}
              </p>
            </div>
          </div>
          {!needsDailyOpeningCash && (
            <button
              type="button"
              onClick={closeDailyOpeningCashPrompt}
              className="rounded-full p-1.5 text-blue-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Since daily collections are deposited into the bank, please enter today&apos;s starting counter cash for your branch.
          </p>

          {/* Branch badge or Admin branch selector */}
          {activeRole === 'Admin' && effectiveBranch === 'ALL' ? (
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 border border-slate-200">
              {(['Eluru', 'Chintalapudi'] as BranchName[]).map((br) => (
                <button
                  key={br}
                  type="button"
                  onClick={() => handleBranchChange(br)}
                  className={`rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    selectedBranch === br
                      ? 'bg-[#0B1528] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {br} Branch
                </button>
              ))}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
              <Building className="h-3.5 w-3.5 text-emerald-600" />
              <span>{selectedBranch} Branch</span>
            </div>
          )}

          {/* Date Selector (supports back-dated opening balance) */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Opening Cash Date
            </label>
            <div className="relative">
              <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              <input
                type="date"
                max={todayIso}
                value={selectedDate}
                disabled={needsDailyOpeningCash}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-3 text-xs font-mono font-bold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/15 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
          </div>

          {/* Amount Input */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Opening Cash in Counter (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-black text-slate-700">
                ₹
              </span>
              <input
                type="number"
                min="0"
                step="any"
                autoFocus
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0"
                className="w-full rounded-2xl border-2 border-blue-200 bg-blue-50/40 py-3 pl-8 pr-4 text-lg font-black font-mono text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
              />
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setAmountInput(String(p.value))}
                className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                  Number(amountInput) === p.value
                    ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0B1528] to-blue-700 hover:from-blue-700 hover:to-indigo-700 px-5 py-3 text-xs font-bold text-white shadow-lg transition-all cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {selectedDate === todayIso
                ? "Confirm Today's Opening Cash"
                : `Save Opening Cash (${formatDateToIndian(selectedDate)})`}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
