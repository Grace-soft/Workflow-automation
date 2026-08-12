import React, { useState, useEffect } from 'react';
import { 
  Workflow, ArrowRight, Plus, Trash2, Save, 
  CheckCircle2, Clock, Shield, ArrowLeft, User 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Workflow as WorkflowType, WorkflowStage, User as UserType } from '../../types';

interface WorkflowBuilderProps {
  workflow: WorkflowType | null;
  onBack: () => void;
  onSaved: () => void;
}

export function WorkflowBuilder({ workflow, onBack, onSaved }: WorkflowBuilderProps) {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(workflow?.name || 'New Custom Workflow');
  const [description, setDescription] = useState(workflow?.description || 'Automated multi-stage business process.');
  const [defaultSlaHours, setDefaultSlaHours] = useState(workflow?.defaultSlaHours || 24);
  const [stages, setStages] = useState<WorkflowStage[]>(
    workflow?.stages || [
      { id: 'stg-1', name: 'Trigger / Initiation', order: 1, color: '#3B82F6', slaHours: 4 },
      { id: 'stg-2', name: 'Manager Review', order: 2, color: '#F59E0B', slaHours: 12, requiresApproval: true },
      { id: 'stg-3', name: 'Execution & Closure', order: 3, color: '#10B981', slaHours: 8 }
    ]
  );

  const [users, setUsers] = useState<UserType[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/users', { headers: { 'x-organization-id': organization?.id || '' } })
      .then(res => res.ok && res.json())
      .then(data => data && setUsers(data));
  }, [organization?.id]);

  const handleAddStage = () => {
    const newStage: WorkflowStage = {
      id: 'stg-' + Date.now(),
      name: `Stage ${stages.length + 1}`,
      order: stages.length + 1,
      color: '#8B5CF6',
      slaHours: 8,
      requiresApproval: false
    };
    setStages([...stages, newStage]);
    showToast('info', 'Stage Added', 'Configured new pipeline stage.');
  };

  const handleRemoveStage = (id: string) => {
    if (stages.length <= 1) {
      showToast('error', 'Cannot Delete', 'Workflow must have at least 1 stage.');
      return;
    }
    setStages(stages.filter(s => s.id !== id));
  };

  const handleUpdateStage = (id: string, updates: Partial<WorkflowStage>) => {
    setStages(stages.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const url = workflow ? `/api/workflows/${workflow.id}` : '/api/workflows';
      const method = 'POST'; // Server accepts POST for creation

      const res = await fetch('/api/workflows', {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({
          name,
          description,
          defaultSlaHours,
          stages
        })
      });

      if (res.ok) {
        showToast('success', 'Workflow Saved', 'Visual workflow pipeline updated successfully.');
        onSaved();
      }
    } catch (e) {
      showToast('error', 'Save Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl text-slate-600 dark:text-slate-300 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Workflow className="w-6 h-6 text-blue-600" />
              Visual Workflow Builder
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Design stage sequencing, auto-assignee routing, approval conditions, and stage SLAs
            </p>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Pipeline'}</span>
        </button>
      </div>

      {/* General Settings Card */}
      <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Workflow Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Overall Pipeline SLA (Hours)
          </label>
          <input
            type="number"
            value={defaultSlaHours}
            onChange={(e) => setDefaultSlaHours(Number(e.target.value))}
            className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* VISUAL PIPELINE FLOWCHART CANVAS */}
      <div className="p-8 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-6 shadow-xl">
        <div className="flex items-center justify-between text-white border-b border-slate-800 pb-4">
          <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
            Interactive Stage Sequence
          </h3>

          <button
            onClick={handleAddStage}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Stage Step</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 items-start">
          {stages.map((stage, idx) => (
            <div
              key={stage.id}
              className="bg-slate-850 border border-slate-700/80 rounded-2xl p-4 space-y-4 shadow-lg relative group transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold rounded">
                  Step {idx + 1}
                </span>
                <button
                  onClick={() => handleRemoveStage(stage.id)}
                  className="text-slate-500 hover:text-rose-400 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Stage Name</label>
                <input
                  type="text"
                  value={stage.name}
                  onChange={(e) => handleUpdateStage(stage.id, { name: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-bold text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Stage SLA (Hours)</label>
                <input
                  type="number"
                  value={stage.slaHours || 8}
                  onChange={(e) => handleUpdateStage(stage.id, { slaHours: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-semibold text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Auto Assignee</label>
                <select
                  value={stage.autoAssigneeId || ''}
                  onChange={(e) => handleUpdateStage(stage.id, { autoAssigneeId: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white focus:outline-none"
                >
                  <option value="">No Auto-Assignee</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.fullName}</option>
                  ))}
                </select>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stage.requiresApproval || false}
                    onChange={(e) => handleUpdateStage(stage.id, { requiresApproval: e.target.checked })}
                    className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-blue-600"
                  />
                  <span>Requires Manager Approval</span>
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
