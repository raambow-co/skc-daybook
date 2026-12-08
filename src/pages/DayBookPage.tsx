import React, { useState, useMemo } from 'react';
import {
  Search,
  Printer,
  Download,
  Eye,
  RotateCcw,
  Calendar,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  User,
  Edit2,
  Check,
  Camera,
  Trash2,
} from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency, formatDateToIndian, getTodayISO, getYesterdayISO, getShortDateDDMM } from '@/utils/formatters';
import { exportToCSV } from '@/utils/csvExport';
import { PrintDayBookModal } from '@/components/daybook/PrintDayBookModal';
import { PrintReceiptModal } from '@/components/receipts/PrintReceiptModal';
import { PrintPaymentVoucherModal } from '@/components/payments/PrintPaymentVoucherModal';
import { PhotoPreviewModal } from '@/components/common/PhotoPreviewModal';
import { DeleteTransactionModal } from '@/components/common/DeleteTransactionModal';
import { EditTransactionModal } from '@/components/common/EditTransactionModal';

type DatePresetType = 'TODAY' | 'YESTERDAY' | 'WEEK' | 'CUSTOM' | 'ALL';
type TxnTypeFilter = 'ALL' | 'RECEIPT' | 'PAYMENT';
type ModeFilterType = 'ALL' | 'Cash' | 'UPI' | 'Bank' | 'Cheque';

interface ChronologicalRow extends Transaction {
  sNo: number;
  runningCashBalance: number;
}

