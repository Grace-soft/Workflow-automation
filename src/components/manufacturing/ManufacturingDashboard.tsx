import React, { useState, useEffect } from 'react';
import { 
  Factory, Layers, Award, ShieldAlert, RefreshCw, Wrench, AlertTriangle, 
  TrendingUp, CheckCircle2, XCircle, Clock, Play, ArrowRight, Activity, Plus
} from 'lucide-react';
import { ManufacturingDashboardMetrics } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface ManufacturingDashboardProps {
  onNavigate: (view: string) => void;
}

export function ManufacturingDashboard({ onNavigate }: ManufacturingDashboardProps) {
  const { user, organization } = useAuth();
  const { showToast } = useToast();
  const [metrics, setMetrics] = useState<ManufacturingDashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/mfg/dashboard-metrics', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (err) {
      console.error('Failed fetching manufacturing metrics', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm font-semibold text-slate-500">Loading Grace FlowX Manufacturing Dashboard...</p>
      </div>
    );
  }

  const kpiCards = [
    { title: 'Production Orders', value: metrics?.productionOrders || 0, icon: Factory, color: 'text-amber-500', bg: 'bg-amber-500/10 border-amber-500/20', view: 'mfg-production' },
    { title: "Today's Production", value: `${metrics?.todaysProduction || 0} Units`, icon: TrendingUp, color: 'text-blue-500', bg: 'bg-blue-500/10 border-blue-500/20', view: 'mfg-work-orders' },
    { title: 'WIP Management', value: metrics?.wipCount || 0, icon: Layers, color: 'text-indigo-500', bg: 'bg-indigo-500/10 border-indigo-500/20', view: 'mfg-wip' },
    { title: 'Pending QC', value: metrics?.pendingQC || 0, icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10 border-yellow-500/20', view: 'mfg-qc' },
    { title: 'QC Passed', value: metrics?.qcPassed || 0, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10 border-emerald-500/20', view: 'mfg-qc' },
    { title: 'QC Failed', value: metrics?.qcFailed || 0, icon: XCircle, color: 'text-rose-500', bg: 'bg-rose-500/10 border-rose-500/20', view: 'mfg-qc' },
    { title: 'Rework Pending', value: metrics?.reworkPending || 0, icon: RefreshCw, color: 'text-amber-400', bg: 'bg-amber-400/10 border-amber-400/20', view: 'mfg-rework' },
    { title: 'NCR Open', value: metrics?.ncrOpen || 0, icon: ShieldAlert, color: 'text-rose-400', bg: 'bg-rose-400/10 border-rose-400/20', view: 'mfg-ncr' },
    { title: 'CAPA Open', value: metrics?.capaOpen || 0, icon: Wrench, color: 'text-purple-400', bg: 'bg-purple-400/10 border-purple-400/20', view: 'mfg-capa' },
    { title: 'Production Delayed', value: metrics?.productionDelayed || 0, icon: AlertTriangle, color: 'text-rose-500', bg: 'bg-rose-500/10 border-rose-500/20', view: 'mfg-production' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Module Title Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-amber-950 p-6 rounded-2xl border border-amber-500/20 text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 tracking-wider uppercase mb-1">
            <span>Manufacturing</span>
            <span>/</span>
            <span className="text-white">Overview</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight">Manufacturing & Quality Management</h1>
          <p className="text-xs text-slate-300 mt-1">
            Real-time shopfloor visibility, WIP tracking, automated QC inspection triggers, NCR, and batch traceability.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onNavigate('mfg-production')}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition shadow-lg shadow-amber-500/25"
          >
            <Plus className="w-4 h-4" />
            <span>New Production Order</span>
          </button>
          <button
            onClick={() => onNavigate('mfg-qc')}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs rounded-xl border border-amber-500/30 transition"
          >
            <Award className="w-4 h-4" />
            <span>Fast QC Inspection</span>
          </button>
        </div>
      </div>

      {/* KPI Grid (10 Cards as requested in Section 2) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              onClick={() => onNavigate(card.view)}
              className="p-4 rounded-xl border transition-all cursor-pointer hover:scale-[1.02] shadow-sm bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-500/50 hover:shadow-md group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800 dark:text-slate-100 tracking-tight">{card.title}</span>
                <div className={`p-2 rounded-lg ${card.bg}`}>
                  <Icon className={`w-4 h-4 ${card.color}`} />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{card.value}</span>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                <span>View details</span>
                <ArrowRight className="w-3.5 h-3.5 text-amber-500" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Planned vs Actual Production Bar Visualizer */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-500" />
                <span>Planned vs Actual Production (Weekly)</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">Target output vs verified shift completion</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-500 dark:bg-slate-600" /> Planned
              </span>
              <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Actual
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {metrics?.plannedVsActual.map((item, i) => {
              const maxVal = Math.max(...metrics.plannedVsActual.map(x => Math.max(x.planned, x.actual)), 300);
              const plannedWidth = (item.planned / maxVal) * 100;
              const actualWidth = (item.actual / maxVal) * 100;

              return (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
                    <span>{item.period}</span>
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Actual: <strong className="text-amber-600 dark:text-amber-400 font-bold">{item.actual}</strong> / Planned: {item.planned} Units
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex gap-1">
                    <div 
                      style={{ width: `${plannedWidth}%` }} 
                      className="bg-slate-400 dark:bg-slate-600 h-full rounded-full transition-all duration-500 opacity-70" 
                      title={`Planned: ${item.planned}`}
                    />
                    <div 
                      style={{ width: `${actualWidth}%` }} 
                      className="bg-amber-500 h-full rounded-full transition-all duration-500 shadow-sm" 
                      title={`Actual: ${item.actual}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quality Breakdown Chart & Machine Status Chart */}
        <div className="space-y-6">
          {/* Quality Breakdown */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
              <Award className="w-4 h-4 text-emerald-500" />
              <span>Quality Control Distribution</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mb-4">Inspection pass, fail, rework & scrap ratios</p>

            <div className="space-y-2.5">
              {metrics?.qualityBreakdown.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{item.category}</span>
                  </div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{item.count} Inspections</span>
                </div>
              ))}
            </div>
          </div>

          {/* Machine Status Breakdown */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-500" />
                <span>Shopfloor Machines</span>
              </h3>
              <button 
                onClick={() => onNavigate('mfg-machines')}
                className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
              >
                Manage
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {metrics?.machineStatusBreakdown.map((m, idx) => (
                <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">{m.status}</span>
                  <span className="text-lg font-black mt-1 block" style={{ color: m.color }}>{m.count} Machines</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
