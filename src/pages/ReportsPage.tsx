import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  RotateCcw,
  Search,
  Receipt,
  Wallet,
  Building2,
  UserCheck,
  Layers,
  Clock,
  PieChart,
  User,
  CreditCard,
  FileText,
  Activity,
  Calendar,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { useAccounting } from '@/context/AccountingContext';
import { getTodayISO, formatDateToIndian } from '@/utils/formatters';
import {
  ReportType,
  DatePeriodType,
  generateOperationalReport,
  GeneratedReport,
} from '@/utils/reportGenerators';
import { exportToCSV } from '@/utils/csvExport';
import { formatIndianCurrency } from '@/utils/formatters';
import { PrintReportModal } from '@/components/reports/PrintReportModal';

export const ReportsPage: React.FC = () => {
  const { transactions, customers, chitGroups, bankAccounts, openingCashBalance, todayMetrics } =
    useAccounting();

  // Active Report Type (Default: Daily Cashflow Statement)
  const [selectedReportType, setSelectedReportType] =
    useState<ReportType>('DAILY_CASHFLOW');

  // Filter States
  const [period, setPeriod] = useState<DatePeriodType>('TODAY');
  const [customStartDate, setCustomStartDate] = useState(() => {
    const t = getTodayISO();
    return `${t.slice(0, 7)}-01`;
  });
  const [customEndDate, setCustomEndDate] = useState(() => getTodayISO());
  const [selectedCustomer, setSelectedCustomer] = useState('ALL');
  const [selectedGroup, setSelectedGroup] = useState('ALL');
  const [selectedEmployee, setSelectedEmployee] = useState('ALL');
  const [selectedPaymentMode, setSelectedPaymentMode] = useState('ALL');
  const [tableSearch, setTableSearch] = useState('');

  // Print Modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Available Reports List (11 Reports covering everything)
  const reportOptions: { type: ReportType; label: string; icon: React.ElementType; desc: string }[] = [
    { type: 'DAILY_CASHFLOW', label: 'Daily Cashflow Statement', icon: Activity, desc: 'Master cashflow statement: all money in, all money out, net flow & closing balance' },
    { type: 'DAY_BY_DAY_CASHFLOW', label: 'Day-by-Day Cashflow Register', icon: Calendar, desc: 'Date-wise historical ledger: every day opening, money in, money out, net flow & funds' },
    { type: 'DAILY_COLLECTION', label: 'Daily Collection Report', icon: Receipt, desc: 'Collections, cash vs bank receipts & ticket collections' },
    { type: 'DAILY_EXPENSE', label: 'Daily Expense Report', icon: Wallet, desc: 'Operational expenditures, salaries, rent & vouchers' },
    { type: 'CASH_BALANCE', label: 'Cash Balance Report', icon: CreditCard, desc: 'Strict cash-only vault journal matching Cash Book' },
    { type: 'BANK_BALANCE', label: 'Bank Balance Report', icon: Building2, desc: 'Bank account liquidity, cleared funds & pending cheques' },
    { type: 'CUSTOMER_PAYMENT', label: 'Customer Payment Report', icon: UserCheck, desc: 'Subscriber passbook credits & ticket payment history' },
    { type: 'CHIT_GROUP_COLLECTION', label: 'Chit Group Collection Report', icon: Layers, desc: 'Scheme pot values, slot occupancy & collection efficiency' },
    { type: 'OUTSTANDING_INSTALLMENT', label: 'Outstanding Installment Report', icon: Clock, desc: 'Accrued dues, arrears aging & pending subscriber balance' },
    { type: 'EMPLOYEE_COLLECTION', label: 'Employee Collection Report', icon: User, desc: 'Cashier-wise collection log & counter handover tally' },
    { type: 'EXPENSE_CATEGORY', label: 'Expense Category Report', icon: PieChart, desc: 'Budget line item breakdown & operational overheads' },
  ];

  // Dynamic Report Computation
  const report: GeneratedReport = useMemo(() => {
    return generateOperationalReport(
      selectedReportType,
      {
        period,
        customStartDate,
        customEndDate,
        customerId: selectedCustomer,
        groupCode: selectedGroup,
        employee: selectedEmployee,
        paymentMode: selectedPaymentMode,
      },
      transactions,
      customers,
      chitGroups,
      bankAccounts,
      openingCashBalance
    );
  }, [
    selectedReportType,
    period,
    customStartDate,
    customEndDate,
    selectedCustomer,
    selectedGroup,
    selectedEmployee,
    selectedPaymentMode,
    transactions,
    customers,
    chitGroups,
    bankAccounts,
    openingCashBalance,
  ]);

  // Client-side search within generated rows
  const filteredRows = useMemo(() => {
    if (!tableSearch.trim()) return report.rows;
    const q = tableSearch.toLowerCase().trim();
    return report.rows.filter((row) =>
      Object.values(row).some((val) => String(val).toLowerCase().includes(q))
    );
  }, [report.rows, tableSearch]);

  const handleResetFilters = () => {
    const todayIso = getTodayISO();
    setPeriod('TODAY');
    setCustomStartDate(`${todayIso.slice(0, 7)}-01`);
    setCustomEndDate(todayIso);
    setSelectedCustomer('ALL');
    setSelectedGroup('ALL');
    setSelectedEmployee('ALL');
    setSelectedPaymentMode('ALL');
    setTableSearch('');
  };

  // Export Excel / CSV
  const handleExportCSV = () => {
    const filename = `${report.reportType.toLowerCase()}_${new Date().toISOString().slice(0, 10)}`;
    const headerMetadata = [
      ['COMPANY NAME', 'SIVA KAVERI CHITS PRIVATE LIMITED'],
      ['REPORT TITLE', report.title],
      ['REPORTING PERIOD', report.periodText],
      ['GENERATED ON', report.generatedAt],
      [''], // empty spacer line
    ];

    // Combine metadata with table rows
    const fullCsvRows: (string | number)[][] = [
      ...headerMetadata,
      report.csvHeaders,
      ...report.csvRows,
    ];

    if (report.totalRow) {
      const totalsLine: (string | number)[] = report.csvHeaders.map((_, idx) => {
        if (idx === 0) return 'TOTAL';
        const col = report.columns[idx];
        if (col && report.totalRow?.[col.key] !== undefined) {
          return report.totalRow[col.key];
        }
        return '';
      });
      fullCsvRows.push(totalsLine);
    }

    // Call CSV exporter
    exportToCSV(filename, fullCsvRows[0].map(String), fullCsvRows.slice(1));
  };

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <PageHeader
        title="Financial Reports & Operational Statements"
        subtitle="Generate, review and export dynamic collection registers, daily expenditures, cash/bank reconciliation and subscriber arrears ledgers."
        breadcrumbs={[{ label: 'Administration' }, { label: 'Reports' }]}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-all"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export Excel</span>
            </button>
            <button
              onClick={() => setIsPrintModalOpen(true)}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-all"
            >
              <FileText className="h-4 w-4 text-slate-500" />
              <span>Download PDF</span>
            </button>
            <button
              onClick={() => setIsPrintModalOpen(true)}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-all"
            >
              <Printer className="h-4 w-4" />
              <span>Print Report</span>
            </button>
          </div>
        }
      />

      {/* 1.1 Simple Cashflow Live Quick Bar: Today's Money at a Glance */}
      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 p-5 text-white shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-white">
                Simple Cashflow System &bull; Today's Money at a Glance
              </h2>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-mono text-blue-200">
                {formatDateToIndian(getTodayISO())} Live
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Instant cashflow summary of total money received, spent, and current liquid balance across vault & banks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedReportType('DAILY_CASHFLOW');
                setPeriod('TODAY');
                setTableSearch('');
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 hover:bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-colors"
            >
              <Activity className="h-3.5 w-3.5" />
              <span>View Today's Cashflow</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedReportType('DAY_BY_DAY_CASHFLOW');
                setPeriod('THIS_MONTH');
                setTableSearch('');
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Day-by-Day Register</span>
            </button>
          </div>
        </div>

        {/* 6 Quick Money Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs">
            <span className="text-[10px] uppercase font-bold text-emerald-300 block">Today's Inflow (+)</span>
            <span className="text-base font-black font-mono text-emerald-400 block mt-0.5">
              {formatIndianCurrency(todayMetrics.totalCollections)}
            </span>
            <span className="text-[10px] text-slate-300 mt-0.5 block">{todayMetrics.totalReceiptsCount} receipts</span>
          </div>

          <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs">
            <span className="text-[10px] uppercase font-bold text-rose-300 block">Today's Outflow (-)</span>
            <span className="text-base font-black font-mono text-rose-300 block mt-0.5">
              {formatIndianCurrency(todayMetrics.totalPayments)}
            </span>
            <span className="text-[10px] text-slate-300 mt-0.5 block">{todayMetrics.totalPaymentsCount} vouchers</span>
          </div>

          <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs">
            <span className="text-[10px] uppercase font-bold text-blue-200 block">Today's Net Flow</span>
            <span className={`text-base font-black font-mono block mt-0.5 ${todayMetrics.totalCollections - todayMetrics.totalPayments >= 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
              {(todayMetrics.totalCollections - todayMetrics.totalPayments >= 0 ? '+' : '') + formatIndianCurrency(todayMetrics.totalCollections - todayMetrics.totalPayments)}
            </span>
            <span className="text-[10px] text-slate-300 mt-0.5 block">Net retention</span>
          </div>

          <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs">
            <span className="text-[10px] uppercase font-bold text-slate-300 block">Cash in Vault</span>
            <span className="text-base font-black font-mono text-white block mt-0.5">
              {formatIndianCurrency(todayMetrics.currentCashInHand)}
            </span>
            <span className="text-[10px] text-slate-300 mt-0.5 block">Physical counter cash</span>
          </div>

          <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs">
            <span className="text-[10px] uppercase font-bold text-slate-300 block">Money in Bank</span>
            <span className="text-base font-black font-mono text-white block mt-0.5">
              {formatIndianCurrency(todayMetrics.currentBankBalance)}
            </span>
            <span className="text-[10px] text-slate-300 mt-0.5 block">Across 3 accounts</span>
          </div>

          <div className="rounded-xl bg-emerald-500/20 border border-emerald-500/30 p-3 backdrop-blur-xs">
            <span className="text-[10px] uppercase font-bold text-emerald-300 block">Total Liquidity</span>
            <span className="text-base font-black font-mono text-emerald-300 block mt-0.5">
              {formatIndianCurrency(todayMetrics.currentCashInHand + todayMetrics.currentBankBalance)}
            </span>
            <span className="text-[10px] text-emerald-200 mt-0.5 block">Cash + Bank combined</span>
          </div>
        </div>
      </div>

      {/* 2. Report Selector Grid (11 Available Reports) */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider">
            <FileSpreadsheet className="h-4 w-4 text-blue-600" />
            <span>Select Financial / Operational Register (11 Comprehensive Reports)</span>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            Real-time ledger data &bull; No manual calculation
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {reportOptions.map((opt) => {
            const Icon = opt.icon;
            const isSelected = selectedReportType === opt.type;
            return (
              <button
                key={opt.type}
                type="button"
                onClick={() => {
                  setSelectedReportType(opt.type);
                  setTableSearch('');
                }}
                className={`flex items-start gap-3 p-3 rounded-xl border-2 text-left transition-all ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/80 shadow-xs ring-1 ring-blue-600 text-blue-900'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 shadow-xs'
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    isSelected ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-xs font-bold truncate ${
                      isSelected ? 'text-blue-900' : 'text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </div>
                  <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Comprehensive Filter Bar */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-xs space-y-3">
        {/* Date Period Presets */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-slate-500 mr-1 uppercase text-[10px] tracking-wider">
              Date Period:
            </span>
            <div className="flex flex-wrap items-center gap-1 rounded-2xl sm:rounded-full border border-slate-200 bg-slate-50 p-1 text-xs shadow-xs">
              {(
                [
                  { id: 'TODAY', label: 'Today' },
                  { id: 'YESTERDAY', label: 'Yesterday' },
                  { id: 'THIS_MONTH', label: 'This Month' },
                  { id: 'LAST_MONTH', label: 'Last Month' },
                  { id: 'FINANCIAL_YEAR', label: 'FY 2026-27' },
                  { id: 'CUSTOM', label: 'Custom Range' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    period === p.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-[11px] font-mono font-medium text-slate-500">
            {report.periodText}
          </div>
        </div>

        {/* Custom Date Pickers & Secondary Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          {period === 'CUSTOM' && (
            <>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 shadow-xs focus:outline-none focus:border-blue-600 font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 shadow-xs focus:outline-none focus:border-blue-600 font-mono"
                />
              </div>
            </>
          )}

          {/* Customer Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
              Subscriber Filter
            </label>
            <select
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 shadow-xs focus:outline-none focus:border-blue-600"
            >
              <option value="ALL">All Subscribers</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.id})
                </option>
              ))}
            </select>
          </div>

          {/* Chit Group Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
              Chit Group Scheme
            </label>
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 shadow-xs focus:outline-none focus:border-blue-600"
            >
              <option value="ALL">All Schemes</option>
              {chitGroups.map((g) => (
                <option key={g.groupCode} value={g.groupCode}>
                  {g.groupCode} (₹ {(g.chitValue / 100000).toFixed(0)}L)
                </option>
              ))}
            </select>
          </div>

          {/* Payment Mode Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
              Payment Mode
            </label>
            <select
              value={selectedPaymentMode}
              onChange={(e) => setSelectedPaymentMode(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 shadow-xs focus:outline-none focus:border-blue-600"
            >
              <option value="ALL">All Modes</option>
              <option value="Cash">Cash Only</option>
              <option value="UPI">UPI / GPay</option>
              <option value="NEFT">NEFT / RTGS</option>
              <option value="Cheque">Cheque Only</option>
            </select>
          </div>

          {/* Employee Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
              Cashier / Staff
            </label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 shadow-xs focus:outline-none focus:border-blue-600"
            >
              <option value="ALL">All Staff</option>
              <option value="Murthy">S. Murthy (Cashier)</option>
              <option value="Accountant">Senior Accountant</option>
            </select>
          </div>

          {/* Reset Action */}
          <div className="flex items-end">
            <button
              onClick={handleResetFilters}
              type="button"
              className="w-full inline-flex items-center justify-center gap-1 rounded-full border border-slate-200 bg-white py-1.5 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 shadow-xs transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Dynamic Summary Cards for Selected Report */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {report.summaryCards.map((card, i) => (
          <div
            key={i}
            className={`rounded-2xl border-2 p-5 shadow-xs transition-all duration-300 hover:shadow-sm ${
              card.color === 'emerald'
                ? 'border-emerald-400 bg-gradient-to-br from-emerald-50 via-emerald-50/30 to-white text-emerald-950'
                : card.color === 'rose'
                ? 'border-rose-400 bg-gradient-to-br from-rose-50 via-rose-50/30 to-white text-rose-950'
                : card.color === 'indigo'
                ? 'border-indigo-400 bg-gradient-to-br from-indigo-50 via-indigo-50/30 to-white text-indigo-950'
                : card.color === 'amber'
                ? 'border-amber-400 bg-gradient-to-br from-amber-50 via-amber-50/30 to-white text-amber-950'
                : 'border-blue-400 bg-gradient-to-br from-blue-50 via-blue-50/30 to-white text-blue-950'
            }`}
          >
            <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              {card.title}
            </div>
            <div
              className={`mt-2 text-2xl font-mono font-black tracking-tight ${
                card.color === 'emerald'
                  ? 'text-emerald-800'
                  : card.color === 'rose'
                  ? 'text-rose-800'
                  : card.color === 'indigo'
                  ? 'text-indigo-800'
                  : card.color === 'amber'
                  ? 'text-amber-900'
                  : 'text-blue-900'
              }`}
            >
              {card.value}
            </div>
            <div className="text-[11px] text-slate-600 mt-1">{card.subtitle}</div>
          </div>
        ))}
      </div>

      {/* 5. Detailed Report Table */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white shadow-xs overflow-hidden">
        {/* Table Title & Quick Search Bar */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between px-4 py-3.5 border-b-2 border-slate-300 bg-slate-100/90">
          <div>
            <h3 className="text-sm font-bold text-slate-900">{report.title}</h3>
            <p className="text-[11px] text-slate-500">{report.subtitle}</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Search table rows..."
                className="rounded-full border border-slate-200 bg-white py-1.5 pl-8.5 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 shadow-xs w-full sm:w-52"
              />
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              {filteredRows.length} record(s)
            </span>
          </div>
        </div>

        {/* Scrollable Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs divide-y divide-slate-200">
            <thead className="bg-slate-200/90 text-[11px] font-bold text-slate-800 uppercase tracking-wider sticky top-0 border-b-2 border-slate-300">
              <tr>
                {report.columns.map((col) => (
                  <th
                    key={col.key}
                    className={`py-3 px-3.5 border-r border-slate-200 last:border-r-0 ${col.width || ''} ${
                      col.align === 'center'
                        ? 'text-center'
                        : col.align === 'right'
                        ? 'text-right'
                        : 'text-left'
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-medium">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={report.columns.length}
                    className="py-12 text-center text-slate-400"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileSpreadsheet className="h-8 w-8 text-slate-300" />
                      <span className="font-semibold text-slate-600">
                        No transactions recorded for this reporting period
                      </span>
                      <span className="text-xs text-slate-400">
                        Adjust your date range or filters above to view financial records.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => (
                  <tr key={idx} className="even:bg-slate-50/70 odd:bg-white hover:bg-blue-50/60 transition-colors">
                    {report.columns.map((col) => {
                      const val = row[col.key];
                      const isNumeric = typeof val === 'number';
                      const isAmount =
                        isNumeric &&
                        (col.key.toLowerCase().includes('amount') ||
                          col.key.toLowerCase().includes('paid') ||
                          col.key.toLowerCase().includes('cash') ||
                          col.key.toLowerCase().includes('due') ||
                          col.key.toLowerCase().includes('total') ||
                          col.key.toLowerCase().includes('chitvalue'));

                      return (
                        <td
                          key={col.key}
                          className={`py-2.5 px-3.5 whitespace-nowrap border-r border-slate-200 last:border-r-0 ${
                            col.align === 'center'
                              ? 'text-center'
                              : col.align === 'right'
                              ? 'text-right font-mono'
                              : 'text-left'
                          } ${isNumeric ? 'font-mono' : ''}`}
                        >
                          {col.key === 'formattedDate' && row.date ? (
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-mono font-bold text-slate-900">{val}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedReportType('DAILY_CASHFLOW');
                                  setPeriod('CUSTOM');
                                  setCustomStartDate(row.date);
                                  setCustomEndDate(row.date);
                                  setTableSearch('');
                                }}
                                className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100 hover:text-blue-800 transition-colors shadow-2xs"
                                title="Inspect all transactions for this day"
                              >
                                <span>Day Records</span>
                                <span>➔</span>
                              </button>
                            </div>
                          ) : col.key === 'flowType' ? (
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                val === 'Money In'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : val === 'Money Out'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              }`}
                            >
                              {val}
                            </span>
                          ) : col.key === 'status' ? (
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                val === 'Surplus'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {val}
                            </span>
                          ) : col.key === 'netFlow' ? (
                            <span
                              className={`font-mono font-bold ${
                                Number(val) > 0
                                  ? 'text-emerald-700'
                                  : Number(val) < 0
                                  ? 'text-rose-700'
                                  : 'text-slate-700'
                              }`}
                            >
                              {(Number(val) > 0 ? '+' : '') + formatIndianCurrency(Number(val))}
                            </span>
                          ) : isAmount ? (
                            <span
                              className={`font-bold ${
                                col.key.toLowerCase().includes('in') ||
                                col.key.toLowerCase().includes('receipt') ||
                                col.key.toLowerCase().includes('paid') ||
                                col.key.toLowerCase().includes('collected')
                                  ? 'text-emerald-700'
                                  : col.key.toLowerCase().includes('out') ||
                                    col.key.toLowerCase().includes('expense') ||
                                    col.key.toLowerCase().includes('outstanding')
                                  ? 'text-rose-700'
                                  : 'text-slate-900'
                              }`}
                            >
                              {formatIndianCurrency(val)}
                            </span>
                          ) : col.key === 'standing' || col.key === 'chequeStatus' ? (
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                val === 'Upto Date' || val === 'CLEARED'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : val === 'PENDING'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {val}
                            </span>
                          ) : (
                            val ?? '—'
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>

            {/* Bottom Totals Row */}
            {report.totalRow && filteredRows.length > 0 && (
              <tfoot>
                <tr className="bg-slate-200/90 font-bold text-slate-900 border-t-2 border-slate-300">
                  {report.columns.map((col, idx) => {
                    const totalVal = report.totalRow?.[col.key];
                    const isNumeric = typeof totalVal === 'number';

                    if (idx === 0) {
                      return (
                        <td
                          key={col.key}
                          className="py-3 px-3.5 text-center uppercase font-bold text-[10px] text-slate-700 border-r border-slate-200"
                        >
                          TOTAL
                        </td>
                      );
                    }

                    if (totalVal !== undefined) {
                      return (
                        <td
                          key={col.key}
                          className={`py-3 px-3.5 font-mono text-xs border-r border-slate-200 last:border-r-0 ${
                            col.align === 'right'
                              ? 'text-right'
                              : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                          }`}
                        >
                          {isNumeric ? formatIndianCurrency(totalVal) : totalVal}
                        </td>
                      );
                    }

                    return <td key={col.key} className="py-3 px-3.5 border-r border-slate-200 last:border-r-0"></td>;
                  })}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* 6. Printable / PDF Report Modal */}
      <PrintReportModal
        isOpen={isPrintModalOpen}
        report={report}
        onClose={() => setIsPrintModalOpen(false)}
        onExportCSV={handleExportCSV}
      />
    </div>
  );
};
