import React, { useState, useMemo } from 'react';
import {
  Layers,
  Plus,
  Download,
  Coins,
  CheckCircle2,
  Eye,
  Edit2,
  Ticket,
  Search,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { useAccounting } from '@/context/AccountingContext';
import { ChitGroup, ChitTicket } from '@/data/mockChitGroups';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency, formatDateToIndian } from '@/utils/formatters';
import { exportToCSV } from '@/utils/csvExport';

// Modals
import { CreateChitGroupModal } from '@/components/chitgroups/CreateChitGroupModal';
import { AssignTicketModal } from '@/components/chitgroups/AssignTicketModal';
import { ChitGroupDetailsModal } from '@/components/chitgroups/ChitGroupDetailsModal';
import { NewReceiptModal } from '@/components/receipts/NewReceiptModal';
import { PrintReceiptModal } from '@/components/receipts/PrintReceiptModal';

type StatusFilterType = 'ALL' | 'Active' | 'Upcoming' | 'Completed';

export const ChitGroupsPage: React.FC = () => {
  const { chitGroups, customers } = useAccounting();

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [groupToEdit, setGroupToEdit] = useState<ChitGroup | null>(null);
  const [selectedGroupDetails, setSelectedGroupDetails] = useState<ChitGroup | null>(null);

  // Assign Ticket Modal
  const [assignGroupCode, setAssignGroupCode] = useState<string | null>(null);
  const [preselectedTicket, setPreselectedTicket] = useState<string | null>(null);

  // Quick Receipt Modal for a specific ticket
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [receiptCustomer, setReceiptCustomer] = useState<any>(null);
  const [printReceiptTxn, setPrintReceiptTxn] = useState<Transaction | null>(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('ALL');
  const [durationFilter, setDurationFilter] = useState<string>('ALL');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Calculate summary metrics
  const metrics = useMemo(() => {
    const total = chitGroups.length;
    const active = chitGroups.filter((g) => g.status === 'Active').length;
    const completed = chitGroups.filter((g) => g.status === 'Completed').length;

    // Unique active subscribers holding allocated tickets in active groups
    const subscriberSet = new Set<string>();
    chitGroups
      .filter((g) => g.status === 'Active')
      .forEach((g) => {
        g.tickets.forEach((t) => {
          if (t.status === 'Allocated' && t.customerId) {
            subscriberSet.add(t.customerId);
          }
        });
      });

    return {
      total,
      active,
      completed,
      activeSubscribers: subscriberSet.size,
    };
  }, [chitGroups]);

  // Filtered Chit Groups
  const filteredChitGroups = useMemo(() => {
    return chitGroups.filter((g) => {
      if (statusFilter !== 'ALL' && g.status !== statusFilter) return false;

      if (durationFilter !== 'ALL') {
        const d = g.durationMonths;
        if (durationFilter === '25' && d > 25) return false;
        if (durationFilter === '40' && d !== 40) return false;
        if (durationFilter === '50' && d !== 50) return false;
      }

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchCode = g.groupCode.toLowerCase().includes(q);
        const matchRef = g.regRefNumber.toLowerCase().includes(q);
        const matchValue = String(g.chitValue).includes(q);
        return matchCode || matchRef || matchValue;
      }

      return true;
    });
  }, [chitGroups, statusFilter, durationFilter, searchQuery]);

  // Pagination
  const totalPages = Math.ceil(filteredChitGroups.length / itemsPerPage) || 1;
  const paginatedGroups = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredChitGroups.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredChitGroups, currentPage, itemsPerPage]);

  // Handlers
  const handleOpenCreate = () => {
    setGroupToEdit(null);
    setIsCreateModalOpen(true);
  };

  const handleOpenEdit = (group: ChitGroup) => {
    setGroupToEdit(group);
    setIsCreateModalOpen(true);
  };

  const handleOpenDetails = (group: ChitGroup) => {
    setSelectedGroupDetails(group);
  };

  const handleOpenAssignTicket = (groupCode: string, ticketNum?: string) => {
    setAssignGroupCode(groupCode);
    setPreselectedTicket(ticketNum || null);
  };

  const handleQuickReceiptForTicket = (groupCode: string, ticket: ChitTicket) => {
    // Find customer object
    const cust = customers.find((c) => c.id === ticket.customerId);
    const group = chitGroups.find((g) => g.groupCode === groupCode);

    if (cust && group) {
      setReceiptCustomer({
        ...cust,
        chitGroup: groupCode,
        ticketNumber: ticket.ticketNumber,
        monthlyInstallment: group.monthlySubscription,
      });
      setIsReceiptModalOpen(true);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setDurationFilter('ALL');
    setCurrentPage(1);
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Group Code',
      'Chit Value (INR)',
      'Duration (Months)',
      'Monthly Subscription (INR)',
      'Total Tickets',
      'Allocated Tickets',
      'Available Tickets',
      'Start Date',
      'End Date',
      'Monthly Due Date',
      'Registration Ref #',
      'Status',
    ];

    const rows = filteredChitGroups.map((g) => {
      const allocated = g.tickets.filter((t) => t.status === 'Allocated').length;
      const available = g.totalTickets - allocated;
      return [
        g.groupCode,
        g.chitValue,
        g.durationMonths,
        g.monthlySubscription,
        g.totalTickets,
        allocated,
        available,
        g.startDate,
        g.endDate,
        `${g.monthlyDueDate}th of month`,
        g.regRefNumber,
        g.status,
      ];
    });

    exportToCSV(`skc_chit_schemes_register_${new Date().toISOString().slice(0, 10)}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <PageHeader
        title="Chit Groups & Scheme Registry"
        subtitle="Manage chit fund schemes, ticket slots, subscriber allocations, and monthly collection registers."
        breadcrumbs={[{ label: 'Chit Operations' }, { label: 'Chit Groups' }]}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-all"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={handleOpenCreate}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>+ Create Chit Group</span>
            </button>
          </div>
        }
      />

      {/* 2. Summary Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Chit Groups"
          value={metrics.total.toString()}
          subtitle="Formed & registered schemes"
          icon={Layers}
          accentColor="blue"
        />
        <MetricCard
          title="Active Chit Groups"
          value={metrics.active.toString()}
          subtitle="Currently running auctions"
          icon={Coins}
          accentColor="emerald"
        />
        <MetricCard
          title="Completed Chit Groups"
          value={metrics.completed.toString()}
          subtitle="Fully audited & closed"
          icon={CheckCircle2}
          accentColor="amber"
        />
        <MetricCard
          title="Total Active Subscribers"
          value={metrics.activeSubscribers.toString()}
          subtitle="Holding active tickets"
          icon={Ticket}
          accentColor="purple"
        />
      </div>

      {/* 3. Filter Bar */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by group code (e.g. SK-001, SKC-5L-50M), sanction reference, or value..."
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9.5 pr-4 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/10 shadow-xs transition-all"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilterType);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">All Scheme Status</option>
              <option value="Active">Active Only</option>
              <option value="Upcoming">Upcoming Only</option>
              <option value="Completed">Completed Only</option>
            </select>

            {/* Duration Filter */}
            <select
              value={durationFilter}
              onChange={(e) => {
                setDurationFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">All Durations</option>
              <option value="25">≤ 25 Months</option>
              <option value="40">40 Months</option>
              <option value="50">50 Months</option>
            </select>

            {/* Reset Filters */}
            <button
              onClick={handleResetFilters}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 shadow-xs transition-colors"
              title="Reset all filters"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Filter Badges & Results count */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <div>
            Showing <span className="font-bold text-slate-900">{filteredChitGroups.length}</span> scheme(s)
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="inline-block h-2 w-2 rounded-full bg-blue-500" />
            <span>Click any scheme row to view ticket list, occupancy and installment schedule</span>
          </div>
        </div>
      </div>

      {/* 4. Chit Groups Data Table */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs divide-y divide-slate-200">
            <thead className="bg-slate-200/90 text-[11px] font-bold text-slate-800 uppercase tracking-wider sticky top-0 border-b-2 border-slate-300">
              <tr>
                <th className="py-3 px-3.5 w-28 border-r border-slate-200">Group Code</th>
                <th className="py-3 px-3.5 text-right w-32 border-r border-slate-200">Chit Value</th>
                <th className="py-3 px-3.5 text-center w-24 border-r border-slate-200">Duration</th>
                <th className="py-3 px-3.5 text-right w-32 border-r border-slate-200">Monthly Sub.</th>
                <th className="py-3 px-3.5 text-center w-24 border-r border-slate-200">Total Tkts</th>
                <th className="py-3 px-3.5 text-center w-24 border-r border-slate-200">Allocated</th>
                <th className="py-3 px-3.5 text-center w-24 border-r border-slate-200">Available</th>
                <th className="py-3 px-3.5 text-center w-28 border-r border-slate-200">Start Date</th>
                <th className="py-3 px-3.5 text-center w-28 border-r border-slate-200">End Date</th>
                <th className="py-3 px-3.5 text-center w-24 border-r border-slate-200">Status</th>
                <th className="py-3 px-3.5 text-center w-36">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-medium">
              {paginatedGroups.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Layers className="h-8 w-8 text-slate-300" />
                      <span className="font-semibold text-slate-600">No chit schemes found</span>
                      <span className="text-xs text-slate-400">
                        Adjust search filters or create a new scheme using "+ Create Chit Group".
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedGroups.map((g) => {
                  const allocated = g.tickets.filter((t) => t.status === 'Allocated').length;
                  const available = g.totalTickets - allocated;

                  return (
                    <tr
                      key={g.id || g.groupCode}
                      className="even:bg-slate-50/70 odd:bg-white hover:bg-indigo-50/70 transition-colors group cursor-pointer"
                      onClick={() => handleOpenDetails(g)}
                    >
                      {/* Group Code */}
                      <td className="py-3 px-3.5 whitespace-nowrap border-r border-slate-200">
                        <span className="inline-block font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded-full text-[11px]">
                          {g.groupCode}
                        </span>
                      </td>

                      {/* Chit Value */}
                      <td className="py-3 px-3.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap border-r border-slate-200">
                        {formatIndianCurrency(g.chitValue)}
                      </td>

                      {/* Duration */}
                      <td className="py-3 px-3.5 text-center whitespace-nowrap border-r border-slate-200">
                        <span className="font-mono text-slate-700">{g.durationMonths} Mos</span>
                      </td>

                      {/* Monthly Subscription */}
                      <td className="py-3 px-3.5 text-right font-mono font-bold text-emerald-700 whitespace-nowrap border-r border-slate-200">
                        {formatIndianCurrency(g.monthlySubscription)}
                      </td>

                      {/* Total Tickets */}
                      <td className="py-3 px-3.5 text-center font-mono font-semibold text-slate-700 whitespace-nowrap border-r border-slate-200">
                        {g.totalTickets}
                      </td>

                      {/* Allocated Tickets */}
                      <td className="py-3 px-3.5 text-center whitespace-nowrap border-r border-slate-200">
                        <span className="inline-block font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200/80">
                          {allocated}
                        </span>
                      </td>

                      {/* Available Tickets */}
                      <td className="py-3 px-3.5 text-center whitespace-nowrap border-r border-slate-200">
                        <span
                          className={`inline-block font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                            available > 0
                              ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                              : 'text-slate-400 bg-slate-100 border-slate-200'
                          }`}
                        >
                          {available}
                        </span>
                      </td>

                      {/* Start Date */}
                      <td className="py-3 px-3.5 text-center font-mono text-slate-600 whitespace-nowrap border-r border-slate-200">
                        {formatDateToIndian(g.startDate)}
                      </td>

                      {/* End Date */}
                      <td className="py-3 px-3.5 text-center font-mono text-slate-600 whitespace-nowrap border-r border-slate-200">
                        {formatDateToIndian(g.endDate)}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3.5 text-center whitespace-nowrap border-r border-slate-200">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            g.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : g.status === 'Upcoming'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {g.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td
                        className="py-3 px-3.5 text-center whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenDetails(g)}
                            type="button"
                            className="rounded-full p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                            title="View Scheme Details & Ticket Grid"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleOpenAssignTicket(g.groupCode)}
                            type="button"
                            className="rounded-full p-1.5 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
                            title="Assign Customer to Available Ticket"
                          >
                            <Ticket className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(g)}
                            type="button"
                            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                            title="Edit Scheme Parameters"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 5. Pagination Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t-2 border-slate-300 bg-slate-100/90 px-4 py-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 font-medium shadow-xs focus:outline-none"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span>
              Page <strong className="text-slate-900">{currentPage}</strong> of{' '}
              <strong className="text-slate-900">{totalPages}</strong>
            </span>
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
                <span>Prev</span>
              </button>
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
      </div>

      {/* Modals */}
      {/* 1. Create / Edit Chit Group Modal */}
      <CreateChitGroupModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        groupToEdit={groupToEdit}
        onSaved={(savedGroup) => {
          setIsCreateModalOpen(false);
          if (selectedGroupDetails && selectedGroupDetails.groupCode === savedGroup.groupCode) {
            setSelectedGroupDetails(savedGroup);
          }
        }}
      />

      {/* 2. Assign Ticket Modal */}
      {assignGroupCode && (
        <AssignTicketModal
          isOpen={!!assignGroupCode}
          onClose={() => {
            setAssignGroupCode(null);
            setPreselectedTicket(null);
          }}
          groupCode={assignGroupCode}
          preselectedTicket={preselectedTicket}
          onAssigned={(_tNum, _cId) => {
            setAssignGroupCode(null);
            setPreselectedTicket(null);
            // Refresh details if open
            if (selectedGroupDetails && selectedGroupDetails.groupCode === assignGroupCode) {
              const refreshed = chitGroups.find((g) => g.groupCode === assignGroupCode);
              if (refreshed) setSelectedGroupDetails(refreshed);
            }
          }}
        />
      )}

      {/* 3. Chit Group Details Modal */}
      {selectedGroupDetails && (
        <ChitGroupDetailsModal
          group={chitGroups.find((g) => g.groupCode === selectedGroupDetails.groupCode) || selectedGroupDetails}
          onClose={() => setSelectedGroupDetails(null)}
          onEditGroup={(grp) => {
            handleOpenEdit(grp);
          }}
          onAssignTicket={(grpCode, tNum) => {
            handleOpenAssignTicket(grpCode, tNum);
          }}
          onQuickReceipt={(grpCode, ticket) => {
            handleQuickReceiptForTicket(grpCode, ticket);
          }}
        />
      )}

      {/* 4. Quick Receipt Modal */}
      <NewReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => {
          setIsReceiptModalOpen(false);
          setReceiptCustomer(null);
        }}
        initialCustomer={receiptCustomer}
        onSaved={(savedTxn, shouldPrint) => {
          setIsReceiptModalOpen(false);
          setReceiptCustomer(null);
          if (shouldPrint) {
            setPrintReceiptTxn(savedTxn);
          }
        }}
      />

      {/* 5. Print Receipt Slip Modal */}
      <PrintReceiptModal
        receipt={printReceiptTxn}
        onClose={() => setPrintReceiptTxn(null)}
      />
    </div>
  );
};
