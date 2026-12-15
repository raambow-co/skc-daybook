import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Building,
  Bell,
  Search,
  ChevronDown,
  Menu,
  Users,
  Layers,
  FileText,
  X,
  LogOut,
  ShieldAlert,
  CheckCheck,
} from 'lucide-react';
import { navItems } from './Sidebar';
import { useAccounting, BranchFilter } from '@/context/AccountingContext';
import { EmployeeRole } from '@/data/mockEmployees';
import { Customer } from '@/data/mockCustomers';
import { ChitGroup } from '@/data/mockChitGroups';
import { Transaction } from '@/data/mockAccountingData';

interface TopHeaderProps {
  onToggleSidebar: () => void;
  collapsed: boolean;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  onToggleSidebar,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    activeRole,
    activeEmployee,
    selectedBranch,
    setSelectedBranch,
    effectiveBranch,
    logout,
    customers,
    chitGroups,
    transactions,
    deletionAlerts,
    unreadDeletionAlertsCount,
    markAlertRead,
    markAllAlertsRead,
    cloudSyncStatus,
  } = useAccounting();

  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [pushPerm, setPushPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const handleEnablePush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setPushPerm(perm);
  };
  const dropdownRef = useRef<HTMLDivElement>(null);
  const alertsRef = useRef<HTMLDivElement>(null);

  // Global search state
  const [globalSearch, setGlobalSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Determine current page info from route
  const currentNav = navItems.find((item) =>
    item.path === '/'
      ? location.pathname === '/' || location.pathname === '/dashboard'
      : location.pathname === item.path
  );

  const pageTitle = currentNav?.name || 'Dashboard';
  const pageCategory = currentNav?.category || 'Overview';

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedLiveClock = useMemo(() => {
    const day = String(currentDateTime.getDate()).padStart(2, '0');
    const month = String(currentDateTime.getMonth() + 1).padStart(2, '0');
    const year = currentDateTime.getFullYear();
    const datePart = `${day}/${month}/${year}`;

    let hours = currentDateTime.getHours();
    const minutes = String(currentDateTime.getMinutes()).padStart(2, '0');
    const seconds = String(currentDateTime.getSeconds()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const timePart = `${String(hours).padStart(2, '0')}:${minutes}:${seconds} ${ampm}`;

    return { datePart, timePart };
  }, [currentDateTime]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setIsAlertsOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Filtered search results
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return { matchedCustomers: [] as Customer[], matchedGroups: [] as ChitGroup[], matchedTxns: [] as Transaction[] };

    const matchedCustomers = customers
      .filter((c: Customer) => c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.id.toLowerCase().includes(q))
      .slice(0, 3);

    const matchedGroups = chitGroups
      .filter((g: ChitGroup) => g.groupCode.toLowerCase().includes(q) || (g.remarks && g.remarks.toLowerCase().includes(q)) || (g.regRefNumber && g.regRefNumber.toLowerCase().includes(q)))
      .slice(0, 3);

    const matchedTxns = transactions
      .filter((t: Transaction) => (t.receiptNumber && t.receiptNumber.toLowerCase().includes(q)) ||
                     (t.voucherNumber && t.voucherNumber.toLowerCase().includes(q)) ||
                     t.customerName.toLowerCase().includes(q) ||
                     t.particulars.toLowerCase().includes(q))
      .slice(0, 3);

    return { matchedCustomers, matchedGroups, matchedTxns };
  }, [globalSearch, customers, chitGroups, transactions]);

  const getRoleBadgeStyle = (role: EmployeeRole) => {
    switch (role) {
      case 'Admin':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Accountant':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Employee':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b-2 border-slate-300 bg-white px-3 shadow-xs sm:px-6">
      {/* Left: Mobile Toggle + Page Title & Category */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          onClick={onToggleSidebar}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors lg:hidden"
          aria-label="Toggle Navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
              {pageTitle}
            </h1>
            <span className="hidden sm:inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200">
              {pageCategory}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 hidden sm:block">
            {currentNav?.description || 'Financial Accounting Ledger'}
          </span>
        </div>
      </div>

      {/* Center/Right Utilities */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Quick Search */}
        <div className="hidden lg:flex items-center relative" ref={searchContainerRef}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={globalSearch}
            onChange={(e) => {
              setGlobalSearch(e.target.value);
              setIsSearchOpen(true);
            }}
            onFocus={() => setIsSearchOpen(true)}
            placeholder="Search accounts, chit groups, vouchers..."
            className="w-64 rounded-full border border-slate-200 bg-slate-50/80 py-1.5 pl-9 pr-10 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all shadow-2xs"
          />
          {globalSearch ? (
            <button
              type="button"
              onClick={() => {
                setGlobalSearch('');
                setIsSearchOpen(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-mono font-medium text-slate-400">
              Ctrl K
            </kbd>
          )}

          {/* Quick Search Results Dropdown */}
          {isSearchOpen && globalSearch.trim() !== '' && (
            <div className="absolute top-full left-0 mt-2 w-80 rounded-3xl bg-white shadow-xl border border-slate-200/80 p-2.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-2.5 py-1.5 border-b border-slate-100 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Quick Search Results</span>
                <span>ESC to close</span>
              </div>

              {searchResults.matchedCustomers.length === 0 &&
              searchResults.matchedGroups.length === 0 &&
              searchResults.matchedTxns.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  No matching records found for "{globalSearch}"
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto space-y-2 p-1 text-xs">
                  {/* Customers */}
                  {searchResults.matchedCustomers.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 block mb-1">
                        Subscribers
                      </span>
                      {searchResults.matchedCustomers.map((c: Customer) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setIsSearchOpen(false);
                            navigate('/customers');
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-left text-xs transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <Users className="h-3.5 w-3.5 text-blue-500" />
                            <div>
                              <span className="font-bold text-slate-800 block">{c.name}</span>
                              <span className="text-[10px] text-slate-400">{c.phone} • {c.id}</span>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400">{c.chitGroup}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Chit Groups */}
                  {searchResults.matchedGroups.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 block mb-1">
                        Chit Schemes
                      </span>
                      {searchResults.matchedGroups.map((g: ChitGroup) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => {
                            setIsSearchOpen(false);
                            navigate('/chit-groups');
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-left text-xs transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <Layers className="h-3.5 w-3.5 text-indigo-500" />
                            <div>
                              <span className="font-bold text-slate-800 block">{g.groupCode}</span>
                              <span className="text-[10px] text-slate-400">{g.remarks || `${g.durationMonths} Months`}</span>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono font-bold text-blue-600">₹{g.chitValue.toLocaleString('en-IN')}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Transactions */}
                  {searchResults.matchedTxns.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 block mb-1">
                        Vouchers & Receipts
                      </span>
                      {searchResults.matchedTxns.map((t: Transaction) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setIsSearchOpen(false);
                            navigate(t.type === 'RECEIPT' ? '/receipts' : '/payments');
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-left text-xs transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <FileText className="h-3.5 w-3.5 text-emerald-500" />
                            <div>
                              <span className="font-bold text-slate-800 block truncate max-w-[150px]">
                                {t.receiptNumber || t.voucherNumber || t.id}
                              </span>
                              <span className="text-[10px] text-slate-400 truncate max-w-[150px] block">
                                {t.customerName}
                              </span>
                            </div>
                          </div>
                          <span className={`text-[11px] font-mono font-bold ${t.type === 'RECEIPT' ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {t.type === 'RECEIPT' ? `+₹${t.moneyIn.toLocaleString('en-IN')}` : `-₹${t.moneyOut.toLocaleString('en-IN')}`}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live Date & Time Display in Navbar */}
        <div className="flex items-center gap-1.5 sm:gap-2 rounded-full border border-slate-200 bg-slate-50 px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs text-slate-800 font-mono shadow-2xs shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 font-bold text-slate-800">
            <Calendar className="h-3.5 w-3.5 text-blue-600" />
            <span>{formattedLiveClock.datePart}</span>
          </div>
          <span className="hidden sm:inline text-slate-300">|</span>
          <div className="flex items-center gap-1 font-medium text-slate-600">
            <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-slate-500" />
            <span className="tabular-nums">{formattedLiveClock.timePart}</span>
          </div>
        </div>

        {/* Branch Switcher (Admin) or Locked Branch Badge (Employees) */}
        {activeRole === 'Admin' ? (
          <div className="hidden md:flex items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
            {(['ALL', 'Eluru', 'Chintalapudi'] as BranchFilter[]).map((br) => (
              <button
                key={br}
                type="button"
                onClick={() => setSelectedBranch(br)}
                className={`rounded-full px-2.5 py-1 transition-all cursor-pointer ${
                  selectedBranch === br
                    ? 'bg-[#0B1528] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {br === 'ALL' ? 'All Branches' : br}
              </button>
            ))}
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
            <Building className="h-3.5 w-3.5 text-emerald-600" />
            <span>{effectiveBranch} Branch</span>
          </div>
        )}

        {/* Live Cloud Sync Indicator */}
        <div
          className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
            cloudSyncStatus === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : cloudSyncStatus === 'syncing'
              ? 'border-amber-200 bg-amber-50 text-amber-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
          title={
            cloudSyncStatus === 'error'
              ? 'Cloud sync error — check internet connection'
              : cloudSyncStatus === 'syncing'
              ? 'Saving to cloud...'
              : 'Connected & synced in real time'
          }
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              cloudSyncStatus === 'error'
                ? 'bg-rose-500'
                : cloudSyncStatus === 'syncing'
                ? 'bg-amber-500 animate-pulse'
                : 'bg-emerald-500'
            }`}
          />
          <span>
            {cloudSyncStatus === 'error'
              ? 'Sync Error'
              : cloudSyncStatus === 'syncing'
              ? 'Saving...'
              : 'Synced'}
          </span>
        </div>

        {/* Notifications / Admin Audit Alerts */}
        <div className="relative" ref={alertsRef}>
          <button
            type="button"
            onClick={() => setIsAlertsOpen((prev) => !prev)}
            className="relative flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors cursor-pointer"
            title={activeRole === 'Admin' ? 'Admin Audit Alerts' : 'Notifications'}
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {activeRole === 'Admin' && unreadDeletionAlertsCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-black text-white shadow-xs">
                {unreadDeletionAlertsCount > 9 ? '9+' : unreadDeletionAlertsCount}
              </span>
            )}
          </button>

          {isAlertsOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white shadow-2xl border-2 border-slate-200 overflow-hidden z-50">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-rose-600" />
                  <span className="text-xs font-extrabold text-slate-900">
                    {activeRole === 'Admin' ? 'Admin Entry Deletion Alerts' : 'Audit Policy'}
                  </span>
                </div>
                {activeRole === 'Admin' && unreadDeletionAlertsCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAlertsRead}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:text-blue-900 cursor-pointer"
                  >
                    <CheckCheck className="h-3 w-3" />
                    Mark all read
                  </button>
                )}
              </div>

              {activeRole === 'Admin' && (
                <div className="border-b border-slate-100 bg-blue-50/70 px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-blue-900">
                    Credit/Debit Push Alerts:
                  </span>
                  {pushPerm === 'granted' ? (
                    <span className="rounded-full bg-emerald-100 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      Active
                    </span>
                  ) : pushPerm === 'denied' ? (
                    <span className="text-[10px] font-bold text-rose-700">
                      Blocked in Browser
                    </span>
                  ) : pushPerm === 'unsupported' ? (
                    <span className="text-[10px] text-slate-500">Not Supported</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleEnablePush}
                      className="rounded-full bg-blue-600 px-2.5 py-0.5 text-[10px] font-bold text-white hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                      Enable Alerts
                    </button>
                  )}
                </div>
              )}

              {activeRole === 'Admin' ? (
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {deletionAlerts.length > 0 ? (
                    deletionAlerts.slice(0, 15).map((alert) => (
                      <button
                        key={alert.id}
                        type="button"
                        onClick={() => markAlertRead(alert.id)}
                        className={`w-full text-left px-4 py-3 transition-colors hover:bg-slate-50 cursor-pointer ${
                          !alert.isRead ? 'bg-rose-50/60' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-700">
                            {!alert.isRead && (
                              <span className="h-2 w-2 rounded-full bg-rose-600 shrink-0" />
                            )}
                            <span>{alert.voucherNumber} Deleted</span>
                          </span>
                          <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-700">
                            {alert.branch}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-900">
                          {alert.deletedBy} deleted ₹{alert.amount.toLocaleString('en-IN')} ({alert.customerName})
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          Entered by: {alert.enteredBy} at {alert.enteredTime} &bull; Deleted: {alert.deletedAt}
                        </p>
                        {alert.reason && (
                          <p className="mt-1 text-[10px] font-medium text-amber-800 bg-amber-50 rounded px-2 py-0.5 border border-amber-200/80">
                            Reason: {alert.reason}
                          </p>
                        )}
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-6 text-center text-xs text-slate-500">
                      No deleted entry alerts yet.
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 text-xs text-slate-600 leading-relaxed">
                  You can delete entries recorded <strong>today</strong> in your branch. Every deletion is logged and immediately notified to the Admin panel.
                </div>
              )}

              {activeRole === 'Admin' && (
                <div className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAlertsOpen(false);
                      navigate('/settings');
                    }}
                    className="text-[11px] font-bold text-blue-700 hover:text-blue-900 cursor-pointer"
                  >
                    View Full Audit Log in Settings &rarr;
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="h-6 w-px bg-slate-200" />

        {/* Interactive Demo Role Switcher Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer border border-transparent hover:border-slate-200"
            title="Click to switch live simulated system role"
          >
            <div className="relative">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B1528] text-xs font-bold text-white shadow-xs">
                {activeEmployee.name.split(' ').map((n) => n[0]).join('').slice(0, 2) || 'SK'}
              </div>
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
            </div>

            <div className="hidden sm:flex flex-col text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-800 leading-tight truncate max-w-[130px]">
                  {activeEmployee.name}
                </span>
                <span
                  className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${getRoleBadgeStyle(
                    activeRole
                  )}`}
                >
                  {activeRole}
                </span>
              </div>
              <span className="text-[10px] font-medium text-slate-500 leading-tight truncate max-w-[150px]">
                {activeEmployee.designation}
              </span>
            </div>

            <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:block" />
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white shadow-xl border-2 border-slate-200 p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-2 py-2 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900 truncate">
                    {activeEmployee.name}
                  </span>
                  <span
                    className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${getRoleBadgeStyle(
                      activeRole
                    )}`}
                  >
                    {activeRole}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {activeEmployee.designation}
                </p>
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>ID: {activeEmployee.loginId || activeEmployee.id}</span>
                  <span>{activeEmployee.id}</span>
                </div>
              </div>

              <div className="pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    logout();
                    navigate('/login', { replace: true });
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-2 text-xs font-bold transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out / Switch User</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};