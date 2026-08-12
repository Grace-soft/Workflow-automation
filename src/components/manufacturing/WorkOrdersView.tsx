import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, Plus, Play, Pause, CheckCircle2, Award, 
  Layers, Search, Filter, Cpu, User, ArrowRight, Clock, ShieldAlert
} from 'lucide-react';
import { WorkOrder } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface WorkOrdersViewProps {
  onNavigate: (view: string, data?: any) => void;
}

export function WorkOrdersView({ onNavigate }: WorkOrdersViewProps) {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Edit/Update Modal
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null);
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [updateForm, setUpdateForm] = useState({
    status: '',
    wipStage: '',
    completedQuantity: 0,
    rejectedQuantity: 0,
  });

  useEffect(() => {
    fetchWorkOrders();
  }, []);

  const fetchWorkOrders = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/mfg/work-orders', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) {
        setWorkOrders(await res.json());
      }
    } catch (err) {
      console.error('Error fetching work orders', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenUpdate = (wo: WorkOrder) => {
    setSelectedWO(wo);
    setUpdateForm({
      status: wo.status,
      wipStage: wo.wipStage,
      completedQuantity: wo.completedQuantity,
      rejectedQuantity: wo.rejectedQuantity,
    });
    setIsUpdateOpen(true);
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWO) return;

    try {
      const res = await fetch(`/api/mfg/work-orders/${selectedWO.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify(updateForm)
      });

      if (res.ok) {
        showToast('Work Order updated successfully!', 'success');
        setIsUpdateOpen(false);
        fetchWorkOrders();
      }
    } catch (err) {
      showToast('Failed to update work order', 'error');
    }
  };

  const filteredOrders = workOrders.filter(w => {
    const matchesSearch = w.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          w.batchNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          w.productName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || w.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'New': return 'bg-slate-800 text-slate-300 border-slate-700';
      case 'Assigned': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'In Progress': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'Paused': return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
      case 'QC Pending': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'Completed': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      default: return 'bg-slate-800 text-slate-300';
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-amber-500" />
            <span>Shopfloor Work Orders</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Dispatch, batch assignments, stage progression & operator execution logs.
          </p>
        </div>
        <button
          onClick={() => onNavigate('mfg-wip')}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs rounded-xl border border-amber-500/30 transition"
        >
          <Layers className="w-4 h-4" />
          <span>View Visual WIP Board</span>
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search WO No, Batch No, Product..."
            className="w-full bg-slate-950 text-slate-200 text-xs pl-9 pr-4 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          {['All', 'Assigned', 'In Progress', 'Paused', 'QC Pending', 'Completed'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                statusFilter === st
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Work Orders List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredOrders.length === 0 ? (
          <div className="col-span-full p-12 text-center text-slate-500 bg-slate-900/40 rounded-2xl border border-slate-800">
            No active work orders found matching criteria.
          </div>
        ) : (
          filteredOrders.map(wo => {
            const completionPct = Math.min(100, Math.round((wo.completedQuantity / wo.quantity) * 100));

            return (
              <div 
                key={wo.id}
                className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 hover:border-amber-500/40 transition space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-400">{wo.id}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(wo.status)}`}>
                    {wo.status}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white">{wo.productName}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      Batch: {wo.batchNo}
                    </span>
                    <span className="text-[10px] text-slate-400">PO: {wo.productionOrderNo}</span>
                  </div>
                </div>

                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>WIP Stage</span>
                    <strong className="text-amber-400 font-mono text-[11px]">{wo.wipStage}</strong>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Operator</span>
                    <span className="text-slate-200 font-semibold">{wo.operatorName}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Completed / Total</span>
                    <span className="text-white font-bold">{wo.completedQuantity} / {wo.quantity} Units</span>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden mt-1">
                    <div className="bg-amber-400 h-full rounded-full transition-all" style={{ width: `${completionPct}%` }} />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => onNavigate('mfg-qc', { workOrderId: wo.id })}
                    className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Run QC Check</span>
                  </button>

                  <button
                    onClick={() => handleOpenUpdate(wo)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg transition"
                  >
                    Update Progress
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Update Work Order Progress Modal */}
      {isUpdateOpen && selectedWO && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-amber-500" />
              <span>Update Progress: {selectedWO.id}</span>
            </h2>

            <form onSubmit={handleSaveUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Status</label>
                <select
                  value={updateForm.status}
                  onChange={e => setUpdateForm({ ...updateForm, status: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                >
                  <option value="Assigned">Assigned</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Paused">Paused (On Hold / QC Issue)</option>
                  <option value="QC Pending">QC Pending</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Current WIP Stage</label>
                <select
                  value={updateForm.wipStage}
                  onChange={e => setUpdateForm({ ...updateForm, wipStage: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                >
                  <option value="MATERIAL READY">MATERIAL READY</option>
                  <option value="MACHINING">MACHINING / CUTTING</option>
                  <option value="ASSEMBLY">ASSEMBLY / FABRICATION</option>
                  <option value="IN-PROCESS QC">IN-PROCESS QC</option>
                  <option value="SURFACE COATING">SURFACE COATING / FINISHING</option>
                  <option value="FINAL QC">FINAL QC</option>
                  <option value="COMPLETED">COMPLETED & RELEASED</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Completed Quantity</label>
                  <input
                    type="number"
                    value={updateForm.completedQuantity}
                    onChange={e => setUpdateForm({ ...updateForm, completedQuantity: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Rejected Quantity</label>
                  <input
                    type="number"
                    value={updateForm.rejectedQuantity}
                    onChange={e => setUpdateForm({ ...updateForm, rejectedQuantity: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-rose-400 text-xs p-2.5 rounded-xl focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsUpdateOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg"
                >
                  Save Progress
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
