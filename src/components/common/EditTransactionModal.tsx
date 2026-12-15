import React, { useState, useEffect } from 'react';
import { X, Save, Edit3, AlertTriangle } from 'lucide-react';
import { Transaction } from '@/data/mockAccountingData';
import { BranchName } from '@/data/mockEmployees';
import { useAccounting } from '@/context/AccountingContext';

interface EditTransactionModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  onSaved?: (message: string) => void;
}

const PAYMENT_MODES: Transaction['paymentMode'][] = [
  'Cash',
  'UPI / GPay',
  'NEFT / RTGS',
  'Cheque',
];

export const EditTransactionModal: React.FC<EditTransactionModalProps> = ({
  transaction,
  onClose,
  onSaved,
}) => {
  const { updateTransaction, bankAccounts, categories, chitGroups, activeRole } =
    useAccounting();

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [particulars, setParticulars] = useState('');
  const [chitGroup, setChitGroup] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<Transaction['paymentMode']>('Cash');
  const [bankAccountId, setBankAccountId] = useState('');
  const [branch, setBranch] = useState<BranchName>('Eluru');
  const [refNumber, setRefNumber] = useState('');
  const [remarks, setRemarks] = useState('');
  const [voucherInput, setVoucherInput] = useState('');
  const [chequeStatus, setChequeStatus] = useState<'CLEARED' | 'PENDING' | 'BOUNCED'>('CLEARED');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!transaction) return;
    setDate(transaction.date);
    setTime(transaction.time);
    setCustomerName(transaction.customerName);
    setParticulars(transaction.particulars);
    setChitGroup(transaction.chitGroup || 'General');
    setTicketNumber(transaction.ticketNumber || '');
    setCategory(transaction.category || '');
    const amt = transaction.type === 'RECEIPT' ? transaction.moneyIn : transaction.moneyOut;
    setAmount(String(amt));
    setPaymentMode(transaction.paymentMode);
    setBankAccountId(transaction.bankAccountId || bankAccounts[0]?.id || '');
    setBranch(transaction.branch || 'Eluru');
    setRefNumber(transaction.refNumber || '');
    setRemarks(transaction.remarks || '');
    setVoucherInput(transaction.receiptNumber || transaction.voucherNumber || '');
    setChequeStatus(transaction.chequeStatus || 'CLEARED');
    setError('');
  }, [transaction, bankAccounts]);

  if (!transaction) return null;

  const isReceipt = transaction.type === 'RECEIPT';
  const isContra = transaction.type.startsWith('CONTRA');
  const voucherNo = transaction.receiptNumber || transaction.voucherNumber || transaction.id;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const numAmount = parseFloat(amount);
    if (!customerName.trim()) {
      setError(isReceipt ? 'Customer / Payer name is required.' : 'Payee name is required.');
      return;
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }
    if (!particulars.trim()) {
      setError('Particulars / description is required.');
      return;
    }

    const selectedBank =
      isContra || paymentMode !== 'Cash'
        ? bankAccounts.find((b) => b.id === bankAccountId) || bankAccounts[0]
        : undefined;

    const cleanCustomerName = customerName.trim().replace(/&bull;/g, '•');

    const updates: Partial<Transaction> = {
      date,
      time: time.trim() || transaction.time,
      customerName: cleanCustomerName,
      particulars: particulars.trim(),
      chitGroup: isContra ? '-' : chitGroup.trim() || 'General',
      ticketNumber: isContra ? undefined : ticketNumber.trim() || undefined,
      category: isContra
        ? 'Internal Contra'
        : !isReceipt
          ? category.trim() || undefined
          : transaction.category,
      paymentMode,
      moneyIn: isContra || isReceipt ? numAmount : 0,
      moneyOut: isContra || !isReceipt ? numAmount : 0,
      bankAccountId: selectedBank?.id,
      bankAccountName: selectedBank
        ? isContra
          ? `${selectedBank.bankName} (**** ${selectedBank.accountNumber.slice(-4)})`
          : `${selectedBank.bankName}`
        : undefined,
      chequeStatus:
        paymentMode === 'Cheque'
          ? chequeStatus
          : isContra
            ? 'CLEARED'
            : undefined,
      branch,
      refNumber: refNumber.trim() || undefined,
      remarks: remarks.trim() || undefined,
      ...(isReceipt
        ? { receiptNumber: voucherInput.trim() || transaction.receiptNumber }
        : { voucherNumber: voucherInput.trim() || transaction.voucherNumber }),
    };

    const result = updateTransaction(transaction.id, updates);
    if (!result.ok) {
      setError(result.message);
      return;
    }

    onSaved?.(result.message);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b px-5 py-4 ${
            isReceipt ? 'border-emerald-100 bg-emerald-50/80' : 'border-blue-100 bg-blue-50/80'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-2xl text-white shadow-xs ${
                isReceipt ? 'bg-emerald-600' : 'bg-blue-600'
              }`}
            >
              <Edit3 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900">
                Edit {isContra ? 'Bank / Contra' : isReceipt ? 'Receipt' : 'Payment'} Entry
              </h2>
              <p className="text-[11px] font-medium text-slate-600 font-mono">{voucherNo}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 max-h-[78vh] overflow-y-auto">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Voucher / Receipt Number */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {isReceipt ? 'Receipt No' : 'Voucher No'}
            </label>
            <input
              type="text"
              value={voucherInput}
              onChange={(e) => setVoucherInput(e.target.value)}
              placeholder={isReceipt ? 'e.g. 101 or RCP-1060' : 'e.g. VCH-2001'}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Date, Time, Branch */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Time</label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="10:30 AM"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Branch</label>
              <select
                value={branch}
                disabled={activeRole !== 'Admin'}
                onChange={(e) => setBranch(e.target.value as BranchName)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value="Eluru">Eluru</option>
                <option value="Chintalapudi">Chintalapudi</option>
              </select>
            </div>
          </div>

          {/* Party Name & Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isReceipt ? 'Customer / Payer Name' : 'Payee / Vendor Name'}
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Amount (₹)
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono font-black text-slate-900 focus:border-blue-500 focus:outline-none"
                required
              />
            </div>
          </div>

          {/* Payment Mode & Bank Account */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Payment Mode
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as Transaction['paymentMode'])}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {PAYMENT_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {isContra || paymentMode !== 'Cash' ? (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Bank Account
                </label>
                <select
                  value={bankAccountId}
                  onChange={(e) => setBankAccountId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} ({b.accountNumber})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Reference / UTR (Optional)
                </label>
                <input
                  type="text"
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder="Optional ref..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Cheque Status (when payment mode is Cheque) */}
          {paymentMode === 'Cheque' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Cheque Status
              </label>
              <select
                value={chequeStatus}
                onChange={(e) => setChequeStatus(e.target.value as 'CLEARED' | 'PENDING' | 'BOUNCED')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="CLEARED">CLEARED</option>
                <option value="PENDING">PENDING</option>
                <option value="BOUNCED">BOUNCED</option>
              </select>
            </div>
          )}

          {/* Chit Group & Ticket / Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Chit Group
              </label>
              <input
                type="text"
                list="edit-chit-groups-list"
                value={chitGroup}
                onChange={(e) => setChitGroup(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <datalist id="edit-chit-groups-list">
                <option value="General" />
                {chitGroups.map((g) => (
                  <option key={g.id} value={g.groupCode} />
                ))}
              </datalist>
            </div>

            {isReceipt ? (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Ticket No (Optional)
                </label>
                <input
                  type="text"
                  value={ticketNumber}
                  onChange={(e) => setTicketNumber(e.target.value)}
                  placeholder="e.g. TKT-05"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Expense Category
                </label>
                <input
                  type="text"
                  list="edit-payment-categories-list"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. Chit Prize Payout, Office Expense"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                <datalist id="edit-payment-categories-list">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            )}
          </div>

          {/* Particulars */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Particulars / Description
            </label>
            <input
              type="text"
              value={particulars}
              onChange={(e) => setParticulars(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              required
            />
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Remarks (Optional)
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional notes..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
