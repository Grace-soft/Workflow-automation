import React, { useState, useEffect } from 'react';
import { 
  RefreshCw, CheckCircle2, XCircle, Clock, AlertTriangle, 
  ArrowRight, Search, ShieldAlert, Cpu
} from 'lucide-react';
import { ReworkOrder } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface ReworkManagementViewProps {
  onNavigate: (view: string, data?: any) => void;
}

export function ReworkManagementView({ onNavigate }: ReworkManagementViewProps) {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [reworks, setReworks] = useState<ReworkOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReworks();
  }, []);

  const fetchReworks = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/mfg/reworks', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) setReworks(await res.json());
    } catch (err) {
      console.error('Error fetching reworks', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRework = async (id: string, result: 'Pass' | 'Fail') => {
    try {
      const res = await fetch(`/api/mfg/reworks/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({ result })
      });

      if (res.ok) {
        showToast(`Rework marked as ${result}`, result === 'Pass' ? 'success' : 'error');
        fetchReworks();
      }
    } catch (err) {
      showToast('Failed to update rework order', 'error');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-amber-500" />
            <span>Rework Orders & Re-machining</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track corrective machining, re-inspection and return to standard workflow.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reworks.map(rwk => (
          <div key={rwk.id} className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm hover:border-amber-500/40 transition">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-amber-400 font-mono">{rwk.reworkNo}</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                rwk.result === 'Pass' ? 'bg-emerald-500/20 text-emerald-400' :
                rwk.result === 'Fail' ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'
              }`}>
                {rwk.result}
              </span>
            </div>

            <h3 className="text-sm font-bold text-white">{rwk.productName}</h3>
            <div className="text-xs text-slate-400 space-y-1 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <p>Batch: <strong className="text-slate-200">{rwk.batchNo}</strong></p>
              <p>Original WO: <strong className="text-slate-200">{rwk.originalWorkOrderNo}</strong></p>
              <p>Defect: <span className="text-rose-400">{rwk.defect}</span></p>
              <p>Operator: <strong className="text-white">{rwk.assignedOperatorName}</strong></p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              {rwk.result === 'Pending' && (
                <>
                  <button
                    onClick={() => handleCompleteRework(rwk.id, 'Fail')}
                    className="px-3 py-1.5 bg-rose-600/20 text-rose-400 hover:bg-rose-600/30 text-xs font-bold rounded-lg"
                  >
                    Scrap / Fail
                  </button>
                  <button
                    onClick={() => handleCompleteRework(rwk.id, 'Pass')}
                    className="px-3 py-1.5 bg-emerald-500 text-slate-950 font-bold text-xs rounded-lg shadow"
                  >
                    Pass & Return to Flow
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
