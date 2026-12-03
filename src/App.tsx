import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AccountingProvider } from '@/context/AccountingContext';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { AppRoutes } from './routes';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AccountingProvider>
          <AppRoutes />
        </AccountingProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
