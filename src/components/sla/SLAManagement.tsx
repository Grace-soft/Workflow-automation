import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle, ShieldCheck, Plus, Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { SLARule } from '../../types';

export function SLAManagement() {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [slaRules, setSlaRules] = useState<SLARule[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSla = async () => {
    try {
      const res = await fetch('/api/sla', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) {
        setSlaRules(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSla();
  }, [organization?.id]);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-6 h-6 text-blue-600" />
            Service Level Agreement (SLA) Configuration
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Set target turnaround windows, breach warning countdowns, and automated escalation triggers
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-3 text-center text-xs text-slate-400 py-12">Loading SLA definitions...</div>
        ) : (
          slaRules.map((rule) => (
            <div
              key={rule.id}
              className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded border ${
                  rule.priority === 'Critical' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                  rule.priority === 'High' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                  'bg-blue-50 text-blue-700 border-blue-200'
                }`}>
                  {rule.priority} Priority
                </span>
                <span className="text-xs font-semibold text-emerald-600">Active SLA</span>
              </div>

              <h3 className="font-bold text-base text-slate-900 dark:text-white">{rule.name}</h3>

              <div className="space-y-2 pt-2 text-xs">
                <div className="flex justify-between p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                  <span className="text-slate-500">Resolution Target</span>
                  <span className="font-bold text-slate-900 dark:text-white">{rule.resolutionTimeHours} Hours</span>
                </div>

                <div className="flex justify-between p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                  <span className="text-slate-500">Warning Threshold</span>
                  <span className="font-bold text-amber-600">{rule.warningTimeHours} Hours</span>
                </div>
              </div>

              <div className="pt-2 text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-800">
                Automatic escalation configured to Manager on breach warning.
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
