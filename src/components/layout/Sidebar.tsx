import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Wallet,
  Building2,
  Users,
  Layers,
  FileSpreadsheet,
  Briefcase,
  Settings,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Lock,
  X,
} from 'lucide-react';
import { NavItem } from '@/types/navigation';
import { useAccounting } from '@/context/AccountingContext';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const navItems: NavItem[] = [
  {
    name: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
    category: 'Overview',
    description: 'System metrics & overview',
  },
  {
    name: 'Receipts',
    path: '/receipts',
    icon: ArrowDownLeft,
    badge: 'REC',
    category: 'Accounting Books',
    description: 'Collections & voucher receipts',
  },
  {
    name: 'Payments',
    path: '/payments',
    icon: ArrowUpRight,
    badge: 'PAY',
    category: 'Accounting Books',
    description: 'Disbursements & payments',
  },
  {
    name: 'Day Book',
    path: '/day-book',
    icon: CalendarDays,
    category: 'Accounting Books',
    description: 'Daily transaction records',
  },
  {
    name: 'Cash Book',
    path: '/cash-book',
    icon: Wallet,
    category: 'Accounting Books',
    description: 'Cash in hand & counter ledger',
  },
  {
    name: 'Bank Book',
    path: '/bank-book',
    icon: Building2,
    category: 'Accounting Books',
    description: 'Bank accounts & reconciliation',
  },
  {
    name: 'Customers',
    path: '/customers',
    icon: Users,
    category: 'Chit & Operations',
    description: 'Subscriber profiles & KYC',
  },
  {
    name: 'Chit Groups',
    path: '/chit-groups',
    icon: Layers,
    category: 'Chit & Operations',
    description: 'Chit schemes, auctions & slots',
  },
  {
    name: 'Reports',
    path: '/reports',
    icon: FileSpreadsheet,
    category: 'Administration',
    description: 'Ledger statements & audits',
  },
  {
    name: 'Employees',
    path: '/employees',
    icon: Briefcase,
    category: 'Administration',
    description: 'Staff, agents & collectors',
  },
  {
    name: 'Settings',
    path: '/settings',
    icon: Settings,
    category: 'Administration',
    description: 'Company & system preferences',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const { activeRole } = useAccounting();

  // Helper to determine role access status for each nav item
  const getNavAccess = (itemName: string) => {
    if (activeRole === 'Admin') return { status: 'ALLOWED' };

    if (activeRole === 'Accountant') {
      if (itemName === 'Employees') return { status: 'VIEW_ONLY', badge: 'Directory' };
      if (itemName === 'Settings') return { status: 'VIEW_ONLY', badge: 'Read' };
      return { status: 'ALLOWED' };
    }

    if (activeRole === 'Employee') {
      if (itemName === 'Employees' || itemName === 'Settings') {
        return { status: 'RESTRICTED', badge: 'Admin' };
      }
      return { status: 'ALLOWED' };
    }

    return { status: 'ALLOWED' };
  };

  return (
    <aside
      className={`fixed top-0 left-0 z-40 h-screen select-none transition-all duration-300 ease-in-out flex flex-col bg-[#0B1528] text-slate-300 border-r border-[#1E293B] shadow-xl ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      } ${collapsed ? 'w-64 lg:w-20' : 'w-64'}`}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-[#1E293B]/80 bg-[#080F1E]">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-600 font-bold text-white shadow-md shadow-blue-900/30">
            <span className="text-sm font-extrabold tracking-tight">SKC</span>
          </div>

          {(!collapsed || mobileOpen) && (
            <div className="flex flex-col truncate">
              <span className="text-sm font-bold tracking-tight text-white uppercase">
                Siva Kaveri Chits
              </span>
              <span className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                Enterprise Accounts
              </span>
            </div>
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        {/* Mobile Close Button */}
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="flex lg:hidden h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            aria-label="Close Menu"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const access = getNavAccess(item.name);
          const isRestricted = access.status === 'RESTRICTED';

          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => onCloseMobile?.()}
              title={
                collapsed
                  ? isRestricted
                    ? `${item.name} (${activeRole} Restricted)`
                    : item.name
                  : undefined
              }
              className={({ isActive }) =>
                `group relative flex items-center rounded-xl px-3 py-2.5 text-xs font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-800/40 font-semibold'
                    : isRestricted
                    ? 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-300 opacity-80'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                } ${collapsed ? 'justify-center px-2' : 'justify-between'}`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                        isActive
                          ? 'text-white'
                          : isRestricted
                          ? 'text-slate-500 group-hover:text-slate-400'
                          : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    />
                    {!collapsed && (
                      <span className="truncate text-[13px]">{item.name}</span>
                    )}
                  </div>

                  {!collapsed && (
                    <div className="flex items-center gap-1.5 ml-auto">
                      {isRestricted ? (
                        <span className="inline-flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-slate-800 text-slate-400 border border-slate-700">
                          <Lock className="h-2.5 w-2.5" />
                          {access.badge || 'Lock'}
                        </span>
                      ) : access.badge ? (
                        <span className="text-[9px] px-2 py-0.5 rounded-full font-mono font-bold bg-slate-800/80 text-blue-300 border border-slate-700">
                          {access.badge}
                        </span>
                      ) : item.badge ? (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                            isActive
                              ? 'bg-blue-700 text-blue-100'
                              : 'bg-slate-800 text-slate-400 group-hover:bg-slate-700'
                          }`}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </div>
                  )}

                  {/* Tooltip on collapsed state */}
                  {collapsed && (
                    <div className="absolute left-full ml-3 hidden rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xl group-hover:block z-50 whitespace-nowrap border border-slate-700">
                      <span>{item.name}</span>
                      {isRestricted && (
                        <span className="ml-1 text-[10px] text-amber-400 font-normal">
                          (Restricted for {activeRole})
                        </span>
                      )}
                    </div>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info: Active Role Badge */}
      <div className="border-t border-[#1E293B] p-3 bg-[#080F1E]/90">
        {!collapsed ? (
          <div className="flex items-center justify-between rounded-2xl bg-[#0F1D38] p-3 border border-blue-900/40">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-slate-200">
                  Role: <strong className="text-white">{activeRole}</strong>
                </span>
                <span className="text-[10px] text-slate-400">Chit Act Compliant</span>
              </div>
            </div>
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
        ) : (
          <div className="flex justify-center" title={`Active Role: ${activeRole}`}>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20 animate-pulse" />
          </div>
        )}
      </div>
    </aside>
  );
};