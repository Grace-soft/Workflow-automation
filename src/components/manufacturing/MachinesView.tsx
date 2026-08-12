import React, { useState, useEffect } from 'react';
import { 
  Cpu, Plus, Play, Pause, AlertTriangle, Activity, 
  Wrench, Search, Building2
} from 'lucide-react';
import { Machine } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface MachinesViewProps {
  onNavigate: (view: string) => void;
}

export function MachinesView({ onNavigate }: MachinesViewProps) {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);

  // New Machine Modal
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    machineType: 'CNC Milling',
    location: 'Shopfloor Line A',
    status: 'Running' as any,
    operatingHours: 120,
  });

  useEffect(() => {
    fetchMachines();
  }, []);

  const fetchMachines = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/mfg/machines', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) setMachines(await res.json());
    } catch (err) {
      console.error('Error fetching machines', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/mfg/machines', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify(form)
      });
      if (res.ok) {
        showToast('Machine created', 'success');
        setIsNewOpen(false);
        fetchMachines();
      }
    } catch (err) {
      showToast('Failed creating machine', 'error');
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/mfg/machines/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        showToast(`Machine status updated to ${status}`, 'success');
        fetchMachines();
      }
    } catch (err) {
      showToast('Failed updating status', 'error');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-amber-500" />
            <span>Machines & Capital Equipment Master</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Shopfloor machine availability, operating runtime, maintenance schedules & breakdown alerts.
          </p>
        </div>
        <button
          onClick={() => setIsNewOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Machine</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {machines.map(mch => (
          <div key={mch.id} className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4 hover:border-amber-500/40 transition shadow-sm">
            <div className="flex justify-between items-center">
              <span className="text-xs font-black text-amber-400 font-mono">{mch.machineCode}</span>
              <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                mch.status === 'Running' ? 'bg-emerald-500/20 text-emerald-400' :
                mch.status === 'Idle' ? 'bg-blue-500/20 text-blue-400' :
                mch.status === 'Breakdown' ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'
              }`}>
                {mch.status}
              </span>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">{mch.name}</h3>
              <p className="text-xs text-slate-400">{mch.machineType} • {mch.location}</p>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Operating Runtime:</span>
                <strong className="text-white">{mch.operatingHours} Hours</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Next Maintenance:</span>
                <span className="text-amber-400">{mch.maintenanceDueDate.split('T')[0]}</span>
              </div>
            </div>

            <div className="flex justify-end gap-1.5 pt-2 border-t border-slate-800">
              <button
                onClick={() => handleUpdateStatus(mch.id, 'Running')}
                className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded"
              >
                Set Running
              </button>
              <button
                onClick={() => handleUpdateStatus(mch.id, 'Idle')}
                className="px-2.5 py-1 bg-blue-500/20 text-blue-400 text-[10px] font-bold rounded"
              >
                Set Idle
              </button>
              <button
                onClick={() => handleUpdateStatus(mch.id, 'Breakdown')}
                className="px-2.5 py-1 bg-rose-500/20 text-rose-400 text-[10px] font-bold rounded"
              >
                Breakdown
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* New Machine Modal */}
      {isNewOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-amber-500" />
              <span>Add New Machine</span>
            </h2>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Machine Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Haas 5-Axis CNC Mill"
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Machine Type</label>
                  <input
                    type="text"
                    value={form.machineType}
                    onChange={e => setForm({ ...form, machineType: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={e => setForm({ ...form, location: e.target.value })}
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
                  Save Machine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
