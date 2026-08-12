import React, { useState, useEffect } from 'react';
import { 
  Building2, Plus, Users, Cpu, ShieldCheck, Search
} from 'lucide-react';
import { WorkCenter } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface WorkCentersViewProps {
  onNavigate: (view: string) => void;
}

export function WorkCentersView({ onNavigate }: WorkCentersViewProps) {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [workCenters, setWorkCenters] = useState<WorkCenter[]>([]);
  const [loading, setLoading] = useState(true);

  // New Modal
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    capacityPerDay: 500,
    capacityUnit: 'Units/Day',
    supervisorName: 'Department Lead',
  });

  useEffect(() => {
    fetchWorkCenters();
  }, []);

  const fetchWorkCenters = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/mfg/work-centers', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) setWorkCenters(await res.json());
    } catch (err) {
      console.error('Error fetching work centers', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/mfg/work-centers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify(form)
      });
      if (res.ok) {
        showToast('Work Center created', 'success');
        setIsNewOpen(false);
        fetchWorkCenters();
      }
    } catch (err) {
      showToast('Failed to create work center', 'error');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-500" />
            <span>Work Centers & Shopfloor Capacity Master</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Production line cells, machine groupings & daily throughput limits.
          </p>
        </div>
        <button
          onClick={() => setIsNewOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Work Center</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {workCenters.map(wc => (
          <div key={wc.id} className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3 hover:border-amber-500/40 transition shadow-sm">
            <div className="flex justify-between items-center">
              <span className="text-xs font-black text-amber-400 font-mono">{wc.code}</span>
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded">
                {wc.status}
              </span>
            </div>

            <h3 className="text-sm font-bold text-white">{wc.name}</h3>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Daily Capacity:</span>
                <strong className="text-white">{wc.capacityPerDay} {wc.capacityUnit}</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Supervisor:</span>
                <span className="text-slate-200">{wc.supervisorName}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isNewOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-amber-500" />
              <span>Add Work Center</span>
            </h2>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Work Center Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Precision CNC Machining Cell A"
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Capacity / Day</label>
                  <input
                    type="number"
                    value={form.capacityPerDay}
                    onChange={e => setForm({ ...form, capacityPerDay: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Supervisor</label>
                  <input
                    type="text"
                    value={form.supervisorName}
                    onChange={e => setForm({ ...form, supervisorName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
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
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg"
                >
                  Save Work Center
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
