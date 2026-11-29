import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AccountingProvider } from '@/context/AccountingContext';
import { AppRoutes } from './routes';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AccountingProvider>
        <AppRoutes />
      </AccountingProvider>
    </BrowserRouter>
  );
};

export default App;
