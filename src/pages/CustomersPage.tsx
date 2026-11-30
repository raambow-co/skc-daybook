import React, { useState, useMemo } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  Search,
  Download,
  Eye,
  Edit2,
  Receipt,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { useAccounting } from '@/context/AccountingContext';
import { Customer } from '@/data/mockCustomers';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency, formatDateToIndian } from '@/utils/formatters';
import { exportToCSV } from '@/utils/csvExport';

// Modals
import { AddCustomerModal } from '@/components/customers/AddCustomerModal';
import { CustomerProfileModal } from '@/components/customers/CustomerProfileModal';
import { PrintCustomerStatementModal } from '@/components/customers/PrintCustomerStatementModal';
import { NewReceiptModal } from '@/components/receipts/NewReceiptModal';
import { PrintReceiptModal } from '@/components/receipts/PrintReceiptModal';

type StatusFilterType = 'ALL' | 'Active' | 'Inactive';
type KycFilterType = 'ALL' | 'Verified' | 'Pending Document' | 'Under Review';

export const CustomersPage: React.FC = () => {
  const { customers, chitGroups, transactions, toggleCustomerStatus } = useAccounting();

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [customerToEdit, setCustomerToEdit] = useState<Customer | null>(null);
  const [selectedProfileCustomer, setSelectedProfileCustomer] = useState<Customer | null>(null);
  const [statementCustomer, setStatementCustomer] = useState<Customer | null>(null);

  // Quick Receipt Modal for specific customer
  const [receiptCustomer, setReceiptCustomer] = useState<Customer | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [printReceiptTxn, setPrintReceiptTxn] = useState<Transaction | null>(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('ALL');
  const [chitGroupFilter, setChitGroupFilter] = useState<string>('ALL');
  const [kycFilter, setKycFilter] = useState<KycFilterType>('ALL');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Calculate customer dynamic statistics
  const metrics = useMemo(() => {
    const total = customers.length;
    const active = customers.filter((c) => c.status === 'Active').length;
    const inactive = customers.filter((c) => c.status === 'Inactive').length;
    // New customers in November 2026
    const thisMonth = customers.filter((c) => c.registrationDate.startsWith('2026-11')).length;

    return { total, active, inactive, thisMonth };
  }, [customers]);

  // Map each customer to their aggregated collections
  const customerPaidMap = useMemo(() => {
    const map = new Map<string, number>();

    transactions.forEach((t) => {
      if (t.type === 'RECEIPT') {
        const nameLower = t.customerName.toLowerCase().trim();
        customers.forEach((c) => {
          const cNameLower = c.name.toLowerCase().trim();
          if (nameLower.includes(cNameLower) || cNameLower.includes(nameLower)) {
            const cur = map.get(c.id) || 0;
            map.set(c.id, cur + t.moneyIn);
          }
        });
      }
    });

    return map;
  }, [transactions, customers]);

  // Filtered customer list
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      // Status filter
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;

      // KYC filter
      if (kycFilter !== 'ALL' && c.kycStatus !== kycFilter) return false;

      // Chit group filter
      if (chitGroupFilter !== 'ALL') {
        const matchesGroup =
          c.chitGroup === chitGroupFilter ||
          c.subscriptions?.some((s) => s.chitGroup === chitGroupFilter);
        if (!matchesGroup) return false;
      }

      // Search query (name, phone, id, city, father/spouse)
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = c.name.toLowerCase().includes(q);
        const matchesPhone = c.phone.includes(q) || (c.altPhone && c.altPhone.includes(q));
        const matchesId = c.id.toLowerCase().includes(q);
        const matchesCity = c.city.toLowerCase().includes(q) || c.district.toLowerCase().includes(q);
        const matchesFather = c.fatherOrSpouseName.toLowerCase().includes(q);
        const matchesChit = c.subscriptions?.some(
          (s) => s.chitGroup.toLowerCase().includes(q) || s.ticketNumber.toLowerCase().includes(q)
        );

        if (!matchesName && !matchesPhone && !matchesId && !matchesCity && !matchesFather && !matchesChit) {
          return false;
        }
      }

      return true;
    });
  }, [customers, statusFilter, kycFilter, chitGroupFilter, searchQuery]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage) || 1;
  const paginatedCustomers = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredCustomers.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredCustomers, currentPage, itemsPerPage]);

  // Handlers
  const handleOpenAdd = () => {
    setCustomerToEdit(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (customer: Customer) => {
    setCustomerToEdit(customer);
    setIsAddModalOpen(true);
  };

  const handleOpenProfile = (customer: Customer) => {
    setSelectedProfileCustomer(customer);
  };

  const handleOpenStatement = (customer: Customer) => {
    setStatementCustomer(customer);
  };

  const handleQuickReceipt = (customer: Customer) => {
    setReceiptCustomer(customer);
    setIsReceiptModalOpen(true);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setChitGroupFilter('ALL');
    setKycFilter('ALL');
    setCurrentPage(1);
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Customer ID',
      'Customer Name',
      'Father / Spouse',
      'Mobile Number',
      'Alternative Mobile',
      'Email',
      'Village / City',
      'District',
      'PIN Code',
      'Chit Subscriptions',
      'Total Amount Paid (INR)',
      'Outstanding Amount',
      'Nominee Name',
      'Nominee Relationship',
      'Registration Date',
      'KYC Status',
      'Account Status',
    ];

    const rows = filteredCustomers.map((c) => {
      const subStr = c.subscriptions?.map((s) => `${s.chitGroup}:${s.ticketNumber}`).join(' | ') || `${c.chitGroup}:${c.ticketNumber}`;
      const totalPaid = customerPaidMap.get(c.id) || 0;
      return [
        c.id,
        c.name,
        c.fatherOrSpouseName,
        c.phone,
        c.altPhone || '',
        c.email || '',
        c.city,
        c.district,
        c.pinCode,
        subStr,
        totalPaid,
        'Schedule Pending',
        c.nomineeName,
        c.nomineeRelation,
        c.registrationDate,
        c.kycStatus,
        c.status,
      ];
    });

    exportToCSV(`skc_subscribers_directory_${new Date().toISOString().slice(0, 10)}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <PageHeader
        title="Customer Management & Subscriber Registry"
        subtitle="Maintain registered subscribers, ticket assignments, KYC verification status and customer payment ledgers."
        breadcrumbs={[{ label: 'Chit Operations' }, { label: 'Customers' }]}
      />

      {/* Module Overview Banner */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Customer Management & Subscriber Registry
            </h2>
            <span className="rounded-full bg-blue-100 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
              Subscribers
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Maintain registered subscribers, ticket assignments, KYC verification status and customer payment ledgers.
          </p>
        </div>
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
            onClick={handleOpenAdd}
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-all"
          >
            <UserPlus className="h-4 w-4" />
            <span>+ Add Customer</span>
          </button>
        </div>
      </div>

      {/* 2. Summary Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Customers"
          value={metrics.total.toString()}
          subtitle="Registered subscribers"
          icon={Users}
          accentColor="blue"
        />
        <MetricCard
          title="Active Customers"
          value={metrics.active.toString()}
          subtitle="Currently bidding eligible"
          icon={UserCheck}
          accentColor="emerald"
        />
        <MetricCard
          title="Inactive Customers"
          value={metrics.inactive.toString()}
          subtitle="Suspended / completed"
          icon={UserX}
          accentColor="rose"
        />
        <MetricCard
          title="New Customers This Month"
          value={metrics.thisMonth.toString()}
          subtitle="Enrolled in November 2026"
          icon={Calendar}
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
              placeholder="Search by customer name, mobile number, ID (e.g. CUST-001), village/city..."
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9.5 pr-4 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/10 shadow-xs transition-all"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Chit Group Filter */}
            <select
              value={chitGroupFilter}
              onChange={(e) => {
                setChitGroupFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">All Chit Groups</option>
              {chitGroups.map((g) => (
                <option key={g.groupCode} value={g.groupCode}>
                  {g.groupCode} (₹ {(g.chitValue / 100000).toFixed(0)}L)
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilterType);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">All Status</option>
              <option value="Active">Active Only</option>
              <option value="Inactive">Inactive Only</option>
            </select>

            {/* KYC Filter */}
            <select
              value={kycFilter}
              onChange={(e) => {
                setKycFilter(e.target.value as KycFilterType);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">All KYC Status</option>
              <option value="Verified">Verified</option>
              <option value="Pending Document">Pending Document</option>
              <option value="Under Review">Under Review</option>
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
            Showing <span className="font-bold text-slate-900">{filteredCustomers.length}</span> subscriber(s)
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
            <span>Click any customer to view full profile & statement</span>
          </div>
        </div>
      </div>

      {/* 4. Customer Data Table */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs divide-y divide-slate-200">
            <thead className="bg-slate-200/90 text-[11px] font-bold text-slate-800 uppercase tracking-wider sticky top-0 border-b-2 border-slate-300">
              <tr>
                <th className="py-3 px-3.5 w-24 border-r border-slate-200">Customer ID</th>
                <th className="py-3 px-3.5 border-r border-slate-200">Customer Name</th>
                <th className="py-3 px-3.5 w-32 border-r border-slate-200">Mobile Number</th>
                <th className="py-3 px-3.5 w-36 border-r border-slate-200">Village / City</th>
                <th className="py-3 px-3.5 border-r border-slate-200">Active Chits</th>
                <th className="py-3 px-3.5 text-right w-36 border-r border-slate-200">Total Paid</th>
                <th className="py-3 px-3.5 text-center w-36 border-r border-slate-200">Outstanding</th>
                <th className="py-3 px-3.5 text-center w-28 border-r border-slate-200">Reg. Date</th>
                <th className="py-3 px-3.5 text-center w-24 border-r border-slate-200">Status</th>
                <th className="py-3 px-3.5 text-center w-36">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-medium">
              {paginatedCustomers.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Users className="h-8 w-8 text-slate-300" />
                      <span className="font-semibold text-slate-600">No subscribers found</span>
                      <span className="text-xs text-slate-400">
                        Try adjusting your search criteria or register a new customer using "+ Add Customer".
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map((cust) => {
                  const totalPaid = customerPaidMap.get(cust.id) || 0;
                  const subs = cust.subscriptions && cust.subscriptions.length > 0
                    ? cust.subscriptions
                    : [
                        {
                          chitGroup: cust.chitGroup || 'SKC-5L-50M',
                          ticketNumber: cust.ticketNumber || 'TK-01',
                          monthlyInstallment: cust.monthlyInstallment || 10000,
                          status: 'Active' as const,
                        },
                      ];

                  return (
                    <tr
                      key={cust.id}
                      className="even:bg-slate-50/70 odd:bg-white hover:bg-blue-50/70 transition-colors group cursor-pointer"
                      onClick={() => handleOpenProfile(cust)}
                    >
                      {/* Customer ID */}
                      <td className="py-3 px-3.5 whitespace-nowrap border-r border-slate-200">
                        <span className="inline-block font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded-full text-[11px]">
                          {cust.id}
                        </span>
                      </td>

                      {/* Customer Name */}
                      <td className="py-3 px-3.5 border-r border-slate-200">
                        <div className="font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                          {cust.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          S/o, W/o {cust.fatherOrSpouseName}
                        </div>
                      </td>

                      {/* Mobile Number */}
                      <td className="py-3 px-3.5 whitespace-nowrap border-r border-slate-200">
                        <div className="font-mono font-medium text-slate-900">+91 {cust.phone}</div>
                        {cust.altPhone && (
                          <div className="font-mono text-[10px] text-slate-400">Alt: {cust.altPhone}</div>
                        )}
                      </td>

                      {/* Village / City */}
                      <td className="py-3 px-3.5 border-r border-slate-200">
                        <div className="text-slate-800 font-medium">{cust.city}</div>
                        <div className="text-[10px] text-slate-400">{cust.district}</div>
                      </td>

                      {/* Active Chits */}
                      <td className="py-3 px-3.5 border-r border-slate-200">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {subs.map((s, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200/80 px-2 py-0.5 text-[10px] font-mono font-semibold text-slate-700"
                            >
                              <span>{s.chitGroup}</span>
                              <span className="text-blue-700 font-bold">({s.ticketNumber})</span>
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Total Amount Paid */}
                      <td className="py-3 px-3.5 text-right whitespace-nowrap border-r border-slate-200">
                        <span className="font-mono font-bold text-emerald-700 text-xs">
                          {formatIndianCurrency(totalPaid)}
                        </span>
                      </td>

                      {/* Outstanding Amount */}
                      <td className="py-3 px-3.5 text-center whitespace-nowrap border-r border-slate-200">
                        <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-800">
                          Schedule Pending
                        </span>
                      </td>

                      {/* Registration Date */}
                      <td className="py-3 px-3.5 text-center font-mono text-slate-600 whitespace-nowrap border-r border-slate-200">
                        {formatDateToIndian(cust.registrationDate)}
                      </td>

                      {/* Status Toggle */}
                      <td
                        className="py-3 px-3.5 text-center whitespace-nowrap border-r border-slate-200"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCustomerStatus(cust.id);
                        }}
                      >
                        <button
                          type="button"
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border transition-colors ${
                            cust.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                          }`}
                          title="Click to toggle status"
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              cust.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          <span>{cust.status}</span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td
                        className="py-3 px-3.5 text-center whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenProfile(cust)}
                            type="button"
                            className="rounded-full p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                            title="View Customer Dossier"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(cust)}
                            type="button"
                            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                            title="Edit Customer"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleQuickReceipt(cust)}
                            type="button"
                            className="rounded-full p-1.5 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
                            title="Record Quick Receipt for this Customer"
                          >
                            <Receipt className="h-4 w-4" />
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
      {/* 1. Add / Edit Customer Modal */}
      <AddCustomerModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        customerToEdit={customerToEdit}
        onSaved={(savedCust) => {
          setIsAddModalOpen(false);
          // If profile modal was open, refresh selected customer
          if (selectedProfileCustomer && selectedProfileCustomer.id === savedCust.id) {
            setSelectedProfileCustomer(savedCust);
          }
        }}
      />

      {/* 2. Customer Profile Modal */}
      <CustomerProfileModal
        customer={selectedProfileCustomer}
        onClose={() => setSelectedProfileCustomer(null)}
        onEdit={(cust) => {
          setSelectedProfileCustomer(null);
          handleOpenEdit(cust);
        }}
        onNewReceiptForCustomer={(cust) => {
          setSelectedProfileCustomer(null);
          handleQuickReceipt(cust);
        }}
        onPrintStatement={(cust) => {
          handleOpenStatement(cust);
        }}
      />

      {/* 3. Printable Customer Statement Modal */}
      <PrintCustomerStatementModal
        customer={statementCustomer}
        customerTransactions={transactions.filter((t) => {
          if (!statementCustomer) return false;
          const cName = statementCustomer.name.toLowerCase().trim();
          const tName = t.customerName.toLowerCase().trim();
          return tName.includes(cName) || cName.includes(tName);
        })}
        onClose={() => setStatementCustomer(null)}
      />

      {/* 4. Quick Receipt Modal for this Customer */}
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
