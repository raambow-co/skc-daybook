import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Search,
  Plus,
  Minus,
  BookOpen,
  Filter,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
  Camera,
  Trash2,
  ShieldAlert,
  CheckCheck,
  Edit2,
} from 'lucide-react';
import { useAccounting, BranchFilter } from '@/context/AccountingContext';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency, formatDateToIndian, getTodayISO, getYesterdayISO, getShortDateDDMM } from '@/utils/formatters';
import { NewReceiptModal } from '@/components/receipts/NewReceiptModal';
import { PrintReceiptModal } from '@/components/receipts/PrintReceiptModal';
import { NewPaymentModal } from '@/components/payments/NewPaymentModal';
import { PrintPaymentVoucherModal } from '@/components/payments/PrintPaymentVoucherModal';
import { PhotoPreviewModal } from '@/components/common/PhotoPreviewModal';
import { DeleteTransactionModal } from '@/components/common/DeleteTransactionModal';
import { EditTransactionModal } from '@/components/common/EditTransactionModal';

type DateFilterType = 'TODAY' | 'YESTERDAY' | 'WEEK' | 'ALL';
type TxnTypeFilter = 'ALL' | 'IN' | 'OUT' | 'CASH' | 'BANK';

export const DashboardPage: React.FC = () => {
  const {
    transactions,
    openingCashBalance,
    dailyOpeningCashMap,
    bankAccounts,
    activeRole,
    selectedBranch,
    setSelectedBranch,
    effectiveBranch,
    deletionAlerts,
    unreadDeletionAlertsCount,
    markAlertRead,
    markAllAlertsRead,
    openDailyOpeningCashPrompt,
  } = useAccounting();

  // 1. Header: Date filter state
  const [dateFilter, setDateFilter] = useState<DateFilterType>('TODAY');
  
  // 4 & 5. Filters, Search and Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TxnTypeFilter>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Modal states for direct pop-up entry from Dashboard
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [printReceiptTxn, setPrintReceiptTxn] = useState<Transaction | null>(null);
  const [printPaymentTxn, setPrintPaymentTxn] = useState<Transaction | null>(null);
  const [previewPhotoTxn, setPreviewPhotoTxn] = useState<Transaction | null>(null);
  const [deleteTargetTxn, setDeleteTargetTxn] = useState<Transaction | null>(null);
  const [editTargetTxn, setEditTargetTxn] = useState<Transaction | null>(null);

  // Filter transactions by selected date range
  const todayISO = getTodayISO();
  const yesterdayISO = getYesterdayISO();

  const dateFilteredTransactions = useMemo(() => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekCutoff = `${weekAgo.getFullYear()}-${String(weekAgo.getMonth() + 1).padStart(2, '0')}-${String(weekAgo.getDate()).padStart(2, '0')}`;

    return transactions.filter((txn) => {
      if (dateFilter === 'TODAY') {
        return txn.date === todayISO;
      }
      if (dateFilter === 'YESTERDAY') {
        return txn.date === yesterdayISO;
      }
      if (dateFilter === 'WEEK') {
        return txn.date >= weekCutoff;
      }
      return true; // ALL
    });
  }, [transactions, dateFilter, todayISO, yesterdayISO]);

  // 2. Financial Summary Cards Calculations (Consistent Financial Math)
  const financialSummary = useMemo(() => {
    let openingCash = openingCashBalance;
    if (dateFilter === 'YESTERDAY') {
      const yEntry = dailyOpeningCashMap[yesterdayISO];
      if (yEntry) {
        if (effectiveBranch === 'ALL') {
          openingCash = (yEntry.Eluru ?? 0) + (yEntry.Chintalapudi ?? 0);
        } else if (yEntry[effectiveBranch] !== undefined) {
          openingCash = yEntry[effectiveBranch];
        }
      }
    }
    const baseOpeningBank = bankAccounts.reduce((sum, b) => sum + b.openingBalance, 0);
    
    let totalCollections = 0;
    let totalPayments = 0;
    let cashCollections = 0;
    let cashPayments = 0;
    let receiptCount = 0;
    let paymentCount = 0;

    let cashDeposits = 0;
    let cashWithdrawals = 0;
    let totalBankReceipts = 0;
    let totalBankPayments = 0;

    dateFilteredTransactions.forEach((txn) => {
      const isCleared = txn.chequeStatus !== 'PENDING' && txn.chequeStatus !== 'BOUNCED';

      if (txn.type === 'RECEIPT') {
        totalCollections += txn.moneyIn;
        receiptCount++;
        if (txn.paymentMode === 'Cash') {
          cashCollections += txn.moneyIn;
        } else if (isCleared) {
          totalBankReceipts += txn.moneyIn;
        }
      } else if (txn.type === 'PAYMENT') {
        totalPayments += txn.moneyOut;
        paymentCount++;
        if (txn.paymentMode === 'Cash') {
          cashPayments += txn.moneyOut;
        } else if (isCleared) {
          totalBankPayments += txn.moneyOut;
        }
      } else if (txn.type === 'CONTRA_DEPOSIT') {
        cashDeposits += txn.moneyOut; // Leaves vault, enters bank
        totalBankReceipts += txn.moneyIn;
      } else if (txn.type === 'CONTRA_WITHDRAWAL') {
        cashWithdrawals += txn.moneyIn; // Leaves bank, enters vault
        totalBankPayments += txn.moneyOut;
      }
    });

    // Cash in Hand = Opening Cash + Cash Receipts - Cash Payments - Cash Deposited + Cash Withdrawn
    const currentCashInHand = openingCash + cashCollections - cashPayments - cashDeposits + cashWithdrawals;

    // Bank Balance = Opening Bank + Cleared Bank Receipts - Cleared Bank Payments
    const currentBankBalance = baseOpeningBank + totalBankReceipts - totalBankPayments;

    // Combined Total Balance = Cash In Hand + Bank Balance
    const combinedBalance = currentCashInHand + currentBankBalance;

    return {
      openingCash,
      totalCollections,
      totalPayments,
      currentCashInHand,
      bankBalance: currentBankBalance,
      combinedBalance,
      receiptCount,
      paymentCount,
      cashCollections,
      cashPayments,
    };
  }, [dateFilteredTransactions, openingCashBalance, dailyOpeningCashMap, dateFilter, yesterdayISO, effectiveBranch, bankAccounts]);

  // Filter by Search Query & Transaction Type
  const filteredTransactions = useMemo(() => {
    return dateFilteredTransactions.filter((txn) => {
      // Type Filter
      if (typeFilter === 'IN' && txn.type !== 'RECEIPT') return false;
      if (typeFilter === 'OUT' && txn.type !== 'PAYMENT') return false;
      if (typeFilter === 'CASH' && txn.paymentMode !== 'Cash') return false;
      if (typeFilter === 'BANK' && txn.paymentMode === 'Cash') return false;

      // Search Query
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        const matchesId = txn.id.toLowerCase().includes(query);
        const matchesName = txn.customerName.toLowerCase().includes(query);
        const matchesParticulars = txn.particulars.toLowerCase().includes(query);
        const matchesGroup = txn.chitGroup.toLowerCase().includes(query);
        const matchesStaff = txn.recordedBy.toLowerCase().includes(query);
        const matchesMode = txn.paymentMode.toLowerCase().includes(query);

        return (
          matchesId ||
          matchesName ||
          matchesParticulars ||
          matchesGroup ||
          matchesStaff ||
          matchesMode
        );
      }

      return true;
    });
  }, [dateFilteredTransactions, typeFilter, searchQuery]);

  // Pagination Logic
  const totalEntries = filteredTransactions.length;
  const totalPages = Math.ceil(totalEntries / itemsPerPage) || 1;

  const paginatedTransactions = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredTransactions.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredTransactions, currentPage, itemsPerPage]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [dateFilter, typeFilter, searchQuery, itemsPerPage]);

  return (
    <div className="space-y-5">
      {/* 1. Header: Title, Live Date/Time, Date Filter & Primary Actions */}
      <div className="rounded-2xl border border-slate-200 ring-1 ring-slate-900/5 bg-white p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 font-sans">
                Financial Accounting Dashboard
              </h1>
              <span className="hidden md:inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-900">
                FY 2026-27
              </span>
            </div>
            <p className="mt-0.5 text-[11px] sm:text-xs text-slate-500 font-medium">
              Siva Kaveri Chits &bull;{' '}
              <span className="font-bold text-slate-700">
                {effectiveBranch === 'ALL' ? 'All Branches (Eluru + Chintalapudi)' : `${effectiveBranch} Branch`}
              </span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 sm:gap-3">
            {/* Branch Switcher (Admin only) */}
            {activeRole === 'Admin' && (
              <div className="grid grid-cols-3 sm:flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100/90 p-1 w-full sm:w-auto font-bold">
                {(['ALL', 'Eluru', 'Chintalapudi'] as BranchFilter[]).map((br) => (
                  <button
                    key={br}
                    type="button"
                    onClick={() => setSelectedBranch(br)}
                    className={`rounded-full px-2 sm:px-3 py-1 text-[11px] sm:text-xs whitespace-nowrap text-center transition-all cursor-pointer ${
                      selectedBranch === br
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {br === 'ALL' ? 'All Branches' : br}
                  </button>
                ))}
              </div>
            )}

            {/* Single-Line Date Range Selector */}
            <div className="grid grid-cols-4 sm:flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100/90 p-1 w-full sm:w-auto font-semibold">
              <button
                type="button"
                onClick={() => setDateFilter('TODAY')}
                className={`rounded-full px-1.5 sm:px-3 py-1.5 sm:py-1 text-[11px] sm:text-xs whitespace-nowrap text-center transition-all cursor-pointer ${
                  dateFilter === 'TODAY'
                    ? 'bg-[#0B1528] text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Today<span className="hidden sm:inline"> ({getShortDateDDMM(todayISO)})</span>
              </button>
              <button
                type="button"
                onClick={() => setDateFilter('YESTERDAY')}
                className={`rounded-full px-1.5 sm:px-3 py-1.5 sm:py-1 text-[11px] sm:text-xs whitespace-nowrap text-center transition-all cursor-pointer ${
                  dateFilter === 'YESTERDAY'
                    ? 'bg-[#0B1528] text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Yesterday<span className="hidden sm:inline"> ({getShortDateDDMM(yesterdayISO)})</span>
              </button>
              <button
                type="button"
                onClick={() => setDateFilter('WEEK')}
                className={`rounded-full px-1.5 sm:px-3 py-1.5 sm:py-1 text-[11px] sm:text-xs whitespace-nowrap text-center transition-all cursor-pointer ${
                  dateFilter === 'WEEK'
                    ? 'bg-[#0B1528] text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="sm:hidden">Week</span>
                <span className="hidden sm:inline">This Week</span>
              </button>
              <button
                type="button"
                onClick={() => setDateFilter('ALL')}
                className={`rounded-full px-1.5 sm:px-3 py-1.5 sm:py-1 text-[11px] sm:text-xs whitespace-nowrap text-center transition-all cursor-pointer ${
                  dateFilter === 'ALL'
                    ? 'bg-[#0B1528] text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All<span className="hidden sm:inline"> Records</span>
              </button>
            </div>
          </div>
        </div>

        {/* Integrated Quick Actions Bar */}
        <div className="pt-3.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">
            Quick Entry &amp; Ledger
          </span>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setIsReceiptModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-700 px-3.5 sm:px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>New Receipt</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPaymentModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-rose-700 px-3.5 sm:px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-800 focus:outline-none focus:ring-2 focus:ring-rose-600 transition-colors cursor-pointer"
            >
              <Minus className="h-4 w-4 stroke-[2.5]" />
              <span>New Payment</span>
            </button>

            <Link
              to="/day-book"
              className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-[#0B1528] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-700 transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              <span>View Day Book</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Admin Security Alert Banner for Employee-Deleted Entries */}
      {activeRole === 'Admin' && unreadDeletionAlertsCount > 0 && (
        <div className="rounded-2xl border-2 border-rose-300 bg-rose-50/90 p-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2.5 border-b border-rose-200/80">
            <div className="flex items-center gap-2 text-rose-900">
              <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0" />
              <span className="text-xs font-black uppercase tracking-wider">
                Admin Alert: {unreadDeletionAlertsCount} Entry Deletion{unreadDeletionAlertsCount > 1 ? 's' : ''} Reported
              </span>
            </div>
            <button
              type="button"
              onClick={markAllAlertsRead}
              className="inline-flex items-center gap-1 self-start sm:self-auto rounded-full border border-rose-300 bg-white px-3 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read
            </button>
          </div>
          <div className="mt-2.5 space-y-2">
            {deletionAlerts
              .filter((a) => !a.isRead)
              .slice(0, 3)
              .map((alert) => (
                <div
                  key={alert.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      <span className="text-rose-700">{alert.deletedBy}</span> deleted{' '}
                      <span className="font-mono">{alert.voucherNumber}</span> (₹{alert.amount.toLocaleString('en-IN')} &bull; {alert.customerName})
                      <span className="ml-2 inline-block rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {alert.branch}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Entered by: {alert.enteredBy} ({alert.enteredTime}) &bull; Deleted: {alert.deletedAt}
                      {alert.reason ? ` • Reason: ${alert.reason}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => markAlertRead(alert.id)}
                    className="self-start sm:self-center shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* 2. Financial Summary Cards (2x2 on mobile + full-width Bank Balance, 5-in-a-row on desktop) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-5">
        {/* Card 1: Opening Cash Balance - Blue Theme */}
        <div className="rounded-2xl border border-blue-200/90 border-t-4 border-t-blue-600 ring-1 ring-slate-900/5 bg-gradient-to-br from-blue-50/80 via-white to-white p-3.5 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between gap-1.5 text-blue-950">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">
              Opening Cash
            </span>
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/20">
              <Wallet className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-2 text-base sm:text-xl font-black text-blue-950 font-mono tabular-nums tracking-tight truncate">
            {formatIndianCurrency(financialSummary.openingCash)}
          </div>
          <div className="mt-1 flex items-center justify-between gap-1">
            <p className="text-[10px] sm:text-[11px] text-slate-600 font-medium truncate">
              Today&apos;s starting cash
            </p>
            <button
              type="button"
              onClick={openDailyOpeningCashPrompt}
              className="shrink-0 rounded-full border border-blue-200 bg-white px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
            >
              Edit
            </button>
          </div>
        </div>

        {/* Card 2: Today's Collections - Emerald Theme */}
        <div className="rounded-2xl border border-emerald-200/90 border-t-4 border-t-emerald-600 ring-1 ring-slate-900/5 bg-gradient-to-br from-emerald-50/80 via-white to-white p-3.5 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between gap-1.5 text-emerald-950">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">
              {dateFilter === 'TODAY' ? "Collections" : 'Collections'}
            </span>
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20">
              <ArrowDownLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-2 text-base sm:text-xl font-black text-emerald-700 font-mono tabular-nums tracking-tight truncate">
            + {formatIndianCurrency(financialSummary.totalCollections)}
          </div>
          <div className="mt-1 flex items-center justify-between gap-1 text-[10px] sm:text-[11px]">
            <span className="rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200 px-1.5 sm:px-2 py-0.5 font-bold text-[9px] sm:text-[10px] whitespace-nowrap">{financialSummary.receiptCount} Rec</span>
            <span className="font-mono tabular-nums text-emerald-800 font-bold truncate">Cash: {formatIndianCurrency(financialSummary.cashCollections, false)}</span>
          </div>
        </div>

        {/* Card 3: Today's Payments - Rose Theme */}
        <div className="rounded-2xl border border-rose-200/90 border-t-4 border-t-rose-600 ring-1 ring-slate-900/5 bg-gradient-to-br from-rose-50/80 via-white to-white p-3.5 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between gap-1.5 text-rose-950">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">
              {dateFilter === 'TODAY' ? "Payments" : 'Payments'}
            </span>
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm shadow-rose-600/20">
              <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-2 text-base sm:text-xl font-black text-rose-700 font-mono tabular-nums tracking-tight truncate">
            - {formatIndianCurrency(financialSummary.totalPayments)}
          </div>
          <div className="mt-1 flex items-center justify-between gap-1 text-[10px] sm:text-[11px]">
            <span className="rounded-full bg-rose-100 text-rose-900 border border-rose-200 px-1.5 sm:px-2 py-0.5 font-bold text-[9px] sm:text-[10px] whitespace-nowrap">{financialSummary.paymentCount} Pay</span>
            <span className="font-mono tabular-nums text-rose-800 font-bold truncate">Cash: {formatIndianCurrency(financialSummary.cashPayments, false)}</span>
          </div>
        </div>

        {/* Card 4: Current Cash in Hand - Amber Theme */}
        <div className="rounded-2xl border border-amber-200/90 border-t-4 border-t-amber-500 ring-1 ring-slate-900/5 bg-gradient-to-br from-amber-50/80 via-white to-white p-3.5 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between gap-1.5 text-amber-950">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">
              Cash in Hand
            </span>
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm shadow-amber-500/20">
              <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-2 text-base sm:text-xl font-black text-amber-900 font-mono tabular-nums tracking-tight truncate">
            {formatIndianCurrency(financialSummary.currentCashInHand)}
          </div>
          <p className="mt-1 text-[10px] sm:text-[11px] text-slate-600 font-medium truncate">
            Physical Vault &amp; Counter
          </p>
        </div>

        {/* Card 5: Bank Balance - Indigo Theme */}
        <div className="col-span-2 lg:col-span-1 rounded-2xl border border-indigo-200/90 border-t-4 border-t-indigo-600 ring-1 ring-slate-900/5 bg-gradient-to-br from-indigo-50/80 via-white to-white p-3.5 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between gap-1.5 text-indigo-950">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">
              Bank Balance
            </span>
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
              <Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-2 text-base sm:text-xl font-black text-indigo-950 font-mono tabular-nums tracking-tight">
            {formatIndianCurrency(financialSummary.bankBalance)}
          </div>
          <p className="mt-1 text-[10px] sm:text-[11px] text-slate-500 flex items-center justify-between">
            <span className="rounded-full bg-indigo-100 text-indigo-900 border border-indigo-200 px-2 py-0.5 font-bold text-[10px]">{bankAccounts.length} A/Cs</span>
            <span className="font-bold font-mono tabular-nums text-slate-700 text-[10px]">Total: {formatIndianCurrency(financialSummary.combinedBalance)}</span>
          </p>
        </div>
      </div>

      {/* 3. Recent Transactions Table Section */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white shadow-sm overflow-hidden">
        {/* Table Controls: Search & Transaction Filters */}
        <div className="border-b-2 border-slate-200 bg-slate-100/90 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer, particulars, Txn ID, chit group, or staff..."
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

          {/* Type Filters & Items Per Page */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 rounded-2xl sm:rounded-full border border-slate-200/80 bg-slate-100/80 p-1 text-xs">
              <span className="px-2.5 text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <Filter className="h-3 w-3" />
                Type:
              </span>
              <button
                type="button"
                onClick={() => setTypeFilter('ALL')}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  typeFilter === 'ALL'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('IN')}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  typeFilter === 'IN'
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Money In
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('OUT')}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  typeFilter === 'OUT'
                    ? 'bg-rose-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Money Out
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('CASH')}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  typeFilter === 'CASH'
                    ? 'bg-blue-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cash Only
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('BANK')}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  typeFilter === 'BANK'
                    ? 'bg-indigo-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bank/UPI
              </button>
            </div>

            {/* Reset Filters Button */}
            {(searchQuery || typeFilter !== 'ALL' || dateFilter !== 'TODAY') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTypeFilter('ALL');
                  setDateFilter('TODAY');
                }}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 shadow-2xs transition-colors"
                title="Reset all filters"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}

            {/* Per Page Selector */}
            <div className="flex items-center gap-1 text-xs text-slate-600">
              <select
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                aria-label="Rows per page"
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 focus:border-blue-500 focus:outline-none shadow-2xs"
              >
                <option value={10}>10 rows</option>
                <option value={20}>20 rows</option>
                <option value={50}>50 rows</option>
              </select>
            </div>
          </div>
        </div>

        {/* Dense Accounting Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0F1D38] text-[11px] font-bold uppercase tracking-wider text-slate-100">
                <th className="py-3.5 px-3.5 border-r border-slate-700/60 w-32">Transaction ID</th>
                <th className="py-3.5 px-3.5 border-r border-slate-700/60 w-24">Date</th>
                <th className="py-3.5 px-3.5 border-r border-slate-700/60 w-24">Time</th>
                <th className="py-3.5 px-3.5 border-r border-slate-700/60">Customer Name / Particulars</th>
                <th className="py-3.5 px-3.5 border-r border-slate-700/60 w-28">Chit Group</th>
                <th className="py-3.5 px-3.5 border-r border-slate-700/60 w-28 text-center">Payment Mode</th>
                <th className="py-3.5 px-3.5 border-r border-slate-700/60 w-32 text-right">Money In (₹)</th>
                <th className="py-3.5 px-3.5 border-r border-slate-700/60 w-32 text-right">Money Out (₹)</th>
                <th className="py-3.5 px-3.5 border-r border-slate-700/60 w-36">Recorded By</th>
                <th className="py-3.5 px-3.5 w-16 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-sans">
              {paginatedTransactions.length > 0 ? (
                paginatedTransactions.map((txn) => {
                  const isMoneyIn = txn.type === 'RECEIPT';
                  return (
                    <tr
                      key={txn.id}
                      className="even:bg-slate-50/70 odd:bg-white hover:bg-blue-50/70 transition-colors cursor-default"
                    >
                      {/* Transaction ID */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono font-bold text-slate-900 text-[11px]">
                        {txn.id}
                      </td>

                      {/* Date (DD/MM/YYYY) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono font-medium text-slate-800 text-[11px] whitespace-nowrap">
                        {formatDateToIndian(txn.date)}
                      </td>

                      {/* Time (12-hour AM/PM) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                        {txn.time}
                      </td>

                      {/* Customer Name & Particulars */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-900 leading-tight">
                            {txn.customerName}
                          </span>
                          {txn.branch && (
                            <span className="inline-block rounded-full bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                              {txn.branch}
                            </span>
                          )}
                          {txn.type === 'RECEIPT' && txn.collectionSource && (
                            <span
                              className={`inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold border ${
                                txn.collectionSource === 'Field'
                                  ? 'bg-teal-50 text-teal-800 border-teal-200'
                                  : 'bg-blue-50 text-blue-800 border-blue-200'
                              }`}
                            >
                              {txn.collectionSource}
                            </span>
                          )}
                          {txn.type === 'PAYMENT' && txn.miscItem && (
                            <span className="inline-block rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 text-[9px] font-bold">
                              Misc: {txn.miscItem}
                            </span>
                          )}
                          {txn.proofPhoto && (
                            <button
                              type="button"
                              onClick={() => setPreviewPhotoTxn(txn)}
                              className="inline-flex items-center gap-1 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-900 border border-blue-300 px-2 py-0.5 text-[9px] font-bold transition-colors cursor-pointer"
                              title="View uploaded proof photo"
                            >
                              <Camera className="h-2.5 w-2.5" />
                              <span>Photo</span>
                            </button>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 truncate max-w-md font-medium mt-0.5">
                          {txn.particulars}
                        </div>
                      </td>

                      {/* Chit Group */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 whitespace-nowrap">
                        {txn.chitGroup !== '-' ? (
                          <span className="inline-block rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-mono font-bold text-blue-900">
                            {txn.chitGroup}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono text-xs">-</span>
                        )}
                      </td>

                      {/* Payment Mode */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-center whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            txn.paymentMode === 'Cash'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : txn.paymentMode.includes('UPI')
                              ? 'bg-sky-100 text-sky-900 border border-sky-300'
                              : txn.paymentMode.includes('NEFT')
                              ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                              : 'bg-purple-100 text-purple-900 border border-purple-300'
                          }`}
                        >
                          {txn.paymentMode}
                        </span>
                      </td>

                      {/* Money In (Green) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-bold whitespace-nowrap">
                        {isMoneyIn ? (
                          <span className="text-emerald-700">
                            + {formatIndianCurrency(txn.moneyIn)}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-normal">-</span>
                        )}
                      </td>

                      {/* Money Out (Red) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-bold whitespace-nowrap">
                        {!isMoneyIn ? (
                          <span className="text-rose-700">
                            - {formatIndianCurrency(txn.moneyOut)}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-normal">-</span>
                        )}
                      </td>

                      {/* Recorded By */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-slate-700 text-[11px] whitespace-nowrap font-medium">
                        {txn.recordedBy}
                      </td>

                      {/* Action */}
                      <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          {(txn.type === 'RECEIPT' || txn.type === 'PAYMENT') && (
                            <button
                              type="button"
                              onClick={() => setEditTargetTxn(txn)}
                              className="rounded-full p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors cursor-pointer"
                              title="Edit entry"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {(activeRole === 'Admin' || txn.date === todayISO) ? (
                            <button
                              type="button"
                              onClick={() => setDeleteTargetTxn(txn)}
                              className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                              title={activeRole === 'Admin' ? 'Delete entry' : "Delete today's entry (notifies Admin)"}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-300">-</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="py-12 px-4 text-center text-slate-500">
                    <p className="text-sm font-bold text-slate-800">
                      No transactions recorded yet
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Start recording your cash inflow or outflow using the buttons below.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsReceiptModalOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>New Receipt</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsPaymentModalOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-rose-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-800 transition-colors cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                        <span>New Payment</span>
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
            {/* Table Footer with Totals for Current Page View */}
            {paginatedTransactions.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-slate-300 bg-slate-200/90 font-bold text-slate-900">
                  <td colSpan={6} className="py-2.5 px-3.5 text-right uppercase text-[11px] tracking-wider border-r border-slate-300">
                    Page View Subtotal:
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-mono text-emerald-800 border-r border-slate-300 whitespace-nowrap">
                    + {formatIndianCurrency(
                      paginatedTransactions.reduce((acc, t) => acc + t.moneyIn, 0)
                    )}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-mono text-rose-800 border-r border-slate-300 whitespace-nowrap">
                    - {formatIndianCurrency(
                      paginatedTransactions.reduce((acc, t) => acc + t.moneyOut, 0)
                    )}
                  </td>
                  <td className="py-2.5 px-3.5 text-[11px] text-slate-600 font-semibold">
                    {paginatedTransactions.length} of {totalEntries} records
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* 5. Pagination Controls */}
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
            {dateFilter !== 'ALL' && (
              <span className="text-slate-400 ml-1">({dateFilter.toLowerCase()} filter active)</span>
            )}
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

      {/* Admin Security Alert Banner for Employee-Deleted Entries */}
      {activeRole === 'Admin' && unreadDeletionAlertsCount > 0 && (
        <div className="rounded-2xl border-2 border-rose-300 bg-rose-50/90 p-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2.5 border-b border-rose-200/80">
            <div className="flex items-center gap-2 text-rose-900">
              <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0" />
              <span className="text-xs font-black uppercase tracking-wider">
                Admin Alert: {unreadDeletionAlertsCount} Entry Deletion{unreadDeletionAlertsCount > 1 ? 's' : ''} Reported
              </span>
            </div>
            <button
              type="button"
              onClick={markAllAlertsRead}
              className="inline-flex items-center gap-1 self-start sm:self-auto rounded-full border border-rose-300 bg-white px-3 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read
            </button>
          </div>
          <div className="mt-2.5 space-y-2">
            {deletionAlerts
              .filter((a) => !a.isRead)
              .slice(0, 3)
              .map((alert) => (
                <div
                  key={alert.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      <span className="text-rose-700">{alert.deletedBy}</span> deleted{' '}
                      <span className="font-mono">{alert.voucherNumber}</span> (₹{alert.amount.toLocaleString('en-IN')} &bull; {alert.customerName})
                      <span className="ml-2 inline-block rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {alert.branch}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Entered by: {alert.enteredBy} ({alert.enteredTime}) &bull; Deleted: {alert.deletedAt}
                      {alert.reason ? ` • Reason: ${alert.reason}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => markAlertRead(alert.id)}
                    className="self-start sm:self-center shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Pop-up Modals for New Receipt & New Payment */}
      <NewReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        onSaved={(savedTxn, shouldPrint) => {
          setIsReceiptModalOpen(false);
          setCurrentPage(1);
          if (shouldPrint) {
            setPrintReceiptTxn(savedTxn);
          }
        }}
      />

      <NewPaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onSaved={(savedTxn, shouldPrint) => {
          setIsPaymentModalOpen(false);
          setCurrentPage(1);
          if (shouldPrint) {
            setPrintPaymentTxn(savedTxn);
          }
        }}
      />

      <PrintReceiptModal
        receipt={printReceiptTxn}
        onClose={() => setPrintReceiptTxn(null)}
      />

      <PrintPaymentVoucherModal
        payment={printPaymentTxn}
        onClose={() => setPrintPaymentTxn(null)}
      />

      <PhotoPreviewModal
        photoUrl={previewPhotoTxn?.proofPhoto || null}
        title={`${previewPhotoTxn?.customerName || 'Transaction'} — Proof Photo`}
        subtitle={
          previewPhotoTxn
            ? `${previewPhotoTxn.id} • ₹${(previewPhotoTxn.moneyIn || previewPhotoTxn.moneyOut).toLocaleString('en-IN')} • By ${previewPhotoTxn.recordedBy}`
            : undefined
        }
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
