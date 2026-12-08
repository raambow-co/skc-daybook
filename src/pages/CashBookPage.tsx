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
  Edit2,
  Check,
  Trash2,
} from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency, formatDateToIndian, getTodayISO, getYesterdayISO, getShortDateDDMM } from '@/utils/formatters';
import { exportToCSV } from '@/utils/csvExport';
import { PrintCashBookModal } from '@/components/cashbook/PrintCashBookModal';
import { PrintReceiptModal } from '@/components/receipts/PrintReceiptModal';
import { PrintPaymentVoucherModal } from '@/components/payments/PrintPaymentVoucherModal';
import { DeleteTransactionModal } from '@/components/common/DeleteTransactionModal';
import { EditTransactionModal } from '@/components/common/EditTransactionModal';

type DatePresetType = 'TODAY' | 'YESTERDAY' | 'MONTH' | 'CUSTOM';

interface CashRow extends Transaction {
  sNo: number;
  runningCashBalance: number;
}

export const CashBookPage: React.FC = () => {
  const { transactions, openingCashBalance, setOpeningCashBalance, dailyOpeningCashMap, effectiveBranch, activeRole } = useAccounting();

  // Filters State
  const [datePreset, setDatePreset] = useState<DatePresetType>('TODAY');
  const [customStartDate, setCustomStartDate] = useState(() => getTodayISO());
  const [customEndDate, setCustomEndDate] = useState(() => getTodayISO());
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  // Modals
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<Transaction | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<Transaction | null>(null);
  const [deleteTargetTxn, setDeleteTargetTxn] = useState<Transaction | null>(null);
  const [editTargetTxn, setEditTargetTxn] = useState<Transaction | null>(null);

  // Editable Opening Cash
  const [isEditingOpeningCash, setIsEditingOpeningCash] = useState(false);
  const [tempOpeningCash, setTempOpeningCash] = useState(String(openingCashBalance));

  // Helper to parse 12-hour time into minutes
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

  // Determine active date boundaries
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

  // 1. Filter ONLY CASH transactions across all history
  const allCashTransactions = useMemo(() => {
    return transactions
      .filter((t) => t.paymentMode === 'Cash')
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return parseTimeMinutes(a.time) - parseTimeMinutes(b.time);
      });
  }, [transactions]);

  // 2. Period Opening & Running Cash Calculation:
  // Keep Opening Cash Balance completely separate from prior debits/credits so
  // daily opening cash entered by the branch is never altered by prior debits.
  const { periodOpeningCash, inPeriodCashRows, totalCashReceived, totalCashPaid, periodClosingCash } =
    useMemo(() => {
      let openingForPeriod = openingCashBalance;
      if (datePreset !== 'TODAY') {
        const startEntry = dailyOpeningCashMap[dateRange.start];
        if (startEntry) {
          if (effectiveBranch === 'ALL') {
            openingForPeriod = (startEntry.Eluru ?? 0) + (startEntry.Chintalapudi ?? 0);
          } else if (startEntry[effectiveBranch] !== undefined) {
            openingForPeriod = startEntry[effectiveBranch];
          }
        }
      }

      // Filter transactions within the selected range
      const periodTxns = allCashTransactions.filter(
        (t) => t.date >= dateRange.start && t.date <= dateRange.end
      );

      let running = openingForPeriod;
      let cashIn = 0;
      let cashOut = 0;

      const rows: CashRow[] = periodTxns.map((t, idx) => {
        if (t.type === 'RECEIPT' || t.type === 'CONTRA_WITHDRAWAL') {
          running += t.moneyIn;
          cashIn += t.moneyIn;
        } else {
          running -= t.moneyOut;
          cashOut += t.moneyOut;
        }

        return {
          ...t,
          sNo: idx + 1,
          runningCashBalance: running,
        };
      });

      return {
        periodOpeningCash: openingForPeriod,
        inPeriodCashRows: rows,
        totalCashReceived: cashIn,
        totalCashPaid: cashOut,
        periodClosingCash: running,
      };
    }, [allCashTransactions, dateRange, datePreset, openingCashBalance, dailyOpeningCashMap, effectiveBranch]);

  // 3. Search Filter
  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return inPeriodCashRows;
    const q = searchQuery.toLowerCase().trim();

    return inPeriodCashRows.filter((r) => {
      const vch = (r.receiptNumber || r.voucherNumber || r.id).toLowerCase();
      const customer = r.customerName.toLowerCase();
      const particulars = r.particulars.toLowerCase();
      const group = r.chitGroup.toLowerCase();
      const ticket = (r.ticketNumber || '').toLowerCase();
      const staff = r.recordedBy.toLowerCase();

      return (
        vch.includes(q) ||
        customer.includes(q) ||
        particulars.includes(q) ||
        group.includes(q) ||
        ticket.includes(q) ||
        staff.includes(q)
      );
    });
  }, [inPeriodCashRows, searchQuery]);

  // Pagination
  const totalEntries = filteredRows.length;
  const totalPages = Math.ceil(totalEntries / itemsPerPage) || 1;
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRows.slice(start, start + itemsPerPage);
  }, [filteredRows, currentPage, itemsPerPage]);

  const handleExportCSV = () => {
    const headers = [
      'S.No',
      'Date',
      'Time',
      'Receipt / Voucher Number',
      'Customer Name / Paid To',
      'Chit Group',
      'Ticket Number',
      'Particulars',
      'Cash Received (In)',
      'Cash Paid (Out)',
      'Running Cash Balance',
      'Recorded By',
    ];

    const rows = filteredRows.map((r) => [
      r.sNo,
      formatDateToIndian(r.date),
      r.time,
      r.receiptNumber || r.voucherNumber || r.id,
      r.customerName,
      r.chitGroup,
      r.ticketNumber || '-',
      r.particulars,
      r.type === 'RECEIPT' ? r.moneyIn : 0,
      r.type === 'PAYMENT' ? r.moneyOut : 0,
      r.runningCashBalance,
      r.recordedBy,
    ]);

    exportToCSV(`CashBook_${datePreset.toLowerCase()}_${getTodayISO()}`, headers, rows);
  };

  const handleRowClick = (row: Transaction) => {
    if (row.type === 'RECEIPT') {
      setSelectedReceipt(row);
    } else {
      setSelectedPayment(row);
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
    <div className="space-y-6">
      {/* Module Title & Header Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-2 border-slate-300 p-5 sm:p-6 bg-white rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 font-sans">
              Cash Book (Vault & Counter Register)
            </h1>
            <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 shadow-xs">
              Cash Only Ledger
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 font-medium">
            Strict physical cash tracking in office vault & counter. Excludes bank, UPI, and cheques.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Print Cash Book Button */}
          <button
            type="button"
            onClick={() => setIsPrintModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 hover:text-slate-900 transition-all"
          >
            <Printer className="h-4 w-4 text-slate-500" />
            <span>Print Cash Book</span>
          </button>

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-700 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-amber-800 transition-all"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 1. Summary Cards (4 Distinguishable Colored Cards) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        {/* Card 1: Opening Cash Balance - Blue Theme */}
        <div className="rounded-2xl border-2 border-blue-400 bg-gradient-to-br from-blue-50 via-sky-50/50 to-white p-5 shadow-sm hover:shadow-md hover:border-blue-500 transition-all duration-300">
          <div className="flex items-center justify-between text-blue-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Opening Cash Balance
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setTempOpeningCash(String(openingCashBalance));
                  setIsEditingOpeningCash(!isEditingOpeningCash);
                }}
                className="text-blue-700 hover:text-blue-900 p-1 rounded-full hover:bg-blue-100 transition-colors"
                title="Adjust Base Opening Balance"
              >
                <Edit2 className="h-3 w-3" />
              </button>
              <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xs">
                <Wallet className="h-4 w-4 stroke-[2.5]" />
              </div>
            </div>
          </div>

          {isEditingOpeningCash ? (
            <div className="mt-2 flex items-center gap-1.5">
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
                className="rounded-xl bg-blue-700 p-1.5 text-white hover:bg-blue-800 transition-colors"
                title="Save Opening Cash"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="mt-2 text-2xl font-black text-blue-900 font-mono tracking-tight">
              {formatIndianCurrency(periodOpeningCash)}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between text-[10px]">
            <span className="inline-block rounded-full bg-blue-100 text-blue-900 font-bold px-2 py-0.5 border border-blue-300">
              Carried forward balance
            </span>
            {openingCashBalance !== 10000 ? (
              <button
                type="button"
                onClick={() => setOpeningCashBalance(10000)}
                className="text-blue-700 hover:underline font-bold"
                title="Set ₹10,000 for test scenario"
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

        {/* Card 2: Total Cash Received - Emerald Theme */}
        <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-br from-emerald-50 via-teal-50/50 to-white p-5 shadow-sm hover:shadow-md hover:border-emerald-500 transition-all duration-300">
          <div className="flex items-center justify-between text-emerald-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Cash Received (In)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
              <ArrowDownLeft className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700 font-mono tracking-tight">
            + {formatIndianCurrency(totalCashReceived)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-emerald-100 text-emerald-900 font-bold text-[10px] px-2.5 py-0.5 border border-emerald-300">
              Counter cash collections
            </span>
          </div>
        </div>

        {/* Card 3: Total Cash Paid - Rose Theme */}
        <div className="rounded-2xl border-2 border-rose-400 bg-gradient-to-br from-rose-50 via-red-50/40 to-white p-5 shadow-sm hover:shadow-md hover:border-rose-500 transition-all duration-300">
          <div className="flex items-center justify-between text-rose-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Cash Paid (Out)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-xs">
              <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-rose-700 font-mono tracking-tight">
            - {formatIndianCurrency(totalCashPaid)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-rose-100 text-rose-900 font-bold text-[10px] px-2.5 py-0.5 border border-rose-300">
              Counter cash disbursements
            </span>
          </div>
        </div>

        {/* Card 4: Closing Cash Balance - Amber Theme */}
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
            {formatIndianCurrency(periodClosingCash)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] px-2.5 py-0.5 border border-amber-300">
              Verified Vault & Counter Tally
            </span>
          </div>
        </div>
      </div>

      {/* 2. Filter Bar & Controls */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 mr-1">
              <Calendar className="h-3.5 w-3.5 text-amber-700" />
              Cash Period:
            </span>
            <div className="flex items-center rounded-full border border-slate-200 bg-slate-50 p-1 text-xs shadow-xs">
              <button
                type="button"
                onClick={() => { setDatePreset('TODAY'); setCurrentPage(1); }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  datePreset === 'TODAY'
                    ? 'bg-amber-800 text-white shadow-xs'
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
                    ? 'bg-amber-800 text-white shadow-xs'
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
                    ? 'bg-amber-800 text-white shadow-xs'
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
                    ? 'bg-amber-800 text-white shadow-xs'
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

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Search cash vouchers, customers, payee, particulars, staff..."
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9.5 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500/10 shadow-xs transition-all"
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

          <div className="flex items-center gap-2">
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 shadow-xs transition-colors"
              >
                <RotateCcw className="h-3 w-3" />
                Clear Search
              </button>
            )}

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

      {/* 3. Cash Book Table with Sticky Header */}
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
                <th className="py-3 px-2.5 border-r border-slate-300 w-16 text-center bg-slate-200/90">Ticket #</th>
                <th className="py-3 px-3.5 border-r border-slate-300 bg-slate-200/90">Particulars</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32 text-right bg-slate-200/90">Cash Received (₹)</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32 text-right bg-slate-200/90">Cash Paid (₹)</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-36 text-right bg-slate-200/90">Running Cash (₹)</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32 bg-slate-200/90">Recorded By</th>
                <th className="py-3 px-2 text-center w-16 bg-slate-200/90">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {/* Opening Cash Balance Line */}
              <tr className="bg-amber-50/70 text-slate-900 font-semibold border-b-2 border-amber-200">
                <td className="py-2.5 px-2.5 border-r border-slate-200 text-center font-mono text-[11px]">-</td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-[11px]">-</td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-[11px]">09:00 AM</td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-[11px] text-slate-400">-</td>
                <td colSpan={4} className="py-2.5 px-3.5 border-r border-slate-200 italic font-bold text-amber-950">
                  Opening Cash Balance (Brought Forward from Previous Date)
                </td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono text-slate-400">-</td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono text-slate-400">-</td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-black text-amber-950">
                  {formatIndianCurrency(periodOpeningCash)}
                </td>
                <td className="py-2.5 px-3.5 border-r border-slate-200 text-slate-500 text-[11px] font-medium">Vault Register</td>
                <td className="py-2.5 px-2 text-center text-slate-400">-</td>
              </tr>

              {paginatedRows.length > 0 ? (
                paginatedRows.map((row) => {
                  const vchNo = row.receiptNumber || row.voucherNumber || row.id;
                  const isCredit = row.type === 'RECEIPT';

                  return (
                    <tr
                      key={row.id}
                      className="even:bg-slate-50/70 odd:bg-white hover:bg-amber-50/60 transition-colors cursor-pointer"
                      onClick={() => handleRowClick(row)}
                    >
                      {/* S.No */}
                      <td className="py-2.5 px-2.5 border-r border-slate-200 text-center font-mono text-[11px] text-slate-600 font-medium">
                        {row.sNo}
                      </td>

                      {/* Date */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-slate-800 text-[11px] whitespace-nowrap font-medium">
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
                          <span className="inline-block rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-mono font-bold text-blue-900">
                            {row.chitGroup}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono">-</span>
                        )}
                      </td>

                      {/* Ticket # */}
                      <td className="py-2.5 px-2.5 border-r border-slate-200 text-center font-mono font-bold text-slate-800 text-[11px]">
                        {row.ticketNumber && row.ticketNumber !== '-' ? (
                          <span className="inline-block rounded-md border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10px]">
                            {row.ticketNumber}
                          </span>
                        ) : '-'}
                      </td>

                      {/* Particulars */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200">
                        <div className="text-slate-800 font-medium truncate max-w-xs">
                          {row.particulars}
                        </div>
                      </td>

                      {/* Cash Received (In) in Green */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-bold whitespace-nowrap">
                        {isCredit ? (
                          <span className="text-emerald-700">
                            + {formatIndianCurrency(row.moneyIn)}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Cash Paid (Out) in Red */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-bold whitespace-nowrap">
                        {!isCredit ? (
                          <span className="text-rose-700">
                            - {formatIndianCurrency(row.moneyOut)}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Running Cash Balance */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-black text-slate-900 whitespace-nowrap">
                        {formatIndianCurrency(row.runningCashBalance)}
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
                            title="View Voucher Details"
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
                  <td colSpan={13} className="py-12 text-center text-slate-500">
                    <p className="text-sm font-semibold text-slate-700">
                      No cash transactions recorded for this period
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Only cash receipts and cash payments appear in the Cash Book. UPI and Bank transactions are excluded.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>

            {/* Totals Footer */}
            {filteredRows.length > 0 && (
              <tfoot className="border-t-2 border-slate-300 bg-slate-200/90 font-bold text-slate-900">
                <tr>
                  <td colSpan={8} className="py-3 px-3.5 text-right uppercase text-[11px] tracking-wider border-r border-slate-300">
                    Period Cash Totals & Closing Vault Balance:
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono text-emerald-800 border-r border-slate-300 whitespace-nowrap">
                    + {formatIndianCurrency(totalCashReceived)}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono text-rose-800 border-r border-slate-300 whitespace-nowrap">
                    - {formatIndianCurrency(totalCashPaid)}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono font-black text-amber-950 border-r border-slate-300 whitespace-nowrap">
                    {formatIndianCurrency(periodClosingCash)}
                  </td>
                  <td colSpan={2} className="py-3 px-3.5 text-[11px] text-slate-600 font-semibold">
                    {filteredRows.length} cash entries total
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
            of <span className="font-bold text-slate-900">{totalEntries}</span> cash transactions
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
                    ? 'bg-amber-800 text-white shadow-xs'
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

      {/* Print Cash Book Modal */}
      <PrintCashBookModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        dateLabel={dateRange.label}
        rows={inPeriodCashRows}
        openingCash={periodOpeningCash}
        totalCashReceived={totalCashReceived}
        totalCashPaid={totalCashPaid}
        closingCash={periodClosingCash}
      />

      {/* View Individual Receipt Modal */}
      <PrintReceiptModal
        receipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />

      {/* View Individual Payment Modal */}
      <PrintPaymentVoucherModal
        payment={selectedPayment}
        onClose={() => setSelectedPayment(null)}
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
