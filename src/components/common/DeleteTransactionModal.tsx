import React, { useState } from 'react';
import { X, Trash2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency, formatDateToIndian } from '@/utils/formatters';
import { useAccounting } from '@/context/AccountingContext';

interface DeleteTransactionModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  onDeleted?: (message: string) => void;
}

export const DeleteTransactionModal: React.FC<DeleteTransactionModalProps> = ({
  transaction,
  onClose,
  onDeleted,
}) => {
  const { deleteTransaction, activeRole } = useAccounting();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!transaction) return null;

  const voucherNo = transaction.receiptNumber || transaction.voucherNumber || transaction.id;
  const isMoneyIn = transaction.type === 'RECEIPT';
  const amount = isMoneyIn ? transaction.moneyIn : transaction.moneyOut;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = deleteTransaction(transaction.id, reason.trim() || undefined);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setReason('');
    onDeleted?.(result.message);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-rose-100 bg-rose-50/80 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-xs">
              <Trash2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900">Delete Money Entry</h2>
              <p className="text-[11px] font-medium text-rose-700 font-mono">{voucherNo}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-rose-100 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 space-y-4">
          {/* Transaction Summary */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-500">Party / Payee</span>
              <span className="font-bold text-slate-900">{transaction.customerName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-500">Amount</span>
              <span className={`font-mono font-black ${isMoneyIn ? 'text-emerald-700' : 'text-rose-700'}`}>
                {isMoneyIn ? '+' : '-'} {formatIndianCurrency(amount)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-500">Entered By</span>
              <span className="font-medium text-slate-700">{transaction.recordedBy}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-500">Entry Date &amp; Time</span>
              <span className="font-mono text-slate-600">
                {formatDateToIndian(transaction.date)} &bull; {transaction.time}
              </span>
            </div>
          </div>

          {/* Audit Warning */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Admin Audit Notification Active</p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                {activeRole === 'Admin'
                  ? 'Deleting this entry will be recorded permanently in the Admin Audit Log.'
                  : 'Deleting this entry will immediately notify the Admin panel that you entered and deleted it.'}
              </p>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Reason for Deletion (Optional)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Wrong amount entered, duplicate entry..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Confirm Delete</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
