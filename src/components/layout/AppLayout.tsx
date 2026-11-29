import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';
import { SaveLoginPrompt } from '@/components/auth/SaveLoginPrompt';

export const AppLayout: React.FC = () => {
  // Desktop-first: expanded by default, collapses when user toggles
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem('skc_sidebar_collapsed');
    return saved ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem('skc_sidebar_collapsed', JSON.stringify(collapsed));
  }, [collapsed]);

  const toggleCollapse = () => {
    setCollapsed((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-[#EEF2F6] flex">
      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
      />

      {/* Main Container */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
          collapsed ? 'pl-20' : 'pl-64'
        }`}
      >
        {/* Top Header */}
        <TopHeader
          onToggleSidebar={toggleCollapse}
          collapsed={collapsed}
        />

        {/* Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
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

      {/* Ask to Save Login Details after signing in */}
      <SaveLoginPrompt />
    </div>
  );
};
