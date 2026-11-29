import React, { useState } from 'react';
import { X, Building2, Plus, CheckCircle2 } from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { formatIndianCurrency, formatDateToIndian } from '@/utils/formatters';

interface ManageBankAccountsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ManageBankAccountsModal: React.FC<ManageBankAccountsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { bankAccounts, addBankAccount } = useAccounting();

  const [isAdding, setIsAdding] = useState(false);
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [openingBalance, setOpeningBalance] = useState('');
  const [openingDate, setOpeningDate] = useState('2026-11-01');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankName.trim() || !accountName.trim() || !accountNumber.trim()) {
      setError('Please provide Bank Name, Account Name, and Account Number');
      return;
    }

    addBankAccount({
      bankName: bankName.trim(),
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim(),
      ifsc: ifsc.trim().toUpperCase() || 'SBIN0000000',
      openingBalance: parseFloat(openingBalance) || 0,
      openingDate,
      isActive: true,
    });

    setBankName('');
    setAccountName('');
    setAccountNumber('');
    setIfsc('');
    setOpeningBalance('');
    setIsAdding(false);
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-3xl border border-slate-200/80 bg-white shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 shadow-2xs">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Company Bank Accounts Management
              </h2>
              <p className="text-[10px] text-slate-500">
                Active operating, collection, and chit prize escrow bank accounts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
          {/* Top action: Add Bank Account toggle */}
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800">
              Registered Accounts ({bankAccounts.length})
            </span>
            <button
              type="button"
              onClick={() => setIsAdding(!isAdding)}
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-800 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isAdding ? 'Close Form' : '+ Add Bank Account'}</span>
            </button>
          </div>

          {/* New Account Form */}
          {isAdding && (
            <form onSubmit={handleAddAccount} className="bg-indigo-50/40 p-5 rounded-2xl border border-indigo-200/80 space-y-3">
              <h3 className="font-bold text-indigo-950 text-xs">Register New Company Bank Account</h3>
              {error && <p className="text-[11px] text-rose-600">{error}</p>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. Canara Bank, Axis Bank"
                    className="w-full rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs focus:outline-none focus:border-indigo-600 shadow-2xs"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Account Purpose / Name</label>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="e.g. Branch Collections, Escrow A/c"
                    className="w-full rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs focus:outline-none focus:border-indigo-600 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Account Number</label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="Full account number"
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">IFSC Code</label>
                  <input
                    type="text"
                    value={ifsc}
                    onChange={(e) => setIfsc(e.target.value)}
                    placeholder="e.g. CNRB0001892"
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Opening Balance (₹)</label>
                  <input
                    type="number"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Opening Date</label>
                  <input
                    type="date"
                    value={openingDate}
                    onChange={(e) => setOpeningDate(e.target.value)}
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="rounded border border-slate-300 bg-white px-3 py-1 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-indigo-700 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-800"
                >
                  Save Account
                </button>
              </div>
            </form>
          )}

          {/* Accounts List */}
          <div className="space-y-2.5">
            {bankAccounts.map((b) => {
              const maskedNo = `**** ${b.accountNumber.slice(-4)}`;
              return (
                <div
                  key={b.id}
                  className="flex items-center justify-between p-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 hover:bg-slate-100/60 transition-colors shadow-2xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{b.bankName}</span>
                      <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[9px] font-bold flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Active
                      </span>
                    </div>
                    <div className="text-slate-600 mt-0.5">
                      {b.accountName} &bull; <span className="font-mono font-semibold">{maskedNo}</span> &bull; IFSC: <span className="font-mono">{b.ifsc}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {formatIndianCurrency(b.openingBalance)}
                    </span>
                    <div className="text-[10px] text-slate-400">
                      Opening as of {formatDateToIndian(b.openingDate)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-200/80 bg-slate-50/80 px-6 py-4 text-right">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-800 px-5 py-2 text-xs font-bold text-white hover:bg-slate-900 transition-colors shadow-2xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

