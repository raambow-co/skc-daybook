import React, { useState, useMemo } from 'react';
import {
  Search,
  Printer,
  Download,
  RotateCcw,
  Calendar,
  Building2,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  Trash2,
  Edit2,
} from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency, formatDateToIndian, getTodayISO, getYesterdayISO, getShortDateDDMM } from '@/utils/formatters';
import { exportToCSV } from '@/utils/csvExport';
import { ContraTransferModal } from '@/components/bankbook/ContraTransferModal';
import { ManageBankAccountsModal } from '@/components/bankbook/ManageBankAccountsModal';
import { PrintBankBookModal } from '@/components/bankbook/PrintBankBookModal';
import { PrintReceiptModal } from '@/components/receipts/PrintReceiptModal';
import { PrintPaymentVoucherModal } from '@/components/payments/PrintPaymentVoucherModal';
import { DeleteTransactionModal } from '@/components/common/DeleteTransactionModal';
import { EditTransactionModal } from '@/components/common/EditTransactionModal';

type DatePresetType = 'TODAY' | 'YESTERDAY' | 'MONTH' | 'CUSTOM';
type TxnTypeFilter = 'ALL' | 'IN' | 'OUT';
type ModeFilterType = 'ALL' | 'UPI' | 'NEFT' | 'Cheque' | 'Contra';

interface BankRow extends Transaction {
  sNo: number;
  runningBankBalance: number;
}

