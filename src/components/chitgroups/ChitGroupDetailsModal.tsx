import React, { useState, useMemo } from 'react';
import {
  X,
  Layers,
  Calendar,
  Ticket,
  Plus,
  Edit2,
  Receipt,
  Award,
} from 'lucide-react';
import { ChitGroup, ChitTicket } from '@/data/mockChitGroups';
import { useAccounting } from '@/context/AccountingContext';
import { formatIndianCurrency, formatDateToIndian } from '@/utils/formatters';

interface ChitGroupDetailsModalProps {
  group: ChitGroup | null;
  onClose: () => void;
  onEditGroup: (group: ChitGroup) => void;
  onAssignTicket: (groupCode: string, ticketNumber?: string) => void;
  onQuickReceipt: (groupCode: string, ticket: ChitTicket) => void;
}

type TabType = 'TICKETS' | 'SCHEDULE' | 'PAYMENTS';

export const ChitGroupDetailsModal: React.FC<ChitGroupDetailsModalProps> = ({
  group,
  onClose,
  onEditGroup,
  onAssignTicket,
  onQuickReceipt,
}) => {
  const { transactions, vacateTicket, toggleTicketPrized } = useAccounting();
  const [activeTab, setActiveTab] = useState<TabType>('TICKETS');
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'ALL' | 'Allocated' | 'Available' | 'Prized'>('ALL');

  if (!group) return null;

  // Filter transactions for this chit group
  const groupReceipts = useMemo(() => {
    return transactions.filter(
      (t) =>
        t.type === 'RECEIPT' &&
        t.chitGroup.toLowerCase().trim() === group.groupCode.toLowerCase().trim()
    );
  }, [transactions, group.groupCode]);

  // Map each ticket number to its total collections paid
  const ticketPaidMap = useMemo(() => {
    const map = new Map<string, number>();
    groupReceipts.forEach((r) => {
      const tNum = r.ticketNumber?.trim().toUpperCase();
      if (tNum) {
        const cur = map.get(tNum) || 0;
        map.set(tNum, cur + r.moneyIn);
      }
    });
    return map;
  }, [groupReceipts]);

  // Aggregate totals
  const totalCollectionsReceived = useMemo(() => {
    return groupReceipts.reduce((sum, r) => sum + r.moneyIn, 0);
  }, [groupReceipts]);

  const allocatedTickets = group.tickets.filter((t) => t.status === 'Allocated');
  const availableTickets = group.tickets.filter((t) => t.status === 'Available');
  const prizedTickets = group.tickets.filter((t) => t.isPrized);

  // Approximate elapsed months based on commencement date to today (2026-11-25)
  const elapsedMonths = useMemo(() => {
    const start = new Date(group.startDate);
    const today = new Date('2026-11-25');
    if (isNaN(start.getTime())) return 1;
    const diffYears = today.getFullYear() - start.getFullYear();
    const diffMonths = today.getMonth() - start.getMonth() + diffYears * 12 + 1;
    return Math.max(1, Math.min(diffMonths, group.durationMonths));
  }, [group.startDate, group.durationMonths]);

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    return group.tickets.filter((t) => {
      if (ticketStatusFilter === 'Allocated' && t.status !== 'Allocated') return false;
      if (ticketStatusFilter === 'Available' && t.status !== 'Available') return false;
      if (ticketStatusFilter === 'Prized' && !t.isPrized) return false;

      if (ticketSearch.trim() !== '') {
        const q = ticketSearch.toLowerCase().trim();
        const matchesNum = t.ticketNumber.toLowerCase().includes(q);
        const matchesName = t.customerName?.toLowerCase().includes(q) || false;
        const matchesPhone = t.customerPhone?.includes(q) || false;
        const matchesId = t.customerId?.toLowerCase().includes(q) || false;
        return matchesNum || matchesName || matchesPhone || matchesId;
      }
      return true;
    });
  }, [group.tickets, ticketStatusFilter, ticketSearch]);

  // Provisional installment schedule
  const installmentSchedule = useMemo(() => {
    const schedule = [];
    const start = new Date(group.startDate);

    for (let monthNum = 1; monthNum <= group.durationMonths; monthNum++) {
      const dueDate = new Date(start);
      dueDate.setMonth(dueDate.getMonth() + (monthNum - 1));
      dueDate.setDate(group.monthlyDueDate || 10);

      const expectedCollection = group.totalTickets * group.monthlySubscription;

      schedule.push({
        installmentNumber: monthNum,
        dueDate: dueDate.toISOString().slice(0, 10),
        monthlyDuesPerTicket: group.monthlySubscription,
        expectedCollection,
        status: monthNum < elapsedMonths ? 'Completed' : monthNum === elapsedMonths ? 'Current' : 'Upcoming',
      });
    }
    return schedule;
  }, [group, elapsedMonths]);

  const handleVacateClick = (ticketNum: string, customerName?: string) => {
    if (
      window.confirm(
        `Are you sure you want to vacate Ticket ${ticketNum} currently held by ${customerName || 'this subscriber'}? The ticket will become available for reallocation.`
      )
    ) {
      vacateTicket(group.groupCode, ticketNum);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-5xl max-h-[94vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white font-bold text-base shadow-xs">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">{group.groupCode}</h2>
                <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded-full">
                  {formatIndianCurrency(group.chitValue)}
                </span>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                    group.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : group.status === 'Upcoming'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}
                >
                  {group.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Duration: <strong className="text-slate-700">{group.durationMonths} Months</strong> &bull; Gross Monthly:{' '}
                <strong className="text-emerald-700 font-mono">₹ {group.monthlySubscription.toLocaleString('en-IN')}</strong> &bull;
                Ref: <span className="font-mono text-slate-600">{group.regRefNumber}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onAssignTicket(group.groupCode)}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              <Ticket className="h-4 w-4" />
              <span>+ Assign Ticket</span>
            </button>
            <button
              onClick={() => onEditGroup(group)}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
            >
              <Edit2 className="h-3.5 w-3.5 text-slate-500" />
              <span>Edit Scheme</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors ml-1"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Overview Metric Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-6 pb-0">
          <div className="rounded-2xl border border-blue-200/80 bg-blue-50/50 p-4 shadow-xs">
            <div className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">
              Ticket Occupancy
            </div>
            <div className="mt-1 text-lg font-mono font-bold text-blue-700">
              {allocatedTickets.length} / {group.totalTickets}
            </div>
            <div className="text-[10px] text-blue-600 mt-0.5">
              {availableTickets.length} vacant slot(s) remaining
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 shadow-xs">
            <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
              Total Collections Received
            </div>
            <div className="mt-1 text-lg font-mono font-bold text-emerald-700">
              {formatIndianCurrency(totalCollectionsReceived)}
            </div>
            <div className="text-[10px] text-emerald-600 mt-0.5">
              Across {groupReceipts.length} recorded receipt(s)
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 shadow-xs">
            <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
              Auction Cycle Standing
            </div>
            <div className="mt-1 text-lg font-mono font-bold text-amber-800">
              Month {elapsedMonths} of {group.durationMonths}
            </div>
            <div className="text-[10px] text-amber-700 mt-0.5">
              {prizedTickets.length} subscriber(s) prized
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 shadow-xs">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Scheme Timeline
            </div>
            <div className="mt-1 text-xs font-mono font-bold text-slate-800">
              {formatDateToIndian(group.startDate)} ➔ {formatDateToIndian(group.endDate)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              Monthly due date: {group.monthlyDueDate}th of month
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-4 border-b border-slate-200/80 flex items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('TICKETS')}
              type="button"
              className={`pb-2.5 px-3 text-xs font-bold transition-colors border-b-2 flex items-center gap-1.5 ${
                activeTab === 'TICKETS'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Ticket className="h-4 w-4" />
              <span>Ticket Allocations ({group.tickets.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('SCHEDULE')}
              type="button"
              className={`pb-2.5 px-3 text-xs font-bold transition-colors border-b-2 flex items-center gap-1.5 ${
                activeTab === 'SCHEDULE'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Calendar className="h-4 w-4" />
              <span>Installment Schedule ({group.durationMonths} Mos)</span>
            </button>

            <button
              onClick={() => setActiveTab('PAYMENTS')}
              type="button"
              className={`pb-2.5 px-3 text-xs font-bold transition-colors border-b-2 flex items-center gap-1.5 ${
                activeTab === 'PAYMENTS'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Receipt className="h-4 w-4" />
              <span>Payment History ({groupReceipts.length})</span>
            </button>
          </div>

          {activeTab === 'TICKETS' && (
            <div className="flex items-center gap-2 pb-2">
              <input
                type="text"
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
                placeholder="Search ticket # or member..."
                className="rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600 w-48 shadow-2xs"
              />
              <select
                value={ticketStatusFilter}
                onChange={(e) => setTicketStatusFilter(e.target.value as any)}
                className="rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none shadow-2xs"
              >
                <option value="ALL">All Slots</option>
                <option value="Allocated">Occupied Only</option>
                <option value="Available">Available (Vacant)</option>
                <option value="Prized">Prized Members</option>
              </select>
            </div>
          )}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 text-xs bg-slate-50/50">
          {/* TAB 1: TICKETS GRID & TABLE */}
          {activeTab === 'TICKETS' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
                <table className="w-full text-left text-xs divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 w-20">Ticket #</th>
                      <th className="py-2.5 px-3">Subscriber Name & Contact</th>
                      <th className="py-2.5 px-3 w-24 text-center">Slot Status</th>
                      <th className="py-2.5 px-3 w-28 text-center">Prized Standing</th>
                      <th className="py-2.5 px-3 text-right w-28">Total Paid (₹)</th>
                      <th className="py-2.5 px-3 text-right w-32">Outstanding (₹)</th>
                      <th className="py-2.5 px-3 text-center w-36">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredTickets.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400">
                          No ticket slots matching filter.
                        </td>
                      </tr>
                    ) : (
                      filteredTickets.map((t) => {
                        const totalPaid = ticketPaidMap.get(t.ticketNumber.toUpperCase()) || 0;
                        const provisionalDues = elapsedMonths * group.monthlySubscription;
                        const outstanding =
                          t.status === 'Allocated' ? Math.max(0, provisionalDues - totalPaid) : 0;

                        return (
                          <tr key={t.ticketNumber} className="hover:bg-slate-50 transition-colors">
                            {/* Ticket Number */}
                            <td className="py-2 px-3 font-mono font-bold text-blue-700 whitespace-nowrap">
                              {t.ticketNumber}
                            </td>

                            {/* Subscriber */}
                            <td className="py-2 px-3">
                              {t.status === 'Allocated' ? (
                                <div>
                                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                    <span>{t.customerName}</span>
                                    {t.customerId && (
                                      <span className="text-[10px] font-mono text-blue-700 bg-blue-50 px-1 py-0.2 rounded border border-blue-200">
                                        {t.customerId}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono">
                                    +91 {t.customerPhone || '—'}
                                  </div>
                                </div>
                              ) : (
                                <span className="italic text-slate-400">
                                  — Vacant Slot (Ready for Assignment) —
                                </span>
                              )}
                            </td>

                            {/* Slot Status */}
                            <td className="py-2 px-3 text-center whitespace-nowrap">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                                  t.status === 'Allocated'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                {t.status}
                              </span>
                            </td>

                            {/* Prized Status */}
                            <td className="py-2 px-3 text-center whitespace-nowrap">
                              {t.status === 'Allocated' ? (
                                <button
                                  type="button"
                                  onClick={() => toggleTicketPrized(group.groupCode, t.ticketNumber)}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                                    t.isPrized
                                      ? 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                                  }`}
                                  title="Click to toggle Prized / Non-Prized status"
                                >
                                  {t.isPrized ? (
                                    <>
                                      <Award className="h-3 w-3 text-purple-600" />
                                      <span>Prized</span>
                                    </>
                                  ) : (
                                    <span>Non-Prized</span>
                                  )}
                                </button>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>

                            {/* Total Paid */}
                            <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                              {t.status === 'Allocated' ? formatIndianCurrency(totalPaid) : '—'}
                            </td>

                            {/* Outstanding */}
                            <td className="py-2 px-3 text-right font-mono whitespace-nowrap">
                              {t.status === 'Allocated' ? (
                                outstanding > 0 ? (
                                  <span className="font-bold text-rose-700">
                                    {formatIndianCurrency(outstanding)}
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                    Upto Date
                                  </span>
                                )
                              ) : (
                                <span className="text-slate-300">N/A</span>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="py-2 px-3 text-center whitespace-nowrap">
                              {t.status === 'Available' ? (
                                <button
                                  type="button"
                                  onClick={() => onAssignTicket(group.groupCode, t.ticketNumber)}
                                  className="inline-flex items-center gap-1 rounded bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700 transition-colors shadow-2xs"
                                >
                                  <Plus className="h-3 w-3" />
                                  <span>Assign</span>
                                </button>
                              ) : (
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => onQuickReceipt(group.groupCode, t)}
                                    className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
                                    title="Record payment receipt for this ticket"
                                  >
                                    <Receipt className="h-3 w-3" />
                                    <span>+ Receipt</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleVacateClick(t.ticketNumber, t.customerName)}
                                    className="rounded p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                    title="Vacate ticket slot"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: PROVISIONAL INSTALLMENT SCHEDULE */}
          {activeTab === 'SCHEDULE' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-blue-50/60 border border-blue-200/80 p-4 text-blue-900 text-xs">
                <strong>Provisional Monthly Installment Schedule:</strong> Gross monthly subscription is{' '}
                <strong>₹ {group.monthlySubscription.toLocaleString('en-IN')}</strong> per ticket across{' '}
                <strong>{group.durationMonths} months</strong>. Statutory auction dividends and foreman commission
                disbursements will be verified in Brick 1.10.
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
                <table className="w-full text-left text-xs divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 w-24">Installment #</th>
                      <th className="py-2.5 px-3 w-32">Monthly Due Date</th>
                      <th className="py-2.5 px-3 text-right">Gross Due / Ticket (₹)</th>
                      <th className="py-2.5 px-3 text-right">Pot Expected Total (₹)</th>
                      <th className="py-2.5 px-3 text-center w-28">Timeline Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {installmentSchedule.map((s) => (
                      <tr key={s.installmentNumber} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2 px-3 font-mono font-bold text-blue-700">
                          Month {s.installmentNumber}
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-700">
                          {formatDateToIndian(s.dueDate)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                          {formatIndianCurrency(s.monthlyDuesPerTicket)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                          {formatIndianCurrency(s.expectedCollection)}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                              s.status === 'Completed'
                                ? 'bg-slate-100 text-slate-600 border-slate-200'
                                : s.status === 'Current'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: GROUP PAYMENT RECEIPTS HISTORY */}
          {activeTab === 'PAYMENTS' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
                <table className="w-full text-left text-xs divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3">Date & Time</th>
                      <th className="py-2.5 px-3">Receipt #</th>
                      <th className="py-2.5 px-3">Ticket #</th>
                      <th className="py-2.5 px-3">Subscriber Name</th>
                      <th className="py-2.5 px-3">Payment Mode</th>
                      <th className="py-2.5 px-3">Ref / UTR #</th>
                      <th className="py-2.5 px-3 text-right">Credit (₹)</th>
                      <th className="py-2.5 px-3">Recorded By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {groupReceipts.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400 italic">
                          No receipts recorded for this chit group yet. Record a payment via "+ New Receipt".
                        </td>
                      </tr>
                    ) : (
                      groupReceipts.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-2 px-3 whitespace-nowrap">
                            <div className="font-mono font-medium text-slate-900">{formatDateToIndian(r.date)}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{r.time}</div>
                          </td>
                          <td className="py-2 px-3 font-mono font-bold text-blue-700 whitespace-nowrap">
                            {r.receiptNumber || r.id}
                          </td>
                          <td className="py-2 px-3 font-mono font-bold text-slate-800 whitespace-nowrap">
                            {r.ticketNumber || '—'}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-900">{r.customerName}</td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                              {r.paymentMode}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-600 whitespace-nowrap">
                            {r.refNumber || '—'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                            {formatIndianCurrency(r.moneyIn)}
                          </td>
                          <td className="py-2 px-3 text-slate-500 whitespace-nowrap">{r.recordedBy}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
