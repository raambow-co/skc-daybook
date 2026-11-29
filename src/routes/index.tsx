import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAccounting } from '@/context/AccountingContext';

import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ReceiptsPage } from '@/pages/ReceiptsPage';
import { PaymentsPage } from '@/pages/PaymentsPage';
import { DayBookPage } from '@/pages/DayBookPage';
import { CashBookPage } from '@/pages/CashBookPage';
import { BankBookPage } from '@/pages/BankBookPage';
import { CustomersPage } from '@/pages/CustomersPage';
import { ChitGroupsPage } from '@/pages/ChitGroupsPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { EmployeesPage } from '@/pages/EmployeesPage';
import { SettingsPage } from '@/pages/SettingsPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAccounting();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Login / Role Selection Screen */}
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        {/* Default route redirects to dashboard */}
        <Route index element={<Navigate to="/dashboard" replace />} />
        
        {/* All 11 navigation modules */}
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="receipts" element={<ReceiptsPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="day-book" element={<DayBookPage />} />
        <Route path="cash-book" element={<CashBookPage />} />
        <Route path="bank-book" element={<BankBookPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="chit-groups" element={<ChitGroupsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="employees" element={<EmployeesPage />} />
        <Route path="settings" element={<SettingsPage />} />

        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
};
