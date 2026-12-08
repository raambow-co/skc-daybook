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
  ArrowDownLeft,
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
import { NewReceiptModal } from '@/components/receipts/NewReceiptModal';
import { PrintReceiptModal } from '@/components/receipts/PrintReceiptModal';
import { PhotoPreviewModal } from '@/components/common/PhotoPreviewModal';
import { DeleteTransactionModal } from '@/components/common/DeleteTransactionModal';
import { EditTransactionModal } from '@/components/common/EditTransactionModal';

type DateFilterType = 'TODAY' | 'YESTERDAY' | 'WEEK' | 'ALL';
type ModeFilterType = 'ALL' | 'Cash' | 'UPI' | 'Bank' | 'Cheque';

export const ReceiptsPage: React.FC = () => {
  const { transactions, todayMetrics, activeRole } = useAccounting();

  // Modals state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [selectedReceiptForPrint, setSelectedReceiptForPrint] = useState<Transaction | null>(null);
  const [previewPhotoTxn, setPreviewPhotoTxn] = useState<Transaction | null>(null);
  const [deleteTargetTxn, setDeleteTargetTxn] = useState<Transaction | null>(null);
  const [editTargetTxn, setEditTargetTxn] = useState<Transaction | null>(null);

  // Filters state
  const [dateFilter, setDateFilter] = useState<DateFilterType>('TODAY');
  const [modeFilter, setModeFilter] = useState<ModeFilterType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Filter only RECEIPT type transactions
  const allReceipts = useMemo(() => {
    return transactions.filter((t) => t.type === 'RECEIPT');
  }, [transactions]);

  // Apply Date Filter
  const dateFilteredReceipts = useMemo(() => {
    const todayISO = getTodayISO();
    const yesterdayISO = getYesterdayISO();
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekCutoff = `${weekAgo.getFullYear()}-${String(weekAgo.getMonth() + 1).padStart(2, '0')}-${String(weekAgo.getDate()).padStart(2, '0')}`;

    return allReceipts.filter((r) => {
      if (dateFilter === 'TODAY') return r.date === todayISO;
      if (dateFilter === 'YESTERDAY') return r.date === yesterdayISO;
      if (dateFilter === 'WEEK') return r.date >= weekCutoff;
      return true;
    });
  }, [allReceipts, dateFilter]);

  // Apply Search and Payment Mode Filters
  const filteredReceipts = useMemo(() => {
    return dateFilteredReceipts.filter((r) => {
      // Payment Mode Filter
      if (modeFilter === 'Cash' && r.paymentMode !== 'Cash') return false;
      if (modeFilter === 'UPI' && !r.paymentMode.includes('UPI')) return false;
      if (modeFilter === 'Bank' && !r.paymentMode.includes('NEFT')) return false;
      if (modeFilter === 'Cheque' && r.paymentMode !== 'Cheque') return false;

      // Search Query
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const receiptNo = (r.receiptNumber || r.id).toLowerCase();
        const customer = r.customerName.toLowerCase();
        const particulars = r.particulars.toLowerCase();
        const group = r.chitGroup.toLowerCase();
        const ticket = (r.ticketNumber || '').toLowerCase();
        const staff = r.recordedBy.toLowerCase();

        return (
          receiptNo.includes(q) ||
          customer.includes(q) ||
          particulars.includes(q) ||
          group.includes(q) ||
          ticket.includes(q) ||
          staff.includes(q)
        );
      }

      return true;
    });
  }, [dateFilteredReceipts, modeFilter, searchQuery]);

  // Pagination
  const totalEntries = filteredReceipts.length;
  const totalPages = Math.ceil(totalEntries / itemsPerPage) || 1;
  const paginatedReceipts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredReceipts.slice(start, start + itemsPerPage);
  }, [filteredReceipts, currentPage, itemsPerPage]);

  const handleReceiptSaved = (savedTxn: Transaction, shouldPrint: boolean) => {
    setIsNewModalOpen(false);
    if (shouldPrint) {
      setSelectedReceiptForPrint(savedTxn);
    }
  };

  return (
    <div className="space-y-5">
      {/* Module Title & Header Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border-2 border-slate-300/80 bg-white p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 font-sans">
              Receipts Ledger (Money In)
            </h1>
            <span className="rounded-full border border-emerald-300 bg-emerald-100 px-3 py-0.5 text-[11px] font-bold text-emerald-900">
              Collections
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 font-medium">
            Record customer chit subscription installments, advance deposits, and fee collections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick Date Range Pills */}
          <div className="flex items-center rounded-full border border-slate-300 bg-slate-100 p-1 text-xs font-semibold shadow-2xs">
            <button
              type="button"
              onClick={() => { setDateFilter('TODAY'); setCurrentPage(1); }}
              className={`rounded-full px-3.5 py-1 text-xs transition-all ${
                dateFilter === 'TODAY'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold border border-slate-300'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => { setDateFilter('YESTERDAY'); setCurrentPage(1); }}
              className={`rounded-full px-3.5 py-1 text-xs transition-all ${
                dateFilter === 'YESTERDAY'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold border border-slate-300'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Yesterday
            </button>
            <button
              type="button"
              onClick={() => { setDateFilter('WEEK'); setCurrentPage(1); }}
              className={`rounded-full px-3.5 py-1 text-xs transition-all ${
                dateFilter === 'WEEK'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold border border-slate-300'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => { setDateFilter('ALL'); setCurrentPage(1); }}
              className={`rounded-full px-3.5 py-1 text-xs transition-all ${
                dateFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold border border-slate-300'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Receipts
            </button>
          </div>

          {/* Prominent + New Receipt Button */}
          <button
            type="button"
            onClick={() => setIsNewModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-colors"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span>+ New Receipt</span>
          </button>
        </div>
      </div>

      {/* 1. Summary Cards (4 Distinguishable Colored Cards) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        {/* Card 1: Today's Total Collections - Emerald Theme */}
        <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-br from-emerald-50 via-teal-50/50 to-white p-5 shadow-sm hover:shadow-md hover:border-emerald-500 transition-all duration-300">
          <div className="flex items-center justify-between text-emerald-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Today's Total Collections
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
              <ArrowDownLeft className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700 font-mono tracking-tight">
            + {formatIndianCurrency(todayMetrics.totalCollections)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-emerald-100 text-emerald-900 font-bold text-[10px] px-2.5 py-0.5 border border-emerald-300">
              Realized Cash + Bank Total
            </span>
          </div>
        </div>

        {/* Card 2: Cash Collections - Warm Amber/Gold Theme */}
        <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-orange-50/40 to-white p-5 shadow-sm hover:shadow-md hover:border-amber-500 transition-all duration-300">
          <div className="flex items-center justify-between text-amber-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Cash Collections
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-xs">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-amber-900 font-mono tracking-tight">
            + {formatIndianCurrency(todayMetrics.cashCollections)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] px-2.5 py-0.5 border border-amber-300">
              In Physical Cash Vault
            </span>
          </div>
        </div>

        {/* Card 3: Bank / UPI Collections - Indigo/Blue Theme */}
        <div className="rounded-2xl border-2 border-indigo-400 bg-gradient-to-br from-indigo-50 via-blue-50/50 to-white p-5 shadow-sm hover:shadow-md hover:border-indigo-500 transition-all duration-300">
          <div className="flex items-center justify-between text-indigo-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Bank / UPI Collections
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-xs">
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-900 font-mono tracking-tight">
            + {formatIndianCurrency(todayMetrics.bankCollections)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-indigo-100 text-indigo-900 font-bold text-[10px] px-2.5 py-0.5 border border-indigo-300">
              Direct Online & Cheques
            </span>
          </div>
        </div>

        {/* Card 4: Total Receipts Count - Purple Theme */}
        <div className="rounded-2xl border-2 border-purple-400 bg-gradient-to-br from-purple-50 via-fuchsia-50/40 to-white p-5 shadow-sm hover:shadow-md hover:border-purple-500 transition-all duration-300">
          <div className="flex items-center justify-between text-purple-950">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Receipts Issued
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-purple-600 text-white shadow-xs">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-purple-900 font-mono tracking-tight">
            {todayMetrics.totalReceiptsCount} Vouchers
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-purple-100 text-purple-900 font-bold text-[10px] px-2.5 py-0.5 border border-purple-300">
              Official Logged Vouchers
            </span>
          </div>
        </div>
      </div>

      {/* 2. Receipts Table Section */}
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
              placeholder="Search by customer, receipt #, chit group, or ticket..."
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

          {/* Payment Mode Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-full border border-slate-200/80 bg-slate-100/80 p-1 text-xs">
              <span className="px-2.5 text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <Filter className="h-3 w-3" />
                Mode:
              </span>
              <button
                type="button"
                onClick={() => { setModeFilter('ALL'); setCurrentPage(1); }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  modeFilter === 'ALL'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Modes
              </button>
              <button
                type="button"
                onClick={() => { setModeFilter('Cash'); setCurrentPage(1); }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  modeFilter === 'Cash'
                    ? 'bg-amber-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => { setModeFilter('UPI'); setCurrentPage(1); }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  modeFilter === 'UPI'
                    ? 'bg-blue-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                UPI / GPay
              </button>
              <button
                type="button"
                onClick={() => { setModeFilter('Bank'); setCurrentPage(1); }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  modeFilter === 'Bank'
                    ? 'bg-indigo-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bank Transfer
              </button>
              <button
                type="button"
                onClick={() => { setModeFilter('Cheque'); setCurrentPage(1); }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  modeFilter === 'Cheque'
                    ? 'bg-purple-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cheque
              </button>
            </div>

            {/* Reset Filters */}
            {(searchQuery || modeFilter !== 'ALL' || dateFilter !== 'TODAY') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setModeFilter('ALL');
                  setDateFilter('TODAY');
                  setCurrentPage(1);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 shadow-2xs transition-colors"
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

        {/* Prominent Dense Receipts Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-200/90 text-[11px] font-bold uppercase tracking-wider text-slate-800">
                <th className="py-3 px-3.5 border-r border-slate-300 w-32">Receipt #</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-24">Date</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-24">Time</th>
                <th className="py-3 px-3.5 border-r border-slate-300">Customer Name</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-28">Chit Group</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-20 text-center">Ticket #</th>
                <th className="py-3 px-3.5 border-r border-slate-300">Payment Particulars</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-28 text-center">Mode</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32 text-right">Amount (₹)</th>
                <th className="py-3 px-3.5 border-r border-slate-300 w-32">Received By</th>
                <th className="py-3 px-3.5 text-center w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {paginatedReceipts.length > 0 ? (
                paginatedReceipts.map((r) => {
                  const receiptNo = r.receiptNumber || r.id;
                  return (
                    <tr
                      key={r.id}
                      className="even:bg-slate-50/70 odd:bg-white hover:bg-blue-50/80 transition-colors"
                    >
                      {/* Receipt Number */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono font-bold text-blue-700 text-[11px]">
                        {receiptNo}
                      </td>

                      {/* Date */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono font-medium text-slate-800 text-[11px] whitespace-nowrap">
                        {formatDateToIndian(r.date)}
                      </td>

                      {/* Time */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                        {r.time}
                      </td>

                      {/* Customer Name */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200">
                        <div className="font-bold text-slate-900">
                          {r.customerName}
                        </div>
                      </td>

                      {/* Chit Group */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 whitespace-nowrap">
                        {r.chitGroup !== '-' ? (
                          <span className="inline-block rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-mono font-bold text-blue-900 shadow-2xs">
                            {r.chitGroup}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono">-</span>
                        )}
                      </td>

                      {/* Ticket Number */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-center whitespace-nowrap">
                        {r.ticketNumber && r.ticketNumber !== '-' ? (
                          <span className="inline-block rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-800 shadow-2xs">
                            {r.ticketNumber}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono">-</span>
                        )}
                      </td>

                      {/* Payment Particulars */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200">
                        <div className="text-slate-800 font-medium">
                          {r.particulars}
                        </div>
                        {r.refNumber && (
                          <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                            Ref: <span className="font-semibold">{r.refNumber}</span>
                          </div>
                        )}
                      </td>

                      {/* Payment Mode */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-center whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-2xs ${
                            r.paymentMode === 'Cash'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : r.paymentMode.includes('UPI')
                              ? 'bg-sky-100 text-sky-900 border border-sky-300'
                              : r.paymentMode.includes('NEFT')
                              ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                              : 'bg-purple-100 text-purple-900 border border-purple-300'
                          }`}
                        >
                          {r.paymentMode}
                        </span>
                      </td>

                      {/* Amount (Green) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-right font-mono font-black text-emerald-700 text-xs whitespace-nowrap">
                        + {formatIndianCurrency(r.moneyIn)}
                      </td>

                      {/* Received By */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 text-slate-700 text-[11px] whitespace-nowrap font-medium">
                        {r.recordedBy}
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {r.proofPhoto && (
                            <button
                              type="button"
                              onClick={() => setPreviewPhotoTxn(r)}
                              className="rounded-full p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                              title="View Uploaded Proof Photo"
                            >
                              <Camera className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedReceiptForPrint(r)}
                            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                            title="View & Print Receipt Slip"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedReceiptForPrint(r)}
                            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-700 transition-colors"
                            title="View Voucher Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditTargetTxn(r)}
                            className="rounded-full p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors cursor-pointer"
                            title="Edit receipt"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          {(activeRole === 'Admin' || r.date === getTodayISO()) && (
                            <button
                              type="button"
                              onClick={() => setDeleteTargetTxn(r)}
                              className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                              title={activeRole === 'Admin' ? 'Delete receipt' : "Delete today's receipt (notifies Admin)"}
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
                  <td colSpan={11} className="py-12 text-center text-slate-500">
                    <p className="text-sm font-semibold text-slate-700">
                      No matching receipts found
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click "+ New Receipt" to record a customer chit collection.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>

            {/* Table Footer with Subtotals */}
            {paginatedReceipts.length > 0 && (
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50/90 font-bold text-slate-800">
                  <td colSpan={8} className="py-3 px-3.5 text-right uppercase text-[11px] tracking-wider border-r border-slate-100">
                    Page Collections Subtotal:
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono text-emerald-800 border-r border-slate-100 whitespace-nowrap">
                    + {formatIndianCurrency(
                      paginatedReceipts.reduce((acc, r) => acc + r.moneyIn, 0)
                    )}
                  </td>
                  <td colSpan={2} className="py-3 px-3.5 text-[11px] text-slate-500 font-normal">
                    {paginatedReceipts.length} vouchers displayed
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
            of <span className="font-bold text-slate-900">{totalEntries}</span> receipts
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
                    ? 'bg-emerald-700 text-white shadow-2xs font-bold'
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

      {/* New Receipt Modal */}
      <NewReceiptModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onSaved={handleReceiptSaved}
      />

      {/* Print Slip Modal */}
      <PrintReceiptModal
        receipt={selectedReceiptForPrint}
        onClose={() => setSelectedReceiptForPrint(null)}
      />

      {/* Proof Photo Viewer */}
      <PhotoPreviewModal
        photoUrl={previewPhotoTxn?.proofPhoto || null}
        title={`${previewPhotoTxn?.customerName || 'Receipt'} — Proof Photo`}
        subtitle={previewPhotoTxn?.receiptNumber || previewPhotoTxn?.id}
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
