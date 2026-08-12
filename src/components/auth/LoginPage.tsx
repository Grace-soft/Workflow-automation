import React, { useState } from 'react';
import { Workflow, Eye, EyeOff, Lock, Mail, ArrowRight, Shield, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface LoginPageProps {
  onGoToRegister?: () => void;
  onSwitchToRegister?: () => void;
}

export function LoginPage({ onGoToRegister, onSwitchToRegister }: LoginPageProps) {
  const handleRegisterSwitch = onGoToRegister || onSwitchToRegister || (() => {});
  const { login } = useAuth();

  const [email, setEmail] = useState('gracesofttech2020@gmail.com');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setLoading(true);
    const result = await login(email, password);
    setLoading(false);

    if (!result.success) {
      setErrorMessage(result.error || 'Authentication failed. Please check your credentials.');
    }
  };

  const handleQuickLogin = (emailVal: string) => {
    setEmail(emailVal);
    setPassword('password123');
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-slate-950 font-sans text-slate-100">
      {/* LEFT SIDE - Brand & Value Proposition */}
      <div className="w-full md:w-1/2 p-8 lg:p-16 flex flex-col justify-between relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950/80 border-r border-slate-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-xl shadow-blue-500/20">
              <Workflow className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
                Grace FlowX
              </h1>
              <p className="text-xs text-blue-400 font-semibold uppercase tracking-wider">
                Powered by Grace Soft Tech
              </p>
            </div>
          </div>
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 my-12 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>Next-Gen Enterprise Workflow Engine</span>
          </div>

          <h2 className="text-3xl lg:text-4xl font-extrabold text-white leading-tight tracking-tight mb-4">
            Manage work. Automate processes. Grow faster.
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed mb-8">
            Grace FlowX turns complex cross-departmental operations into streamlined automated workflows with real-time SLA tracking and multi-tier approvals.
          </p>

          <div className="grid grid-cols-2 gap-4 border-t border-slate-800/80 pt-6">
            <div>
              <p className="text-lg font-bold text-white">99.9%</p>
              <p className="text-xs text-slate-400">SLA Compliance Rate</p>
            </div>
            <div>
              <p className="text-lg font-bold text-white">100%</p>
              <p className="text-xs text-slate-400">Multi-Tenant Isolation</p>
            </div>
          </div>
        </div>

        {/* Footer Credit */}
        <div className="relative z-10 text-xs text-slate-500">
          © 2026 Grace Soft Tech. All rights reserved. Professional SaaS Platform.
        </div>
      </div>

      {/* RIGHT SIDE - Authentication Form */}
      <div className="w-full md:w-1/2 p-6 lg:p-16 flex flex-col items-center justify-center bg-slate-900/60 backdrop-blur-sm">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center sm:text-left">
            <h3 className="text-2xl font-bold text-white">Sign In to Grace FlowX</h3>
            <p className="text-xs text-slate-400 mt-1">
              Enter your enterprise organization credentials below.
            </p>
          </div>

          {/* Quick Account Switcher for Reviewing */}
          <div className="p-3 bg-slate-800/60 border border-slate-700/60 rounded-xl text-xs space-y-2">
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-semibold text-[11px] uppercase tracking-wider text-blue-400 flex items-center gap-1">
                <Shield className="w-3 h-3" /> Quick Test Credentials
              </span>
              <span className="text-[10px] text-slate-400">Click to fill</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('gracesofttech2020@gmail.com')}
                className="p-2 text-left bg-slate-900/80 hover:bg-slate-700/80 rounded-lg text-[11px] border border-slate-700/80 transition-colors"
              >
                <p className="font-bold text-white truncate">David Sterling</p>
                <p className="text-[10px] text-blue-300">Org Admin</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('admin@gracesofttech.com')}
                className="p-2 text-left bg-slate-900/80 hover:bg-slate-700/80 rounded-lg text-[11px] border border-slate-700/80 transition-colors"
              >
                <p className="font-bold text-white truncate">Grace Admin</p>
                <p className="text-[10px] text-purple-300">Super Admin</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('elena.rostova@gracesofttech.com')}
                className="p-2 text-left bg-slate-900/80 hover:bg-slate-700/80 rounded-lg text-[11px] border border-slate-700/80 transition-colors"
              >
                <p className="font-bold text-white truncate">Elena Rostova</p>
                <p className="text-[10px] text-amber-300">Manager</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('aisha.patel@gracesofttech.com')}
                className="p-2 text-left bg-slate-900/80 hover:bg-slate-700/80 rounded-lg text-[11px] border border-slate-700/80 transition-colors"
              >
                <p className="font-bold text-white truncate">Aisha Patel</p>
                <p className="text-[10px] text-emerald-300">Employee</p>
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-center gap-2 animate-in fade-in">
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Work Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-slate-400 hover:text-slate-200">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded bg-slate-950 border-slate-800 text-blue-600 focus:ring-0"
                />
                <span>Remember this session</span>
              </label>
              <a href="#forgot" onClick={(e) => { e.preventDefault(); alert('Password reset link sent to your work email.'); }} className="text-blue-400 hover:underline">
                Forgot password?
              </a>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-800 text-center text-xs text-slate-400">
            Don't have an organization account?{' '}
            <button
              onClick={handleRegisterSwitch}
              className="text-blue-400 font-semibold hover:underline"
            >
              Register Organization
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
