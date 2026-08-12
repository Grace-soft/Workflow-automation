import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, AlertTriangle, CheckCircle2, ArrowRight, 
  Wrench, FileText, Search, Filter, RefreshCw
} from 'lucide-react';
import { NCRRecord } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface NCRManagementViewProps {
  onNavigate: (view: string, data?: any) => void;
}

export function NCRManagementView({ onNavigate }: NCRManagementViewProps) {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [ncrs, setNcrs] = useState<NCRRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Status Change Modal
  const [selectedNCR, setSelectedNCR] = useState<NCRRecord | null>(null);
  const [statusForm, setStatusForm] = useState({
    status: '',
    investigationNotes: '',
    actionTaken: '',
  });

  useEffect(() => {
    fetchNCRs();
  }, []);

  const fetchNCRs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/mfg/ncrs', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) setNcrs(await res.json());
    } catch (err) {
      console.error('Error fetching NCRs', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNCR) return;

    try {
      const res = await fetch(`/api/mfg/ncrs/${selectedNCR.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify(statusForm)
      });

      if (res.ok) {
        showToast(`NCR ${selectedNCR.ncrNumber} updated`, 'success');
        setSelectedNCR(null);
        fetchNCRs();
      }
    } catch (err) {
      showToast('Failed to update NCR', 'error');
    }
  };

  const filteredNCRs = ncrs.filter(n => {
    const matchesSearch = n.ncrNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          n.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          n.batchNo.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || n.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'Critical': return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
      case 'Major': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      default: return 'bg-slate-800 text-slate-300';
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-500" />
            <span>Non-Conformance Reporting (NCR) & Defect Tracking</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Root cause investigation, disposition decisions (Rework, Scrap, Reject) & CAPA escalation.
          </p>
        </div>
        <button
          onClick={() => onNavigate('mfg-capa')}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
        >
          <Wrench className="w-4 h-4" />
          <span>Escalate to CAPA</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search NCR No, Batch, Product..."
            className="w-full bg-slate-950 text-slate-200 text-xs pl-9 pr-4 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          {['All', 'Open', 'Under Investigation', 'Action Required', 'Rework', 'Closed'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                statusFilter === st
                  ? 'bg-rose-500 text-white'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* NCR Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredNCRs.length === 0 ? (
          <div className="col-span-full p-12 text-center text-slate-500 bg-slate-900/40 rounded-2xl border border-slate-800">
            No NCR records found matching search filters.
          </div>
        ) : (
          filteredNCRs.map(ncr => (
            <div key={ncr.id} className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm hover:border-rose-500/40 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-rose-400 font-mono">{ncr.ncrNumber}</span>
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold border ${getSeverityBadge(ncr.severity)}`}>
                  {ncr.severity} Severity
                </span>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white">{ncr.productName}</h3>
                <span className="text-[10px] font-mono text-slate-400">Batch: {ncr.batchNo} | Source: {ncr.source}</span>
              </div>

              <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-1 text-xs">
                <p className="text-rose-300 font-bold">{ncr.defect}</p>
                <p className="text-slate-400 text-[11px]">{ncr.description}</p>
              </div>

              <div className="flex justify-between items-center text-xs text-slate-400 pt-2 border-t border-slate-800">
                <span>Status: <strong className="text-white">{ncr.status}</strong></span>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setSelectedNCR(ncr);
                      setStatusForm({ status: ncr.status, investigationNotes: ncr.investigationNotes || '', actionTaken: ncr.actionTaken || '' });
                    }}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg"
                  >
                    Update Disposition
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Disposition Modal */}
      {selectedNCR && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-500" />
              <span>Update Disposition: {selectedNCR.ncrNumber}</span>
            </h2>

            <form onSubmit={handleUpdateStatus} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Status / Disposition</label>
                <select
                  value={statusForm.status}
                  onChange={e => setStatusForm({ ...statusForm, status: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                >
                  <option value="Open">Open</option>
                  <option value="Under Investigation">Under Investigation</option>
                  <option value="Action Required">Action Required</option>
                  <option value="Rework">Rework Assigned</option>
                  <option value="Rejected">Scrapped / Rejected</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Investigation Notes</label>
                <textarea
                  rows={2}
                  value={statusForm.investigationNotes}
                  onChange={e => setStatusForm({ ...statusForm, investigationNotes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Action Taken / Resolution</label>
                <textarea
                  rows={2}
                  value={statusForm.actionTaken}
                  onChange={e => setStatusForm({ ...statusForm, actionTaken: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedNCR(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-lg"
                >
                  Save Disposition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
