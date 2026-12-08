import React, { useState, useEffect } from 'react';
import { JobCard } from '../types/workshop';
import { workshopService } from '../lib/supabase';
import {
  Receipt,
  Printer,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Banknote,
  DollarSign,
  Car,
  User,
  Wrench,
  Package,
  Calendar,
  Lock,
  FileCheck,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

interface BillingInvoiceModuleProps {
  initialJobCard?: JobCard | null;
  jobCards: JobCard[];
  onRefresh: () => void;
  onOpenPartsIssue: (jobCard: JobCard) => void;
}

export const BillingInvoiceModule: React.FC<BillingInvoiceModuleProps> = ({
  initialJobCard,
  jobCards,
  onRefresh,
  onOpenPartsIssue,
}) => {
  const [selectedJobCardId, setSelectedJobCardId] = useState<string>(
    initialJobCard?.id || jobCards[0]?.id || ''
  );

  useEffect(() => {
    if (initialJobCard) {
      setSelectedJobCardId(initialJobCard.id);
    }
  }, [initialJobCard]);

  const currentJobCard = jobCards.find((jc) => jc.id === selectedJobCardId) || null;

  // Closing Modal & State
  const [isClosingModalOpen, setIsClosingModalOpen] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Partial' | 'Unpaid'>('Paid');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Credit Card' | 'Bank Transfer' | 'UPI/Debit'>('Credit Card');
  const [isClosing, setIsClosing] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Discount adjustment
  const [discountVal, setDiscountVal] = useState<number>(currentJobCard?.discount || 0);

  useEffect(() => {
    if (currentJobCard) {
      setDiscountVal(currentJobCard.discount || 0);
    }
  }, [currentJobCard?.id]);

  const handlePrint = () => {
    window.print();
  };

  const handleCloseJobCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentJobCard) return;

    setIsClosing(true);
    try {
      await workshopService.closeJobCard(currentJobCard.id, paymentStatus, paymentMethod);
      setSuccessMessage(`Job Card #${currentJobCard.job_card_no} successfully closed and finalized!`);
      setIsClosingModalOpen(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to close Job Card');
    } finally {
      setIsClosing(false);
    }
  };

  const handleUpdateDiscount = async () => {
    if (!currentJobCard) return;
    try {
      await workshopService.updateJobCard(currentJobCard.id, { discount: discountVal });
      onRefresh();
      setSuccessMessage('Discount updated successfully');
    } catch (err) {
      console.error(err);
    }
  };

  const v = currentJobCard?.vehicle;
  const c = currentJobCard?.customer || v?.customer;
  const m = currentJobCard?.assigned_mechanic;

  const isClosed = currentJobCard?.status === 'Closed / Invoiced';

  return (
    <div className="space-y-6">
      {/* Module Navigation & Header (Hidden in Print) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Receipt className="w-6 h-6 text-emerald-600" />
            Job Card Closing & Tax Invoice Generator
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Preview itemized breakdown of Labor, Parts, and Tax, close work tickets, and print customer invoices
          </p>
        </div>

        <div className="flex items-center gap-3">
          {currentJobCard && !isClosed && (
            <button
              onClick={() => setIsClosingModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Close Job Card & Finalize Bill
            </button>
          )}

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Official Invoice
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-slate-400 hover:text-slate-600">
            ✕
          </button>
        </div>
      )}

      {/* Selector & Status Bar (Hidden in Print) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="flex-1 max-w-lg">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Select Job Card to Generate Bill
          </label>
          <select
            value={selectedJobCardId}
            onChange={(e) => setSelectedJobCardId(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-blue-700 focus:ring-2 focus:ring-blue-500"
          >
            {jobCards.length === 0 ? (
              <option value="">-- No Active or Closed Job Cards --</option>
            ) : (
              jobCards.map((jc) => (
                <option key={jc.id} value={jc.id}>
                  {jc.job_card_no} — {jc.vehicle?.registration_no} ({jc.vehicle?.make} {jc.vehicle?.model}) • {jc.status} • Total: ${jc.grand_total.toFixed(2)}
                </option>
              ))
            )}
          </select>
        </div>

        {currentJobCard && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-right">
              <span className="text-[11px] text-slate-400 block">Ticket Status</span>
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                  isClosed
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                }`}
              >
                {currentJobCard.status}
              </span>
            </div>

            <div className="text-right pl-3 border-l border-slate-200">
              <span className="text-[11px] text-slate-400 block">Payment</span>
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                  currentJobCard.payment_status === 'Paid'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {currentJobCard.payment_status} {currentJobCard.payment_method ? `(${currentJobCard.payment_method})` : ''}
              </span>
            </div>

            {!isClosed && (
              <button
                onClick={() => onOpenPartsIssue(currentJobCard)}
                className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold rounded-lg border border-amber-200 transition-colors"
              >
                + Add / Issue More Parts
              </button>
            )}
          </div>
        )}
      </div>

      {/* =========================================================================
          PRINT-READY INVOICE / BILL DOCUMENT (Visible both on screen and in print)
          ========================================================================= */}
      {!currentJobCard ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center max-w-xl mx-auto shadow-2xs print:hidden">
          <Receipt className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-base text-slate-800">No Job Card Selected for Billing</h3>
          <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto leading-relaxed">
            {jobCards.length === 0
              ? 'No Job Cards exist in the database yet. Once you intake a vehicle and create a Job Card, itemized billing, labor breakdown, parts summary, and printable tax invoices will be generated here.'
              : 'Please select a Job Card from the selector above to preview the complete itemized bill and print customer invoice.'}
          </p>
        </div>
      ) : (
        <div
          id="printable-bill"
          className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8 sm:p-10 max-w-4xl mx-auto print:border-none print:shadow-none print:p-0 print:max-w-none text-slate-900"
        >
          {/* 1. INVOICE HEADER */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6 mb-6">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 bg-slate-900 text-white rounded-xl flex items-center justify-center font-black text-2xl print:border print:border-slate-800">
                AP
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight uppercase text-slate-900">
                  AutoPulse Precision Workshop
                </h1>
                <p className="text-xs text-slate-600 font-medium mt-0.5">
                  Multi-Brand Automotive Service, Diagnostic Center & Parts Master
                </p>
                <div className="text-xs text-slate-500 mt-2 space-y-0.5">
                  <p>1024 Precision Way, Motor District, CA 94103</p>
                  <p>Tax / VAT ID: <strong className="font-mono text-slate-700">US-89240182-TAX</strong> • Tel: +1 (800) 555-7857</p>
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="inline-block bg-slate-900 text-white text-xs font-bold px-3 py-1 rounded uppercase tracking-wider mb-2 print:border print:border-slate-800 print:bg-slate-100 print:text-slate-900">
                Official Tax Invoice
              </div>
              <div className="text-2xl font-mono font-black text-slate-900 tracking-tight">
                INV-{currentJobCard.job_card_no.replace('JC-', '')}
              </div>
              <div className="text-xs text-slate-500 mt-1 font-mono">
                Job Card: <strong>{currentJobCard.job_card_no}</strong>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Date: {new Date().toLocaleDateString()}
              </div>
            </div>
          </div>

          {/* 2. CUSTOMER & VEHICLE DETAILS GRID */}
          <div className="grid grid-cols-2 gap-6 mb-8">
            {/* Bill To */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 print:bg-white text-xs space-y-1.5">
              <span className="font-bold text-slate-500 uppercase tracking-wider block text-[11px] pb-1 border-b border-slate-200 mb-2">
                Billed To (Customer)
              </span>
              <div className="text-sm font-bold text-slate-900">{c?.name || 'Walk-in Customer'}</div>
              <div className="text-slate-600">Phone: {c?.phone || 'N/A'}</div>
              <div className="text-slate-600">Email: {c?.email || 'N/A'}</div>
              <div className="text-slate-600">Address: {c?.address || 'N/A'}</div>
            </div>

            {/* Vehicle Particulars */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 print:bg-white text-xs space-y-1.5">
              <span className="font-bold text-slate-500 uppercase tracking-wider block text-[11px] pb-1 border-b border-slate-200 mb-2">
                Vehicle Particulars
              </span>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Reg / Plate No:</span>
                <span className="font-mono font-bold text-slate-900 bg-slate-200 px-2 py-0.5 rounded">
                  {v?.registration_no}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Vehicle:</span>
                <span className="font-semibold text-slate-800">
                  {v?.year} {v?.make} {v?.model} ({v?.fuel_type})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Chassis / VIN:</span>
                <span className="font-mono text-slate-700">{v?.chassis_no}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Mileage In:</span>
                <span className="font-mono text-slate-700">{currentJobCard.odometer_in.toLocaleString()} km</span>
              </div>
            </div>
          </div>

          {/* 3. PARTS BILL BREAKDOWN */}
          <div className="mb-8">
            <div className="flex justify-between items-center pb-2 mb-2 border-b border-slate-900">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-600" />
                1. Spare Parts & Consumables Breakdown
              </h3>
              <span className="font-mono text-xs font-bold text-slate-700">
                Parts Subtotal: ${currentJobCard.parts_total.toFixed(2)}
              </span>
            </div>

            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Item Code</th>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-right">Unit Price</th>
                  <th className="py-2.5 px-3 text-right">Total Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentJobCard.parts_items && currentJobCard.parts_items.length > 0 ? (
                  currentJobCard.parts_items.map((part) => (
                    <tr key={part.id}>
                      <td className="py-2 px-3 font-mono font-medium text-slate-800">{part.item_code}</td>
                      <td className="py-2 px-3 text-slate-800">{part.description}</td>
                      <td className="py-2 px-3 text-center font-bold">{part.quantity}</td>
                      <td className="py-2 px-3 text-right font-mono text-slate-600">${part.unit_price.toFixed(2)}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        ${part.total_price.toFixed(2)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-3 px-3 text-center text-slate-400 italic">
                      No spare parts or consumables requisitioned for this work order.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* 4. LABOR BILL BREAKDOWN */}
          <div className="mb-8">
            <div className="flex justify-between items-center pb-2 mb-2 border-b border-slate-900">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-blue-600" />
                2. Mechanical Labor & Technical Services Breakdown
              </h3>
              <span className="font-mono text-xs font-bold text-slate-700">
                Labor Subtotal: ${currentJobCard.labor_total.toFixed(2)}
              </span>
            </div>

            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Service Operation Description</th>
                  <th className="py-2.5 px-3 text-right">Hours</th>
                  <th className="py-2.5 px-3 text-right">Hourly Rate</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentJobCard.labor_items && currentJobCard.labor_items.length > 0 ? (
                  currentJobCard.labor_items.map((labor, idx) => (
                    <tr key={labor.id || idx}>
                      <td className="py-2 px-3 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="py-2 px-3 text-slate-800 font-medium">{labor.description}</td>
                      <td className="py-2 px-3 text-right font-mono text-slate-600">{labor.hours} hrs</td>
                      <td className="py-2 px-3 text-right font-mono text-slate-600">${labor.hourly_rate.toFixed(2)}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        ${labor.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-3 px-3 text-center text-slate-400 italic">
                      No separate labor charges recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* 5. GRAND TOTAL & PAYMENT SUMMARY */}
          <div className="grid grid-cols-2 gap-8 border-t-2 border-slate-900 pt-6">
            <div className="text-xs space-y-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="font-bold text-slate-700 uppercase tracking-wider block text-[11px]">
                  Payment Status: {currentJobCard.payment_status.toUpperCase()}
                </span>
                <p className="text-slate-600">
                  Payment Method: <strong>{currentJobCard.payment_method || 'Pending Settlement'}</strong>
                </p>
                <p className="text-slate-500 text-[11px]">
                  Serviced by: {m?.name ? `${m.name} (${m.specialty})` : 'Authorized Workshop Team'}
                </p>
              </div>

              <div className="text-[10px] text-slate-500 leading-relaxed space-y-1">
                <p>
                  <strong>Warranty:</strong> All installed genuine parts carry a 12-month / 15,000 km manufacturer warranty against defects.
                </p>
                <p>
                  <strong>Notice:</strong> Please inspect vehicle upon delivery. AutoPulse Workshop guarantees workmanship quality.
                </p>
              </div>
            </div>

            {/* Calculations Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Parts & Materials Total:</span>
                <span className="font-mono font-semibold">${currentJobCard.parts_total.toFixed(2)}</span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>Labor & Service Charges:</span>
                <span className="font-mono font-semibold">${currentJobCard.labor_total.toFixed(2)}</span>
              </div>

              <div className="flex justify-between text-slate-700 font-medium pt-1 border-t border-slate-200">
                <span>Subtotal (Net Amount):</span>
                <span className="font-mono font-bold">
                  ${(currentJobCard.parts_total + currentJobCard.labor_total).toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>Sales Tax / VAT ({currentJobCard.tax_rate}%):</span>
                <span className="font-mono font-semibold">${currentJobCard.tax_amount.toFixed(2)}</span>
              </div>

              {currentJobCard.discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Promotional Discount:</span>
                  <span className="font-mono">-${currentJobCard.discount.toFixed(2)}</span>
                </div>
              )}

              <div className="border-t-2 border-slate-900 pt-3 mt-2 flex justify-between items-center">
                <span className="font-black text-sm text-slate-900 uppercase">Grand Total Payable:</span>
                <span className="font-mono font-black text-xl text-blue-700">
                  ${currentJobCard.grand_total.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Customer Signature / Sign-off Footer */}
          <div className="grid grid-cols-2 gap-8 pt-12 text-xs">
            <div className="border-t border-slate-400 pt-2 text-center">
              <span className="font-medium text-slate-700">Customer Signature & Acceptance</span>
              <span className="block text-[10px] text-slate-400 mt-0.5">Vehicle received in satisfactory condition</span>
            </div>
            <div className="border-t border-slate-400 pt-2 text-center">
              <span className="font-medium text-slate-700">Authorized Workshop Accountant / Cashier</span>
              <span className="block text-[10px] text-slate-400 mt-0.5">Payment verified & receipted</span>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CLOSE JOB CARD & RECORD PAYMENT */}
      {isClosingModalOpen && currentJobCard && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Close Job Card #{currentJobCard.job_card_no}
              </h3>
              <button onClick={() => setIsClosingModalOpen(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <form onSubmit={handleCloseJobCard} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl space-y-1">
                <span className="font-bold text-blue-900">Total Bill Amount:</span>
                <div className="text-xl font-black font-mono text-blue-700">
                  ${currentJobCard.grand_total.toFixed(2)}
                </div>
                <p className="text-[11px] text-blue-600">
                  Parts: ${currentJobCard.parts_total.toFixed(2)} • Labor: ${currentJobCard.labor_total.toFixed(2)}
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                >
                  <option value="Paid">Paid in Full</option>
                  <option value="Partial">Partial Payment</option>
                  <option value="Unpaid">Unpaid / On Account</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                >
                  <option value="Credit Card">Credit Card / POS</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Wire Transfer</option>
                  <option value="UPI/Debit">Debit Card / Digital Wallet</option>
                </select>
              </div>

              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 text-[11px]">
                Closing this Job Card sets the final date/time out, releases the assigned mechanic to "available", and locks parts transactions.
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsClosingModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isClosing}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-xs"
                >
                  {isClosing ? 'Closing Job Card...' : 'Confirm & Finalize Bill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
