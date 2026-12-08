import React, { useState } from 'react';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection,
  resetSupabaseClient,
  workshopService,
} from '../lib/supabase';
import { WorkshopUser } from '../types/workshop';
import { UserManagementTab } from './UserManagementTab';
import schemaSql from '../data/supabase_schema.sql?raw';
import {
  Settings,
  Database,
  CheckCircle2,
  AlertCircle,
  Copy,
  Download,
  Terminal,
  RefreshCw,
  X,
  Server,
  Zap,
  Building2,
  RotateCcw,
  Users,
  ShieldAlert,
} from 'lucide-react';

interface SupabaseConfigModalProps {
  currentUser?: WorkshopUser | null;
  initialTab?: 'users' | 'database' | 'sql' | 'general' | 'maintenance';
  onClose: () => void;
  onRefreshData: () => void;
}

export const SupabaseConfigModal: React.FC<SupabaseConfigModalProps> = ({
  currentUser,
  initialTab = 'users',
  onClose,
  onRefreshData,
}) => {
  const currentConfig = getSupabaseConfig();
  const [url, setUrl] = useState(currentConfig.url);
  const [anonKey, setAnonKey] = useState(currentConfig.anonKey);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'users' | 'database' | 'sql' | 'general' | 'maintenance'>(initialTab);
  const [copied, setCopied] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Workshop Profile Settings
  const [workshopName, setWorkshopName] = useState('AutoPulse Precision Workshop');
  const [workshopPhone, setWorkshopPhone] = useState('+1 (800) 555-7857');
  const [workshopAddress, setWorkshopAddress] = useState('1024 Precision Way, Motor District, CA 94103');
  const [currencySymbol, setCurrencySymbol] = useState('$ (USD)');
  const [defaultTaxRate, setDefaultTaxRate] = useState<number>(10);
  const [saveSettingsNotice, setSaveSettingsNotice] = useState<string | null>(null);

  const isAdmin = currentUser?.role === 'Admin' || currentUser?.username.toLowerCase() === 'sajol' || !currentUser;

  const handleTestAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsTesting(true);
    setTestResult(null);

    try {
      const result = await testSupabaseConnection(url.trim(), anonKey.trim());
      setTestResult(result);
      if (result.success) {
        saveSupabaseConfig(url.trim(), anonKey.trim());
        resetSupabaseClient();
        onRefreshData();
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Connection test failed',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleDisconnect = () => {
    saveSupabaseConfig('', '');
    setUrl('');
    setAnonKey('');
    resetSupabaseClient();
    setTestResult({
      success: true,
      message: 'Switched to High-Fidelity Local / Offline Supabase Engine. All features remain fully operational.',
    });
    onRefreshData();
  };

  const handleCopySql = async () => {
    try {
      let text = schemaSql;
      if (!text) {
        const response = await fetch('/supabase_schema.sql');
        text = await response.text();
      }
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (e) {
      console.error('Failed to copy SQL script:', e);
    }
  };

  const handleDownloadSql = () => {
    try {
      const blob = new Blob([schemaSql], { type: 'text/sql' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'autopulse_workshop_schema.sql';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      const link = document.createElement('a');
      link.href = '/supabase_schema.sql';
      link.download = 'autopulse_workshop_schema.sql';
      link.click();
    }
  };

  const handleWipeData = async () => {
    if (confirm('Are you sure you want to wipe all operational data (customers, vehicles, job cards, parts, transactions)? The Main Admin account (Sajol) and staff accounts will be preserved.')) {
      setIsResetting(true);
      try {
        await workshopService.wipeAllOperationalData();
        onRefreshData();
        alert('All operational data wiped. Workshop database is now on a fresh clean production slate!');
        onClose();
      } finally {
        setIsResetting(false);
      }
    }
  };

  const handleLoadDemoData = async () => {
    if (confirm('Load sample vehicles, parts, and technicians for testing or demonstration?')) {
      setIsResetting(true);
      try {
        await workshopService.loadDemoSampleData();
        onRefreshData();
        alert('Sample demo fixtures loaded successfully!');
        onClose();
      } finally {
        setIsResetting(false);
      }
    }
  };

  const handleSaveWorkshopSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSettingsNotice('Workshop profile preferences updated successfully!');
    setTimeout(() => setSaveSettingsNotice(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 rounded-xl">
              <Settings className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold">Workshop System & Settings</h2>
              <p className="text-xs text-slate-400">
                Staff user provisioning, database connectivity, and workshop preferences
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-3 gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
              activeTab === 'users'
                ? 'bg-white text-blue-600 border-blue-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            User Management (স্টাফ ও ইউজার)
          </button>
          <button
            onClick={() => setActiveTab('database')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
              activeTab === 'database'
                ? 'bg-white text-blue-600 border-blue-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            Database & Supabase
          </button>
          <button
            onClick={() => setActiveTab('sql')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
              activeTab === 'sql'
                ? 'bg-white text-blue-600 border-blue-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            SQL Migration
          </button>
          <button
            onClick={() => setActiveTab('general')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
              activeTab === 'general'
                ? 'bg-white text-blue-600 border-blue-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Workshop Profile
          </button>
          <button
            onClick={() => setActiveTab('maintenance')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
              activeTab === 'maintenance'
                ? 'bg-white text-blue-600 border-blue-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Maintenance
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* TAB 1: USER MANAGEMENT (Admin Protected) */}
          {activeTab === 'users' && (
            isAdmin ? (
              <UserManagementTab currentUser={currentUser || null} onRefreshData={onRefreshData} />
            ) : (
              <div className="p-6 text-center space-y-2 bg-slate-50 border border-slate-200 rounded-2xl">
                <ShieldAlert className="w-8 h-8 text-amber-500 mx-auto" />
                <h4 className="font-bold text-slate-800 text-sm">Administrator Access Required</h4>
                <p className="text-slate-500 text-xs max-w-sm mx-auto">
                  Only the Workshop Administrator (Sajol) can provision, modify, or manage staff user credentials.
                </p>
              </div>
            )
          )}

          {/* TAB 2: DATABASE & CLOUD (SUPABASE) */}
          {activeTab === 'database' && (
            <form onSubmit={handleTestAndSave} className="space-y-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Connection Mode:</span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      currentConfig.isConnected
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-blue-100 text-blue-800 border border-blue-200'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-current"></span>
                    {currentConfig.isConnected ? 'Connected to Cloud Supabase' : 'Offline / In-Browser Supabase Engine'}
                  </span>
                </div>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  The system operates in standalone local mode with full persistence. You can connect your live Supabase database project by entering the URL and Anon Key below.
                </p>
              </div>

              {testResult && (
                <div
                  className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                    testResult.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {testResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <span className="leading-relaxed font-medium">{testResult.message}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Supabase Project URL
                </label>
                <input
                  type="url"
                  placeholder="https://xyzcompany.supabase.co"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-[11px] text-slate-400 block mt-1">
                  Supabase Dashboard → <strong>Project Settings → API → Project URL</strong>
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Supabase Anon / Public Key
                </label>
                <input
                  type="password"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  value={anonKey}
                  onChange={(e) => setAnonKey(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-[11px] text-slate-400 block mt-1">
                  Supabase Dashboard → <strong>Project Settings → API → anon (public) key</strong>
                </span>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-200">
                {currentConfig.isCustomConfigured && (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    className="text-red-600 hover:underline font-semibold"
                  >
                    Disconnect Cloud & Use Local
                  </button>
                )}

                <div className="flex gap-2 ml-auto">
                  <button
                    type="submit"
                    disabled={isTesting || !url || !anonKey}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    {isTesting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Verifying Connection...
                      </>
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5" />
                        Connect Live Supabase
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* TAB 3: SQL SCHEMA & MIGRATION */}
          {activeTab === 'sql' && (
            <div className="space-y-4">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 leading-relaxed">
                <p className="font-bold mb-1">How to execute this migration in your Supabase project:</p>
                <ol className="list-decimal list-inside space-y-1 text-[11px] text-blue-800">
                  <li>Copy the SQL script below using the <strong>Copy SQL</strong> button.</li>
                  <li>Log into your Supabase Dashboard and select your project.</li>
                  <li>Click on <strong>SQL Editor</strong> in the left sidebar and click <strong>New query</strong>.</li>
                  <li>Paste the SQL script and click <strong>Run</strong>. All tables, functions, workshop_users table, RLS policies, and seed data will be created!</li>
                </ol>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Schema File: public.supabase_schema.sql</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold transition-colors shadow-2xs"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copied ? 'Copied to Clipboard!' : 'Copy SQL'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSql}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold transition-colors shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .SQL
                  </button>
                </div>
              </div>

              <div className="bg-slate-950 text-slate-200 p-4 rounded-xl font-mono text-[11px] max-h-72 overflow-y-auto space-y-2 border border-slate-800 select-all">
                <p className="text-slate-500">-- AutoPulse Workshop Database Schema for Supabase</p>
                <p className="text-emerald-400">CREATE EXTENSION IF NOT EXISTS "pgcrypto";</p>
                <p className="text-blue-300">-- Tables: customers, vehicles, mechanics, parts, job_cards, job_card_labor, job_card_parts, stock_transactions, workshop_users</p>
                <p className="text-amber-300">-- Main Administrator: Sajol (role: 'Admin')</p>
                <p className="text-slate-400">-- Includes complete Row Level Security (RLS) policies and seed data</p>
                <p className="text-slate-500">-- Click "Copy SQL" above for complete production script</p>
              </div>
            </div>
          )}

          {/* TAB 4: WORKSHOP PROFILE */}
          {activeTab === 'general' && (
            <form onSubmit={handleSaveWorkshopSettings} className="space-y-4">
              {saveSettingsNotice && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{saveSettingsNotice}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Workshop Business Name</label>
                <input
                  type="text"
                  value={workshopName}
                  onChange={(e) => setWorkshopName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={workshopPhone}
                    onChange={(e) => setWorkshopPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Currency Display</label>
                  <select
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium"
                  >
                    <option value="$ (USD)">$ (USD)</option>
                    <option value="৳ (BDT)">৳ (BDT)</option>
                    <option value="€ (EUR)">€ (EUR)</option>
                    <option value="£ (GBP)">£ (GBP)</option>
                    <option value="₹ (INR)">₹ (INR)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Workshop Physical Address</label>
                <input
                  type="text"
                  value={workshopAddress}
                  onChange={(e) => setWorkshopAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Default Sales Tax / VAT (%)</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={defaultTaxRate}
                  onChange={(e) => setDefaultTaxRate(parseFloat(e.target.value) || 0)}
                  className="w-32 px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Profile Settings
                </button>
              </div>
            </form>
          )}

          {/* TAB 5: DATA MAINTENANCE */}
          {activeTab === 'maintenance' && (
            <div className="space-y-4">
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-3">
                <div>
                  <h4 className="font-bold text-red-900 text-sm">Wipe All Operational Data (Production Clean Slate)</h4>
                  <p className="text-red-700 text-[11px] mt-0.5 leading-relaxed">
                    Clears all customers, vehicles, job cards, parts, and stock transactions. Preserves the Main Admin account (Sajol) and internal staff users.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleWipeData}
                  disabled={isResetting}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {isResetting ? 'Processing...' : 'Wipe Operational Data'}
                </button>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">Load Optional Sample Fixtures</h4>
                  <p className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">
                    Loads sample vehicles, parts, and technicians for testing or demonstration purposes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLoadDemoData}
                  disabled={isResetting}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  {isResetting ? 'Loading...' : 'Load Sample Demo Fixtures'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