export const BankBookPage: React.FC = () => {
  const { transactions, bankAccounts, updateChequeStatus, companySettings, activeRole } = useAccounting();

  // Modals state
  const [isContraModalOpen, setIsContraModalOpen] = useState(false);
  const [isManageAccountsOpen, setIsManageAccountsOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [selectedReceiptDetail, setSelectedReceiptDetail] = useState<Transaction | null>(null);
  const [selectedPaymentDetail, setSelectedPaymentDetail] = useState<Transaction | null>(null);
  const [deleteTargetTxn, setDeleteTargetTxn] = useState<Transaction | null>(null);
  const [editTargetTxn, setEditTargetTxn] = useState<Transaction | null>(null);

  // Filters state
  const [datePreset, setDatePreset] = useState<DatePresetType>('TODAY');
  const [customStartDate, setCustomStartDate] = useState(() => getTodayISO());
  const [customEndDate, setCustomEndDate] = useState(() => getTodayISO());
  const [accountFilter, setAccountFilter] = useState<string>('ALL');
  const [modeFilter, setModeFilter] = useState<ModeFilterType>('ALL');
  const [typeFilter, setTypeFilter] = useState<TxnTypeFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  // Parse time
  const parseTimeMinutes = (timeStr: string): number => {
    const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return 0;
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const ampm = match[3].toUpperCase();
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  };

  const dateRange = useMemo(() => {
    const todayIso = getTodayISO();
    const yesterdayIso = getYesterdayISO();
    if (datePreset === 'TODAY') {
      return { start: todayIso, end: todayIso, label: `Today (${formatDateToIndian(todayIso)})` };
    }
    if (datePreset === 'YESTERDAY') {
      return { start: yesterdayIso, end: yesterdayIso, label: `Yesterday (${formatDateToIndian(yesterdayIso)})` };
    }
    if (datePreset === 'MONTH') {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const lastDay = new Date(yyyy, now.getMonth() + 1, 0).getDate();
      const monthLabel = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      return { start: `${yyyy}-${mm}-01`, end: `${yyyy}-${mm}-${String(lastDay).padStart(2, '0')}`, label: `This Month (${monthLabel})` };
    }
    return {
      start: customStartDate,
      end: customEndDate,
      label: `${formatDateToIndian(customStartDate)} to ${formatDateToIndian(customEndDate)}`,
    };
  }, [datePreset, customStartDate, customEndDate]);

  // 1. Filter ALL BANK-AFFECTING transactions across history
  // Exclude purely cash receipts and cash payments (unless they are Contra Deposits/Withdrawals)
  const allBankTransactions = useMemo(() => {
    return transactions
      .filter((t) => {
        // Contra transactions affect bank
        if (t.type === 'CONTRA_DEPOSIT' || t.type === 'CONTRA_WITHDRAWAL' || t.type === 'CONTRA_TRANSFER') {
          return true;
        }
        // Receipts & Payments with non-cash mode affect bank
        return t.paymentMode !== 'Cash';
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return parseTimeMinutes(a.time) - parseTimeMinutes(b.time);
      });
  }, [transactions]);

  // Total base opening bank balance across all active accounts (or specific account)
  const baseOpeningBank = useMemo(() => {
    if (accountFilter === 'ALL') {
      return bankAccounts.reduce((sum, b) => sum + b.openingBalance, 0);
    }
    const acc = bankAccounts.find((b) => b.id === accountFilter);
    return acc ? acc.openingBalance : 0;
  }, [bankAccounts, accountFilter]);

  // 2. Carry Forward Calculation for Bank Book
  const { periodOpeningBank, inPeriodBankRows, totalBankReceipts, totalBankPayments, periodClosingBank } =
    useMemo(() => {
      // Prior net flow before start date
      let priorNet = 0;
      const priorTxns = allBankTransactions.filter((t) => {
        if (t.date >= dateRange.start) return false;
        if (accountFilter !== 'ALL' && t.bankAccountId !== accountFilter && t.targetBankAccountId !== accountFilter) {
          return false;
        }
        return true;
      });

      priorTxns.forEach((t) => {
        const isCleared = t.chequeStatus !== 'PENDING' && t.chequeStatus !== 'BOUNCED';
        if (!isCleared) return;

        if (t.type === 'RECEIPT' || t.type === 'CONTRA_DEPOSIT') {
          priorNet += t.moneyIn;
        } else if (t.type === 'PAYMENT' || t.type === 'CONTRA_WITHDRAWAL') {
          priorNet -= t.moneyOut;
        }
      });

      const openingForPeriod = baseOpeningBank + priorNet;

      // In-period transactions
      const periodTxns = allBankTransactions.filter((t) => {
        if (t.date < dateRange.start || t.date > dateRange.end) return false;
        if (accountFilter !== 'ALL' && t.bankAccountId !== accountFilter && t.targetBankAccountId !== accountFilter) {
          return false;
        }
        return true;
      });

      let running = openingForPeriod;
      let totalIn = 0;
      let totalOut = 0;

      const rows: BankRow[] = periodTxns.map((t, idx) => {
        const isCleared = t.chequeStatus !== 'PENDING' && t.chequeStatus !== 'BOUNCED';

        if (isCleared) {
          if (t.type === 'RECEIPT' || t.type === 'CONTRA_DEPOSIT') {
            running += t.moneyIn;
            totalIn += t.moneyIn;
          } else if (t.type === 'PAYMENT' || t.type === 'CONTRA_WITHDRAWAL') {
            running -= t.moneyOut;
            totalOut += t.moneyOut;
          }
        }

        return {
          ...t,
          sNo: idx + 1,
          runningBankBalance: running,
        };
      });

      return {
        periodOpeningBank: openingForPeriod,
        inPeriodBankRows: rows,
        totalBankReceipts: totalIn,
        totalBankPayments: totalOut,
        periodClosingBank: running,
      };
    }, [allBankTransactions, dateRange, accountFilter, baseOpeningBank]);

  // 3. Search and Secondary Filters (Payment Mode & Type)
  const filteredRows = useMemo(() => {
    return inPeriodBankRows.filter((r) => {
      // Type Filter
      if (typeFilter === 'IN') {
        if (r.type !== 'RECEIPT' && r.type !== 'CONTRA_DEPOSIT') return false;
      }
      if (typeFilter === 'OUT') {
        if (r.type !== 'PAYMENT' && r.type !== 'CONTRA_WITHDRAWAL') return false;
      }

      // Mode Filter
      if (modeFilter === 'UPI' && !r.paymentMode.includes('UPI')) return false;
      if (modeFilter === 'NEFT' && !r.paymentMode.includes('NEFT')) return false;
      if (modeFilter === 'Cheque' && r.paymentMode !== 'Cheque') return false;
      if (modeFilter === 'Contra' && !r.type.startsWith('CONTRA')) return false;

      // Search
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const vch = (r.receiptNumber || r.voucherNumber || r.id).toLowerCase();
        const cust = r.customerName.toLowerCase();
        const part = r.particulars.toLowerCase();
        const ref = (r.refNumber || '').toLowerCase();
        const bankName = (r.bankAccountName || '').toLowerCase();
        const group = r.chitGroup.toLowerCase();

        return (
          vch.includes(q) ||
          cust.includes(q) ||
          part.includes(q) ||
          ref.includes(q) ||
          bankName.includes(q) ||
          group.includes(q)
        );
      }

      return true;
    });
  }, [inPeriodBankRows, typeFilter, modeFilter, searchQuery]);

  // Pagination
  const totalEntries = filteredRows.length;
  const totalPages = Math.ceil(totalEntries / itemsPerPage) || 1;
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRows.slice(start, start + itemsPerPage);
  }, [filteredRows, currentPage, itemsPerPage]);

  const activeAccountLabel = useMemo(() => {
    if (accountFilter === 'ALL') return 'All Bank Accounts';
    const acc = bankAccounts.find((b) => b.id === accountFilter);
    return acc ? `${acc.bankName} (**** ${acc.accountNumber.slice(-4)})` : 'Selected Account';
  }, [accountFilter, bankAccounts]);

  const handleExportCSV = () => {
    const headers = [
      'S.No',
      'Date',
      'Time',
      'Voucher Number',
      'Customer / Paid To',
      'Chit Group',
      'Particulars',
      'Bank Account',
      'Payment Mode',
      'Reference / UTR / Cheque #',
      'Cheque Status',
      'Amount Received (In)',
      'Amount Paid (Out)',
      'Running Bank Balance',
      'Recorded By',
    ];

    const rows = filteredRows.map((r) => [
      r.sNo,
      formatDateToIndian(r.date),
      r.time,
      r.receiptNumber || r.voucherNumber || r.id,
      r.customerName,
      r.chitGroup,
      r.particulars,
      r.bankAccountName || 'SBI A/c',
      r.paymentMode,
      r.refNumber || '-',
      r.chequeStatus || 'CLEARED',
      r.type === 'RECEIPT' || r.type === 'CONTRA_DEPOSIT' ? r.moneyIn : 0,
      r.type === 'PAYMENT' || r.type === 'CONTRA_WITHDRAWAL' ? r.moneyOut : 0,
      r.runningBankBalance,
      r.recordedBy,
    ]);

    exportToCSV(`BankBook_${datePreset.toLowerCase()}_${getTodayISO()}`, headers, rows);
  };

  const handleRowClick = (row: Transaction) => {
    if (row.type === 'RECEIPT') {
      setSelectedReceiptDetail(row);
    } else if (row.type === 'PAYMENT') {
      setSelectedPaymentDetail(row);
    }
  };

  return (
    <div className="space-y-6">
      {/* Module Title & Top Action Buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-2 border-slate-300 p-5 sm:p-6 bg-white rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 font-sans">
              Bank Book & Accounts Ledger
            </h1>
            <span className="rounded-full border border-indigo-300 bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-900 shadow-xs">
              {activeAccountLabel}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 font-medium">
            Tracks UPI, bank transfers (NEFT/RTGS), cleared cheques, and cash deposits/withdrawals.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-slate-700">
              <span className="text-slate-400 font-sans">GSTIN:</span> {companySettings.gstin || 'N/A'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-slate-700">
              <span className="text-slate-400 font-sans">Company PAN:</span> {companySettings.companyPan || 'N/A'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Contra Transfer Button */}
          <button
            type="button"
            onClick={() => setIsContraModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-800 transition-all"
          >
            <ArrowRightLeft className="h-4 w-4" />
            <span>+ Cash / Bank Contra</span>
          </button>

          {/* Manage Accounts Button */}
          <button
            type="button"
            onClick={() => setIsManageAccountsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-all"
          >
            <Building2 className="h-4 w-4 text-slate-500" />
            <span>Manage Accounts ({bankAccounts.length})</span>
          </button>

          {/* Print Bank Book Button */}
          <button
            type="button"
            onClick={() => setIsPrintModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-all"
          >
            <Printer className="h-4 w-4 text-slate-500" />
            <span>Print Bank Book</span>
          </button>

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-all"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 1. Summary Cards (4 Distinguishable Colored Cards) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        {/* Card 1: Opening Bank Balance - Blue Theme */}
        <div className="rounded-2xl border-2 border-blue-400 bg-gradient-to-br from-blue-50 via-sky-50/50 to-white p-5 shadow-sm hover:shadow-md hover:border-blue-500 transition-all duration-300">
          <div className="flex items-center justify-between text-blue-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Opening Bank Balance
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xs">
              <Building2 className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-blue-900 font-mono tracking-tight">
            {formatIndianCurrency(periodOpeningBank)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-blue-100 text-blue-900 font-bold text-[10px] px-2.5 py-0.5 border border-blue-300">
              Carried Forward Funds
            </span>
          </div>
        </div>

        {/* Card 2: Total Bank Receipts - Emerald Theme */}
        <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-br from-emerald-50 via-teal-50/50 to-white p-5 shadow-sm hover:shadow-md hover:border-emerald-500 transition-all duration-300">
          <div className="flex items-center justify-between text-emerald-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Bank Receipts (In)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
              <ArrowDownLeft className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700 font-mono tracking-tight">
            + {formatIndianCurrency(totalBankReceipts)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-emerald-100 text-emerald-900 font-bold text-[10px] px-2.5 py-0.5 border border-emerald-300">
              UPI, NEFT & Cash Deposits
            </span>
          </div>
        </div>

        {/* Card 3: Total Bank Payments - Rose Theme */}
        <div className="rounded-2xl border-2 border-rose-400 bg-gradient-to-br from-rose-50 via-red-50/40 to-white p-5 shadow-sm hover:shadow-md hover:border-rose-500 transition-all duration-300">
          <div className="flex items-center justify-between text-rose-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Bank Payments (Out)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-xs">
              <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-rose-700 font-mono tracking-tight">
            - {formatIndianCurrency(totalBankPayments)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-rose-100 text-rose-900 font-bold text-[10px] px-2.5 py-0.5 border border-rose-300">
              NEFT, Cheques & Withdrawals
            </span>
          </div>
        </div>

        {/* Card 4: Closing Bank Balance - Indigo Theme */}
        <div className="rounded-2xl border-2 border-indigo-400 bg-gradient-to-br from-indigo-50 via-blue-50/50 to-white p-5 shadow-sm hover:shadow-md hover:border-indigo-500 transition-all duration-300">
          <div className="flex items-center justify-between text-indigo-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Closing Bank Balance
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-xs">
              <ShieldCheck className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-900 font-mono tracking-tight">
            {formatIndianCurrency(periodClosingBank)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-indigo-100 text-indigo-900 font-bold text-[10px] px-2.5 py-0.5 border border-indigo-300">
              Realized & Cleared Total
            </span>
          </div>
        </div>
      </div>

      {/* 2. Filters & Controls */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
        {/* Top Filter Row: Date Presets & Custom Range */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 mr-1">
              <Calendar className="h-3.5 w-3.5 text-indigo-700" />
              Period:
            </span>
            <div className="flex items-center rounded-full border border-slate-200 bg-slate-50 p-1 text-xs shadow-xs">
              <button
                type="button"
                onClick={() => { setDatePreset('TODAY'); setCurrentPage(1); }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  datePreset === 'TODAY'
                    ? 'bg-indigo-800 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Today ({getShortDateDDMM(getTodayISO())})
              </button>
              <button
                type="button"
                onClick={() => { setDatePreset('YESTERDAY'); setCurrentPage(1); }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  datePreset === 'YESTERDAY'
                    ? 'bg-indigo-800 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Yesterday ({getShortDateDDMM(getYesterdayISO())})
              </button>
              <button
                type="button"
                onClick={() => { setDatePreset('MONTH'); setCurrentPage(1); }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  datePreset === 'MONTH'
                    ? 'bg-indigo-800 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                This Month
              </button>
              <button
                type="button"
                onClick={() => { setDatePreset('CUSTOM'); setCurrentPage(1); }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  datePreset === 'CUSTOM'
                    ? 'bg-indigo-800 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Custom Range
              </button>
            </div>
          </div>

          {datePreset === 'CUSTOM' && (
            <div className="flex items-center gap-2 text-xs bg-slate-50 p-2 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[11px] text-slate-500 font-medium">From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => { setCustomStartDate(e.target.value); setCurrentPage(1); }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 font-mono shadow-xs"
              />
              <span className="text-[11px] text-slate-500 font-medium">To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => { setCustomEndDate(e.target.value); setCurrentPage(1); }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 font-mono shadow-xs"
              />
            </div>
          )}
        </div>

        {/* Bottom Filter Row: Search & Dropdowns */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Search bank transactions, UTR #, customer, particulars..."
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9.5 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 shadow-xs transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
              >
                &times;
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Bank Account Selector */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[11px] font-semibold text-slate-500">Account:</span>
              <select
                value={accountFilter}
                onChange={(e) => { setAccountFilter(e.target.value); setCurrentPage(1); }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 font-medium focus:border-indigo-600 focus:outline-none shadow-xs"
              >
                <option value="ALL">All Bank Accounts</option>
                {bankAccounts.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bankName} (**** {b.accountNumber.slice(-4)})
                  </option>
                ))}
              </select>
            </div>

            {/* Mode Selector */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[11px] font-semibold text-slate-500">Mode:</span>
              <select
                value={modeFilter}
                onChange={(e) => { setModeFilter(e.target.value as any); setCurrentPage(1); }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 font-medium focus:border-indigo-600 focus:outline-none shadow-xs"
              >
                <option value="ALL">All Modes</option>
                <option value="UPI">UPI / GPay</option>
                <option value="NEFT">Bank Transfer</option>
                <option value="Cheque">Cheques</option>
                <option value="Contra">Contra Transfers</option>
              </select>
            </div>

            {/* Type Selector */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[11px] font-semibold text-slate-500">Type:</span>
              <select
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value as any); setCurrentPage(1); }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 font-medium focus:border-indigo-600 focus:outline-none shadow-xs"
              >
                <option value="ALL">All Bank In/Out</option>
                <option value="IN">Money In (Credits)</option>
                <option value="OUT">Money Out (Debits)</option>
              </select>
            </div>

            {/* Reset */}
            {(searchQuery || accountFilter !== 'ALL' || modeFilter !== 'ALL' || typeFilter !== 'ALL' || datePreset !== 'TODAY') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setAccountFilter('ALL');
                  setModeFilter('ALL');
                  setTypeFilter('ALL');
                  setDatePreset('TODAY');
                  setCurrentPage(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 shadow-xs transition-colors"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}

            {/* Per page */}
            <select
              value={itemsPerPage}
              onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
              aria-label="Rows per page"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 font-medium shadow-xs"
            >
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
              <option value={50}>50 rows</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. Bank Book Table with Sticky Header */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-10 shadow-xs">
              <tr className="border-b-2 border-slate-300 bg-slate-200/90 text-[11px] font-bold uppercase tracking-wider text-slate-800">
                <th className="py-3 px-2.5 border-r border-slate-300 w-12 text-center bg-slate-200/90">S.No</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-24 bg-slate-200/90">Date</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-20 bg-slate-200/90">Time</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32 bg-slate-200/90">Receipt / Voucher #</th>
                <th className="py-3 px-3.5 border-r border-slate-300 bg-slate-200/90">Customer Name / Paid To</th>
                <th className="py-3 px-2.5 border-r border-slate-300 w-24 bg-slate-200/90">Chit Group</th>
                <th className="py-3 px-3.5 border-r border-slate-300 bg-slate-200/90">Particulars</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-36 bg-slate-200/90">Bank Account</th>
                <th className="py-3 px-2.5 border-r border-slate-300 w-24 text-center bg-slate-200/90">Mode</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32 bg-slate-200/90">Ref / UTR #</th>
                <th className="py-3 px-2.5 border-r border-slate-300 w-24 text-center bg-slate-200/90">Cheque Status</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32 text-right bg-slate-200/90">Amount Received (₹)</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32 text-right bg-slate-200/90">Amount Paid (₹)</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-36 text-right bg-slate-200/90">Bank Balance (₹)</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32 bg-slate-200/90">Recorded By</th>
                <th className="py-3 px-2 text-center w-16 bg-slate-200/90">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {/* Opening Balance Line */}
              <tr className="bg-indigo-50/70 text-slate-800 font-semibold border-b-2 border-indigo-200">
                <td className="py-2.5 px-2.5 border-r border-slate-200 text-center font-mono text-[11px]">-</td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-[11px]">-</td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-[11px]">09:00 AM</td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-[11px] text-slate-400">-</td>
                <td colSpan={5} className="py-2.5 px-3.5 border-r border-slate-200 italic font-bold text-indigo-950">
                  Opening Bank Balance (Brought Forward)
                </td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 text-slate-400 font-mono text-[10px]">-</td>
                <td className="py-2.5 px-2.5 border-r border-slate-200 text-center text-[10px] font-bold text-emerald-700">CLEARED</td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono text-slate-400">-</td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono text-slate-400">-</td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-black text-slate-900">
                  {formatIndianCurrency(periodOpeningBank)}
                </td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 text-slate-500 text-[11px] font-medium">Bank Ledger</td>
                <td className="py-2.5 px-2 text-center text-slate-400">-</td>
              </tr>

              {paginatedRows.length > 0 ? (
                paginatedRows.map((row) => {
                  const vchNo = row.receiptNumber || row.voucherNumber || row.id;
                  const isCredit = row.type === 'RECEIPT' || row.type === 'CONTRA_DEPOSIT';
                  const isDebit = row.type === 'PAYMENT' || row.type === 'CONTRA_WITHDRAWAL';
                  const isCleared = row.chequeStatus !== 'PENDING' && row.chequeStatus !== 'BOUNCED';

                  return (
                    <tr
                      key={row.id}
                      className="even:bg-slate-50/70 odd:bg-white hover:bg-indigo-50/60 transition-colors cursor-pointer"
                      onClick={() => handleRowClick(row)}
                    >
                      {/* S.No */}
                      <td className="py-2.5 px-2.5 border-r border-slate-200 text-center font-mono text-[11px] text-slate-500">
                        {row.sNo}
                      </td>

                      {/* Date */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-slate-700 text-[11px] whitespace-nowrap">
                        {formatDateToIndian(row.date)}
                      </td>

                      {/* Time */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                        {row.time}
                      </td>

                      {/* Voucher Number */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono font-bold text-[11px] whitespace-nowrap">
                        <span className={isCredit ? 'text-emerald-700' : 'text-rose-700'}>
                          {vchNo}
                        </span>
                      </td>

                      {/* Customer / Paid To */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200">
                        <div className="font-bold text-slate-900 leading-tight">
                          {row.customerName}
                        </div>
                      </td>

                      {/* Chit Group */}
                      <td className="py-2.5 px-2.5 border-r border-slate-200 whitespace-nowrap">
                        {row.chitGroup !== '-' ? (
                          <span className="inline-block rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-800">
                            {row.chitGroup}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono">-</span>
                        )}
                      </td>

                      {/* Particulars */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200">
                        <div className="text-slate-800 font-medium truncate max-w-xs">
                          {row.particulars}
                        </div>
                      </td>

                      {/* Bank Account */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-[11px] text-slate-800 whitespace-nowrap">
                        {row.bankAccountName || 'SBI - **** 4892'}
                      </td>

                      {/* Mode */}
                      <td className="py-2.5 px-2.5 border-r border-slate-200 text-center whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            row.type.startsWith('CONTRA')
                              ? 'bg-blue-100 text-blue-900 border border-blue-200 font-bold'
                              : row.paymentMode.includes('UPI')
                              ? 'bg-blue-50 text-blue-800 border border-blue-200/80'
                              : row.paymentMode.includes('NEFT')
                              ? 'bg-indigo-50 text-indigo-800 border border-indigo-200/80'
                              : 'bg-purple-50 text-purple-800 border border-purple-200/80'
                          }`}
                        >
                          {row.type.startsWith('CONTRA') ? 'Contra' : row.paymentMode}
                        </span>
                      </td>

                      {/* Ref / UTR # */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-[10px] text-slate-600 truncate max-w-[130px]">
                        {row.refNumber || '-'}
                      </td>

                      {/* Cheque Status (Interactive) */}
                      <td
                        className="py-2.5 px-2.5 border-r border-slate-200 text-center whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {row.paymentMode === 'Cheque' ? (
                          <button
                            type="button"
                            onClick={() => {
                              const nextStatus =
                                row.chequeStatus === 'PENDING'
                                    ? 'CLEARED'
                                    : row.chequeStatus === 'CLEARED'
                                    ? 'BOUNCED'
                                    : 'PENDING';
                              updateChequeStatus(row.id, nextStatus);
                            }}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold border transition-colors flex items-center justify-center gap-1 mx-auto ${
                              row.chequeStatus === 'CLEARED'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : row.chequeStatus === 'PENDING'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}
                            title="Click to toggle status: Pending ➔ Cleared ➔ Bounced"
                          >
                            {row.chequeStatus === 'CLEARED' && <CheckCircle2 className="h-2.5 w-2.5" />}
                            {row.chequeStatus === 'PENDING' && <Clock className="h-2.5 w-2.5" />}
                            {row.chequeStatus === 'BOUNCED' && <AlertCircle className="h-2.5 w-2.5" />}
                            <span>{row.chequeStatus || 'PENDING'}</span>
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-emerald-700">REALIZED</span>
                        )}
                      </td>

                      {/* Amount Received (Credit) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-bold whitespace-nowrap">
                        {isCredit ? (
                          <span className={isCleared ? 'text-emerald-700' : 'text-slate-400 line-through'}>
                            + {formatIndianCurrency(row.moneyIn)}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Amount Paid (Debit) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-bold whitespace-nowrap">
                        {isDebit ? (
                          <span className={isCleared ? 'text-rose-700' : 'text-slate-400 line-through'}>
                            - {formatIndianCurrency(row.moneyOut)}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Running Bank Balance */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-black text-slate-900 whitespace-nowrap">
                        {formatIndianCurrency(row.runningBankBalance)}
                      </td>

                      {/* Recorded By */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-slate-600 text-[11px] whitespace-nowrap">
                        {row.recordedBy}
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-2 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleRowClick(row)}
                            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                            title="View Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          {(row.type === 'RECEIPT' || row.type === 'PAYMENT') && (
                            <button
                              type="button"
                              onClick={() => setEditTargetTxn(row)}
                              className="rounded-full p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors cursor-pointer"
                              title="Edit entry"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {(activeRole === 'Admin' || row.date === getTodayISO()) && (
                            <button
                              type="button"
                              onClick={() => setDeleteTargetTxn(row)}
                              className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                              title={activeRole === 'Admin' ? 'Delete entry' : "Delete today's entry (notifies Admin)"}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={16} className="py-12 text-center text-slate-500">
                    <p className="text-sm font-semibold text-slate-700">
                      No bank transactions recorded for this period
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      UPI receipts, bank transfers, cheques, and contra deposits will populate here. Ordinary cash entries are excluded.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>

            {/* Totals Footer */}
            {filteredRows.length > 0 && (
              <tfoot className="border-t-2 border-slate-300 bg-slate-200/90 font-bold text-slate-900">
                <tr>
                  <td colSpan={11} className="py-3 px-3.5 text-right uppercase text-[11px] tracking-wider border-r border-slate-300">
                    Period Bank Totals & Closing Balance:
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono text-emerald-800 border-r border-slate-300 whitespace-nowrap">
                    + {formatIndianCurrency(totalBankReceipts)}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono text-rose-800 border-r border-slate-300 whitespace-nowrap">
                    - {formatIndianCurrency(totalBankPayments)}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono font-black text-indigo-950 border-r border-slate-300 whitespace-nowrap">
                    {formatIndianCurrency(periodClosingBank)}
                  </td>
                  <td colSpan={2} className="py-3 px-3.5 text-[11px] text-slate-600 font-semibold">
                    {filteredRows.length} transactions total
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-200/80 bg-slate-50/50 px-4 py-3 text-xs text-slate-600">
          <div>
            Showing{' '}
            <span className="font-bold text-slate-900">
              {totalEntries > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}
            </span>{' '}
            to{' '}
            <span className="font-bold text-slate-900">
              {Math.min(currentPage * itemsPerPage, totalEntries)}
            </span>{' '}
            of <span className="font-bold text-slate-900">{totalEntries}</span> bank transactions
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                currentPage <= 1
                  ? 'border-slate-200 bg-slate-100/60 text-slate-400 cursor-not-allowed'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-xs'
              }`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  currentPage === pageNum
                    ? 'bg-indigo-800 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-xs'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                currentPage >= totalPages
                  ? 'border-slate-200 bg-slate-100/60 text-slate-400 cursor-not-allowed'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-xs'
              }`}
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Contra Transfer Modal */}
      <ContraTransferModal
        isOpen={isContraModalOpen}
        onClose={() => setIsContraModalOpen(false)}
        onSuccess={() => {}}
      />

      {/* Manage Bank Accounts Modal */}
      <ManageBankAccountsModal
        isOpen={isManageAccountsOpen}
        onClose={() => setIsManageAccountsOpen(false)}
      />

      {/* Print Bank Book Modal */}
      <PrintBankBookModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        dateLabel={dateRange.label}
        accountLabel={activeAccountLabel}
        rows={inPeriodBankRows}
        openingBank={periodOpeningBank}
        totalReceipts={totalBankReceipts}
        totalPayments={totalBankPayments}
        closingBank={periodClosingBank}
      />

      {/* View Individual Receipt */}
      <PrintReceiptModal
        receipt={selectedReceiptDetail}
        onClose={() => setSelectedReceiptDetail(null)}
      />

      {/* View Individual Payment */}
      <PrintPaymentVoucherModal
        payment={selectedPaymentDetail}
        onClose={() => setSelectedPaymentDetail(null)}
      />

      <DeleteTransactionModal
        transaction={deleteTargetTxn}
        onClose={() => setDeleteTargetTxn(null)}
      />

      <EditTransactionModal
        transaction={editTargetTxn}
        onClose={() => setEditTargetTxn(null)}
      />
    </div>
  );
};
