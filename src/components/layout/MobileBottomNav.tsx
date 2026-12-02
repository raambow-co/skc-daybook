import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Menu,
} from 'lucide-react';

interface MobileBottomNavProps {
  onOpenMenu: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenMenu }) => {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-30 lg:hidden border-t border-slate-200/90 bg-white/95 backdrop-blur-md shadow-[0_-8px_30px_rgb(15,23,42,0.08)]"
    >
      <div className="grid grid-cols-5 items-center h-16 px-1.5 max-w-lg mx-auto">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-all ${
              isActive
                ? 'text-[#0B1528] font-bold'
                : 'text-slate-500 hover:text-slate-800 font-medium'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <div
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  isActive ? 'bg-[#0B1528] text-white shadow-xs' : ''
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
              </div>
              <span className="text-[10px] leading-none">Home</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/receipts"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-all ${
              isActive
                ? 'text-emerald-700 font-bold'
                : 'text-slate-500 hover:text-slate-800 font-medium'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <div
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  isActive ? 'bg-emerald-600 text-white shadow-xs' : ''
                }`}
              >
                <ArrowDownLeft className="h-4 w-4" />
              </div>
              <span className="text-[10px] leading-none">Receipts</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/payments"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-all ${
              isActive
                ? 'text-rose-700 font-bold'
                : 'text-slate-500 hover:text-slate-800 font-medium'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <div
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  isActive ? 'bg-rose-600 text-white shadow-xs' : ''
                }`}
              >
                <ArrowUpRight className="h-4 w-4" />
              </div>
              <span className="text-[10px] leading-none">Payments</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/day-book"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-all ${
              isActive
                ? 'text-blue-700 font-bold'
                : 'text-slate-500 hover:text-slate-800 font-medium'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <div
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  isActive ? 'bg-blue-600 text-white shadow-xs' : ''
                }`}
              >
                <CalendarDays className="h-4 w-4" />
              </div>
              <span className="text-[10px] leading-none">Day Book</span>
            </>
          )}
        </NavLink>

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-slate-500 hover:text-slate-900 font-medium transition-all cursor-pointer"
        >
          <div className="flex h-7 w-11 items-center justify-center rounded-full">
            <Menu className="h-4 w-4" />
          </div>
          <span className="text-[10px] leading-none">More</span>
        </button>
      </div>
    </nav>
  );
};
