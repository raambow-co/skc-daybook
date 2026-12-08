import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Filter,
  Printer,
  Eye,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Wallet,
  Building2,
  FileText,
  Camera,
  Trash2,
  Edit2,
} from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency, formatDateToIndian, getTodayISO, getYesterdayISO } from '@/utils/formatters';
import { NewPaymentModal } from '@/components/payments/NewPaymentModal';
import { PrintPaymentVoucherModal } from '@/components/payments/PrintPaymentVoucherModal';
import { PhotoPreviewModal } from '@/components/common/PhotoPreviewModal';
import { DeleteTransactionModal } from '@/components/common/DeleteTransactionModal';
import { EditTransactionModal } from '@/components/common/EditTransactionModal';

type DateFilterType = 'TODAY' | 'YESTERDAY' | 'WEEK' | 'ALL';
type ModeFilterType = 'ALL' | 'Cash' | 'UPI' | 'Bank' | 'Cheque';

export const PaymentsPage: React.FC = () => {
  const { transactions, categories, todayMetrics, activeRole } = useAccounting();

  // Modals state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [selectedPaymentForPrint, setSelectedPaymentForPrint] = useState<Transaction | null>(null);
  const [previewPhotoTxn, setPreviewPhotoTxn] = useState<Transaction | null>(null);
  const [deleteTargetTxn, setDeleteTargetTxn] = useState<Transaction | null>(null);
  const [editTargetTxn, setEditTargetTxn] = useState<Transaction | null>(null);

  // Filters state
  const [dateFilter, setDateFilter] = useState<DateFilterType>('TODAY');
  const [modeFilter, setModeFilter] = useState<ModeFilterType>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Filter only PAYMENT type transactions
  const allPayments = useMemo(() => {
    return transactions.filter((t) => t.type === 'PAYMENT');
  }, [transactions]);

  // Apply Date Filter
  const dateFilteredPayments = useMemo(() => {
    const todayISO = getTodayISO();
    const yesterdayISO = getYesterdayISO();
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekCutoff = `${weekAgo.getFullYear()}-${String(weekAgo.getMonth() + 1).padStart(2, '0')}-${String(weekAgo.getDate()).padStart(2, '0')}`;

    return allPayments.filter((p) => {
      if (dateFilter === 'TODAY') return p.date === todayISO;
      if (dateFilter === 'YESTERDAY') return p.date === yesterdayISO;
      if (dateFilter === 'WEEK') return p.date >= weekCutoff;
      return true;
    });
  }, [allPayments, dateFilter]);

  // Apply Search, Category, and Payment Mode Filters
  const filteredPayments = useMemo(() => {
    return dateFilteredPayments.filter((p) => {
      // Payment Mode Filter
      if (modeFilter === 'Cash' && p.paymentMode !== 'Cash') return false;
      if (modeFilter === 'UPI' && !p.paymentMode.includes('UPI')) return false;
      if (modeFilter === 'Bank' && !p.paymentMode.includes('NEFT')) return false;
      if (modeFilter === 'Cheque' && p.paymentMode !== 'Cheque') return false;

      // Category Filter
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;

      // Search Query
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const vchNo = (p.voucherNumber || p.id).toLowerCase();
        const paidTo = p.customerName.toLowerCase();
        const particulars = p.particulars.toLowerCase();
        const cat = (p.category || '').toLowerCase();
        const staff = p.recordedBy.toLowerCase();

        return (
          vchNo.includes(q) ||
          paidTo.includes(q) ||
          particulars.includes(q) ||
          cat.includes(q) ||
          staff.includes(q)
        );
      }

      return true;
    });
  }, [dateFilteredPayments, modeFilter, categoryFilter, searchQuery]);

  // Pagination
  const totalEntries = filteredPayments.length;
  const totalPages = Math.ceil(totalEntries / itemsPerPage) || 1;
  const paginatedPayments = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredPayments.slice(start, start + itemsPerPage);
  }, [filteredPayments, currentPage, itemsPerPage]);

  const handlePaymentSaved = (savedTxn: Transaction, shouldPrint: boolean) => {
    setIsNewModalOpen(false);
    if (shouldPrint) {
      setSelectedPaymentForPrint(savedTxn);
    }
  };

  return (
    <div className="space-y-5">
      {/* Module Title & Header Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 font-sans">
              Payments Ledger (Money Out)
            </h1>
            <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
              Disbursements
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 font-medium">
            Record all outgoing payments: office expenditures, prize money, rent, electricity, and vendor bills.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick Date Range Pills */}
          <div className="flex items-center rounded-full border border-slate-200/80 bg-slate-100/80 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => { setDateFilter('TODAY'); setCurrentPage(1); }}
              className={`rounded-full px-3 py-1 text-xs transition-all ${
                dateFilter === 'TODAY'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => { setDateFilter('YESTERDAY'); setCurrentPage(1); }}
              className={`rounded-full px-3 py-1 text-xs transition-all ${
                dateFilter === 'YESTERDAY'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Yesterday
            </button>
            <button
              type="button"
              onClick={() => { setDateFilter('WEEK'); setCurrentPage(1); }}
              className={`rounded-full px-3 py-1 text-xs transition-all ${
                dateFilter === 'WEEK'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => { setDateFilter('ALL'); setCurrentPage(1); }}
              className={`rounded-full px-3 py-1 text-xs transition-all ${
                dateFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Payments
            </button>
          </div>

          {/* Prominent + New Payment Button */}
          <button
            type="button"
            onClick={() => setIsNewModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-800 focus:outline-none focus:ring-2 focus:ring-rose-600 transition-colors"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span>+ New Payment</span>
          </button>
        </div>
      </div>

      {/* 1. Summary Cards (4 Cards) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        {/* Card 1: Today's Total Payments */}
        <div className="rounded-2xl border-2 border-rose-400 bg-gradient-to-br from-rose-50 via-red-50/50 to-white p-5 shadow-sm hover:shadow-md hover:border-rose-500 transition-all duration-300">
          <div className="flex items-center justify-between text-rose-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Today's Total Payments
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-xs">
              <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-rose-700 font-mono tracking-tight">
            - {formatIndianCurrency(todayMetrics.totalPayments)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-rose-100 text-rose-900 font-bold text-[10px] px-2.5 py-0.5 border border-rose-300">
              Total Cash + Bank Disbursed
            </span>
          </div>
        </div>

        {/* Card 2: Cash Payments */}
        <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-orange-50/40 to-white p-5 shadow-sm hover:shadow-md hover:border-amber-500 transition-all duration-300">
          <div className="flex items-center justify-between text-amber-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Cash Payments (Vault)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-xs">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-amber-900 font-mono tracking-tight">
            - {formatIndianCurrency(todayMetrics.cashPayments)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] px-2.5 py-0.5 border border-amber-300">
              Deducted from Cash Vault
            </span>
          </div>
        </div>

        {/* Card 3: Bank Payments */}
        <div className="rounded-2xl border-2 border-indigo-400 bg-gradient-to-br from-indigo-50 via-blue-50/50 to-white p-5 shadow-sm hover:shadow-md hover:border-indigo-500 transition-all duration-300">
          <div className="flex items-center justify-between text-indigo-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Bank / UPI Payments
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-xs">
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-900 font-mono tracking-tight">
            - {formatIndianCurrency(todayMetrics.bankPayments)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-indigo-100 text-indigo-900 font-bold text-[10px] px-2.5 py-0.5 border border-indigo-300">
              NEFT, Cheques & Online
            </span>
          </div>
        </div>

        {/* Card 4: Total Payment Vouchers */}
        <div className="rounded-2xl border-2 border-purple-400 bg-gradient-to-br from-purple-50 via-fuchsia-50/40 to-white p-5 shadow-sm hover:shadow-md hover:border-purple-500 transition-all duration-300">
          <div className="flex items-center justify-between text-purple-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Payment Vouchers
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-purple-600 text-white shadow-xs">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-purple-900 font-mono tracking-tight">
            {todayMetrics.totalPaymentsCount} Vouchers
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-purple-100 text-purple-900 font-bold text-[10px] px-2.5 py-0.5 border border-purple-300">
              Authorized & Archived
            </span>
          </div>
        </div>
      </div>

      {/* 2. Payments Table Section */}
      <div className="rounded-2xl border-2 border-slate-300/80 bg-white shadow-sm overflow-hidden">
        {/* Table Filters & Search */}
        <div className="border-b-2 border-slate-200 bg-slate-100/90 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Search by voucher #, paid to, particulars, or category..."
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9.5 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/10 shadow-xs transition-all"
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

          {/* Category Filter, Payment Mode & Reset */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Category Dropdown */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[11px] font-semibold text-slate-500">Category:</span>
              <select
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 font-medium focus:border-rose-500 focus:outline-none shadow-xs transition-colors"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Payment Mode Pills */}
            <div className="flex items-center rounded-full border border-slate-200 bg-slate-50 p-1 text-xs shadow-xs">
              <span className="px-2 text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <Filter className="h-3 w-3" />
                Mode:
              </span>
              <button
                type="button"
                onClick={() => { setModeFilter('ALL'); setCurrentPage(1); }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                  modeFilter === 'ALL'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => { setModeFilter('Cash'); setCurrentPage(1); }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                  modeFilter === 'Cash'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => { setModeFilter('UPI'); setCurrentPage(1); }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                  modeFilter === 'UPI'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                UPI
              </button>
              <button
                type="button"
                onClick={() => { setModeFilter('Bank'); setCurrentPage(1); }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                  modeFilter === 'Bank'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bank
              </button>
              <button
                type="button"
                onClick={() => { setModeFilter('Cheque'); setCurrentPage(1); }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                  modeFilter === 'Cheque'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cheque
              </button>
            </div>

            {/* Reset Filters */}
            {(searchQuery || modeFilter !== 'ALL' || categoryFilter !== 'ALL' || dateFilter !== 'TODAY') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setModeFilter('ALL');
                  setCategoryFilter('ALL');
                  setDateFilter('TODAY');
                  setCurrentPage(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 shadow-xs transition-colors"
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
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 font-medium shadow-xs"
            >
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
              <option value={50}>50 rows</option>
            </select>
          </div>
        </div>

        {/* Prominent Dense Payments Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-200/90 text-[11px] font-bold uppercase tracking-wider text-slate-800">
                <th className="py-3 px-3.5 border-r border-slate-300 w-32">Voucher #</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-24">Date</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-24">Time</th>
                <th className="py-3 px-3.5 border-r border-slate-300">Paid To</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-36">Expense Category</th>
                <th className="py-3 px-3.5 border-r border-slate-300">Particulars</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-28 text-center">Mode</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32 text-right">Amount (₹)</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32">Recorded By</th>
                <th className="py-3 px-3.5 text-center w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {paginatedPayments.length > 0 ? (
                paginatedPayments.map((p) => {
                  const voucherNo = p.voucherNumber || p.id;
                  return (
                    <tr
                      key={p.id}
                      className="even:bg-slate-50/70 odd:bg-white hover:bg-rose-50/60 transition-colors"
                    >
                      {/* Voucher Number */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono font-bold text-rose-700 text-[11px]">
                        {voucherNo}
                      </td>

                      {/* Date */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-slate-700 text-[11px] whitespace-nowrap">
                        {formatDateToIndian(p.date)}
                      </td>

                      {/* Time */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                        {p.time}
                      </td>

                      {/* Paid To */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200">
                        <div className="font-bold text-slate-900">
                          {p.customerName}
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 whitespace-nowrap">
                        <span className="inline-block rounded-md border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-800">
                          {p.category || 'Office Expenses'}
                        </span>
                      </td>

                      {/* Particulars */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200">
                        <div className="text-slate-800 font-medium">
                          {p.particulars}
                        </div>
                        {p.refNumber && (
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            Ref: {p.refNumber}
                          </div>
                        )}
                      </td>

                      {/* Payment Mode */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-center whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            p.paymentMode === 'Cash'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : p.paymentMode.includes('UPI')
                              ? 'bg-sky-100 text-sky-900 border border-sky-300'
                              : p.paymentMode.includes('NEFT')
                              ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                              : 'bg-purple-100 text-purple-900 border border-purple-300'
                          }`}
                        >
                          {p.paymentMode}
                        </span>
                      </td>

                      {/* Amount (Red) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-bold text-rose-700 whitespace-nowrap">
                        - {formatIndianCurrency(p.moneyOut)}
                      </td>

                      {/* Recorded By */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-slate-600 text-[11px] whitespace-nowrap">
                        {p.recordedBy}
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {p.proofPhoto && (
                            <button
                              type="button"
                              onClick={() => setPreviewPhotoTxn(p)}
                              className="rounded-full p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                              title="View Uploaded Bill Photo"
                            >
                              <Camera className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedPaymentForPrint(p)}
                            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-rose-700 transition-colors"
                            title="View & Print Payment Voucher"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedPaymentForPrint(p)}
                            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700 transition-colors"
                            title="View Voucher Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditTargetTxn(p)}
                            className="rounded-full p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors cursor-pointer"
                            title="Edit payment"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          {(activeRole === 'Admin' || p.date === getTodayISO()) && (
                            <button
                              type="button"
                              onClick={() => setDeleteTargetTxn(p)}
                              className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                              title={activeRole === 'Admin' ? 'Delete payment' : "Delete today's payment (notifies Admin)"}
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
                  <td colSpan={10} className="py-12 text-center text-slate-500">
                    <p className="text-sm font-semibold text-slate-700">
                      No matching payment vouchers found
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click "+ New Payment" to record an expense disbursement.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>

            {/* Table Footer with Subtotals */}
            {paginatedPayments.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-slate-50/70 font-bold text-slate-800">
                  <td colSpan={7} className="py-2.5 px-3.5 text-right uppercase text-[11px] tracking-wider border-r border-slate-200">
                    Page Disbursements Subtotal:
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-mono text-rose-700 border-r border-slate-200 whitespace-nowrap">
                    - {formatIndianCurrency(
                      paginatedPayments.reduce((acc, p) => acc + p.moneyOut, 0)
                    )}
                  </td>
                  <td colSpan={2} className="py-2.5 px-3.5 text-[11px] text-slate-500 font-normal">
                    {paginatedPayments.length} vouchers displayed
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
            of <span className="font-bold text-slate-900">{totalEntries}</span> payment vouchers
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
                    ? 'bg-rose-700 text-white shadow-xs'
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

      {/* New Payment Modal */}
      <NewPaymentModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onSaved={handlePaymentSaved}
      />

      {/* Print Voucher Modal */}
      <PrintPaymentVoucherModal
        payment={selectedPaymentForPrint}
        onClose={() => setSelectedPaymentForPrint(null)}
      />

      {/* Proof Photo Viewer */}
      <PhotoPreviewModal
        photoUrl={previewPhotoTxn?.proofPhoto || null}
        title={`${previewPhotoTxn?.customerName || 'Payment'} — Bill Photo`}
        subtitle={previewPhotoTxn?.voucherNumber || previewPhotoTxn?.id}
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
