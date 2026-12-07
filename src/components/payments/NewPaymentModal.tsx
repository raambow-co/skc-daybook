import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, AlertCircle, Printer, Save, AlertTriangle, Building2 } from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { Transaction, MISC_SUB_ITEMS } from '@/data/mockAccountingData';
import { BranchName } from '@/data/mockEmployees';
import { ProofPhotoUploader } from '@/components/common/ProofPhotoUploader';
import { formatIndianCurrency, getTodayISO } from '@/utils/formatters';

interface NewPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (savedTxn: Transaction, shouldPrint: boolean) => void;
}

export const NewPaymentModal: React.FC<NewPaymentModalProps> = ({
  isOpen,
  onClose,
  onSaved,
}) => {
  const {
    getNextVoucherNumber,
    addPayment,
    categories,
    addCategory,
    bankAccounts,
    todayMetrics,
    activeEmployee,
    activeRole,
    defaultEntryBranch,
  } = useAccounting();

  // Form Fields
  const [voucherNumber, setVoucherNumber] = useState('');
  const [date, setDate] = useState(() => getTodayISO());
  const [time, setTime] = useState('');
  const [paidTo, setPaidTo] = useState('');
  const [category, setCategory] = useState('Office Expenses');
  const [particulars, setParticulars] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI / GPay' | 'NEFT / RTGS' | 'Cheque'>('Cash');
  const [bankAccountId, setBankAccountId] = useState<string>('');
  const [refNumber, setRefNumber] = useState('');
  const [remarks, setRemarks] = useState('');
  const [recordedBy, setRecordedBy] = useState(`${activeEmployee.name} (${activeEmployee.designation})`);
  const [miscItem, setMiscItem] = useState('');
  const [branch, setBranch] = useState<BranchName>(defaultEntryBranch);
  const [proofPhoto, setProofPhoto] = useState<string | undefined>(undefined);

  // Custom Category State
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Validation errors
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const paidToInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setVoucherNumber(getNextVoucherNumber());
      setDate(getTodayISO());

      const now = new Date();
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      setTime(`${String(hours).padStart(2, '0')}:${minutes} ${ampm}`);

      setPaidTo('');
      setCategory('Office Expenses');
      setParticulars('');
      setAmount('');
      setPaymentMode('Cash');
      setBankAccountId('');
      setRefNumber('');
      setRemarks('');
      setRecordedBy(`${activeEmployee.name} (${activeEmployee.designation})`);
      setMiscItem('');
      setBranch(defaultEntryBranch);
      setProofPhoto(undefined);
      setIsAddingCategory(false);
      setNewCategoryName('');
      setErrors({});

      setTimeout(() => {
        paidToInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddNewCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCategoryName.trim()) {
      addCategory(newCategoryName.trim());
      setCategory(newCategoryName.trim());
      setNewCategoryName('');
      setIsAddingCategory(false);
    }
  };

  const validate = (): boolean => {
    const errs: { [key: string]: string } = {};

    if (!paidTo.trim()) {
      errs.paidTo = 'Recipient / Payee name is required';
    }

    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount)) {
      errs.amount = 'Please enter a valid payment amount';
    } else if (numAmount <= 0) {
      errs.amount = 'Amount must be greater than ₹ 0 (positive value)';
    }

    if (!particulars.trim()) {
      errs.particulars = 'Expense description / particulars required';
    }

    if (paymentMode !== 'Cash' && !bankAccountId) {
      errs.bankAccountId = 'Please select which Bank Account is used for this payment';
    }

    if (paymentMode !== 'Cash' && !refNumber.trim()) {
      errs.refNumber = 'Reference / UTR / Cheque # is required for non-cash disbursements';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (printAfterSave: boolean) => {
    if (!validate()) return;

    const selectedBank = bankAccounts.find((b) => b.id === bankAccountId);

    const savedTxn = addPayment({
      paidTo: paidTo.trim(),
      category,
      miscItem: category === 'Miscellaneous' && miscItem ? miscItem : undefined,
      particulars: particulars.trim(),
      paymentMode,
      bankAccountId: paymentMode !== 'Cash' ? selectedBank?.id : undefined,
      bankAccountName: paymentMode !== 'Cash' ? selectedBank?.bankName : undefined,
      amount: parseFloat(amount),
      recordedBy,
      branch,
      proofPhoto,
      refNumber: refNumber.trim() || undefined,
      remarks: remarks.trim() || undefined,
      date,
      time,
    });

    onSaved(savedTxn, printAfterSave);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-3xl border border-slate-200/80 bg-white shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-600 text-white font-bold text-xs">
              -
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                New Payment Voucher (Disbursement)
              </h2>
              <span className="text-[11px] font-mono text-slate-500">
                Voucher No: <span className="font-bold text-rose-700">{voucherNumber}</span>
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
            title="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Current Cash Balance Notice Banner */}
        <div className="bg-slate-100 px-5 py-2 border-b border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-600 font-medium">Available Cash in Hand (Counter Vault):</span>
          <span className="font-mono font-bold text-blue-900">
            {formatIndianCurrency(todayMetrics.currentCashInHand)}
          </span>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Top Row: Date, Time, Authorized Staff */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Voucher Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Time</label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Disbursed By</label>
              <select
                value={recordedBy}
                onChange={(e) => setRecordedBy(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
              >
                <option value="S. Murthy (Cashier)">S. Murthy (Cashier)</option>
                <option value="R. Narayana (Admin)">R. Narayana (Admin)</option>
                <option value="P. Suresh (Agent)">P. Suresh (Agent)</option>
              </select>
            </div>
          </div>

          {/* Paid To (Person or Company) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Paid To (Person, Vendor or Company Name) <span className="text-rose-600">*</span>
            </label>
            <input
              ref={paidToInputRef}
              type="text"
              value={paidTo}
              onChange={(e) => setPaidTo(e.target.value)}
              placeholder="e.g. Visakha Electricals, Landlord, Sri Balaji Printers, Staff Salary"
              className={`w-full rounded border px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none ${
                errors.paidTo
                  ? 'border-rose-400 bg-rose-50'
                  : 'border-slate-300 bg-white focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
              }`}
            />
            {errors.paidTo && (
              <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {errors.paidTo}
              </p>
            )}
          </div>

          {/* Expense Category & Custom Category Creation */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700">
                Expense Category <span className="text-rose-600">*</span>
              </label>
              <button
                type="button"
                onClick={() => setIsAddingCategory(!isAddingCategory)}
                className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
              >
                <Plus className="h-3 w-3" />
                <span>{isAddingCategory ? 'Cancel Custom Category' : '+ Add Custom Category'}</span>
              </button>
            </div>

            {isAddingCategory ? (
              <div className="flex items-center gap-2 mb-2 p-2 rounded-lg bg-blue-50 border border-blue-200">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Enter new category name (e.g. Audit Fees, Courier)"
                  className="flex-1 rounded border border-blue-300 bg-white px-2.5 py-1 text-xs text-slate-800"
                />
                <button
                  type="button"
                  onClick={handleAddNewCategory}
                  className="rounded bg-blue-700 px-3 py-1 text-xs font-bold text-white hover:bg-blue-800"
                >
                  Add
                </button>
              </div>
            ) : null}

            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                if (e.target.value !== 'Miscellaneous') setMiscItem('');
              }}
              className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 font-medium focus:border-rose-600 focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Miscellaneous Quick Items (Petrol, Stationery, etc.) */}
            {category === 'Miscellaneous' && (
              <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-2">
                <div className="text-[11px] font-bold text-amber-900 uppercase tracking-wide">
                  Miscellaneous Item (Tap to Select)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MISC_SUB_ITEMS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setMiscItem(item);
                        if (!particulars.trim() || MISC_SUB_ITEMS.some((m) => particulars === `${m} expense`)) {
                          setParticulars(`${item} expense`);
                        }
                      }}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold border transition-all cursor-pointer ${
                        miscItem === item
                          ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-amber-400'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Branch Selector (Admin) or Locked Branch (Employee) */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">Branch:</span>
            {activeRole === 'Admin' ? (
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1 border border-slate-200 w-full sm:w-64">
                {(['Eluru', 'Chintalapudi'] as BranchName[]).map((br) => (
                  <button
                    key={br}
                    type="button"
                    onClick={() => setBranch(br)}
                    className={`rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      branch === br
                        ? 'bg-[#0B1528] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {br}
                  </button>
                ))}
              </div>
            ) : (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 w-fit">
                {branch} Branch
              </span>
            )}
          </div>

          {/* Description / Particulars */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Description / Particulars <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={particulars}
              onChange={(e) => setParticulars(e.target.value)}
              placeholder="e.g. Office lighting repair, November office rent, Tea & snacks bill"
              className={`w-full rounded border px-3 py-1.5 text-xs text-slate-900 focus:outline-none ${
                errors.particulars
                  ? 'border-rose-400 bg-rose-50'
                  : 'border-slate-300 bg-white focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
              }`}
            />
            {errors.particulars && (
              <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {errors.particulars}
              </p>
            )}
          </div>

          {/* Amount & Payment Mode Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-rose-50/50 p-3 rounded-lg border border-rose-200">
            <div>
              <label className="block text-xs font-bold text-rose-900 mb-1">
                Disbursement Amount (₹) <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-rose-800">
                  ₹
                </span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className={`w-full rounded border py-2 pl-7 pr-3 text-sm font-bold font-mono text-rose-950 focus:outline-none ${
                    errors.amount
                      ? 'border-rose-400 bg-rose-50'
                      : 'border-rose-300 bg-white focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
                  }`}
                />
              </div>
              {errors.amount && (
                <div className="mt-1.5 p-2 rounded bg-rose-100 border border-rose-300 text-[11px] text-rose-800 flex items-start gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errors.amount}</span>
                </div>
              )}
              {!errors.amount &&
                paymentMode === 'Cash' &&
                parseFloat(amount) > todayMetrics.currentCashInHand && (
                  <div className="mt-1.5 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Exceeds counter cash ({formatIndianCurrency(todayMetrics.currentCashInHand)}) — will be covered from Bank / Reserves.
                    </span>
                  </div>
                )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Disbursement Mode <span className="text-rose-600">*</span>
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as any)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-rose-600 focus:outline-none"
              >
                <option value="Cash">Cash Counter (Physical Vault)</option>
                <option value="UPI / GPay">UPI / GPay / Net Banking</option>
                <option value="NEFT / RTGS">Bank Transfer (NEFT/RTGS)</option>
                <option value="Cheque">Company Cheque Issue</option>
              </select>
            </div>
          </div>

          {/* Conditional Bank Account & Reference Number */}
          {paymentMode !== 'Cash' && (
            <div className="space-y-3 rounded-2xl border border-rose-200/80 bg-rose-50/40 p-3.5">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-2">
                  <Building2 className="h-3.5 w-3.5 text-rose-600" />
                  <span>Paid From Bank Account <span className="text-rose-600">*</span></span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {bankAccounts.filter((b) => b.isActive).map((bank) => {
                    const isSelected = bankAccountId === bank.id;
                    return (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => {
                          setBankAccountId(bank.id);
                          setErrors((prev) => ({ ...prev, bankAccountId: '' }));
                        }}
                        className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-rose-300 hover:bg-rose-50/60'
                        }`}
                      >
                        <span className="text-xs font-extrabold leading-tight">
                          {bank.bankName}
                        </span>
                        <span className={`text-[10px] font-mono mt-0.5 ${isSelected ? 'text-rose-100' : 'text-slate-500'}`}>
                          A/C {bank.accountNumber}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {errors.bankAccountId && (
                  <p className="mt-1.5 text-[11px] text-rose-600 flex items-center gap-1 font-medium">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    {errors.bankAccountId}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Cheque Number / UTR / Reference ID <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder={
                    paymentMode === 'Cheque'
                      ? 'Cheque # (e.g. CHQ-481902)'
                      : 'Bank UTR / UPI Transaction Reference (e.g. UTR-SBIN0048291)'
                  }
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none ${
                    errors.refNumber
                      ? 'border-rose-400 bg-rose-50/50'
                      : 'border-slate-300 bg-white focus:border-rose-600'
                  }`}
                />
                {errors.refNumber && (
                  <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {errors.refNumber}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Remarks */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Remarks / Supporting Bill Number (Optional)
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Bill #8821 attached, Approved by Managing Director"
              className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-rose-600 focus:outline-none"
            />
          </div>

          {/* Camera / Bill Photo Proof Upload */}
          <ProofPhotoUploader
            value={proofPhoto}
            onChange={setProofPhoto}
            label="Bill / Expense Proof Photo (Camera or Gallery)"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-slate-200/80 bg-slate-50/50 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 shadow-xs transition-colors"
          >
            Cancel (Esc)
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-900 transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>Save Payment</span>
            </button>

            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-800 transition-colors"
            >
              <Printer className="h-4 w-4" />
              <span>Save & Print Voucher</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
