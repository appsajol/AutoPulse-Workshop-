import React, { useState, useEffect } from 'react';
import { JobCard, Part, Mechanic, Vehicle, Customer, StockTransaction, WorkshopUser } from './types/workshop';
import { workshopService, getSupabaseConfig } from './lib/supabase';
import { DashboardOverview } from './components/DashboardOverview';
import { JobCardList } from './components/JobCardList';
import { PartsIssueModule } from './components/PartsIssueModule';
import { InventoryMaster } from './components/InventoryMaster';
import { BillingInvoiceModule } from './components/BillingInvoiceModule';
import { JobCardCreateModal } from './components/JobCardCreateModal';
import { JobCardPrintView } from './components/JobCardPrintView';
import { SupabaseConfigModal } from './components/SupabaseConfigModal';
import { LoginScreen } from './components/LoginScreen';
import {
  LayoutDashboard,
  FileSpreadsheet,
  PackageCheck,
  Boxes,
  Receipt,
  Database,
  Plus,
  Wrench,
  Car,
  Bell,
  Sparkles,
  Server,
  UserCheck,
  CheckCircle2,
  Menu,
  X,
  Settings,
  LogOut,
  Shield,
  User,
} from 'lucide-react';

type ActiveTab = 'dashboard' | 'job_cards' | 'parts_issue' | 'inventory' | 'billing';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Core Data States
  const [jobCards, setJobCards] = useState<JobCard[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals & Active Target items
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [printJobCard, setPrintJobCard] = useState<JobCard | null>(null);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
  const [targetedJobCardForIssue, setTargetedJobCardForIssue] = useState<JobCard | null>(null);
  const [targetedJobCardForBill, setTargetedJobCardForBill] = useState<JobCard | null>(null);

  // Staff User Session State (Defaulting to Main Admin Sajol if logged in)
  const [currentUser, setCurrentUser] = useState<WorkshopUser | null>(() => workshopService.getCurrentUser());
  const [currentRole, setCurrentRole] = useState<'Admin' | 'Service Advisor' | 'Mechanic' | 'Storekeeper'>(
    () => (workshopService.getCurrentUser()?.role || 'Admin')
  );

  // Supabase Configuration Status
  const [supabaseConfig, setSupabaseConfig] = useState(getSupabaseConfig());

  const handleLogout = async () => {
    if (confirm('Are you sure you want to sign out of the Workshop Management Portal?')) {
      await workshopService.logout();
      setCurrentUser(null);
    }
  };

  // Load all data
  const loadAllData = async () => {
    try {
      const [cardsData, partsData, mechsData, vehsData, custsData, transData] = await Promise.all([
        workshopService.getJobCards(),
        workshopService.getParts(),
        workshopService.getMechanics(),
        workshopService.getVehicles(),
        workshopService.getCustomers(),
        workshopService.getStockTransactions(),
      ]);

      setJobCards(cardsData);
      setParts(partsData);
      setMechanics(mechsData);
      setVehicles(vehsData);
      setCustomers(custsData);
      setTransactions(transData);
      setSupabaseConfig(getSupabaseConfig());
    } catch (err) {
      console.error('Error loading workshop data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();

    // Subscribe to real-time events across tables
    const unsubJobCards = workshopService.subscribe('job_cards', () => {
      loadAllData();
    });
    const unsubParts = workshopService.subscribe('parts', () => {
      loadAllData();
    });
    const unsubTrans = workshopService.subscribe('stock_transactions', () => {
      loadAllData();
    });

    return () => {
      unsubJobCards();
      unsubParts();
      unsubTrans();
    };
  }, []);

  // Handlers for cross-module jumps
  const handleSelectIssueParts = (jobCard: JobCard) => {
    setTargetedJobCardForIssue(jobCard);
    setActiveTab('parts_issue');
  };

  const handleSelectBill = (jobCard: JobCard) => {
    setTargetedJobCardForBill(jobCard);
    setActiveTab('billing');
  };

  const handleCreatedJobCardSuccess = (newJobCardNo: string) => {
    setIsCreateModalOpen(false);
    loadAllData();
    setActiveTab('job_cards');
  };

  const lowStockCount = parts.filter((p) => p.current_stock <= p.reorder_level).length;

  if (!currentUser) {
    return (
      <LoginScreen
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setCurrentRole(user.role);
          loadAllData();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex text-slate-800 font-sans antialiased">
      {/* SIDEBAR NAVIGATION (Desktop) */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-white shrink-0 border-r border-slate-800 print:hidden">
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-black text-lg text-white shadow-md shadow-blue-500/20">
            AP
          </div>
          <div>
            <h1 className="font-black text-sm tracking-tight text-white uppercase flex items-center gap-1.5">
              AutoPulse
              <span className="text-[10px] font-bold bg-blue-500/30 text-blue-300 px-1.5 py-0.2 rounded border border-blue-400/30">
                PRO
              </span>
            </h1>
            <p className="text-[11px] text-slate-400 font-medium">Workshop Management</p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard Hub
          </button>

          <button
            onClick={() => setActiveTab('job_cards')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'job_cards'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="w-4 h-4" />
              Job Card Work Orders
            </div>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-mono">
              {jobCards.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('parts_issue')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'parts_issue'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <PackageCheck className="w-4 h-4 text-amber-400" />
            Parts Issue Transaction
          </button>

          <button
            onClick={() => setActiveTab('inventory')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'inventory'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <Boxes className="w-4 h-4 text-emerald-400" />
              Parts Master & Stock
            </div>
            {lowStockCount > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/30 text-amber-300 border border-amber-400/30">
                {lowStockCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('billing')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'billing'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Receipt className="w-4 h-4 text-indigo-400" />
            Billing & Invoicing
          </button>
        </nav>

        {/* Settings & System Preferences */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <button
            onClick={() => setIsSupabaseModalOpen(true)}
            className="w-full flex items-center justify-between p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all text-xs font-semibold group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Settings className="w-4 h-4 text-slate-400 group-hover:text-blue-400 group-hover:rotate-45 transition-transform" />
              <span>Settings & Preferences</span>
            </div>
            <span className="text-[10px] text-slate-500 group-hover:text-slate-300 font-mono">
              {supabaseConfig.isConnected ? 'Cloud' : 'Local'}
            </span>
          </button>
        </div>
      </aside>

      {/* MAIN VIEW AREA */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP NAVBAR (Hidden in Print) */}
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-30 shadow-2xs print:hidden">
          {/* Mobile menu trigger */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg md:hidden"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-slate-900 capitalize hidden sm:inline">
                {activeTab.replace('_', ' ')}
              </span>
              {lowStockCount > 0 && (
                <button
                  onClick={() => setActiveTab('inventory')}
                  className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-800 text-[11px] font-bold rounded-lg border border-amber-200"
                >
                  <Bell className="w-3.5 h-3.5 text-amber-600" />
                  {lowStockCount} Reorder Alerts
                </button>
              )}
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2.5">
            {/* User Profile Badge */}
            {currentUser && (
              <div className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 bg-slate-100 rounded-xl border border-slate-200">
                <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-black flex items-center justify-center text-xs shadow-2xs">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="text-left hidden sm:block">
                  <span className="font-bold text-xs text-slate-900 block leading-tight flex items-center gap-1">
                    {currentUser.name}
                    {(currentUser.is_main_admin || currentUser.username.toLowerCase() === 'sajol') && (
                      <span className="text-[9px] font-bold bg-purple-100 text-purple-900 px-1 py-0.2 rounded border border-purple-200">
                        ADMIN
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">
                    {currentUser.role}
                  </span>
                </div>
              </div>
            )}

            {/* System Settings Button (Opens User Management, Supabase, Profile, etc.) */}
            <button
              onClick={() => setIsSupabaseModalOpen(true)}
              title="System & Staff Settings"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer border border-slate-200 shadow-2xs"
            >
              <Settings className="w-4 h-4" />
            </button>

            {/* Sign Out Button */}
            <button
              onClick={handleLogout}
              title="Sign Out of Workshop Portal"
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-red-200"
            >
              <LogOut className="w-4 h-4" />
            </button>

            {/* Primary Action Button */}
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer ml-1"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Job Card</span>
              <span className="sm:hidden">Create</span>
            </button>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900 text-white p-4 space-y-2 border-b border-slate-800">
            <button
              onClick={() => {
                setActiveTab('dashboard');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-xs font-semibold rounded-lg hover:bg-slate-800"
            >
              Dashboard
            </button>
            <button
              onClick={() => {
                setActiveTab('job_cards');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-xs font-semibold rounded-lg hover:bg-slate-800"
            >
              Job Cards ({jobCards.length})
            </button>
            <button
              onClick={() => {
                setActiveTab('parts_issue');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-xs font-semibold rounded-lg hover:bg-slate-800 text-amber-400"
            >
              Parts Issue
            </button>
            <button
              onClick={() => {
                setActiveTab('inventory');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-xs font-semibold rounded-lg hover:bg-slate-800 text-emerald-400"
            >
              Parts Master & Stock
            </button>
            <button
              onClick={() => {
                setActiveTab('billing');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-xs font-semibold rounded-lg hover:bg-slate-800 text-indigo-400"
            >
              Billing & Invoicing
            </button>
            <button
              onClick={() => {
                setIsSupabaseModalOpen(true);
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-xs font-semibold rounded-lg hover:bg-slate-800 text-slate-300 flex items-center gap-2 border-t border-slate-800 pt-3 mt-1"
            >
              <Settings className="w-4 h-4 text-slate-400" />
              Settings & Preferences
            </button>
          </div>
        )}

        {/* MAIN BODY CONTENT */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {isLoading ? (
            <div className="py-24 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-xs font-semibold text-slate-500">Connecting to Workshop Database...</p>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardOverview
                  jobCards={jobCards}
                  parts={parts}
                  mechanics={mechanics}
                  transactions={transactions}
                  onNavigateToTab={(tab) => setActiveTab(tab)}
                  onOpenCreateJobCard={() => setIsCreateModalOpen(true)}
                  onSelectPrintJobCard={(card) => setPrintJobCard(card)}
                  onSelectIssueParts={handleSelectIssueParts}
                  onSelectBill={handleSelectBill}
                  onRefreshData={loadAllData}
                />
              )}

              {activeTab === 'job_cards' && (
                <JobCardList
                  jobCards={jobCards}
                  onOpenCreateModal={() => setIsCreateModalOpen(true)}
                  onSelectPrint={(card) => setPrintJobCard(card)}
                  onSelectIssueParts={handleSelectIssueParts}
                  onSelectBill={handleSelectBill}
                  onRefresh={loadAllData}
                />
              )}

              {activeTab === 'parts_issue' && (
                <PartsIssueModule
                  initialJobCard={targetedJobCardForIssue}
                  jobCards={jobCards}
                  parts={parts}
                  onRefresh={loadAllData}
                  onNavigateToBilling={handleSelectBill}
                />
              )}

              {activeTab === 'inventory' && (
                <InventoryMaster
                  parts={parts}
                  onRefresh={loadAllData}
                  onSelectIssueToJobCard={() => setActiveTab('parts_issue')}
                />
              )}

              {activeTab === 'billing' && (
                <BillingInvoiceModule
                  initialJobCard={targetedJobCardForBill}
                  jobCards={jobCards}
                  onRefresh={loadAllData}
                  onOpenPartsIssue={handleSelectIssueParts}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* MODAL 1: CREATE JOB CARD */}
      {isCreateModalOpen && (
        <JobCardCreateModal
          vehicles={vehicles}
          customers={customers}
          mechanics={mechanics}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={handleCreatedJobCardSuccess}
        />
      )}

      {/* MODAL 2: PRINT JOB CARD WORK ORDER */}
      {printJobCard && (
        <JobCardPrintView jobCard={printJobCard} onClose={() => setPrintJobCard(null)} />
      )}

      {/* MODAL 3: SETTINGS, USER MANAGEMENT & DATABASE */}
      {isSupabaseModalOpen && (
        <SupabaseConfigModal
          currentUser={currentUser}
          onClose={() => setIsSupabaseModalOpen(false)}
          onRefreshData={loadAllData}
        />
      )}
    </div>
  );
}
