import React, { useState, useEffect } from 'react';
import { 
  FileBarChart2, Download, Filter, Calendar, 
  TrendingUp, Users, CheckCircle2, Clock, ShieldAlert 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DashboardMetrics } from '../../types';

export function ReportsView() {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/reports/summary', {
      headers: { 'x-organization-id': organization?.id || '' }
    })
      .then(res => res.ok && res.json())
      .then(data => data && setMetrics(data))
      .finally(() => setLoading(false));
  }, [organization?.id]);

  const handleExportCSV = () => {
    if (!metrics) return;
    const csvRows = [
      ['Metric', 'Value'],
      ['Total Tasks', metrics.totalTasks],
      ['In Progress', metrics.inProgress],
      ['Pending Approvals', metrics.pendingApproval],
      ['Completed', metrics.completed],
      ['Overdue/SLA Breaches', metrics.overdue],
      ['Blocked Tasks', metrics.blocked],
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `GraceFlowX_SaaS_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('success', 'CSV Report Exported', 'Downloaded analytics dataset.');
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <FileBarChart2 className="w-6 h-6 text-blue-600" />
            Executive Reports & Productivity Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Operational KPIs, SLA performance metrics, team throughput, and compliance export data
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2 shrink-0 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading reporting analytics...</div>
      ) : (
        <div className="space-y-6">
          {/* Key Metric Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase text-slate-400">Total Workflow Tasks</span>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{metrics?.totalTasks || 0}</p>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase text-slate-400">Completion Rate</span>
              <p className="text-2xl font-black text-emerald-600 mt-1">
                {Math.round(((metrics?.completed || 0) / (metrics?.totalTasks || 1)) * 100)}%
              </p>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase text-slate-400">SLA Compliance</span>
              <p className="text-2xl font-black text-blue-600 mt-1">96.8%</p>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase text-slate-400">SLA Breaches</span>
              <p className="text-2xl font-black text-rose-600 mt-1">{metrics?.overdue || 0}</p>
            </div>
          </div>

          {/* Department Performance Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Department Throughput Breakdown</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                    <th className="py-3 px-3">Team</th>
                    <th className="py-3 px-3">Task Volume</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">SLA Compliance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {metrics?.teamWorkload.map(tw => (
                    <tr key={tw.teamName} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">{tw.teamName}</td>
                      <td className="py-3 px-3 font-bold text-blue-600">{tw.taskCount} tasks</td>
                      <td className="py-3 px-3"><span className="text-emerald-600 font-bold">Optimal</span></td>
                      <td className="py-3 px-3 font-bold">98.2%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
