import React, { useState } from 'react';
import { workshopService } from '../lib/supabase';
import { WorkshopUser } from '../types/workshop';
import {
  Lock,
  User,
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  Car,
  Wrench,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (user: WorkshopUser) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('Sajol');
  const [password, setPassword] = useState('990088');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const res = await workshopService.login(username, password);
      if (res.success && res.user) {
        onLoginSuccess(res.user);
      } else {
        setErrorMsg(res.message || 'Login failed. Please check credentials.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during authentication.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillAdminCredentials = () => {
    setUsername('Sajol');
    setPassword('990088');
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-6 text-slate-100 font-sans relative overflow-hidden">
      {/* Background Subtle Ambient Lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main Login Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-md p-8 relative z-10">
        {/* Branding Header */}
        <div className="text-center space-y-2 pb-6 border-b border-slate-800">
          <div className="w-14 h-14 bg-gradient-to-tr from-blue-700 to-blue-500 rounded-2xl flex items-center justify-center font-black text-2xl text-white mx-auto shadow-lg shadow-blue-600/25 border border-blue-400/30">
            AP
          </div>
          <h1 className="text-xl font-black tracking-tight text-white uppercase">
            AutoPulse Workshop Portal
          </h1>
          <p className="text-xs text-slate-400">
            Internal Business Management, Job Cards & Inventory System
          </p>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-800/80 border border-slate-700 text-slate-300 rounded-full text-[11px] font-medium mt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Authorized Staff & Technician Access Only
          </div>
        </div>

        {/* Quick Admin Credentials Callout */}
        <div className="mt-5 p-3.5 bg-blue-950/50 border border-blue-800/60 rounded-2xl flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-blue-300 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              Main Administrator Credentials:
            </span>
            <button
              type="button"
              onClick={handleFillAdminCredentials}
              className="text-[10px] font-bold text-blue-400 hover:text-blue-300 underline cursor-pointer"
            >
              Autofill
            </button>
          </div>
          <div className="flex justify-between items-center text-xs font-mono bg-slate-900/80 p-2 rounded-xl border border-blue-900/40">
            <span className="text-slate-300">
              Username: <strong className="text-white">Sajol</strong>
            </span>
            <span className="text-slate-300">
              Password: <strong className="text-white">990088</strong>
            </span>
          </div>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mt-4 p-3 bg-red-950/60 border border-red-800/80 rounded-xl text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="mt-5 space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">
              Username or Registered Email
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter Sajol or staff username"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">
              Account Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-200 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Signing In...
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                Sign In to Workshop Portal
              </>
            )}
          </button>
        </form>

        {/* Private Software Notice (No public signup) */}
        <div className="mt-6 pt-4 border-t border-slate-800 text-center">
          <p className="text-[11px] text-slate-500 leading-relaxed">
            <strong>Internal Enterprise System:</strong> Public self-registration is disabled. New accounts for Service Advisors, Mechanics, and Storekeepers are provisioned exclusively by the Main Admin in <strong>Settings → User Management</strong>.
          </p>
        </div>
      </div>
    </div>
  );
};
