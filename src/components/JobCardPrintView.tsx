import React from 'react';
import { JobCard } from '../types/workshop';
import { Printer, X, Wrench, ShieldCheck, Phone, Mail, MapPin, Calendar, Clock, Gauge, Fuel } from 'lucide-react';

interface JobCardPrintViewProps {
  jobCard: JobCard;
  onClose: () => void;
}

export const JobCardPrintView: React.FC<JobCardPrintViewProps> = ({ jobCard, onClose }) => {
  const handlePrint = () => {
    window.print();
  };

  const v = jobCard.vehicle;
  const c = jobCard.customer || v?.customer;
  const m = jobCard.assigned_mechanic;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 print:p-0 print:bg-white print:static">
      <div className="bg-white text-slate-900 rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden print:shadow-none print:w-full print:max-w-none print:rounded-none">
        {/* Screen Controls Header (Hidden in Print) */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <span className="p-2 bg-blue-600/30 text-blue-400 rounded-lg">
              <Printer className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-semibold text-lg">Job Card Work Order Preview</h3>
              <p className="text-xs text-slate-400">Card #{jobCard.job_card_no} • Ready for A4 / Letter Print</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
            >
              <Printer className="w-4 h-4" />
              Print Work Order
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE CONTENT AREA */}
        <div className="p-8 print:p-6 bg-white text-slate-900 text-sm font-sans" id="printable-job-card">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6 mb-6">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 bg-blue-600 text-white rounded-xl flex items-center justify-center font-black text-2xl print:border print:border-slate-800">
                AP
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900 uppercase">
                  AutoPulse Precision Workshop
                </h1>
                <p className="text-xs text-slate-600 font-medium mt-0.5">
                  Authorized Multi-Brand Auto Care, Diagnostics & Genuine Parts
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mt-2">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> 1024 Precision Way, Motor District
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" /> +1 (800) 555-PULSE (7857)
                  </span>
                  <span className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-slate-400" /> service@autopulse.workshop
                  </span>
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="inline-block bg-slate-900 text-white text-xs font-bold px-3 py-1 rounded uppercase tracking-wider mb-2 print:border print:border-slate-900 print:bg-slate-100 print:text-slate-900">
                Job Card Work Order
              </div>
              <div className="text-2xl font-mono font-black text-blue-700 tracking-tight">
                {jobCard.job_card_no}
              </div>
              <div className="text-xs text-slate-500 mt-1 font-medium">
                Status: <span className="font-bold text-slate-800 uppercase">{jobCard.status}</span>
              </div>
            </div>
          </div>

          {/* Quick Info Grid */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            {/* Customer Information */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 print:bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Customer Details</span>
                <span className="text-[11px] font-mono text-slate-400">ID: {c?.id.slice(0, 8)}</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Name:</span>
                  <span className="font-bold text-slate-800">{c?.name || 'Walk-in Customer'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phone:</span>
                  <span className="font-medium text-slate-800">{c?.phone || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Email:</span>
                  <span className="font-medium text-slate-700">{c?.email || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Address:</span>
                  <span className="font-medium text-slate-700 text-right max-w-[200px] truncate">{c?.address || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* Vehicle Information */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 print:bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Vehicle Specification</span>
                <span className="font-mono font-bold text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                  {v?.registration_no || 'NO PLATE'}
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Make & Model:</span>
                  <span className="font-bold text-slate-800">
                    {v?.year} {v?.make} {v?.model}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">VIN / Chassis No:</span>
                  <span className="font-mono text-[11px] text-slate-700">{v?.chassis_no || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Engine No:</span>
                  <span className="font-mono text-[11px] text-slate-700">{v?.engine_no || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Fuel & Color:</span>
                  <span className="font-medium text-slate-800">
                    {v?.fuel_type} • {v?.color}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Intake Operational Metrics */}
          <div className="grid grid-cols-4 gap-3 mb-6 bg-slate-100 print:bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
            <div>
              <span className="text-slate-500 block text-[11px]">Date Received</span>
              <span className="font-semibold text-slate-800">
                {new Date(jobCard.date_in).toLocaleDateString()} {new Date(jobCard.date_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">Odometer Reading</span>
              <span className="font-semibold text-slate-800">
                {jobCard.odometer_in.toLocaleString()} km / miles
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">Fuel Level</span>
              <span className="font-semibold text-slate-800">{jobCard.fuel_level} Tank</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">Assigned Mechanic</span>
              <span className="font-semibold text-blue-700">
                {m?.name || 'Unassigned / Pending'}
              </span>
            </div>
          </div>

          {/* Nature of Work & System Section */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="border border-slate-200 rounded-xl p-3">
              <span className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Work Nature</span>
              <span className="inline-block bg-blue-50 text-blue-800 font-semibold text-xs px-2.5 py-1 rounded border border-blue-200">
                {jobCard.work_nature}
              </span>
            </div>
            <div className="border border-slate-200 rounded-xl p-3">
              <span className="text-[11px] font-bold text-slate-500 uppercase block mb-1">System / Section</span>
              <span className="inline-block bg-amber-50 text-amber-900 font-semibold text-xs px-2.5 py-1 rounded border border-amber-200">
                {jobCard.system_section}
              </span>
            </div>
          </div>

          {/* Customer Reported Complaints */}
          <div className="border border-slate-200 rounded-xl p-4 mb-6">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-2">
              <Wrench className="w-3.5 h-3.5 text-blue-600" />
              Customer Reported Complaints & Symptoms
            </div>
            {jobCard.customer_complaints && jobCard.customer_complaints.length > 0 ? (
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-800">
                {jobCard.customer_complaints.map((complaint, idx) => (
                  <li key={idx} className="leading-relaxed">
                    <span className="font-medium">{complaint}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 italic">No specific customer complaints documented.</p>
            )}
          </div>

          {/* Diagnosis & Mechanic Work Notes */}
          <div className="border border-slate-200 rounded-xl p-4 mb-6 bg-slate-50/50 print:bg-white">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              Technician Diagnosis & Inspection Findings
            </div>
            <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line min-h-[40px]">
              {jobCard.diagnosis_notes || 'Pending initial multi-point vehicle inspection by assigned technician.'}
            </p>
          </div>

          {/* Labor Operations & Estimation */}
          <div className="border border-slate-200 rounded-xl overflow-hidden mb-6">
            <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex justify-between items-center">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Authorized Labor Operations
              </span>
              <span className="text-xs font-semibold text-slate-600">
                Labor Subtotal: ${jobCard.labor_total.toFixed(2)}
              </span>
            </div>
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-4 font-semibold">#</th>
                  <th className="py-2 px-4 font-semibold">Operation Description</th>
                  <th className="py-2 px-4 font-semibold text-right">Standard Hours</th>
                  <th className="py-2 px-4 font-semibold text-right">Rate / Hr</th>
                  <th className="py-2 px-4 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobCard.labor_items && jobCard.labor_items.length > 0 ? (
                  jobCard.labor_items.map((item, idx) => (
                    <tr key={item.id || idx}>
                      <td className="py-2 px-4 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="py-2 px-4 font-medium text-slate-800">{item.description}</td>
                      <td className="py-2 px-4 text-right text-slate-700 font-mono">{item.hours} hrs</td>
                      <td className="py-2 px-4 text-right text-slate-700 font-mono">${item.hourly_rate.toFixed(2)}</td>
                      <td className="py-2 px-4 text-right font-bold text-slate-900 font-mono">${item.amount.toFixed(2)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-3 px-4 text-center text-slate-400 italic">
                      No labor operations specified yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Parts Requisitioned / Issued (if any) */}
          {jobCard.parts_items && jobCard.parts_items.length > 0 && (
            <div className="border border-slate-200 rounded-xl overflow-hidden mb-6">
              <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Parts Issued from Inventory Master
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  Parts Subtotal: ${jobCard.parts_total.toFixed(2)}
                </span>
              </div>
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-4 font-semibold">Item Code</th>
                    <th className="py-2 px-4 font-semibold">Description</th>
                    <th className="py-2 px-4 font-semibold text-center">Qty</th>
                    <th className="py-2 px-4 font-semibold text-right">Unit Price</th>
                    <th className="py-2 px-4 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobCard.parts_items.map((part, idx) => (
                    <tr key={part.id || idx}>
                      <td className="py-2 px-4 font-mono font-medium text-blue-700">{part.item_code}</td>
                      <td className="py-2 px-4 text-slate-800">{part.description}</td>
                      <td className="py-2 px-4 text-center font-bold text-slate-900">{part.quantity}</td>
                      <td className="py-2 px-4 text-right font-mono text-slate-700">${part.unit_price.toFixed(2)}</td>
                      <td className="py-2 px-4 text-right font-bold font-mono text-slate-900">${part.total_price.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Financial Summary & Sign-off Section */}
          <div className="grid grid-cols-2 gap-8 items-end border-t border-slate-200 pt-6">
            {/* Terms and Signatures */}
            <div className="space-y-6">
              <p className="text-[10px] text-slate-500 leading-relaxed">
                <strong>Authorization & Disclaimer:</strong> I hereby authorize the repair work listed above along with necessary materials. AutoPulse Workshop employees may operate vehicle for inspection/testing purposes. Not responsible for loss/damage to vehicle or articles left in vehicle in case of fire, theft, or any other cause beyond our control.
              </p>

              <div className="grid grid-cols-2 gap-6 pt-4">
                <div className="border-t border-slate-400 pt-2 text-center">
                  <span className="text-xs font-medium text-slate-600 block">Customer Signature</span>
                  <span className="text-[10px] text-slate-400">Date: ____________</span>
                </div>
                <div className="border-t border-slate-400 pt-2 text-center">
                  <span className="text-xs font-medium text-slate-600 block">Service Advisor / Supervisor</span>
                  <span className="text-[10px] text-slate-400">Date: ____________</span>
                </div>
              </div>
            </div>

            {/* Totals Summary Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Total Labor Charges:</span>
                <span className="font-mono font-medium">${jobCard.labor_total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total Parts Issued:</span>
                <span className="font-mono font-medium">${jobCard.parts_total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Estimated Tax ({jobCard.tax_rate}%):</span>
                <span className="font-mono font-medium">${jobCard.tax_amount.toFixed(2)}</span>
              </div>
              {jobCard.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Authorized Discount:</span>
                  <span className="font-mono">-${jobCard.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t-2 border-slate-900 pt-2 mt-2 flex justify-between items-center">
                <span className="font-bold text-sm text-slate-900 uppercase">Estimated Grand Total:</span>
                <span className="font-mono font-black text-lg text-blue-700">
                  ${jobCard.grand_total.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
