import React, { useState, useEffect } from 'react';
import { 
  Workflow, Plus, Zap, Clock, ShieldCheck, 
  ArrowRight, Users, Play, Pause, Edit3, Layers 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Workflow as WorkflowType } from '../../types';

interface WorkflowListProps {
  onSelectWorkflow: (workflow: WorkflowType) => void;
  onCreateNewWorkflow: () => void;
}

export function WorkflowList({ onSelectWorkflow, onCreateNewWorkflow }: WorkflowListProps) {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [workflows, setWorkflows] = useState<WorkflowType[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWorkflows = async () => {
    try {
      const headers = { 'x-organization-id': organization?.id || '' };
      const res = await fetch('/api/workflows', { headers });
      if (res.ok) {
        setWorkflows(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkflows();
  }, [organization?.id]);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Workflow className="w-6 h-6 text-blue-600" />
            Workflow Automation Engine & Pipelines
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure multi-stage business process flows, SLA thresholds, and automated routing rules
          </p>
        </div>

        <button
          onClick={onCreateNewWorkflow}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2 shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Build New Workflow</span>
        </button>
      </div>

      {/* Workflow Cards */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading workflows...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {workflows.map((wf) => (
            <div
              key={wf.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs hover:shadow-lg transition-all space-y-4 relative overflow-hidden group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                    <Workflow className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                      {wf.name}
                    </h3>
                    <p className="text-xs text-slate-400">Default SLA: {wf.defaultSlaHours} Hours</p>
                  </div>
                </div>

                <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${
                  wf.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}>
                  {wf.isActive ? 'Active Pipeline' : 'Draft'}
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {wf.description}
              </p>

              {/* Visual Stage Chain */}
              <div className="pt-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Stage Pipeline Sequence</p>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {wf.stages.map((stg, i) => (
                    <React.Fragment key={stg.id}>
                      <div className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold text-slate-700 dark:text-slate-300 shrink-0 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stg.color || '#3B82F6' }} />
                        <span>{stg.name}</span>
                      </div>
                      {i < wf.stages.length - 1 && (
                        <ArrowRight className="w-3 h-3 text-slate-300 shrink-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium">
                  {wf.stages.length} configured stages
                </span>
                <button
                  onClick={() => onSelectWorkflow(wf)}
                  className="px-3 py-1.5 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 font-bold rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Configure Pipeline</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
