import React, { useState, useEffect, useRef } from 'react';
import { X, Search, CheckCircle2, AlertCircle, Printer, Save, Building2, Users, FileText } from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { Customer } from '@/data/mockCustomers';
import { Transaction } from '@/data/mockAccountingData';
import { BranchName } from '@/data/mockEmployees';
import { ProofPhotoUploader } from '@/components/common/ProofPhotoUploader';
import { getTodayISO } from '@/utils/formatters';

interface NewReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (savedTxn: Transaction, shouldPrint: boolean) => void;
  initialCustomer?: Customer | null;
}

export const NewReceiptModal: React.FC<NewReceiptModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  initialCustomer,
}) => {
  const {
    getNextReceiptNumber,
    addReceipt,
    customers,
    chitGroups,
    bankAccounts,
    activeEmployee,
    activeRole,
    defaultEntryBranch,
  } = useAccounting();

  // Form Fields
  const [receiptNumber, setReceiptNumber] = useState('');
  const [date, setDate] = useState(() => getTodayISO());
  const [time, setTime] = useState('');
  
  // Collection Mode: Individual Customer vs Agent Handover (No Chit Group)
  const [receiptMode, setReceiptMode] = useState<'CUSTOMER' | 'AGENT_HANDOVER' | 'MISCELLANEOUS'>('CUSTOMER');

  // Customer selection
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  
  // Details
  const [chitGroup, setChitGroup] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');
  const [particulars, setParticulars] = useState('Chit Monthly Installment');
  const [amount, setAmount] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI / GPay' | 'NEFT / RTGS' | 'Cheque'>('Cash');
  const [bankAccountId, setBankAccountId] = useState<string>('');
  const [refNumber, setRefNumber] = useState('');
  const [remarks, setRemarks] = useState('');
  const [recordedBy, setRecordedBy] = useState(`${activeEmployee.name} (${activeEmployee.designation})`);
  const [collectionSource, setCollectionSource] = useState<'Office' | 'Field'>('Office');
  const [branch, setBranch] = useState<BranchName>(defaultEntryBranch);
  const [proofPhoto, setProofPhoto] = useState<string | undefined>(undefined);

  // Validation errors
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const customerInputRef = useRef<HTMLInputElement>(null);

  const handleSelectCustomer = (cust: Customer, subIndex: number = 0) => {
    setSelectedCustomer(cust);
    setCustomerSearch(cust.name);
    const sub = cust.subscriptions && cust.subscriptions[subIndex]
      ? cust.subscriptions[subIndex]
      : {
          chitGroup: cust.chitGroup || 'SKC-5L-50M',
          ticketNumber: cust.ticketNumber || 'TK-01',
          monthlyInstallment: cust.monthlyInstallment || 10000,
        };

    setChitGroup(sub.chitGroup);
    setTicketNumber(sub.ticketNumber);
    setAmount(String(sub.monthlyInstallment));
    setShowCustomerDropdown(false);
    // Clear customer error
    setErrors((prev) => {
      const next = { ...prev };
      delete next.customer;
      return next;
    });
  };

  // Initialize values when modal opens
  useEffect(() => {
    if (isOpen) {
      setReceiptNumber(getNextReceiptNumber());
      setDate(getTodayISO());
      
      const now = new Date();
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      setTime(`${String(hours).padStart(2, '0')}:${minutes} ${ampm}`);

      // Reset form
      setReceiptMode('CUSTOMER');
      setCustomerSearch('');
      setSelectedCustomer(null);
      setChitGroup('SKC-5L-50M');
      setTicketNumber('TK-01');
      setParticulars('Chit Monthly Installment');
      setAmount('');
      setPaymentMode('Cash');
      setBankAccountId('');
      setRefNumber('');
      setRemarks('');
      setRecordedBy(`${activeEmployee.name} (${activeEmployee.designation})`);
      setCollectionSource(
        activeEmployee.designation.toLowerCase().includes('field') ? 'Field' : 'Office'
      );
      setBranch(defaultEntryBranch);
      setProofPhoto(undefined);
      setErrors({});

      if (initialCustomer) {
        handleSelectCustomer(initialCustomer);
      } else {
        setTimeout(() => {
          customerInputRef.current?.focus();
        }, 100);
      }
    }
  }, [isOpen, initialCustomer]);

  if (!isOpen) return null;

  // Filter customers for dropdown
  const filteredCustomers = customers.filter((c) => {
    const q = customerSearch.toLowerCase();
    const matchName = c.name.toLowerCase().includes(q);
    const matchPhone = c.phone.includes(q);
    const matchId = c.id.toLowerCase().includes(q);
    const matchSub = c.subscriptions?.some(
      (s) => s.chitGroup.toLowerCase().includes(q) || s.ticketNumber.toLowerCase().includes(q)
    );
    return matchName || matchPhone || matchId || matchSub;
  });

  const validate = (): boolean => {
    const errs: { [key: string]: string } = {};

    if (!customerSearch.trim()) {
      errs.customer =
        receiptMode === 'AGENT_HANDOVER'
          ? 'Agent name is required'
          : receiptMode === 'MISCELLANEOUS'
            ? 'Payer / Source name is required'
            : 'Customer name is required';
    }

    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount)) {
      errs.amount = 'Please enter a valid amount';
    } else if (numAmount <= 0) {
      errs.amount = 'Amount must be greater than ₹ 0 (positive value)';
    }

    if (!particulars.trim()) {
      errs.particulars = 'Payment particulars required';
    }

    if (paymentMode !== 'Cash' && !bankAccountId) {
      errs.bankAccountId = 'Please select which Bank Account received this payment';
    }

    if (paymentMode !== 'Cash' && !refNumber.trim()) {
      errs.refNumber = 'Reference / UTR / Cheque # is required for digital/bank payments';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (printAfterSave: boolean) => {
    if (!validate()) return;

    const selectedBank = bankAccounts.find((b) => b.id === bankAccountId);

    const savedTxn = addReceipt({
      customerName:
        receiptMode === 'AGENT_HANDOVER'
          ? `Agent: ${customerSearch.trim()}`
          : customerSearch.trim(),
      particulars: particulars.trim(),
      chitGroup: receiptMode === 'CUSTOMER' ? chitGroup || '-' : '-',
      ticketNumber: receiptMode === 'CUSTOMER' ? ticketNumber.trim() || '-' : '-',
      category:
        receiptMode === 'AGENT_HANDOVER'
          ? 'Agent Collection'
          : receiptMode === 'MISCELLANEOUS'
            ? 'Miscellaneous'
            : 'Chit Collection',
      paymentMode,
      bankAccountId: paymentMode !== 'Cash' ? selectedBank?.id : undefined,
      bankAccountName: paymentMode !== 'Cash' ? selectedBank?.bankName : undefined,
      amount: parseFloat(amount),
      recordedBy,
      branch,
      collectionSource,
      proofPhoto,
      refNumber: refNumber.trim() || undefined,
      remarks: remarks.trim() || undefined,
      date,
      time,
      receiptNumber: receiptNumber.trim() || undefined,
    });

    onSaved(savedTxn, printAfterSave);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-3xl border border-slate-200/80 bg-white shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-xs">
              +
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                New Cash / Bank Receipt Voucher
              </h2>
              <span className="text-[11px] font-mono text-slate-500">
                Voucher No: <span className="font-bold text-emerald-700">{receiptNumber}</span>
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

        {/* Form Body */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Collection Type Toggle: Customer Receipt vs Agent Handover vs Miscellaneous */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setReceiptMode('CUSTOMER');
                setParticulars('Chit Monthly Installment');
                setChitGroup('SKC-5L-50M');
                setTicketNumber('TK-01');
                setErrors({});
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                receiptMode === 'CUSTOMER'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Search className="h-3.5 w-3.5 text-blue-600 shrink-0" />
              <span className="truncate">Customer</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setReceiptMode('AGENT_HANDOVER');
                setSelectedCustomer(null);
                setShowCustomerDropdown(false);
                setCustomerSearch('');
                setChitGroup('-');
                setTicketNumber('-');
                setParticulars('Agent Collection Handover (Multiple Payers)');
                setCollectionSource('Field');
                setErrors({});
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                receiptMode === 'AGENT_HANDOVER'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Agent Handover</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setReceiptMode('MISCELLANEOUS');
                setSelectedCustomer(null);
                setShowCustomerDropdown(false);
                setCustomerSearch('');
                setChitGroup('-');
                setTicketNumber('-');
                setParticulars('Miscellaneous Income / Other Receipt');
                setCollectionSource('Office');
                setErrors({});
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                receiptMode === 'MISCELLANEOUS'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Miscellaneous</span>
            </button>
          </div>

          {/* Top Row: Receipt No, Date & Time, Received By */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Receipt No</label>
              <input
                type="text"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                placeholder="e.g. 101 or RCP-1060"
                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-emerald-800 font-mono font-bold focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Receipt Date</label>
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
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Received By (Staff)</label>
              <select
                value={recordedBy}
                onChange={(e) => setRecordedBy(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
              >
                <option value={`${activeEmployee.name} (${activeEmployee.designation})`}>
                  {activeEmployee.name} ({activeEmployee.designation})
                </option>
                <option value="S. Murthy (Eluru Branch Staff)">S. Murthy (Eluru Branch Staff)</option>
                <option value="A Balu (Chintalapudi Branch Staff)">A Balu (Chintalapudi Branch Staff)</option>
              </select>
            </div>
          </div>

          {/* Searchable Customer Selection OR Agent Name */}
          <div className="relative">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {receiptMode === 'AGENT_HANDOVER'
                ? 'Agent Name (Handed Over By)'
                : receiptMode === 'MISCELLANEOUS'
                  ? 'Payer / Source Name'
                  : 'Customer / Subscriber Name'}{' '}
              <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              {receiptMode === 'AGENT_HANDOVER' ? (
                <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
              ) : receiptMode === 'MISCELLANEOUS' ? (
                <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-amber-600" />
              ) : (
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              )}
              <input
                ref={customerInputRef}
                type="text"
                value={customerSearch}
                onChange={(e) => {
                  setCustomerSearch(e.target.value);
                  if (receiptMode === 'CUSTOMER') {
                    setShowCustomerDropdown(true);
                    if (selectedCustomer && e.target.value !== selectedCustomer.name) {
                      setSelectedCustomer(null);
                    }
                  }
                }}
                onFocus={() => {
                  if (receiptMode === 'CUSTOMER') setShowCustomerDropdown(true);
                }}
                placeholder={
                  receiptMode === 'AGENT_HANDOVER'
                    ? 'Enter agent name (e.g. Raju, Suresh)...'
                    : receiptMode === 'MISCELLANEOUS'
                      ? 'Enter payer / source name (e.g. Scrap Sale, Interest, Refund)...'
                      : 'Search by name, phone (e.g. Ramesh, 9848...) or enter new name'
                }
                className={`w-full rounded border py-2 pl-9 pr-8 text-xs font-medium text-slate-900 focus:outline-none ${
                  errors.customer
                    ? 'border-rose-400 bg-rose-50/50'
                    : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600'
                }`}
              />
              {selectedCustomer && (
                <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
              )}
            </div>

            {errors.customer && (
              <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {errors.customer}
              </p>
            )}

            {/* Dropdown search suggestions */}
            {showCustomerDropdown && filteredCustomers.length > 0 && (
              <div className="absolute left-0 right-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-slate-300 bg-white shadow-lg text-xs divide-y divide-slate-100">
                <div className="bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-500 uppercase flex items-center justify-between">
                  <span>Select Registered Subscriber:</span>
                  <span className="font-mono text-[9px] text-slate-400">{filteredCustomers.length} match(es)</span>
                </div>
                {filteredCustomers.map((c) => {
                  const primarySub = c.subscriptions?.[0] || {
                    chitGroup: c.chitGroup || 'SKC-5L-50M',
                    ticketNumber: c.ticketNumber || 'TK-01',
                    monthlyInstallment: c.monthlyInstallment || 10000,
                  };
                  return (
                    <div
                      key={c.id}
                      onMouseDown={() => handleSelectCustomer(c, 0)}
                      className="flex items-center justify-between px-3 py-2 hover:bg-blue-50 cursor-pointer transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">{c.name}</span>
                          <span className="text-[10px] font-mono text-blue-700 bg-blue-50 px-1 py-0.2 rounded border border-blue-200">
                            {c.id}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.phone} &bull; Group: <span className="font-mono text-slate-700 font-semibold">{primarySub.chitGroup}</span> ({primarySub.ticketNumber})
                          {c.subscriptions && c.subscriptions.length > 1 && (
                            <span className="ml-1.5 text-[9px] font-semibold text-amber-700 bg-amber-50 px-1 py-0.5 rounded border border-amber-200">
                              +{c.subscriptions.length - 1} more ticket
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] font-mono font-bold text-emerald-700">
                          ₹ {primarySub.monthlyInstallment.toLocaleString('en-IN')}
                        </span>
                        <div className="text-[10px] text-slate-400">Monthly Due</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Chit Group & Ticket Number (Customer mode only) */}
          {receiptMode === 'AGENT_HANDOVER' ? (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs">
              <div>
                <span className="font-bold text-emerald-900">Agent Bulk Collection</span>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  Recorded directly into Today&apos;s Collections without a specific Chit Group or Ticket #.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-white border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                No Chit Group
              </span>
            </div>
          ) : receiptMode === 'MISCELLANEOUS' ? (
            <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs">
              <div>
                <span className="font-bold text-amber-900">Miscellaneous Receipt</span>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Other office income / sundry receipt without a Chit Group or Ticket #.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-white border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                Miscellaneous
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Chit Group Scheme
                </label>
                <select
                  value={chitGroup}
                  onChange={(e) => {
                    const selectedCode = e.target.value;
                    setChitGroup(selectedCode);
                    const matchedGrp = chitGroups.find((g) => g.groupCode === selectedCode);
                    if (matchedGrp && matchedGrp.monthlySubscription > 0) {
                      setAmount(String(matchedGrp.monthlySubscription));
                    }
                  }}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 font-medium focus:border-blue-600 focus:outline-none"
                >
                  {chitGroups.map((g) => (
                    <option key={g.groupCode} value={g.groupCode}>
                      {g.groupCode} (₹ {(g.chitValue / 100000).toFixed(0)}L &bull; {g.durationMonths}M)
                    </option>
                  ))}
                  <option value="GENERAL">GENERAL</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ticket Number
                </label>
                <input
                  type="text"
                  value={ticketNumber}
                  onChange={(e) => setTicketNumber(e.target.value)}
                  placeholder="e.g. TK-14, 08"
                  className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Payment Particulars */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Payment Particulars <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={particulars}
              onChange={(e) => setParticulars(e.target.value)}
              placeholder="e.g. Installment #15, Advance Subscription, Auction Balance"
              className={`w-full rounded border px-3 py-1.5 text-xs font-medium text-slate-900 focus:outline-none ${
                errors.particulars
                  ? 'border-rose-400 bg-rose-50/50'
                  : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600'
              }`}
            />
            {errors.particulars && (
              <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {errors.particulars}
              </p>
            )}

            {/* Quick Particular Pills */}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(receiptMode === 'AGENT_HANDOVER'
                ? [
                    'Agent Collection Handover (Multiple Payers)',
                    'Field Recovery Bulk Settlement',
                    'Daily Agent Collection',
                  ]
                : receiptMode === 'MISCELLANEOUS'
                  ? [
                      'Miscellaneous Income / Other Receipt',
                      'Form / Processing Fee',
                      'Interest / Bank Return',
                      'Expense Refund / Recovery',
                    ]
                  : [
                      'Chit Monthly Installment',
                      'Advance Subscription',
                      'Auction Bid Deposit',
                      'Late Fee / Penalty',
                    ]
              ).map((item) => (
                <button
                  type="button"
                  key={item}
                  onClick={() => setParticulars(item)}
                  className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 hover:bg-slate-200"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Amount & Payment Mode Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-emerald-50/50 p-3 rounded-lg border border-emerald-200">
            <div>
              <label className="block text-xs font-bold text-emerald-900 mb-1">
                Receipt Amount (₹) <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-emerald-800">
                  ₹
                </span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className={`w-full rounded border py-2 pl-7 pr-3 text-sm font-bold font-mono text-emerald-950 focus:outline-none ${
                    errors.amount
                      ? 'border-rose-400 bg-rose-50'
                      : 'border-emerald-300 bg-white focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600'
                  }`}
                />
              </div>
              {errors.amount && (
                <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.amount}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Payment Mode <span className="text-rose-600">*</span>
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as any)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="Cash">Cash Counter (Vault)</option>
                <option value="UPI / GPay">UPI / GooglePay / PhonePe</option>
                <option value="NEFT / RTGS">Bank Transfer (NEFT/RTGS)</option>
                <option value="Cheque">Cheque Deposit</option>
              </select>
            </div>
          </div>

          {/* Money Collected Where (Office vs Field) + Branch (Admin) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Money Collected Where <span className="text-rose-600">*</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1 border border-slate-200">
                {(['Office', 'Field'] as const).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setCollectionSource(src)}
                    className={`rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      collectionSource === src
                        ? src === 'Field'
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    In {src}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Branch
              </label>
              {activeRole === 'Admin' ? (
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1 border border-slate-200">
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
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                  {branch} Branch
                </div>
              )}
            </div>
          </div>

          {/* Conditional Bank Account & Reference Number */}
          {paymentMode !== 'Cash' && (
            <div className="space-y-3 rounded-2xl border border-blue-200/80 bg-blue-50/40 p-3.5">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-2">
                  <Building2 className="h-3.5 w-3.5 text-blue-600" />
                  <span>Deposited Into Bank Account <span className="text-rose-600">*</span></span>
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
                            ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/60'
                        }`}
                      >
                        <span className="text-xs font-extrabold leading-tight">
                          {bank.bankName}
                        </span>
                        <span className={`text-[10px] font-mono mt-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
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
                  Transaction Ref / UTR / Cheque Number <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder={
                    paymentMode === 'Cheque'
                      ? 'Cheque # (e.g. CHQ-994821)'
                      : 'UPI Ref ID / UTR Number (e.g. 328109827391)'
                  }
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none ${
                    errors.refNumber
                      ? 'border-rose-400 bg-rose-50/50'
                      : 'border-slate-300 bg-white focus:border-blue-600'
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
              Remarks / Internal Notes (Optional)
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Received at counter, Passbook updated"
              className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
            />
          </div>

          {/* Camera / Photo Proof Upload */}
          <ProofPhotoUploader
            value={proofPhoto}
            onChange={setProofPhoto}
            label="Receipt / Cash Proof Photo (Camera or Gallery)"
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
              <span>Save Receipt</span>
            </button>

            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition-colors"
            >
              <Printer className="h-4 w-4" />
              <span>Save & Print Slip</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
