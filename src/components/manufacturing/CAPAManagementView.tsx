import React, { useState, useEffect } from 'react';
import { 
  Wrench, CheckCircle2, AlertTriangle, Plus, Search, 
  Filter, ShieldCheck, Clock, FileText, ArrowRight
} from 'lucide-react';
import { CAPARecord } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface CAPAManagementViewProps {
  onNavigate: (view: string, data?: any) => void;
}

export function CAPAManagementView({ onNavigate }: CAPAManagementViewProps) {
  const { organization, user } = useAuth();
  const { showToast } = useToast();

  const [capas, setCapas] = useState<CAPARecord[]>([]);
  const [loading, setLoading] = useState(true);

  // New CAPA Modal
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [capaForm, setCapaForm] = useState({
    problemDescription: '',
    rootCause: '',
    correctiveAction: '',
    preventiveAction: '',
    targetDate: new Date(Date.now() + 14*86400000).toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchCAPAs();
  }, []);

  const fetchCAPAs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/mfg/capas', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) setCapas(await res.json());
    } catch (err) {
      console.error('Error fetching CAPAs', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCAPA = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/mfg/capas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({
          ...capaForm,
          responsibleUserId: user?.id,
          responsibleUserName: user?.fullName || 'David Sterling',
        })
      });

      if (res.ok) {
        showToast('CAPA record created successfully!', 'success');
        setIsNewOpen(false);
        fetchCAPAs();
      }
    } catch (err) {
      showToast('Failed to create CAPA', 'error');
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/mfg/capas/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({ status, effectivenessRating: 'Verified Effective' })
      });

      if (res.ok) {
        showToast('CAPA status updated', 'success');
        fetchCAPAs();
      }
    } catch (err) {
      showToast('Failed to update CAPA', 'error');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Wrench className="w-5 h-5 text-purple-500" />
            <span>Corrective & Preventive Action (CAPA)</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Root cause elimination, process engineering controls & effectiveness validation.
          </p>
        </div>
        <button
          onClick={() => setIsNewOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
        >
          <Plus className="w-4 h-4" />
          <span>New CAPA Case</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {capas.map(capa => (
          <div key={capa.id} className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm hover:border-purple-500/40 transition">
            <div className="flex justify-between items-center">
              <span className="text-xs font-black text-purple-400 font-mono">{capa.capaNo}</span>
              <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 font-bold text-[10px] rounded">
                {capa.status}
              </span>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2 text-xs">
              <p className="text-white font-bold">{capa.problemDescription}</p>
              <div className="text-slate-400 space-y-1 text-[11px] pt-1 border-t border-slate-800">
                <p>Root Cause: <strong className="text-slate-200">{capa.rootCause}</strong></p>
                <p>Corrective: <strong className="text-amber-400">{capa.correctiveAction}</strong></p>
                <p>Preventive: <strong className="text-emerald-400">{capa.preventiveAction}</strong></p>
              </div>
            </div>

            <div className="flex justify-between items-center text-xs text-slate-400 pt-2 border-t border-slate-800">
              <span>Owner: <strong className="text-white">{capa.responsibleUserName}</strong></span>
              {capa.status !== 'Closed' ? (
                <button
                  onClick={() => handleUpdateStatus(capa.id, 'Closed')}
                  className="px-3 py-1 bg-emerald-500 text-slate-950 font-bold rounded text-xs"
                >
                  Verify & Close CAPA
                </button>
              ) : (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified Closed
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* New CAPA Modal */}
      {isNewOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Wrench className="w-5 h-5 text-purple-500" />
              <span>Create New CAPA Case</span>
            </h2>

            <form onSubmit={handleCreateCAPA} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Problem Description</label>
                <textarea
                  required
                  rows={2}
                  value={capaForm.problemDescription}
                  onChange={e => setCapaForm({ ...capaForm, problemDescription: e.target.value })}
                  placeholder="Describe non-conformance issue..."
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Root Cause Analysis</label>
                <textarea
                  required
                  rows={2}
                  value={capaForm.rootCause}
                  onChange={e => setCapaForm({ ...capaForm, rootCause: e.target.value })}
                  placeholder="Tool wear / operator training / material tolerance..."
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Corrective Action</label>
                  <textarea
                    required
                    rows={2}
                    value={capaForm.correctiveAction}
                    onChange={e => setCapaForm({ ...capaForm, correctiveAction: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Preventive Action</label>
                  <textarea
                    required
                    rows={2}
                    value={capaForm.preventiveAction}
                    onChange={e => setCapaForm({ ...capaForm, preventiveAction: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNewOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg"
                >
                  Submit CAPA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
