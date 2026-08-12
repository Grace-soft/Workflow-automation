import React, { useState, useEffect } from 'react';
import { 
  Layers, Award, ShieldAlert, CheckCircle2, AlertTriangle, 
  ArrowRight, Cpu, User, RefreshCw
} from 'lucide-react';
import { WorkOrder } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface WIPKanbanBoardProps {
  onNavigate: (view: string, data?: any) => void;
}

const KANBAN_STAGES = [
  { id: 'PLANNED', label: '1. Raw Material / Ready', color: 'border-slate-700 bg-slate-900/40' },
  { id: 'MACHINING', label: '2. Machining & Fabrication', color: 'border-amber-500/40 bg-amber-500/5' },
  { id: 'IN-PROCESS QC', label: '3. In-Process QC Check', color: 'border-purple-500/40 bg-purple-500/5' },
  { id: 'ASSEMBLY', label: '4. Assembly & Finishing', color: 'border-blue-500/40 bg-blue-500/5' },
  { id: 'FINAL QC', label: '5. Final QC Verification', color: 'border-emerald-500/40 bg-emerald-500/5' },
  { id: 'COMPLETED', label: '6. Finished & Released', color: 'border-teal-500/40 bg-teal-500/5' },
];

export function WIPKanbanBoard({ onNavigate }: WIPKanbanBoardProps) {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWorkOrders();
  }, []);

  const fetchWorkOrders = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/mfg/work-orders', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) setWorkOrders(await res.json());
    } catch (err) {
      console.error('Error fetching WIP Kanban work orders', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMoveStage = async (wo: WorkOrder, targetStage: string) => {
    try {
      let targetStatus = 'In Progress';
      if (targetStage === 'COMPLETED') targetStatus = 'Completed';
      else if (targetStage === 'IN-PROCESS QC' || targetStage === 'FINAL QC') targetStatus = 'QC Pending';

      const res = await fetch(`/api/mfg/work-orders/${wo.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({
          wipStage: targetStage,
          status: targetStatus,
        })
      });

      if (res.ok) {
        showToast(`Moved ${wo.id} to ${targetStage}`, 'success');
        fetchWorkOrders();
      }
    } catch (err) {
      showToast('Failed to update stage', 'error');
    }
  };

  const getStageOrders = (stageId: string) => {
    return workOrders.filter(w => {
      const stageUpper = w.wipStage.toUpperCase();
      if (stageId === 'PLANNED') return stageUpper.includes('MATERIAL') || stageUpper.includes('PLANNED');
      if (stageId === 'MACHINING') return stageUpper.includes('MACHINING') || stageUpper.includes('CUTTING');
      if (stageId === 'IN-PROCESS QC') return stageUpper.includes('IN-PROCESS');
      if (stageId === 'ASSEMBLY') return stageUpper.includes('ASSEMBLY') || stageUpper.includes('SURFACE');
      if (stageId === 'FINAL QC') return stageUpper.includes('FINAL QC');
      if (stageId === 'COMPLETED') return stageUpper.includes('COMPLETED');
      return false;
    });
  };

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-500" />
            <span>Work-In-Progress (WIP) Management Board</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time visual shopfloor progression tracking from raw materials to final release.
          </p>
        </div>
        <button
          onClick={fetchWorkOrders}
          className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl border border-slate-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Floor Board</span>
        </button>
      </div>

      {/* Kanban Board Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 overflow-x-auto min-h-[600px]">
        {KANBAN_STAGES.map(col => {
          const items = getStageOrders(col.id);

          return (
            <div 
              key={col.id} 
              className={`p-3.5 rounded-2xl border flex flex-col ${col.color} min-w-[240px] shadow-sm`}
            >
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                <span className="text-xs font-black text-slate-200 tracking-tight">{col.label}</span>
                <span className="px-2 py-0.5 bg-slate-800 text-amber-400 font-bold text-[10px] rounded-full">
                  {items.length}
                </span>
              </div>

              <div className="space-y-3 flex-1 overflow-y-auto">
                {items.length === 0 ? (
                  <div className="h-24 border border-dashed border-slate-800 rounded-xl flex items-center justify-center text-[10px] font-semibold text-slate-600">
                    No active WIP items
                  </div>
                ) : (
                  items.map(wo => (
                    <div 
                      key={wo.id}
                      className="bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-xl p-3 shadow-md space-y-2 transition"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-amber-400">{wo.id}</span>
                        {wo.status === 'Paused' && (
                          <span className="px-1.5 py-0.5 bg-rose-500/20 text-rose-400 text-[9px] font-bold rounded flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3" /> PAUSED
                          </span>
                        )}
                      </div>

                      <div>
                        <h4 className="text-xs font-bold text-white line-clamp-1">{wo.productName}</h4>
                        <span className="text-[10px] text-slate-400 font-mono">Batch: {wo.batchNo}</span>
                      </div>

                      <div className="text-[10px] text-slate-400 space-y-0.5 pt-1 border-t border-slate-800">
                        <div className="flex justify-between">
                          <span>Operator:</span>
                          <strong className="text-slate-300">{wo.operatorName || 'Alex Rivera'}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Qty:</span>
                          <strong className="text-white">{wo.completedQuantity} / {wo.quantity}</strong>
                        </div>
                      </div>

                      {/* Stage Move Buttons */}
                      <div className="pt-2 flex items-center justify-between gap-1">
                        <button
                          onClick={() => onNavigate('mfg-qc', { workOrderId: wo.id })}
                          className="px-2 py-1 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 text-[9px] font-bold rounded"
                        >
                          QC Inspection
                        </button>

                        <select
                          onChange={e => {
                            if (e.target.value) handleMoveStage(wo, e.target.value);
                          }}
                          defaultValue=""
                          className="bg-slate-950 text-slate-300 border border-slate-800 text-[9px] p-1 rounded focus:outline-none"
                        >
                          <option value="" disabled>Move to...</option>
                          {KANBAN_STAGES.map(s => (
                            <option key={s.id} value={s.id}>{s.id}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
