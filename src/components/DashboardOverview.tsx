import React, { useState } from 'react';
import { JobCard, Part, Mechanic, StockTransaction } from '../types/workshop';
import { workshopService } from '../lib/supabase';
import {
  Car,
  Boxes,
  Receipt,
  AlertTriangle,
  TrendingUp,
  Clock,
  Wrench,
  CheckCircle2,
  Package,
  Plus,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  Fuel,
  UserPlus,
  X,
} from 'lucide-react';

interface DashboardOverviewProps {
  jobCards: JobCard[];
  parts: Part[];
  mechanics: Mechanic[];
  transactions: StockTransaction[];
  onNavigateToTab: (tab: 'job_cards' | 'parts_issue' | 'inventory' | 'billing') => void;
  onOpenCreateJobCard: () => void;
  onSelectPrintJobCard: (jobCard: JobCard) => void;
  onSelectIssueParts: (jobCard: JobCard) => void;
  onSelectBill: (jobCard: JobCard) => void;
  onRefreshData?: () => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  jobCards,
  parts,
  mechanics,
  transactions,
  onNavigateToTab,
  onOpenCreateJobCard,
  onSelectPrintJobCard,
  onSelectIssueParts,
  onSelectBill,
  onRefreshData,
}) => {
  const [isAddTechModalOpen, setIsAddTechModalOpen] = useState(false);
  const [techName, setTechName] = useState('');
  const [techSpecialty, setTechSpecialty] = useState('General Automotive Technician');
  const [techPhone, setTechPhone] = useState('');
  const [techExp, setTechExp] = useState(5);
  const [techSubmitting, setTechSubmitting] = useState(false);

  const handleAddTech = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!techName.trim()) return;
    setTechSubmitting(true);
    try {
      await workshopService.addMechanic({
        name: techName.trim(),
        specialty: techSpecialty.trim() || 'General Automotive Technician',
        phone: techPhone.trim() || 'N/A',
        experience_years: Number(techExp) || 1,
        status: 'available',
      });
      setIsAddTechModalOpen(false);
      setTechName('');
      setTechPhone('');
      if (onRefreshData) onRefreshData();
    } finally {
      setTechSubmitting(false);
    }
  };

  // Compute KPIs
  const activeJobCards = jobCards.filter((jc) => jc.status !== 'Closed / Invoiced');
  const openCount = jobCards.filter((jc) => jc.status === 'Open').length;
  const inProgressCount = jobCards.filter((jc) => jc.status === 'In Progress').length;
  const waitingPartsCount = jobCards.filter((jc) => jc.status === 'Waiting for Parts').length;
  const completedCount = jobCards.filter((jc) => jc.status === 'Work Completed').length;
  const closedCount = jobCards.filter((jc) => jc.status === 'Closed / Invoiced').length;

  const totalRevenue = jobCards
    .filter((jc) => jc.payment_status === 'Paid')
    .reduce((acc, curr) => acc + curr.grand_total, 0);

  const inventoryValuation = parts.reduce((acc, curr) => acc + curr.current_stock * curr.purchase_price, 0);
  const lowStockParts = parts.filter((p) => p.current_stock <= p.reorder_level);
  const totalUnitsInStock = parts.reduce((acc, curr) => acc + curr.current_stock, 0);

  const availableMechanics = mechanics.filter((m) => m.status === 'available');

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 text-white rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 border border-slate-800">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs font-semibold border border-blue-400/30">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
            Workshop Operations Active • Realtime Cloud Sync
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            AutoPulse Precision Workshop Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Monitor real-time vehicle job tickets, dispatch certified mechanics, issue spare parts with automated inventory deduction, and generate tax invoices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={onOpenCreateJobCard}
            className="flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-lg transition-all cursor-pointer hover:shadow-blue-500/25"
          >
            <Plus className="w-4 h-4" />
            Create Job Card
          </button>
          <button
            onClick={() => onNavigateToTab('parts_issue')}
            className="flex items-center gap-2 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all cursor-pointer"
          >
            <Package className="w-4 h-4 text-amber-400" />
            Issue Parts
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Job Cards */}
        <div
          onClick={() => onNavigateToTab('job_cards')}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs hover:border-blue-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Job Cards</span>
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Car className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 font-mono mt-2">
            {activeJobCards.length}
          </div>
          <div className="text-xs text-slate-500 mt-2 flex items-center gap-1.5 font-medium">
            <span className="text-blue-600 font-bold">{openCount} Open</span> •{' '}
            <span className="text-amber-600 font-bold">{inProgressCount} In Work</span> •{' '}
            <span className="text-purple-600 font-bold">{waitingPartsCount} Parts</span>
          </div>
        </div>

        {/* Live Inventory Valuation */}
        <div
          onClick={() => onNavigateToTab('inventory')}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs hover:border-blue-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Inventory Value</span>
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 font-mono mt-2">
            ${inventoryValuation.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <div className="text-xs text-slate-500 mt-2 font-medium">
            {totalUnitsInStock.toLocaleString()} parts across {parts.length} catalog SKUs
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div
          onClick={() => onNavigateToTab('inventory')}
          className={`border rounded-2xl p-5 shadow-2xs transition-all cursor-pointer group ${
            lowStockParts.length > 0
              ? 'bg-amber-50/50 border-amber-300 hover:bg-amber-100/50'
              : 'bg-white border-slate-200 hover:border-blue-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Reorder Alerts</span>
            <div className="p-2.5 bg-amber-100 text-amber-700 rounded-xl group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-700 font-mono mt-2">
            {lowStockParts.length}
          </div>
          <div className="text-xs text-amber-800 mt-2 font-medium">
            {lowStockParts.length > 0 ? 'Items below minimum threshold' : 'All stock levels optimal'}
          </div>
        </div>

        {/* Settled Workshop Revenue */}
        <div
          onClick={() => onNavigateToTab('billing')}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs hover:border-blue-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Settled Invoices</span>
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 font-mono mt-2">
            ${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-slate-500 mt-2 font-medium">
            {closedCount} closed tickets settled in database
          </div>
        </div>
      </div>

      {/* Main Two-Column Workflow Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Active Job Cards & Workshop Floor */}
        <div className="lg:col-span-8 space-y-6">
          {/* Active Job Cards Table */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-blue-600" />
                  Workshop Floor Active Tickets
                </h3>
                <p className="text-xs text-slate-500">Live vehicles currently undergoing service or inspection</p>
              </div>
              <button
                onClick={() => onNavigateToTab('job_cards')}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
              >
                View All ({jobCards.length})
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 mt-2">
              {activeJobCards.length === 0 ? (
                <div className="text-center py-10 px-4 border border-dashed border-slate-200 rounded-xl my-2">
                  <Wrench className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No active job tickets on floor</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    Create a new Job Card to intake a customer vehicle, document complaints, and assign labor.
                  </p>
                  <button
                    onClick={onOpenCreateJobCard}
                    className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create First Job Card
                  </button>
                </div>
              ) : (
                activeJobCards.slice(0, 4).map((card) => {
                const v = card.vehicle;
                const c = card.customer || v?.customer;
                const m = card.assigned_mechanic;

                return (
                  <div
                    key={card.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 p-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-xs shrink-0 font-mono">
                        {v?.fuel_type === 'Electric' ? '⚡' : '🚗'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-blue-700 text-xs">
                            {card.job_card_no}
                          </span>
                          <span className="font-mono text-xs font-bold bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">
                            {v?.registration_no}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              card.status === 'In Progress'
                                ? 'bg-amber-100 text-amber-800'
                                : card.status === 'Waiting for Parts'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {card.status}
                          </span>
                        </div>
                        <p className="font-medium text-slate-800 text-xs mt-1">
                          {v?.year} {v?.make} {v?.model} • Owner: {c?.name}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {card.work_nature} • Mechanic: <strong className="text-slate-700">{m?.name || 'Unassigned'}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <div className="text-right mr-2 hidden sm:block">
                        <span className="font-mono font-bold text-slate-900 text-xs block">
                          ${card.grand_total.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {card.parts_items?.length || 0} parts issued
                        </span>
                      </div>

                      <button
                        onClick={() => onSelectPrintJobCard(card)}
                        title="Print Work Order"
                        className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg text-xs"
                      >
                        Print
                      </button>
                      <button
                        onClick={() => onSelectIssueParts(card)}
                        title="Issue Parts"
                        className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-xs font-bold"
                      >
                        Issue Parts
                      </button>
                      <button
                        onClick={() => onSelectBill(card)}
                        title="Invoice"
                        className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold"
                      >
                        Bill
                      </button>
                    </div>
                  </div>
                );
              })
            )}
            </div>
          </div>

          {/* Low Stock Urgent Reorder List */}
          {lowStockParts.length > 0 && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-amber-200">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <h3 className="font-bold text-sm text-amber-900">Urgent Inventory Reorder Watchlist</h3>
                </div>
                <button
                  onClick={() => onNavigateToTab('inventory')}
                  className="text-xs font-bold text-amber-800 hover:underline"
                >
                  Manage Master Inventory
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                {lowStockParts.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    className="bg-white p-3 rounded-xl border border-amber-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-blue-700">{p.item_code}</span>
                      <p className="font-semibold text-slate-800 text-xs truncate max-w-[180px]">
                        {p.description}
                      </p>
                      <span className="text-[10px] text-slate-400">Bin: {p.bin_location}</span>
                    </div>

                    <div className="text-right">
                      <span className="font-black text-sm font-mono text-red-600 block">
                        {p.current_stock} / {p.reorder_level}
                      </span>
                      <span className="text-[10px] text-red-500 font-bold uppercase">
                        {p.current_stock === 0 ? 'Out of Stock' : 'Reorder'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column (4 cols): Staff Mechanics & Recent Activity */}
        <div className="lg:col-span-4 space-y-6">
          {/* Workshop Mechanics Availability */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                Technician Roster ({mechanics.length})
              </h3>
              <button
                type="button"
                onClick={() => setIsAddTechModalOpen(true)}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Tech
              </button>
            </div>

            <div className="space-y-2.5">
              {mechanics.length === 0 ? (
                <div className="text-center py-6 px-3 border border-dashed border-slate-200 rounded-xl">
                  <UserCheck className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-slate-700">No technicians registered</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 mb-2.5">
                    Register workshop mechanics to dispatch work tickets.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsAddTechModalOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold rounded-lg cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" />
                    Register Technician
                  </button>
                </div>
              ) : (
                mechanics.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-800">{m.name}</div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[170px]">{m.specialty}</div>
                      <div className="text-[10px] text-slate-400">{m.phone}</div>
                    </div>

                    <span
                      className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                        m.status === 'available'
                          ? 'bg-emerald-100 text-emerald-800'
                          : m.status === 'busy'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Stock Movement Audit Stream */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-600" />
                Recent Parts Activity
              </h3>
              <button
                onClick={() => onNavigateToTab('parts_issue')}
                className="text-xs text-blue-600 hover:underline font-semibold"
              >
                History
              </button>
            </div>

            <div className="space-y-3">
              {transactions.length === 0 ? (
                <div className="text-center py-6 px-3 text-slate-400 text-xs">
                  <Package className="w-6 h-6 text-slate-300 mx-auto mb-1" />
                  <p className="text-slate-500 font-medium">No recent parts transactions</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Issues and restocks will appear here</p>
                </div>
              ) : (
                transactions.slice(0, 4).map((t) => (
                  <div key={t.id} className="text-xs pb-2.5 border-b border-slate-100 last:border-none last:pb-0">
                    <div className="flex justify-between items-center mb-0.5">
                      <span className="font-mono font-bold text-blue-700">{t.part_item_code}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          t.transaction_type === 'ISSUE'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {t.transaction_type} ({t.quantity})
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] truncate">{t.notes}</p>
                    <span className="text-[10px] text-slate-400">
                      {new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Job: {t.job_card_no || 'Manual'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* QUICK ADD TECHNICIAN MODAL */}
      {isAddTechModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-blue-600" />
                Register Workshop Technician
              </h3>
              <button
                type="button"
                onClick={() => setIsAddTechModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddTech} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Technician Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jamal Uddin, Rafiqul Islam"
                  value={techName}
                  onChange={(e) => setTechName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Specialty / Department</label>
                <input
                  type="text"
                  placeholder="e.g. Master Engine & Hybrid, Brakes & Suspension"
                  value={techSpecialty}
                  onChange={(e) => setTechSpecialty(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="e.g. 01700-112233"
                    value={techPhone}
                    onChange={(e) => setTechPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Experience (Years)</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={techExp}
                    onChange={(e) => setTechExp(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddTechModalOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={techSubmitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {techSubmitting ? 'Saving...' : 'Add Technician'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
