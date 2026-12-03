import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  Users,
} from 'lucide-react';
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

    // Login without auto-saving so the sleek "Save Login Details?" prompt asks inside the app
    login(matched.role, matched, false);
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#080F1E] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Ambient luxury glow */}
      <div className="pointer-events-none absolute -top-40 -left-40 h-[480px] w-[480px] rounded-full bg-blue-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[480px] w-[480px] rounded-full bg-indigo-600/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[360px] w-[360px] rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative z-10 w-full max-w-[410px] space-y-4">
        {/* Main Elevated Auth Card */}
        <div className="overflow-hidden rounded-3xl border border-slate-700/70 bg-white shadow-2xl">
          {/* Obsidian Brand Header */}
          <div className="bg-gradient-to-br from-[#0B1528] via-[#111F3A] to-[#16274B] px-7 py-6 text-white relative overflow-hidden">
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-blue-500/20 blur-xl" />
            <div className="relative flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 font-black text-white shadow-lg shadow-blue-900/50 text-base tracking-tight">
                SKC
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-black tracking-tight text-white truncate">
                  {companySettings.companyName}
                </h1>
                <p className="text-[11px] font-medium text-blue-200/80 mt-0.5">
                  Cash Inflow &amp; Outflow
                </p>
              </div>
            </div>
          </div>

          {/* Form Body */}
          <div className="p-6 sm:p-7 space-y-5">
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Welcome back
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sign in with your Admin or Employee ID
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  User ID
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="admin, emp1, emp2, emp3"
                    autoFocus
                    className="w-full rounded-xl border-2 border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border-2 border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-10 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0B1528] via-blue-700 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-6 py-3 text-xs font-bold text-white shadow-lg shadow-blue-900/25 transition-all cursor-pointer"
              >
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Sleek Glass Quick-Fill Accounts Card */}
        <div className="rounded-2xl border border-slate-700/70 bg-slate-900/70 backdrop-blur-md p-3.5 space-y-2 shadow-xl">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 px-1">
            Accounts &bull; Tap to Fill
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {loginAccounts.map((acc) => {
              const isAdmin = acc.role === 'Admin';
              const isSelected = loginId.trim().toLowerCase() === acc.loginId?.toLowerCase();
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    setLoginId(acc.loginId!);
                    setPassword(acc.password!);
                    setError('');
                  }}
                  className={`w-full flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-all cursor-pointer ${
                    isSelected
                      ? isAdmin
                        ? 'border-purple-400/70 bg-purple-500/20 text-white'
                        : 'border-emerald-400/70 bg-emerald-500/20 text-white'
                      : 'border-slate-800 bg-slate-800/50 hover:bg-slate-800 text-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold truncate">
                    {isAdmin ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                    ) : (
                      <Users className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate">{acc.name}</span>
                    <span className="text-[10px] text-slate-400">
                      ({acc.role === 'Admin' ? 'Admin' : acc.branch || acc.role})
                    </span>
                  </span>
                  <span className="font-mono text-[11px] font-bold text-blue-300 shrink-0 ml-2">
                    {acc.loginId} / {acc.password}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
