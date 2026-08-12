import React, { useState, useEffect } from 'react';
import { Zap, Plus, Play, Trash2, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AutomationRule } from '../../types';

export function AutomationRuleBuilder() {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [loading, setLoading] = useState(true);

  // New Rule Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [ruleName, setRuleName] = useState('');
  const [description, setDescription] = useState('');
  const [triggerEvent, setTriggerEvent] = useState<any>('task_created');

  const fetchRules = async () => {
    try {
      const res = await fetch('/api/automation', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) {
        setRules(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, [organization?.id]);

  const handleRunManualTrigger = async (ruleId: string) => {
    try {
      const res = await fetch(`/api/automation/${ruleId}/trigger`, {
        method: 'POST',
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) {
        const data = await res.json();
        showToast('success', 'Rule Executed', data.message);
        fetchRules();
      }
    } catch (e) {
      showToast('error', 'Execution Failed');
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) return;

    try {
      const res = await fetch('/api/automation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({
          name: ruleName,
          description,
          trigger: { event: triggerEvent },
          conditions: [{ field: 'priority', operator: 'equals', value: 'High' }],
          actions: [{ type: 'send_notification', payload: { message: 'Automation executed.' } }]
        })
      });

      if (res.ok) {
        showToast('success', 'Automation Rule Created');
        setShowCreateModal(false);
        setRuleName('');
        setDescription('');
        fetchRules();
      }
    } catch (e) {
      showToast('error', 'Failed creating rule');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Zap className="w-6 h-6 text-amber-500" />
            Automation Rules & Event Triggers
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure WHEN [Trigger] → IF [Condition] → THEN [Action] rules to eliminate repetitive tasks
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2 shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Automation Rule</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading automation rules...</div>
      ) : (
        <div className="space-y-4">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 font-bold border border-amber-200 dark:border-amber-800">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">{rule.name}</h3>
                    <p className="text-xs text-slate-400">{rule.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleRunManualTrigger(rule.id)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current text-blue-600" />
                    <span>Run Test Trigger</span>
                  </button>
                </div>
              </div>

              {/* WHEN / IF / THEN Visual Builder Preview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200/60 dark:border-blue-900/40">
                  <span className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider block mb-1">
                    WHEN (Trigger)
                  </span>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Event: {rule.trigger.event}
                  </p>
                </div>

                <div className="p-3 bg-amber-50/60 dark:bg-amber-950/30 rounded-xl border border-amber-200/60 dark:border-amber-900/40">
                  <span className="text-[10px] font-black uppercase text-amber-600 dark:text-amber-400 tracking-wider block mb-1">
                    IF (Conditions)
                  </span>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {rule.conditions.length > 0 
                      ? `${rule.conditions[0].field} ${rule.conditions[0].operator} ${rule.conditions[0].value}`
                      : 'Always Match'}
                  </p>
                </div>

                <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/60 dark:border-emerald-900/40">
                  <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-wider block mb-1">
                    THEN (Actions)
                  </span>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {rule.actions.map(a => a.type).join(' + ')}
                  </p>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-800/80">
                <span>Executed {rule.executionCount} times</span>
                <span>Last run: {rule.lastExecutedAt ? new Date(rule.lastExecutedAt).toLocaleString() : 'Never'}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal to create rule */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Create Automation Rule</h3>
            <form onSubmit={handleCreateRule} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Rule Name</label>
                <input
                  type="text"
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  placeholder="e.g. Escalate Overdue Critical Tasks"
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description of what this rule automates"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">WHEN (Trigger Event)</label>
                <select
                  value={triggerEvent}
                  onChange={(e) => setTriggerEvent(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                >
                  <option value="task_created">Task Created</option>
                  <option value="status_changed">Status Changed</option>
                  <option value="stage_changed">Stage Changed</option>
                  <option value="task_overdue">Task Overdue (SLA Warning)</option>
                  <option value="approval_requested">Approval Requested</option>
                </select>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl"
                >
                  Create Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