export const DayBookPage: React.FC = () => {
  const { transactions, openingCashBalance, setOpeningCashBalance, dailyOpeningCashMap, effectiveBranch, activeRole } = useAccounting();

  // Filters State
  const [datePreset, setDatePreset] = useState<DatePresetType>('TODAY');
  const [customStartDate, setCustomStartDate] = useState(() => getTodayISO());
  const [customEndDate, setCustomEndDate] = useState(() => getTodayISO());
  const [typeFilter, setTypeFilter] = useState<TxnTypeFilter>('ALL');
  const [modeFilter, setModeFilter] = useState<ModeFilterType>('ALL');
  const [employeeFilter, setEmployeeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  // Modal State
  const [isPrintDayBookOpen, setIsPrintDayBookOpen] = useState(false);
  const [previewPhotoTxn, setPreviewPhotoTxn] = useState<Transaction | null>(null);
  const [selectedReceiptDetail, setSelectedReceiptDetail] = useState<Transaction | null>(null);
  const [selectedPaymentDetail, setSelectedPaymentDetail] = useState<Transaction | null>(null);
  const [deleteTargetTxn, setDeleteTargetTxn] = useState<Transaction | null>(null);
  const [editTargetTxn, setEditTargetTxn] = useState<Transaction | null>(null);

  // Editable Opening Cash Balance Modal/Popover state
  const [isEditingOpeningCash, setIsEditingOpeningCash] = useState(false);
  const [tempOpeningCash, setTempOpeningCash] = useState(String(openingCashBalance));

  // 1. Filter transactions by date period first
  const dateScopedTransactions = useMemo(() => {
    const todayIso = getTodayISO();
    const yesterdayIso = getYesterdayISO();
    const weekDate = new Date();
    weekDate.setDate(weekDate.getDate() - 6);
    const weekCutoffIso = `${weekDate.getFullYear()}-${String(weekDate.getMonth() + 1).padStart(2, '0')}-${String(weekDate.getDate()).padStart(2, '0')}`;

    return transactions.filter((t) => {
      if (datePreset === 'TODAY') return t.date === todayIso;
      if (datePreset === 'YESTERDAY') return t.date === yesterdayIso;
      if (datePreset === 'WEEK') return t.date >= weekCutoffIso;
      if (datePreset === 'CUSTOM') {
        return t.date >= customStartDate && t.date <= customEndDate;
      }
      return true; // ALL
    });
  }, [transactions, datePreset, customStartDate, customEndDate]);

  // Helper to parse time strings into sortable minutes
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

  const effectiveDayOpeningCash = useMemo(() => {
    let targetDate: string | null = null;
    if (datePreset === 'YESTERDAY') targetDate = getYesterdayISO();
    else if (datePreset === 'CUSTOM') targetDate = customStartDate;

    if (targetDate) {
      const entry = dailyOpeningCashMap[targetDate];
      if (entry) {
        if (effectiveBranch === 'ALL') {
          return (entry.Eluru ?? 0) + (entry.Chintalapudi ?? 0);
        }
        if (entry[effectiveBranch] !== undefined) {
          return entry[effectiveBranch];
        }
      }
    }
    return openingCashBalance;
  }, [datePreset, customStartDate, dailyOpeningCashMap, effectiveBranch, openingCashBalance]);

  // 2. Sort chronologically and compute accurate Running Cash Balance
  const chronologicalDayRows = useMemo(() => {
    // Sort ascending by date, then time
    const sorted = [...dateScopedTransactions].sort((a, b) => {
      if (a.date !== b.date) {
        return a.date.localeCompare(b.date);
      }
      return parseTimeMinutes(a.time) - parseTimeMinutes(b.time);
    });

    let currentCash = effectiveDayOpeningCash;
    const computedRows: ChronologicalRow[] = [];

    sorted.forEach((txn, index) => {
      // Only cash transactions affect running cash balance
      if (txn.paymentMode === 'Cash') {
        if (txn.type === 'RECEIPT') {
          currentCash += txn.moneyIn;
        } else if (txn.type === 'PAYMENT') {
          currentCash -= txn.moneyOut;
        } else if (txn.type === 'CONTRA_DEPOSIT') {
          currentCash -= txn.moneyOut; // Leaves vault, enters bank
        } else if (txn.type === 'CONTRA_WITHDRAWAL') {
          currentCash += txn.moneyIn; // Leaves bank, enters vault
        }
      }

      computedRows.push({
        ...txn,
        sNo: index + 1,
        runningCashBalance: currentCash,
      });
    });

    return computedRows;
  }, [dateScopedTransactions, effectiveDayOpeningCash]);

  // 3. Summary metrics for the entire scoped period
  const dayBookSummary = useMemo(() => {
    let totalReceipts = 0;
    let totalPayments = 0;
    let totalCashIn = 0;
    let totalCashOut = 0;

    chronologicalDayRows.forEach((row) => {
      if (row.type === 'RECEIPT') {
        totalReceipts += row.moneyIn;
        if (row.paymentMode === 'Cash') totalCashIn += row.moneyIn;
      } else if (row.type === 'PAYMENT') {
        totalPayments += row.moneyOut;
        if (row.paymentMode === 'Cash') totalCashOut += row.moneyOut;
      } else if (row.type === 'CONTRA_DEPOSIT') {
        // Internal transfer: leaves cash vault to bank
        if (row.paymentMode === 'Cash') totalCashOut += row.moneyOut;
      } else if (row.type === 'CONTRA_WITHDRAWAL') {
        // Internal transfer: leaves bank to cash vault
        if (row.paymentMode === 'Cash') totalCashIn += row.moneyIn;
      }
    });

    const openingCash = effectiveDayOpeningCash;
    const closingCash = openingCash + totalCashIn - totalCashOut;

    return {
      openingCash,
      totalReceipts,
      totalPayments,
      closingCash,
      totalCount: chronologicalDayRows.length,
    };
  }, [chronologicalDayRows, effectiveDayOpeningCash]);

  // 4. Apply Secondary Filters (Search, Type, Mode, Employee)
  const filteredRows = useMemo(() => {
    return chronologicalDayRows.filter((row) => {
      if (typeFilter !== 'ALL' && row.type !== typeFilter) return false;

      if (modeFilter === 'Cash' && row.paymentMode !== 'Cash') return false;
      if (modeFilter === 'UPI' && !row.paymentMode.includes('UPI')) return false;
      if (modeFilter === 'Bank' && !row.paymentMode.includes('NEFT')) return false;
      if (modeFilter === 'Cheque' && row.paymentMode !== 'Cheque') return false;

      if (employeeFilter !== 'ALL' && !row.recordedBy.includes(employeeFilter)) return false;

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const vchNo = (row.receiptNumber || row.voucherNumber || row.id).toLowerCase();
        const name = row.customerName.toLowerCase();
        const particulars = row.particulars.toLowerCase();
        const group = row.chitGroup.toLowerCase();
        const ticket = (row.ticketNumber || '').toLowerCase();
        const staff = row.recordedBy.toLowerCase();

        return (
          vchNo.includes(q) ||
          name.includes(q) ||
          particulars.includes(q) ||
          group.includes(q) ||
          ticket.includes(q) ||
          staff.includes(q)
        );
      }

      return true;
    });
  }, [chronologicalDayRows, typeFilter, modeFilter, employeeFilter, searchQuery]);

  // Pagination
  const totalEntries = filteredRows.length;
  const totalPages = Math.ceil(totalEntries / itemsPerPage) || 1;
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRows.slice(start, start + itemsPerPage);
  }, [filteredRows, currentPage, itemsPerPage]);

  const activeDateLabel = useMemo(() => {
    if (datePreset === 'TODAY') return `Today (${formatDateToIndian(getTodayISO())})`;
    if (datePreset === 'YESTERDAY') return `Yesterday (${formatDateToIndian(getYesterdayISO())})`;
    if (datePreset === 'WEEK') return 'Past 7 Days';
    if (datePreset === 'CUSTOM') return `${formatDateToIndian(customStartDate)} to ${formatDateToIndian(customEndDate)}`;
    return 'All Dates Recorded';
  }, [datePreset, customStartDate, customEndDate]);

  // Export CSV Handler
  const handleExportCSV = () => {
    const headers = [
      'S.No',
      'Date',
      'Time',
      'Voucher Number',
      'Transaction Type',
      'Customer / Paid To',
      'Chit Group',
      'Ticket Number',
      'Particulars',
      'Payment Mode',
      'Money In (Credit)',
      'Money Out (Debit)',
      'Running Cash Balance',
      'Recorded By',
    ];

    const rows = filteredRows.map((r) => [
      r.sNo,
      formatDateToIndian(r.date),
      r.time,
      r.receiptNumber || r.voucherNumber || r.id,
      r.type,
      r.customerName,
      r.chitGroup,
      r.ticketNumber || '-',
      r.particulars,
      r.paymentMode,
      r.type === 'RECEIPT' ? r.moneyIn : 0,
      r.type === 'PAYMENT' ? r.moneyOut : 0,
      r.runningCashBalance,
      r.recordedBy,
    ]);

    exportToCSV(`DayBook_${datePreset.toLowerCase()}_${getTodayISO()}`, headers, rows);
  };

  const handleRowClick = (row: Transaction) => {
    if (row.type === 'RECEIPT') {
      setSelectedReceiptDetail(row);
    } else {
      setSelectedPaymentDetail(row);
    }
  };

  const handleSaveOpeningCash = () => {
    const parsed = parseFloat(tempOpeningCash);
    if (!isNaN(parsed) && parsed >= 0) {
      setOpeningCashBalance(parsed);
      setIsEditingOpeningCash(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Module Title & Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border-2 border-slate-300 bg-white p-5 sm:p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 font-sans">
              Day Book (General Journal)
            </h1>
            <span className="rounded-full border border-blue-300 bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-900">
              {activeDateLabel}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 font-medium">
            Chronological master ledger of all cash & bank transactions with real-time running cash in hand.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Print Day Book Button */}
          <button
            type="button"
            onClick={() => setIsPrintDayBookOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <Printer className="h-4 w-4 text-slate-500" />
            <span>Print Day Book</span>
          </button>

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 1. Summary Cards (4 Distinguishable Colored Cards) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        {/* Card 1: Opening Cash Balance - Blue Theme */}
        <div className="rounded-2xl border-2 border-blue-400 bg-gradient-to-br from-blue-50 via-sky-50/50 to-white p-5 shadow-sm hover:shadow-md hover:border-blue-500 transition-all duration-300">
          <div className="flex items-center justify-between text-blue-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Opening Cash Balance
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setTempOpeningCash(String(openingCashBalance));
                  setIsEditingOpeningCash(!isEditingOpeningCash);
                }}
                className="text-blue-700 hover:text-blue-900 p-1 rounded-full hover:bg-blue-100"
                title="Adjust Opening Balance"
              >
                <Edit2 className="h-3 w-3" />
              </button>
              <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xs">
                <Wallet className="h-4 w-4 stroke-[2.5]" />
              </div>
            </div>
          </div>

          {isEditingOpeningCash ? (
            <div className="mt-2 flex items-center gap-1">
              <input
                type="number"
                value={tempOpeningCash}
                onChange={(e) => setTempOpeningCash(e.target.value)}
                className="w-full rounded-xl border border-blue-500 bg-white px-2.5 py-1 text-xs font-mono font-bold"
                placeholder="10000"
              />
              <button
                type="button"
                onClick={handleSaveOpeningCash}
                className="rounded-xl bg-blue-700 p-1.5 text-white hover:bg-blue-800"
                title="Save Opening Cash"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="mt-2 text-2xl font-black text-blue-900 font-mono tracking-tight">
              {formatIndianCurrency(dayBookSummary.openingCash)}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between text-[10px]">
            <span className="inline-block rounded-full bg-blue-100 text-blue-900 font-bold px-2 py-0.5 border border-blue-300">
              Vault cash brought forward
            </span>
            {openingCashBalance !== 10000 ? (
              <button
                type="button"
                onClick={() => setOpeningCashBalance(10000)}
                className="text-blue-700 hover:underline font-bold"
                title="Set ₹10,000 for test checklist"
              >
                Set ₹10k
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOpeningCashBalance(375000)}
                className="text-slate-500 hover:underline"
                title="Reset to default company balance"
              >
                Reset Default
              </button>
            )}
          </div>
        </div>

        {/* Card 2: Total Receipts - Emerald Theme */}
        <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-br from-emerald-50 via-teal-50/50 to-white p-5 shadow-sm hover:shadow-md hover:border-emerald-500 transition-all duration-300">
          <div className="flex items-center justify-between text-emerald-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Receipts (Credit)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
              <ArrowDownLeft className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700 font-mono tracking-tight">
            + {formatIndianCurrency(dayBookSummary.totalReceipts)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-emerald-100 text-emerald-900 font-bold text-[10px] px-2.5 py-0.5 border border-emerald-300">
              Collections from subscribers
            </span>
          </div>
        </div>

        {/* Card 3: Total Payments - Rose Theme */}
        <div className="rounded-2xl border-2 border-rose-400 bg-gradient-to-br from-rose-50 via-red-50/40 to-white p-5 shadow-sm hover:shadow-md hover:border-rose-500 transition-all duration-300">
          <div className="flex items-center justify-between text-rose-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Payments (Debit)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-xs">
              <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-rose-700 font-mono tracking-tight">
            - {formatIndianCurrency(dayBookSummary.totalPayments)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-rose-100 text-rose-900 font-bold text-[10px] px-2.5 py-0.5 border border-rose-300">
              Payouts & Office Expenses
            </span>
          </div>
        </div>

        {/* Card 4: Closing Cash Balance - Warm Amber Theme */}
        <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-orange-50/40 to-white p-5 shadow-sm hover:shadow-md hover:border-amber-500 transition-all duration-300">
          <div className="flex items-center justify-between text-amber-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Closing Cash in Hand
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-xs">
              <ShieldCheck className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-amber-900 font-mono tracking-tight">
            {formatIndianCurrency(dayBookSummary.closingCash)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] px-2.5 py-0.5 border border-amber-300">
              Physical Vault & Counter Tally
            </span>
          </div>
        </div>
      </div>

      {/* 2. Filter Bar & Controls */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 sm:p-5 shadow-xs space-y-3">
        {/* Top Filter Row: Date Presets & Custom Range */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1 mr-1">
              <Calendar className="h-3.5 w-3.5 text-blue-600" />
              Period:
            </span>
            <button
              type="button"
              onClick={() => { setDatePreset('TODAY'); setCurrentPage(1); }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                datePreset === 'TODAY'
                  ? 'bg-blue-600 text-white shadow-2xs font-bold'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Today ({getShortDateDDMM(getTodayISO())})
            </button>
            <button
              type="button"
              onClick={() => { setDatePreset('YESTERDAY'); setCurrentPage(1); }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                datePreset === 'YESTERDAY'
                  ? 'bg-blue-600 text-white shadow-2xs font-bold'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Yesterday ({getShortDateDDMM(getYesterdayISO())})
            </button>
            <button
              type="button"
              onClick={() => { setDatePreset('WEEK'); setCurrentPage(1); }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                datePreset === 'WEEK'
                  ? 'bg-blue-600 text-white shadow-2xs font-bold'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => { setDatePreset('ALL'); setCurrentPage(1); }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                datePreset === 'ALL'
                  ? 'bg-blue-600 text-white shadow-2xs font-bold'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              All Records
            </button>
            <button
              type="button"
              onClick={() => { setDatePreset('CUSTOM'); setCurrentPage(1); }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                datePreset === 'CUSTOM'
                  ? 'bg-blue-600 text-white shadow-2xs font-bold'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Custom Dates
            </button>
          </div>

          {/* Custom Date Pickers */}
          {datePreset === 'CUSTOM' && (
            <div className="flex items-center gap-2 text-xs bg-slate-50/80 p-2 rounded-2xl border border-slate-200">
              <span className="text-[11px] text-slate-500 font-medium">From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => { setCustomStartDate(e.target.value); setCurrentPage(1); }}
                className="rounded-xl border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-800 font-mono shadow-2xs"
              />
              <span className="text-[11px] text-slate-500 font-medium">To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => { setCustomEndDate(e.target.value); setCurrentPage(1); }}
                className="rounded-xl border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-800 font-mono shadow-2xs"
              />
            </div>
          )}
        </div>

        {/* Bottom Filter Row: Search & Dropdowns */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Search by customer/payee, chit group, voucher #, particulars..."
              className="w-full rounded-full border border-slate-200 bg-white py-1.5 pl-9 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-2xs"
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
            {/* Transaction Type Filter */}
            <div className="flex items-center gap-1 text-xs">
              <span className="text-[11px] font-semibold text-slate-500">Type:</span>
              <select
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value as any); setCurrentPage(1); }}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 font-medium focus:border-blue-500 focus:outline-none shadow-2xs"
              >
                <option value="ALL">All Transactions</option>
                <option value="RECEIPT">Receipts Only (Credit)</option>
                <option value="PAYMENT">Payments Only (Debit)</option>
              </select>
            </div>

            {/* Payment Mode Filter */}
            <div className="flex items-center gap-1 text-xs">
              <span className="text-[11px] font-semibold text-slate-500">Mode:</span>
              <select
                value={modeFilter}
                onChange={(e) => { setModeFilter(e.target.value as any); setCurrentPage(1); }}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 font-medium focus:border-blue-500 focus:outline-none shadow-2xs"
              >
                <option value="ALL">All Modes</option>
                <option value="Cash">Cash Only</option>
                <option value="UPI">UPI Only</option>
                <option value="Bank">Bank (NEFT/RTGS)</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>

            {/* Employee Filter */}
            <div className="flex items-center gap-1 text-xs">
              <User className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={employeeFilter}
                onChange={(e) => { setEmployeeFilter(e.target.value); setCurrentPage(1); }}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 font-medium focus:border-blue-500 focus:outline-none shadow-2xs"
              >
                <option value="ALL">All Staff</option>
                <option value="Murthy">S. Murthy (Cashier)</option>
                <option value="Suresh">P. Suresh (Agent)</option>
                <option value="Narayana">R. Narayana (Admin)</option>
              </select>
            </div>

            {/* Reset Button */}
            {(searchQuery || typeFilter !== 'ALL' || modeFilter !== 'ALL' || employeeFilter !== 'ALL' || datePreset !== 'TODAY') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTypeFilter('ALL');
                  setModeFilter('ALL');
                  setEmployeeFilter('ALL');
                  setDatePreset('TODAY');
                  setCurrentPage(1);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 shadow-2xs transition-colors"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}

            {/* Per Page */}
            <select
              value={itemsPerPage}
              onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
              aria-label="Rows per page"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 shadow-2xs"
            >
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
              <option value={50}>50 rows</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. Day Book Table with Sticky Header */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-10 shadow-xs">
              <tr className="border-b-2 border-slate-300 bg-slate-200/95 text-[11px] font-bold uppercase tracking-wider text-slate-800">
                <th className="py-3 px-3 border-r border-slate-300 w-12 text-center bg-slate-200/95">S.No</th>
                <th className="py-3 px-3 border-r border-slate-300 w-24 bg-slate-200/95">Date</th>
                <th className="py-3 px-3 border-r border-slate-300 w-20 bg-slate-200/95">Time</th>
                <th className="py-3 px-3 border-r border-slate-300 w-32 bg-slate-200/95">Voucher #</th>
                <th className="py-3 px-3 border-r border-slate-300 w-24 text-center bg-slate-200/95">Type</th>
                <th className="py-3 px-3 border-r border-slate-300 bg-slate-200/95">Customer / Paid To</th>
                <th className="py-3 px-3 border-r border-slate-300 w-24 bg-slate-200/95">Chit Group</th>
                <th className="py-3 px-3 border-r border-slate-300 w-16 text-center bg-slate-200/95">Ticket</th>
                <th className="py-3 px-3 border-r border-slate-300 bg-slate-200/95">Particulars</th>
                <th className="py-3 px-3 border-r border-slate-300 w-24 text-center bg-slate-200/95">Mode</th>
                <th className="py-3 px-3 border-r border-slate-300 w-32 text-right bg-slate-200/95">Received (₹)</th>
                <th className="py-3 px-3 border-r border-slate-300 w-32 text-right bg-slate-200/95">Paid (₹)</th>
                <th className="py-3 px-3 border-r border-slate-300 w-36 text-right bg-slate-200/95">Cash Balance (₹)</th>
                <th className="py-3 px-3 border-r border-slate-300 w-32 bg-slate-200/95">Recorded By</th>
                <th className="py-3 px-2 text-center w-16 bg-slate-200/95">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {/* Opening Balance Line */}
              <tr className="bg-blue-50/60 text-blue-950 font-semibold border-b-2 border-blue-200">
                <td className="py-2.5 px-3 border-r border-slate-200 text-center font-mono text-[11px]">-</td>
                <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-[11px]">-</td>
                <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-[11px]">09:00 AM</td>
                <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-[11px] text-slate-400">-</td>
                <td className="py-2.5 px-3 border-r border-slate-200 text-center">
                  <span className="rounded-full bg-blue-100 border border-blue-300 px-2.5 py-0.5 text-[9px] font-bold text-blue-900">OPENING</span>
                </td>
                <td colSpan={5} className="py-2.5 px-3 border-r border-slate-200 italic font-bold text-blue-900">
                  Opening Physical Cash in Hand (Vault Balance)
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono text-slate-400">-</td>
                <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono text-slate-400">-</td>
                <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-black text-blue-900">
                  {formatIndianCurrency(dayBookSummary.openingCash)}
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200 text-slate-600 text-[11px]">System</td>
                <td className="py-2.5 px-2 text-center text-slate-400">-</td>
              </tr>

              {paginatedRows.length > 0 ? (
                paginatedRows.map((row) => {
                  const vchNo = row.receiptNumber || row.voucherNumber || row.id;
                  const isCredit = row.type === 'RECEIPT';

                  return (
                    <tr
                      key={row.id}
                      className="even:bg-slate-50/70 odd:bg-white hover:bg-blue-50/70 transition-colors cursor-pointer"
                      onClick={() => handleRowClick(row)}
                    >
                      {/* S.No */}
                      <td className="py-2.5 px-3 border-r border-slate-200 text-center font-mono text-[11px] text-slate-600">
                        {row.sNo}
                      </td>

                      {/* Date */}
                      <td className="py-2.5 px-3 border-r border-slate-200 font-mono font-medium text-slate-800 text-[11px] whitespace-nowrap">
                        {formatDateToIndian(row.date)}
                      </td>

                      {/* Time */}
                      <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                        {row.time}
                      </td>

                      {/* Voucher Number */}
                      <td className="py-2.5 px-3 border-r border-slate-200 font-mono font-bold text-[11px] whitespace-nowrap">
                        <span className={isCredit ? 'text-emerald-700' : 'text-rose-700'}>
                          {vchNo}
                        </span>
                      </td>

                      {/* Type Badge */}
                      <td className="py-2.5 px-3 border-r border-slate-200 text-center whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            isCredit
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              : 'bg-rose-100 text-rose-900 border border-rose-300'
                          }`}
                        >
                          {isCredit ? 'Receipt' : 'Payment'}
                        </span>
                      </td>

                      {/* Customer / Paid To */}
                      <td className="py-2.5 px-3 border-r border-slate-200">
                        <div className="font-bold text-slate-900 leading-tight">
                          {row.customerName}
                        </div>
                      </td>

                      {/* Chit Group */}
                      <td className="py-2.5 px-3 border-r border-slate-200 whitespace-nowrap">
                        {row.chitGroup !== '-' ? (
                          <span className="inline-block rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-mono font-bold text-blue-900">
                            {row.chitGroup}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono">-</span>
                        )}
                      </td>

                      {/* Ticket # */}
                      <td className="py-2.5 px-3 border-r border-slate-200 text-center font-mono font-bold text-slate-800 text-[11px]">
                        {row.ticketNumber && row.ticketNumber !== '-' ? (
                          <span className="inline-block rounded-md border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10px]">
                            {row.ticketNumber}
                          </span>
                        ) : '-'}
                      </td>

                      {/* Particulars */}
                      <td className="py-2.5 px-3 border-r border-slate-200">
                        <div className="text-slate-800 font-medium truncate max-w-xs">
                          {row.particulars}
                        </div>
                      </td>

                      {/* Mode */}
                      <td className="py-2.5 px-3 border-r border-slate-200 text-center whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            row.paymentMode === 'Cash'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : row.paymentMode.includes('UPI')
                              ? 'bg-sky-100 text-sky-900 border border-sky-300'
                              : row.paymentMode.includes('NEFT')
                              ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                              : 'bg-purple-100 text-purple-900 border border-purple-300'
                          }`}
                        >
                          {row.paymentMode}
                        </span>
                      </td>

                      {/* Money In (Credit) in Green */}
                      <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold whitespace-nowrap">
                        {isCredit ? (
                          <span className="text-emerald-700">
                            + {formatIndianCurrency(row.moneyIn)}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Money Out (Debit) in Red */}
                      <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold whitespace-nowrap">
                        {!isCredit ? (
                          <span className="text-rose-700">
                            - {formatIndianCurrency(row.moneyOut)}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Running Cash Balance */}
                      <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-black text-slate-900 whitespace-nowrap">
                        {formatIndianCurrency(row.runningCashBalance)}
                      </td>

                      {/* Recorded By */}
                      <td className="py-2.5 px-3 border-r border-slate-200 text-slate-700 text-[11px] whitespace-nowrap">
                        {row.recordedBy}
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-2 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          {row.proofPhoto && (
                            <button
                              type="button"
                              onClick={() => setPreviewPhotoTxn(row)}
                              className="rounded-full p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                              title="View Uploaded Proof Photo"
                            >
                              <Camera className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRowClick(row)}
                            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                            title="View / Print Voucher Slip"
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
                  <td colSpan={15} className="py-12 text-center text-slate-500">
                    <p className="text-sm font-semibold text-slate-700">
                      No transactions found for this period and filter selection
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Transactions recorded in Receipts or Payments will automatically populate here in chronological order.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>

            {/* Totals Footer */}
            {filteredRows.length > 0 && (
              <tfoot className="border-t-2 border-slate-300 bg-slate-200/90 font-bold text-slate-900">
                <tr>
                  <td colSpan={10} className="py-3 px-3 text-right uppercase text-[11px] tracking-wider border-r border-slate-300">
                    Period Totals & Final Cash Balance:
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-800 border-r border-slate-300 whitespace-nowrap">
                    + {formatIndianCurrency(dayBookSummary.totalReceipts)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-rose-800 border-r border-slate-300 whitespace-nowrap">
                    - {formatIndianCurrency(dayBookSummary.totalPayments)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-black text-blue-950 border-r border-slate-100 whitespace-nowrap">
                    {formatIndianCurrency(dayBookSummary.closingCash)}
                  </td>
                  <td colSpan={2} className="py-3 px-3 text-[11px] text-slate-500 font-normal">
                    {filteredRows.length} transactions total
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3 text-xs text-slate-600">
          <div>
            Showing{' '}
            <span className="font-bold text-slate-900">
              {totalEntries > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}
            </span>{' '}
            to{' '}
            <span className="font-bold text-slate-900">
              {Math.min(currentPage * itemsPerPage, totalEntries)}
            </span>{' '}
            of <span className="font-bold text-slate-900">{totalEntries}</span> transactions
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                currentPage <= 1
                  ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs'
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
                    ? 'bg-blue-600 text-white shadow-2xs font-bold'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs'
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
                  ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs'
              }`}
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Print Day Book Statement Modal */}
      <PrintDayBookModal
        isOpen={isPrintDayBookOpen}
        onClose={() => setIsPrintDayBookOpen(false)}
        dateLabel={activeDateLabel}
        rows={chronologicalDayRows}
        openingCash={dayBookSummary.openingCash}
        totalReceipts={dayBookSummary.totalReceipts}
        totalPayments={dayBookSummary.totalPayments}
        closingCash={dayBookSummary.closingCash}
      />

      {/* View Individual Receipt Modal */}
      <PrintReceiptModal
        receipt={selectedReceiptDetail}
        onClose={() => setSelectedReceiptDetail(null)}
      />

      {/* View Individual Payment Modal */}
      <PrintPaymentVoucherModal
        payment={selectedPaymentDetail}
        onClose={() => setSelectedPaymentDetail(null)}
      />

      {/* Proof Photo Viewer */}
      <PhotoPreviewModal
        photoUrl={previewPhotoTxn?.proofPhoto || null}
        title={`${previewPhotoTxn?.customerName || 'Transaction'} — Proof Photo`}
        subtitle={previewPhotoTxn?.receiptNumber || previewPhotoTxn?.voucherNumber || previewPhotoTxn?.id}
        onClose={() => setPreviewPhotoTxn(null)}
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
