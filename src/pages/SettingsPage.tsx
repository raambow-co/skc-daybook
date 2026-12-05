import React, { useState } from 'react';
import {
  Building,
  Save,
  CheckCircle2,
  FileCheck,
  History,
  ShieldAlert,
  Wallet,
  Landmark,
  Layers,
  Printer,
  Plus,
  Search,
  Filter,
  Download,
  RotateCcw,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { useAccounting } from '@/context/AccountingContext';
import { exportToCSV } from '@/utils/csvExport';
import { getTodayISO } from '@/utils/formatters';
import { BankAccount } from '@/data/mockAccountingData';

export const SettingsPage: React.FC = () => {
  const {
    companySettings,
    updateCompanySettings,
    financialSettings,
    updateFinancialSettings,
    bankAccounts,
    addBankAccount,
    categories,
    addCategory,
    activityLogs,
    resetTransactions,
    activeEmployee,
    activeRole,
  } = useAccounting();

  // Tab state
  const [activeTab, setActiveTab] = useState<'company' | 'financial' | 'audit' | 'danger'>('company');

  // Company Form state
  const [companyForm, setCompanyForm] = useState({
    companyName: companySettings.companyName,
    tagline: companySettings.tagline,
    regNumber: companySettings.regNumber,
    chitLicenseNumber: companySettings.chitLicenseNumber,
    gstin: companySettings.gstin,
    companyPan: companySettings.companyPan,
    address: companySettings.address,
    phone: companySettings.phone,
    email: companySettings.email,
    branch: companySettings.branch,
    financialYear: companySettings.financialYear,
  });

  // Financial Form state
  const [financialForm, setFinancialForm] = useState({
    openingCashBalance: financialSettings.openingCashBalance,
    openingCashDate: financialSettings.openingCashDate,
    receiptPrefix: financialSettings.receiptPrefix,
    voucherPrefix: financialSettings.voucherPrefix,
    printNumberOfCopies: financialSettings.printNumberOfCopies,
    printShowAmountInWords: financialSettings.printShowAmountInWords,
    printShowCustomerPhone: financialSettings.printShowCustomerPhone,
    authorizedSignatoryTitle: financialSettings.authorizedSignatoryTitle,
  });

  // New Category State
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState('');

  // Add Bank Account Inline State
  const [showAddBank, setShowAddBank] = useState(false);
  const [newBankForm, setNewBankForm] = useState({
    bankName: 'State Bank of India',
    accountName: 'Siva Kaveri Chits - Current',
    accountNumber: '',
    ifscCode: 'SBIN0001854',
    branchName: 'Gajuwaka Branch',
    openingBalance: 100000,
    currentBalance: 100000,
  });

  // Audit Log Filters
  const [logModuleFilter, setLogModuleFilter] = useState('ALL');
  const [logSearchQuery, setLogSearchQuery] = useState('');

  // Confirm Reset Modal
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Toast notification
  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  // Save Company Settings
  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanySettings(companyForm);
    showNotification('Company information & statutory details saved successfully');
  };

  // Save Financial Settings
  const handleSaveFinancial = (e: React.FormEvent) => {
    e.preventDefault();
    updateFinancialSettings(financialForm);
    showNotification('Financial parameters & print settings updated successfully');
  };

  // Add Category Handler
  const handleAddCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      setCategoryError('Category name cannot be empty');
      return;
    }
    if (categories.includes(trimmed)) {
      setCategoryError('This expense category already exists');
      return;
    }
    addCategory(trimmed);
    setNewCategoryName('');
    setCategoryError('');
    showNotification(`Added new expense category "${trimmed}"`);
  };

  // Add Bank Account Handler
  const handleAddBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBankForm.accountNumber.trim()) {
      alert('Please enter a valid account number');
      return;
    }

    const last4 = newBankForm.accountNumber.slice(-4);
    const masked = `**** ${last4 || '1234'}`;

    addBankAccount({
      bankName: newBankForm.bankName,
      accountName: newBankForm.accountName,
      accountNumber: masked,
      ifsc: newBankForm.ifscCode,
      openingBalance: Number(newBankForm.openingBalance) || 0,
      openingDate: getTodayISO(),
      isActive: true,
    });

    setShowAddBank(false);
    setNewBankForm({
      bankName: 'State Bank of India',
      accountName: 'Siva Kaveri Chits - Current',
      accountNumber: '',
      ifscCode: 'SBIN0001854',
      branchName: 'Gajuwaka Branch',
      openingBalance: 100000,
      currentBalance: 100000,
    });
    showNotification(`Bank account added: ${newBankForm.bankName} (${masked})`);
  };

  // Filtered Audit Logs
  const filteredLogs = activityLogs.filter((log) => {
    if (logModuleFilter !== 'ALL' && log.module !== logModuleFilter) return false;
    if (logSearchQuery.trim()) {
      const q = logSearchQuery.toLowerCase().trim();
      const matchEmp = log.employeeName.toLowerCase().includes(q);
      const matchDesc = log.description.toLowerCase().includes(q);
      const matchRef = log.refNumber.toLowerCase().includes(q);
      const matchAction = log.action.toLowerCase().includes(q);
      if (!matchEmp && !matchDesc && !matchRef && !matchAction) return false;
    }
    return true;
  });

  // Export Audit Trail
  const handleExportAuditCSV = () => {
    const headers = [
      'Log ID',
      'Date',
      'Time',
      'Employee',
      'Action',
      'Module',
      'Reference #',
      'Description',
    ];
    const rows = filteredLogs.map((l) => [
      l.id,
      l.date,
      l.time,
      l.employeeName,
      l.action,
      l.module,
      l.refNumber,
      l.description,
    ]);
    exportToCSV(`skc_audit_log_${new Date().toISOString().slice(0, 10)}`, headers, rows);
    showNotification('Audit trail exported to CSV');
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'CREATE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">CREATE</span>;
      case 'UPDATE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">UPDATE</span>;
      case 'DEACTIVATE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">DEACTIVATE</span>;
      case 'ACTIVATE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">ACTIVATE</span>;
      case 'SETTINGS_CHANGE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">SETTINGS</span>;
      case 'CONTRA_TRANSFER':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">CONTRA</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">{action}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 shadow-xl animate-in slide-in-from-top-2 duration-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* Page Header */}
      <PageHeader
        title="Enterprise Configuration & System Settings"
        subtitle="Configure company details, statutory chit registration numbers, fiscal parameters, bank accounts, and review audit trail."
        breadcrumbs={[
          { label: 'Administration' },
          { label: 'Settings' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 bg-slate-100/80 px-3.5 py-1.5 rounded-full border border-slate-200 shadow-xs">
              Operating Role: <strong className="text-slate-800">{activeRole}</strong> ({activeEmployee.name})
            </span>
          </div>
        }
      />

      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border-2 border-slate-300 rounded-2xl sm:rounded-full w-full sm:w-fit shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab('company')}
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
            activeTab === 'company'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building className="h-4 w-4" />
          Company & Statutory Profile
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('financial')}
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
            activeTab === 'financial'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Wallet className="h-4 w-4" />
          Financial & Print Settings
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
            activeTab === 'audit'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <History className="h-4 w-4" />
          Activity Log & Audit Trail ({activityLogs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('danger')}
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
            activeTab === 'danger'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="h-4 w-4" />
          Maintenance & Reset
        </button>
      </div>

      {/* Tab 1: Company Profile */}
      {activeTab === 'company' && (
        <form onSubmit={handleSaveCompany} className="space-y-6">
          <div className="rounded-2xl border-2 border-slate-300 bg-white p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <Building className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Legal Entity & Registration Information</h3>
                  <p className="text-xs text-slate-500">
                    Official company particulars rendered dynamically on customer receipts, vouchers, and statutory reports.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-all"
              >
                <Save className="h-4 w-4" />
                Save Changes
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Company Name */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Registered Company Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={companyForm.companyName}
                  onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Tagline */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Institutional Tagline / Slogan
                </label>
                <input
                  type="text"
                  value={companyForm.tagline}
                  onChange={(e) => setCompanyForm({ ...companyForm, tagline: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* CIN / Reg # */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Incorporation / Registration # (CIN) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={companyForm.regNumber}
                  onChange={(e) => setCompanyForm({ ...companyForm, regNumber: e.target.value })}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Chit License */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chit Registrar Sanction License # <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={companyForm.chitLicenseNumber}
                  onChange={(e) => setCompanyForm({ ...companyForm, chitLicenseNumber: e.target.value })}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* GSTIN */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  GSTIN
                </label>
                <input
                  type="text"
                  value={companyForm.gstin}
                  onChange={(e) => setCompanyForm({ ...companyForm, gstin: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Company PAN */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company PAN
                </label>
                <input
                  type="text"
                  value={companyForm.companyPan}
                  onChange={(e) => setCompanyForm({ ...companyForm, companyPan: e.target.value.toUpperCase() })}
                  placeholder="AAACS9402M"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono uppercase text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Branch */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Branch Office Identifier
                </label>
                <input
                  type="text"
                  value={companyForm.branch}
                  onChange={(e) => setCompanyForm({ ...companyForm, branch: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Contact Phone Numbers <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={companyForm.phone}
                  onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Accounts / Support Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={companyForm.email}
                  onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Address */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Registered Head Office Address <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={companyForm.address}
                  onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Financial Year */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current Accounting Year
                </label>
                <select
                  value={companyForm.financialYear}
                  onChange={(e) => setCompanyForm({ ...companyForm, financialYear: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="FY 2026-27">FY 2026-27 (01 Apr 2026 - 31 Mar 2027)</option>
                  <option value="FY 2025-26">FY 2025-26 (Audited / Historical)</option>
                </select>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Tab 2: Financial & Print Settings */}
      {activeTab === 'financial' && (
        <div className="space-y-6">
          {/* Financial Parameters */}
          <form onSubmit={handleSaveFinancial} className="rounded-2xl border-2 border-slate-300 bg-white p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <FileCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Ledger Baselines & Numbering Prefixes</h3>
                  <p className="text-xs text-slate-500">
                    Vault cash baseline, transaction sequence prefixes, and printed voucher configurations.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-all"
              >
                <Save className="h-4 w-4" />
                Save Financial Rules
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Opening Cash Balance */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Opening Cash Balance (Physical Office Vault) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs font-bold text-slate-500">₹</span>
                  <input
                    type="number"
                    value={financialForm.openingCashBalance}
                    onChange={(e) =>
                      setFinancialForm({
                        ...financialForm,
                        openingCashBalance: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="mt-1 flex items-center gap-1 text-[11px] text-amber-700">
                  <Info className="h-3 w-3 shrink-0" />
                  <span>Modifying baseline recalculates Cash in Hand across all daily reports.</span>
                </div>
              </div>

              {/* Baseline Date */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Baseline Effective Date
                </label>
                <input
                  type="date"
                  value={financialForm.openingCashDate}
                  onChange={(e) => setFinancialForm({ ...financialForm, openingCashDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Receipt Prefix */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Receipt Number Prefix <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={financialForm.receiptPrefix}
                  onChange={(e) => setFinancialForm({ ...financialForm, receiptPrefix: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Example output: {financialForm.receiptPrefix}1060</span>
              </div>

              {/* Voucher Prefix */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Voucher Prefix <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={financialForm.voucherPrefix}
                  onChange={(e) => setFinancialForm({ ...financialForm, voucherPrefix: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Example output: {financialForm.voucherPrefix}1059</span>
              </div>
            </div>

            {/* Print Configuration */}
            <div className="border-t border-slate-100 pt-5 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Printer className="h-3.5 w-3.5 text-slate-400" />
                Voucher & Receipt Printing Layout
              </h4>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Print Copies Per Slip
                  </label>
                  <select
                    value={financialForm.printNumberOfCopies}
                    onChange={(e) =>
                      setFinancialForm({
                        ...financialForm,
                        printNumberOfCopies: e.target.value as 'Single' | 'Duplicate',
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Duplicate">Duplicate (Customer Copy + Office Audit Copy)</option>
                    <option value="Single">Single Copy (Office Copy Only)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Authorized Signatory Designation
                  </label>
                  <input
                    type="text"
                    value={financialForm.authorizedSignatoryTitle}
                    onChange={(e) =>
                      setFinancialForm({ ...financialForm, authorizedSignatoryTitle: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={financialForm.printShowAmountInWords}
                    onChange={(e) =>
                      setFinancialForm({ ...financialForm, printShowAmountInWords: e.target.checked })
                    }
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Include Amount in Words on Slips</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={financialForm.printShowCustomerPhone}
                    onChange={(e) =>
                      setFinancialForm({ ...financialForm, printShowCustomerPhone: e.target.checked })
                    }
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Show Customer Mobile Number on Printed Acknowledgments</span>
                </label>
              </div>
            </div>
          </form>

          {/* Bank Accounts Registry */}
          <div className="rounded-2xl border-2 border-slate-300 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Landmark className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Active Company Bank Accounts</h3>
                  <p className="text-xs text-slate-500">
                    Accounts connected to Bank Book for deposits, online RTGS/NEFT, and cheque clearance.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAddBank(!showAddBank)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
              >
                <Plus className="h-4 w-4" />
                {showAddBank ? 'Cancel' : '+ Add Bank Account'}
              </button>
            </div>

            {/* Inline Add Bank Form */}
            {showAddBank && (
              <form onSubmit={handleAddBank} className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-4">
                <h4 className="text-xs font-bold text-blue-900 uppercase">Register New Bank Account</h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={newBankForm.bankName}
                      onChange={(e) => setNewBankForm({ ...newBankForm, bankName: e.target.value })}
                      placeholder="e.g. HDFC Bank, Axis Bank"
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Account Title</label>
                    <input
                      type="text"
                      value={newBankForm.accountName}
                      onChange={(e) => setNewBankForm({ ...newBankForm, accountName: e.target.value })}
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Account Number</label>
                    <input
                      type="text"
                      value={newBankForm.accountNumber}
                      onChange={(e) => setNewBankForm({ ...newBankForm, accountNumber: e.target.value })}
                      placeholder="Full account number"
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">IFSC Code</label>
                    <input
                      type="text"
                      value={newBankForm.ifscCode}
                      onChange={(e) => setNewBankForm({ ...newBankForm, ifscCode: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono uppercase text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Branch Name</label>
                    <input
                      type="text"
                      value={newBankForm.branchName}
                      onChange={(e) => setNewBankForm({ ...newBankForm, branchName: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Opening Balance (₹)</label>
                    <input
                      type="number"
                      value={newBankForm.openingBalance}
                      onChange={(e) =>
                        setNewBankForm({
                          ...newBankForm,
                          openingBalance: parseFloat(e.target.value) || 0,
                          currentBalance: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddBank(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Save Account
                  </button>
                </div>
              </form>
            )}

            {/* Bank Accounts Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {bankAccounts.map((acc: BankAccount) => (
                <div key={acc.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-xs">{acc.bankName}</span>
                    <span className="font-mono text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {acc.id}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 mt-1">{acc.accountName}</div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    A/C: {acc.accountNumber} • IFSC: {acc.ifsc}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2 text-xs">
                    <span className="text-slate-500">Opening Balance:</span>
                    <span className="font-mono font-bold text-slate-900">
                      ₹ {acc.openingBalance.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment & Expense Categories */}
          <div className="rounded-2xl border-2 border-slate-300 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-50 text-purple-600 border border-purple-100">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Default Payment Categories</h3>
                  <p className="text-xs text-slate-500">
                    Pre-set expense categories available in Payment Vouchers and expense reports.
                  </p>
                </div>
              </div>
            </div>

            {/* Add Category Input */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-md">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => {
                  setNewCategoryName(e.target.value);
                  setCategoryError('');
                }}
                placeholder="Enter new expense category..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="inline-flex items-center gap-1 shrink-0 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add Category
              </button>
            </div>
            {categoryError && <p className="text-xs text-red-500">{categoryError}</p>}

            {/* Category Chips */}
            <div className="flex flex-wrap gap-2 pt-2">
              {categories.map((cat: string) => (
                <span
                  key={cat}
                  className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200"
                >
                  {cat}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Activity Log & Audit Trail */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          {/* Audit Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-xs">
            <div className="flex flex-1 items-center gap-2 min-w-0 w-full sm:w-auto">
              <div className="relative w-full max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={logSearchQuery}
                  onChange={(e) => setLogSearchQuery(e.target.value)}
                  placeholder="Search logs by staff name, reference #, or action description..."
                  className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9.5 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 shadow-xs transition-all"
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <Filter className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-semibold text-slate-500">Module:</span>
                <select
                  value={logModuleFilter}
                  onChange={(e) => setLogModuleFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500"
                >
                  <option value="ALL">All Modules</option>
                  <option value="Receipts">Receipts</option>
                  <option value="Payments">Payments</option>
                  <option value="Customers">Customers</option>
                  <option value="Chit Groups">Chit Groups</option>
                  <option value="Bank Book">Bank Book</option>
                  <option value="Employees">Employees</option>
                  <option value="Settings">Settings</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleExportAuditCSV}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs transition-all"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Audit Logs Table */}
          <div className="overflow-hidden rounded-2xl border-2 border-slate-300 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 divide-y divide-slate-200">
                <thead className="border-b-2 border-slate-300 bg-slate-200/90 text-[11px] font-bold uppercase tracking-wider text-slate-800">
                  <tr>
                    <th scope="col" className="px-4 py-3 w-28 border-r border-slate-200">Date & Time</th>
                    <th scope="col" className="px-4 py-3 w-48 border-r border-slate-200">Employee / User</th>
                    <th scope="col" className="px-4 py-3 w-24 border-r border-slate-200">Action</th>
                    <th scope="col" className="px-4 py-3 w-28 border-r border-slate-200">Module</th>
                    <th scope="col" className="px-4 py-3 w-32 border-r border-slate-200">Reference #</th>
                    <th scope="col" className="px-4 py-3">Audit Log Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                        <History className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                        <p className="text-xs font-semibold text-slate-600">No activity records match your search</p>
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => (
                      <tr key={log.id} className="even:bg-slate-50/70 odd:bg-white hover:bg-slate-100/70 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-slate-700 border-r border-slate-200">
                          <div>{log.date}</div>
                          <div className="text-[10px] text-slate-400">{log.time}</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap border-r border-slate-200">
                          <span className="font-bold text-slate-900">{log.employeeName}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap border-r border-slate-200">
                          {getActionBadge(log.action)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-700 border-r border-slate-200">
                          {log.module}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-mono font-bold text-blue-600 border-r border-slate-200">
                          {log.refNumber}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {log.description}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t-2 border-slate-300 px-4 py-3 text-xs text-slate-600 bg-slate-100/90">
              Showing <strong>{filteredLogs.length}</strong> of <strong>{activityLogs.length}</strong> logged system events
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Maintenance & Reset */}
      {activeTab === 'danger' && (
        <div className="space-y-6">
          <div className="rounded-2xl border-2 border-rose-300 bg-rose-50/40 p-6 shadow-xs space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600 border border-red-200">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-red-900">Restore Application Demo State</h3>
                <p className="text-xs text-red-700 mt-1 max-w-2xl leading-relaxed">
                  Reset all transactions, customer records, employee changes, chit group subscriptions, and custom configurations back to factory demonstration mock data. This will wipe out mock records stored in your browser's localStorage.
                </p>

                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-red-700 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset System to Factory Mock Data
                </button>
              </div>
            </div>
          </div>

          {/* Reset Confirmation Modal */}
          {showResetConfirm && (
            <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 backdrop-blur-xs p-4">
              <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
                <div className="flex items-center gap-3 text-red-600 mb-3">
                  <AlertTriangle className="h-6 w-6" />
                  <h3 className="text-base font-bold text-slate-900">Confirm Reset</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to reset all mock receipts, payment vouchers, staff records, and company settings? All changes made in this session will be reverted to factory defaults.
                </p>
                <div className="mt-5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetTransactions();
                      setShowResetConfirm(false);
                      showNotification('System reset to factory demonstration data');
                      // Reset local form states
                      setCompanyForm({ ...companySettings });
                      setFinancialForm({ ...financialSettings });
                    }}
                    className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 shadow-xs"
                  >
                    Confirm & Reset Everything
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};