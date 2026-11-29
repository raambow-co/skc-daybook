import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, User, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { employees, companySettings, login, isAuthenticated } = useAccounting();

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const loginAccounts = employees.filter((e) => e.loginId && e.password);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanId = loginId.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanId || !cleanPass) {
      setError('Please enter User ID and Password.');
      return;
    }

    const matched = employees.find(
      (emp) => emp.loginId?.toLowerCase() === cleanId && emp.password === cleanPass
    );

    if (!matched) {
      setError('Invalid User ID or Password.');
      return;
    }

    if (matched.status !== 'Active') {
      setError('This account is inactive.');
      return;
    }

    login(matched.role, matched);
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#EEF2F6] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4">
        {/* Simple Title */}
        <div className="rounded-2xl border-2 border-slate-300 bg-white p-5 text-center shadow-xs">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B1528] font-black text-white text-sm">
            SKC
          </div>
          <h1 className="text-base font-black text-slate-900">
            {companySettings.companyName}
          </h1>
          <p className="text-xs font-medium text-slate-500 mt-0.5">
            Cash Inflow &amp; Outflow System
          </p>
        </div>

        {/* Simple Login Card */}
        <div className="rounded-2xl border-2 border-slate-300 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Login</h2>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                User ID
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="admin, emp1, emp2, emp3"
                  autoFocus
                  className="w-full rounded-xl border-2 border-slate-200 bg-white py-2 pl-9 pr-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-xl border-2 border-slate-200 bg-white py-2 pl-9 pr-9 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-bold text-white transition-colors cursor-pointer"
            >
              <span>Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Plain Account List */}
        <div className="rounded-2xl border-2 border-slate-300 bg-white p-3.5 shadow-xs space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1">
            Accounts (Tap to fill)
          </div>
          {loginAccounts.map((acc) => (
            <button
              key={acc.id}
              type="button"
              onClick={() => {
                setLoginId(acc.loginId!);
                setPassword(acc.password!);
                setError('');
              }}
              className="w-full flex items-center justify-between rounded-xl border border-slate-200 hover:bg-slate-50 px-3 py-2 text-xs transition-colors cursor-pointer"
            >
              <span className="font-semibold text-slate-800">
                {acc.name}{' '}
                <span className="text-[10px] text-slate-500">({acc.role})</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-slate-700">
                {acc.loginId} / {acc.password}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
