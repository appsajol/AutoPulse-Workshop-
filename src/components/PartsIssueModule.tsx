import React, { useState, useEffect } from 'react';
import { JobCard, Part, JobCardPartItem, StockTransaction } from '../types/workshop';
import { workshopService } from '../lib/supabase';
import {
  Package,
  Search,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  ArrowRight,
  Car,
  User,
  Wrench,
  Clock,
  Layers,
  History,
  ShieldAlert,
  PlusCircle,
  FileText,
} from 'lucide-react';

interface PartsIssueModuleProps {
  initialJobCard?: JobCard | null;
  jobCards: JobCard[];
  parts: Part[];
  onRefresh: () => void;
  onNavigateToBilling: (jobCard: JobCard) => void;
}

export const PartsIssueModule: React.FC<PartsIssueModuleProps> = ({
  initialJobCard,
  jobCards,
  parts,
  onRefresh,
  onNavigateToBilling,
}) => {
  // Selected Job Card
  const [selectedJobCardId, setSelectedJobCardId] = useState<string>(
    initialJobCard?.id || jobCards[0]?.id || ''
  );

  // If initialJobCard changes from outside
  useEffect(() => {
    if (initialJobCard) {
      setSelectedJobCardId(initialJobCard.id);
    }
  }, [initialJobCard]);

  const currentJobCard = jobCards.find((jc) => jc.id === selectedJobCardId) || null;

  // Part Selection for issue
  const [selectedPartId, setSelectedPartId] = useState<string>(parts[0]?.id || '');
  const [issueQuantity, setIssueQuantity] = useState<number>(1);
  const [issuedBy, setIssuedBy] = useState<string>('Inventory Storekeeper');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Audit transactions log
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [activeTab, setActiveTab] = useState<'issue' | 'history'>('issue');

  useEffect(() => {
    loadTransactions();
  }, [selectedJobCardId]);

  const loadTransactions = async () => {
    const list = await workshopService.getStockTransactions();
    setTransactions(list);
  };

  const selectedPart = parts.find((p) => p.id === selectedPartId) || null;

  // Stock check
  const isStockSufficient = selectedPart ? selectedPart.current_stock >= issueQuantity : false;
  const isOutOfStock = selectedPart ? selectedPart.current_stock <= 0 : false;
  const lineTotal = selectedPart ? Math.round(selectedPart.unit_price * issueQuantity * 100) / 100 : 0;

  // Handle Part Issue
  const handleIssuePart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentJobCard || !selectedPart) return;

    if (currentJobCard.status === 'Closed / Invoiced') {
      setFeedback({
        type: 'error',
        message: 'Cannot issue parts to a closed or invoiced Job Card.',
      });
      return;
    }

    if (issueQuantity <= 0) {
      setFeedback({ type: 'error', message: 'Quantity must be at least 1 unit' });
      return;
    }

    if (!isStockSufficient) {
      setFeedback({
        type: 'error',
        message: `Insufficient stock! Only ${selectedPart.current_stock} available in bin ${selectedPart.bin_location}.`,
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const result = await workshopService.issuePartToJobCard(
        currentJobCard.id,
        selectedPart.id,
        issueQuantity,
        issuedBy.trim() || 'Inventory Storekeeper'
      );

      if (result.success) {
        setFeedback({
          type: 'success',
          message: result.message,
        });
        setIssueQuantity(1);
        onRefresh();
        loadTransactions();
      } else {
        setFeedback({ type: 'error', message: result.message });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to issue part' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Part Return back to stock
  const handleReturnPart = async (issuedPartId: string) => {
    if (!currentJobCard) return;
    if (confirm('Are you sure you want to return this part back to inventory stock?')) {
      try {
        const res = await workshopService.returnIssuedPart(currentJobCard.id, issuedPartId);
        if (res.success) {
          setFeedback({ type: 'success', message: res.message });
          onRefresh();
          loadTransactions();
        } else {
          setFeedback({ type: 'error', message: res.message });
        }
      } catch (err: any) {
        setFeedback({ type: 'error', message: err.message || 'Failed to return part' });
      }
    }
  };

  const v = currentJobCard?.vehicle;
  const c = currentJobCard?.customer || v?.customer;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Package className="w-6 h-6 text-amber-600" />
            Parts Requisition & Issue Transaction
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Validate stock against Supabase inventory master, auto-deduct quantities, and track Job Card materials
          </p>
        </div>

        {/* Tab switch between Issue & Audit log */}
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('issue')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'issue' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Issue to Job Card
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'history' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Audit Log ({transactions.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center justify-between transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-600 text-xs">
            ✕
          </button>
        </div>
      )}

      {/* 1. JOB CARD SELECTION & RETRIEVAL CARD */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex-1 max-w-md">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Search className="w-4 h-4 text-blue-600" />
              Target Job Card Number
            </label>
            <select
              value={selectedJobCardId}
              onChange={(e) => setSelectedJobCardId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-blue-700 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            >
              {jobCards.length === 0 ? (
                <option value="">-- No Active Job Cards in System --</option>
              ) : (
                jobCards.map((jc) => (
                  <option key={jc.id} value={jc.id}>
                    {jc.job_card_no} — {jc.vehicle?.registration_no} ({jc.vehicle?.make} {jc.vehicle?.model}) • {jc.status}
                  </option>
                ))
              )}
            </select>
          </div>

          {currentJobCard && (
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-500">Status:</span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  currentJobCard.status === 'Closed / Invoiced'
                    ? 'bg-slate-100 text-slate-700 border border-slate-300'
                    : currentJobCard.status === 'Waiting for Parts'
                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                    : 'bg-blue-100 text-blue-800 border border-blue-200'
                }`}
              >
                {currentJobCard.status}
              </span>
              <button
                onClick={() => onNavigateToBilling(currentJobCard)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                Go to Bill
              </button>
            </div>
          )}
        </div>

        {/* Retrieved Details Summary Banner */}
        {currentJobCard && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Vehicle Details</span>
              <span className="font-bold text-slate-800">
                {v?.registration_no} ({v?.year} {v?.make} {v?.model})
              </span>
              <span className="text-slate-500 block text-[10px] font-mono mt-0.5">VIN: {v?.chassis_no}</span>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Customer & Contact</span>
              <span className="font-bold text-slate-800">{c?.name || 'Walk-in'}</span>
              <span className="text-slate-500 block text-[10px] mt-0.5">{c?.phone}</span>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Assigned Technician</span>
              <span className="font-bold text-blue-700">
                {currentJobCard.assigned_mechanic?.name || 'Unassigned'}
              </span>
              <span className="text-slate-500 block text-[10px] mt-0.5">{currentJobCard.work_nature}</span>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Current Financials</span>
              <span className="font-bold text-slate-900 text-sm">
                Parts: ${currentJobCard.parts_total.toFixed(2)}
              </span>
              <span className="text-slate-500 block text-[10px] mt-0.5">
                Grand Total: ${currentJobCard.grand_total.toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>

      {activeTab === 'issue' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: ISSUE FORM (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-blue-600" />
                Issue Parts / Consumables
              </h3>
              <p className="text-xs text-slate-500">Atomic deduction from inventory master</p>
            </div>

            <form onSubmit={handleIssuePart} className="space-y-4 text-xs">
              {/* Select Part Dropdown */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Select Item from Parts Master *
                </label>
                <select
                  value={selectedPartId}
                  onChange={(e) => setSelectedPartId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white"
                >
                  {parts.length === 0 ? (
                    <option value="">-- No Items in Parts Master --</option>
                  ) : (
                    parts.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.item_code}] {p.description} (Stock: {p.current_stock} {p.unit_of_measure}s)
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Selected Part Live Stock Card */}
              {selectedPart && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-mono font-bold text-blue-700 text-xs">{selectedPart.item_code}</span>
                      <p className="font-medium text-slate-800 text-xs mt-0.5">{selectedPart.description}</p>
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                      {selectedPart.bin_location}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-center">
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="text-slate-400 block text-[10px]">Current Stock</span>
                      <span
                        className={`font-black text-sm font-mono ${
                          selectedPart.current_stock <= selectedPart.min_stock
                            ? 'text-red-600'
                            : selectedPart.current_stock <= selectedPart.reorder_level
                            ? 'text-amber-600'
                            : 'text-emerald-700'
                        }`}
                      >
                        {selectedPart.current_stock} {selectedPart.unit_of_measure}
                      </span>
                    </div>

                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="text-slate-400 block text-[10px]">Selling Price</span>
                      <span className="font-bold text-slate-800 font-mono text-sm">
                        ${selectedPart.unit_price.toFixed(2)}
                      </span>
                    </div>

                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="text-slate-400 block text-[10px]">Reorder Min</span>
                      <span className="font-medium text-slate-600 font-mono text-sm">
                        {selectedPart.reorder_level}
                      </span>
                    </div>
                  </div>

                  {selectedPart.current_stock <= selectedPart.reorder_level && (
                    <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-[11px] flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>
                        Low Stock Alert! Item is at or below reorder threshold ({selectedPart.reorder_level} units).
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Quantity Input */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Issue Quantity *</label>
                  <input
                    type="number"
                    min={1}
                    max={selectedPart?.current_stock || 1}
                    value={issueQuantity}
                    onChange={(e) => setIssueQuantity(parseInt(e.target.value, 10) || 1)}
                    disabled={isOutOfStock}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Calculated Line Total</label>
                  <div className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-mono font-bold text-sm text-slate-900 flex items-center">
                    ${lineTotal.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Issued By Staff */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Storekeeper / Authorized By</label>
                <input
                  type="text"
                  required
                  value={issuedBy}
                  onChange={(e) => setIssuedBy(e.target.value)}
                  placeholder="e.g. Chief Inventory Storekeeper"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              {/* Validation Message if insufficient */}
              {!isStockSufficient && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                  <span>
                    Cannot issue: requested quantity ({issueQuantity}) exceeds available live inventory (
                    {selectedPart?.current_stock || 0}).
                  </span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting || !isStockSufficient || isOutOfStock || !currentJobCard}
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Executing DB Deduction...
                  </>
                ) : (
                  <>
                    <Package className="w-4 h-4" />
                    Issue & Deduct From Inventory
                  </>
                )}
              </button>
            </form>
          </div>

          {/* RIGHT: ISSUED PARTS ON THIS JOB CARD (7 cols) */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Parts Issued Against #{currentJobCard?.job_card_no}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {currentJobCard?.parts_items?.length || 0} line item(s) currently requisitioned
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block">Parts Subtotal</span>
                  <span className="font-mono font-black text-base text-blue-700">
                    ${(currentJobCard?.parts_total || 0).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Table of Issued Parts */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Item Code</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-right">Price</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                      <th className="py-2.5 px-3 text-center">Return</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentJobCard?.parts_items && currentJobCard.parts_items.length > 0 ? (
                      currentJobCard.parts_items.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                            {item.item_code}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-800">{item.description}</div>
                            <div className="text-[10px] text-slate-400">By: {item.issued_by}</div>
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-slate-900">
                            {item.quantity}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                            ${item.unit_price.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                            ${item.total_price.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {currentJobCard.status !== 'Closed / Invoiced' && (
                              <button
                                onClick={() => handleReturnPart(item.id)}
                                title="Return part back to inventory"
                                className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          <Package className="w-6 h-6 mx-auto text-slate-300 mb-1" />
                          <p>No parts issued to this Job Card yet.</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Use the form on the left to issue consumables or components.
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quick action footer */}
            {currentJobCard && (
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Ready to invoice customer? Check bill preview and labor items.
                </span>
                <button
                  onClick={() => onNavigateToBilling(currentJobCard)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  Proceed to Invoicing
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* AUDIT LOG TAB */
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <History className="w-4 h-4 text-blue-600" />
                Inventory Stock Transaction Audit Trail
              </h3>
              <p className="text-xs text-slate-500">Immutable log of all parts issued, received, and returned</p>
            </div>
            <button
              onClick={loadTransactions}
              className="text-xs text-blue-600 hover:underline font-semibold"
            >
              Refresh Log
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Date & Time</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Part Item</th>
                  <th className="py-2.5 px-3">Job Card #</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-center">Stock Change</th>
                  <th className="py-2.5 px-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.slice(0, 50).map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 text-slate-500">
                      {new Date(t.created_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          t.transaction_type === 'ISSUE'
                            ? 'bg-amber-100 text-amber-800'
                            : t.transaction_type === 'RECEIVE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {t.transaction_type}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-800">
                      <span className="font-mono text-blue-700 font-bold block">{t.part_item_code}</span>
                      <span className="text-[11px] text-slate-500 truncate max-w-[200px] block">
                        {t.part_description}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-700">
                      {t.job_card_no || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-900">
                      {t.quantity}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono">
                      <span className="text-slate-400">{t.previous_stock}</span> →{' '}
                      <span className="font-bold text-slate-900">{t.new_stock}</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 text-[11px]">{t.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
