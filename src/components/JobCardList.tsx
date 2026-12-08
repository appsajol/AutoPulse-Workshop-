import React, { useState } from 'react';
import { JobCard, JobCardStatus } from '../types/workshop';
import { workshopService } from '../lib/supabase';
import {
  Search,
  Filter,
  Plus,
  Printer,
  Package,
  CheckCircle,
  Clock,
  AlertTriangle,
  Car,
  User,
  Wrench,
  ChevronRight,
  Receipt,
  Eye,
} from 'lucide-react';

interface JobCardListProps {
  jobCards: JobCard[];
  onOpenCreateModal: () => void;
  onSelectPrint: (jobCard: JobCard) => void;
  onSelectIssueParts: (jobCard: JobCard) => void;
  onSelectBill: (jobCard: JobCard) => void;
  onRefresh: () => void;
}

export const JobCardList: React.FC<JobCardListProps> = ({
  jobCards,
  onOpenCreateModal,
  onSelectPrint,
  onSelectIssueParts,
  onSelectBill,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedCardForView, setSelectedCardForView] = useState<JobCard | null>(null);

  // Filter logic
  const filteredCards = jobCards.filter((jc) => {
    const matchesSearch =
      jc.job_card_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (jc.vehicle?.registration_no || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (jc.customer?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (jc.vehicle?.model || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || jc.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: JobCardStatus) => {
    switch (status) {
      case 'Open':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            <Clock className="w-3 h-3" /> Open
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <Wrench className="w-3 h-3" /> In Progress
          </span>
        );
      case 'Waiting for Parts':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200">
            <AlertTriangle className="w-3 h-3" /> Waiting for Parts
          </span>
        );
      case 'Work Completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle className="w-3 h-3" /> Work Completed
          </span>
        );
      case 'Closed / Invoiced':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <Receipt className="w-3 h-3" /> Closed / Invoiced
          </span>
        );
      default:
        return null;
    }
  };

  const handleQuickStatusChange = async (cardId: string, newStatus: JobCardStatus) => {
    try {
      await workshopService.updateJobCard(cardId, { status: newStatus });
      onRefresh();
    } catch (err) {
      console.error('Failed to change status:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner and Quick Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Car className="w-6 h-6 text-blue-600" />
            Job Card Work Orders
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage vehicle intake, diagnostics, mechanic allocations, and printable work tickets
          </p>
        </div>

        <button
          onClick={onOpenCreateModal}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-xs transition-all shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create New Job Card
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by Job #, Reg No, Customer, Model..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
          />
        </div>

        {/* Status Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {(['ALL', 'Open', 'In Progress', 'Waiting for Parts', 'Work Completed', 'Closed / Invoiced'] as const).map(
            (status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  statusFilter === status
                    ? 'bg-slate-900 text-white font-bold shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status === 'ALL' ? `All (${jobCards.length})` : status}
              </button>
            )
          )}
        </div>
      </div>

      {/* Job Card Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
              <tr>
                <th className="py-3 px-4">Job Card No</th>
                <th className="py-3 px-4">Vehicle & Registration</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Work Nature & Section</th>
                <th className="py-3 px-4">Assigned Mechanic</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Total Est.</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCards.length > 0 ? (
                filteredCards.map((card) => {
                  const v = card.vehicle;
                  const c = card.customer || v?.customer;
                  const m = card.assigned_mechanic;

                  return (
                    <tr key={card.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Job Card No & Date */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-blue-700 text-sm">
                          {card.job_card_no}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {new Date(card.date_in).toLocaleDateString()}
                        </div>
                      </td>

                      {/* Vehicle */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-800 border border-slate-200">
                            {v?.registration_no || 'NO PLATE'}
                          </span>
                        </div>
                        <div className="font-medium text-slate-700 text-xs mt-1">
                          {v?.year} {v?.make} {v?.model}
                        </div>
                      </td>

                      {/* Customer */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800">{c?.name || 'Walk-in'}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{c?.phone || 'No Phone'}</div>
                      </td>

                      {/* Work Nature */}
                      <td className="py-3.5 px-4">
                        <span className="inline-block text-[11px] font-semibold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 mb-1">
                          {card.work_nature}
                        </span>
                        <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                          {card.system_section}
                        </div>
                      </td>

                      {/* Mechanic */}
                      <td className="py-3.5 px-4">
                        {m ? (
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span className="font-medium text-slate-800">{m.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1">
                          {getStatusBadge(card.status)}
                          {card.status !== 'Closed / Invoiced' && (
                            <select
                              value={card.status}
                              onChange={(e) => handleQuickStatusChange(card.id, e.target.value as JobCardStatus)}
                              className="text-[10px] py-0.5 px-1 bg-white border border-slate-200 rounded text-slate-600 focus:ring-1 focus:ring-blue-500 cursor-pointer"
                            >
                              <option value="Open">Open</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Waiting for Parts">Waiting for Parts</option>
                              <option value="Work Completed">Work Completed</option>
                            </select>
                          )}
                        </div>
                      </td>

                      {/* Grand Total */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="font-mono font-bold text-slate-900 text-sm">
                          ${card.grand_total.toFixed(2)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Parts: ${card.parts_total.toFixed(2)} • Labor: ${card.labor_total.toFixed(2)}
                        </div>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1">
                          {/* Print Work Order */}
                          <button
                            title="Print Work Order"
                            onClick={() => onSelectPrint(card)}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {/* Issue Parts */}
                          <button
                            title="Issue Parts from Inventory"
                            onClick={() => onSelectIssueParts(card)}
                            className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Package className="w-4 h-4" />
                          </button>

                          {/* Billing & Invoice */}
                          <button
                            title="View Bill & Invoice"
                            onClick={() => onSelectBill(card)}
                            className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Receipt className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    <Car className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium">No Job Cards found matching filter criteria.</p>
                    <button
                      onClick={onOpenCreateModal}
                      className="mt-2 text-xs text-blue-600 hover:underline font-semibold"
                    >
                      + Create a new Job Card
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
