import React, { useState } from 'react';
import { X, ArrowDownRight, ArrowUpLeft, ArrowRightLeft, AlertTriangle } from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { getTodayISO } from '@/utils/formatters';

interface ContraTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type ContraType = 'CONTRA_DEPOSIT' | 'CONTRA_WITHDRAWAL' | 'CONTRA_TRANSFER';

export const ContraTransferModal: React.FC<ContraTransferModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { bankAccounts, addContraTransfer } = useAccounting();

  const [activeTab, setActiveTab] = useState<ContraType>('CONTRA_DEPOSIT');
  const [bankAccountId, setBankAccountId] = useState(bankAccounts[0]?.id || 'BANK-01');
  const [targetBankAccountId, setTargetBankAccountId] = useState(bankAccounts[1]?.id || 'BANK-02');
  const [amount, setAmount] = useState('');
  const [particulars, setParticulars] = useState('Paid to Company Account');
  const [refNumber, setRefNumber] = useState('');
  const [remarks, setRemarks] = useState('');
  const [date, setDate] = useState(() => getTodayISO());
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleTabChange = (tab: ContraType) => {
    setActiveTab(tab);
    setError('');
    if (tab === 'CONTRA_DEPOSIT') {
      setParticulars('Paid to Company Account');
    } else if (tab === 'CONTRA_WITHDRAWAL') {
      setParticulars('Cash Withdrawal for Office Counter from Bank');
    } else {
      setParticulars('Inter-Account Fund Transfer');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid transfer amount greater than ₹ 0');
      return;
    }

    if (activeTab === 'CONTRA_TRANSFER' && bankAccountId === targetBankAccountId) {
      setError('Source and Destination bank accounts must be different');
      return;
    }

    const sourceAcc = bankAccounts.find((b) => b.id === bankAccountId);
    const targetAcc = bankAccounts.find((b) => b.id === targetBankAccountId);

    const sourceName = sourceAcc
      ? `${sourceAcc.bankName} (**** ${sourceAcc.accountNumber.slice(-4)})`
      : 'Bank Account';
    const targetName = targetAcc
      ? `${targetAcc.bankName} (**** ${targetAcc.accountNumber.slice(-4)})`
      : 'Target Bank Account';

    addContraTransfer({
      type: activeTab,
      amount: numAmount,
      bankAccountId,
      bankAccountName: sourceName,
      targetBankAccountId: activeTab === 'CONTRA_TRANSFER' ? targetBankAccountId : undefined,
      targetBankAccountName: activeTab === 'CONTRA_TRANSFER' ? targetName : undefined,
      particulars,
      refNumber,
      remarks,
      date,
    });

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200/80 bg-white shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-700 text-white font-bold text-xs shadow-xs">
              ⇄
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Cash & Bank Contra Transfer
              </h2>
              <p className="text-[10px] text-slate-500">
                Internal funds movement (Does not count as Income or Expense)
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

        {/* Tab Selection */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-100 text-xs font-bold text-slate-600">
          <button
            type="button"
            onClick={() => handleTabChange('CONTRA_DEPOSIT')}
            className={`py-2.5 px-2 flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'CONTRA_DEPOSIT'
                ? 'bg-white text-emerald-800 border-b-2 border-emerald-600 shadow-2xs'
                : 'hover:bg-slate-200'
            }`}
          >
            <ArrowDownRight className="h-3.5 w-3.5 text-emerald-600" />
            <span>Cash Deposit</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('CONTRA_WITHDRAWAL')}
            className={`py-2.5 px-2 flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'CONTRA_WITHDRAWAL'
                ? 'bg-white text-rose-800 border-b-2 border-rose-600 shadow-2xs'
                : 'hover:bg-slate-200'
            }`}
          >
            <ArrowUpLeft className="h-3.5 w-3.5 text-rose-600" />
            <span>Cash Withdrawal</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('CONTRA_TRANSFER')}
            className={`py-2.5 px-2 flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'CONTRA_TRANSFER'
                ? 'bg-white text-blue-800 border-b-2 border-blue-600 shadow-2xs'
                : 'hover:bg-slate-200'
            }`}
          >
            <ArrowRightLeft className="h-3.5 w-3.5 text-blue-600" />
            <span>Bank-to-Bank</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {/* Explanation Alert */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-600">
            {activeTab === 'CONTRA_DEPOSIT' && (
              <span>
                <strong>Vault ➔ Bank:</strong> Cash leaves the office counter (- Cash in Hand) and is deposited into the selected bank account (+ Bank Balance).
              </span>
            )}
            {activeTab === 'CONTRA_WITHDRAWAL' && (
              <span>
                <strong>Bank ➔ Vault:</strong> Cash is withdrawn from the bank account (- Bank Balance) and enters the counter vault (+ Cash in Hand).
              </span>
            )}
            {activeTab === 'CONTRA_TRANSFER' && (
              <span>
                <strong>Bank A ➔ Bank B:</strong> Funds are transferred between company bank accounts. Total bank balance remains identical.
              </span>
            )}
          </div>

          {error && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 p-2.5 text-[11px] text-rose-800 flex items-start gap-1.5">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Amount Box */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Transfer Amount (₹) <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-700">₹</span>
              <input
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded border border-slate-300 bg-white py-2 pl-7 pr-3 text-sm font-bold font-mono text-slate-900 focus:outline-none focus:border-blue-600"
                autoFocus
              />
            </div>
          </div>

          {/* Bank Accounts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {activeTab === 'CONTRA_TRANSFER' ? 'From Bank Account' : 'Bank Account'}
              </label>
              <select
                value={bankAccountId}
                onChange={(e) => setBankAccountId(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 font-medium"
              >
                {bankAccounts.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bankName} (**** {b.accountNumber.slice(-4)})
                  </option>
                ))}
              </select>
            </div>

            {activeTab === 'CONTRA_TRANSFER' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  To Destination Bank Account
                </label>
                <select
                  value={targetBankAccountId}
                  onChange={(e) => setTargetBankAccountId(e.target.value)}
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 font-medium"
                >
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} (**** {b.accountNumber.slice(-4)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Transfer Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 font-mono"
              />
            </div>
          </div>

          {/* Reference & Particulars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Challan / Cheque / UTR Ref #
              </label>
              <input
                type="text"
                value={refNumber}
                onChange={(e) => setRefNumber(e.target.value)}
                placeholder="e.g. SLIP-9921, CHQ-481920, UTR-..."
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Particulars</label>
              <input
                type="text"
                value={particulars}
                onChange={(e) => setParticulars(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              />
              {activeTab === 'CONTRA_DEPOSIT' && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[
                    'Paid to Company Account',
                    'Company Bank Account Deposit',
                    'Daily Collection Paid to Company A/c',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setParticulars(preset)}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                        particulars === preset
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Remarks (Optional)</label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Counter deposit for salary cheques"
              className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200/80">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200/80 bg-white px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors shadow-2xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-blue-700 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-800 transition-colors"
            >
              Post Contra Transfer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

