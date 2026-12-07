import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';
import { MobileBottomNav } from './MobileBottomNav';
import { SaveLoginPrompt } from '@/components/auth/SaveLoginPrompt';
import { DailyOpeningCashModal } from '@/components/common/DailyOpeningCashModal';

export const AppLayout: React.FC = () => {
  // Desktop-first: expanded by default, collapses when user toggles
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem('skc_sidebar_collapsed');
    return saved ? JSON.parse(saved) : false;
  });
  // Mobile drawer open/close state
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  useEffect(() => {
    localStorage.setItem('skc_sidebar_collapsed', JSON.stringify(collapsed));
  }, [collapsed]);

  const toggleCollapse = () => {
    setCollapsed((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-[#EEF2F6] flex overflow-x-hidden">
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Container */}
      <div
        className={`flex-1 flex flex-col min-w-0 pb-16 lg:pb-0 transition-all duration-300 ease-in-out ${
          collapsed ? 'pl-0 lg:pl-20' : 'pl-0 lg:pl-64'
        }`}
      >
        {/* Top Header */}
        <TopHeader
          onToggleSidebar={() => setMobileOpen((prev) => !prev)}
          collapsed={collapsed}
        />

        {/* Content Area */}
        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto min-w-0">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white py-3 px-6 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-slate-700">Siva Kaveri Chits</span> &copy; {new Date().getFullYear()} — Enterprise Chit & Financial Accounting System
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>Version 1.0.0 (Desktop)</span>
            <span>&bull;</span>
            <span className="text-emerald-600 font-medium">System Online</span>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Dock */}
      <MobileBottomNav onOpenMenu={() => setMobileOpen(true)} />

      {/* Ask to Save Login Details after signing in */}
      <SaveLoginPrompt />

      {/* Daily Opening Cash Prompt (asked once per day per branch) */}
      <DailyOpeningCashModal />
    </div>
  );
};
