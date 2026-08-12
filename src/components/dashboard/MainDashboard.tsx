import React, { useState, useEffect } from 'react';
import { 
  CheckSquare, Clock, AlertTriangle, CheckCircle2, 
  Layers, Users, ShieldAlert, ArrowUpRight, TrendingUp, 
  Plus, Zap, ArrowRight, Activity 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DashboardMetrics, Task } from '../../types';
import { PriorityBadge, StatusBadge } from '../common/Badge';

interface MainDashboardProps {
  onNavigate: (view: string) => void;
  onOpenCreateTask: () => void;
  onSelectTask: (task: Task) => void;
}

export function MainDashboard({ onNavigate, onOpenCreateTask, onSelectTask }: MainDashboardProps) {
  const { user, organization } = useAuth();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const headers = { 'x-organization-id': organization?.id || '' };
      const [resMetrics, resTasks] = await Promise.all([
        fetch('/api/reports/summary', { headers }),
        fetch('/api/tasks', { headers })
      ]);

      if (resMetrics.ok && resTasks.ok) {
        const mData = await resMetrics.json();
        const tData = await resTasks.json();
        setMetrics(mData);
        setRecentTasks(tData.slice(0, 5));
      }
    } catch (e) {
      console.error('Failed loading dashboard data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [organization?.id]);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading Grace FlowX Analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Welcome Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-2xl p-6 lg:p-8 text-white border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-blue-600/10 rounded-l-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold mb-2">
              <span>{user?.role} Workspace</span>
              <span>•</span>
              <span>{organization?.name}</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
              Welcome back, {user?.fullName}!
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
              Here is your current operational overview. Track automated workflows, SLA timers, active team assignments, and pending approvals.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onOpenCreateTask}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create Task</span>
            </button>
            <button
              onClick={() => onNavigate('workflows')}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl border border-slate-700 transition-all flex items-center gap-2"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Workflow Builder</span>
            </button>
          </div>
        </div>
      </div>

      {/* METRIC CARDS ROW */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total Tasks</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white">{metrics?.totalTasks || 0}</p>
          <span className="text-[10px] text-slate-400">All organization tasks</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-blue-600 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">My Tasks</span>
            <CheckSquare className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{metrics?.myTasks || 0}</p>
          <span className="text-[10px] text-slate-400">Assigned to you</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-indigo-600 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">In Progress</span>
            <Activity className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{metrics?.inProgress || 0}</p>
          <span className="text-[10px] text-slate-400">Active execution</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-amber-600 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Approvals</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400">{metrics?.pendingApproval || 0}</p>
          <span className="text-[10px] text-slate-400">Pending sign-off</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Completed</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{metrics?.completed || 0}</p>
          <span className="text-[10px] text-slate-400">Successfully closed</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-rose-200 dark:border-rose-950/60 shadow-xs bg-rose-50/20">
          <div className="flex items-center justify-between text-rose-600 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Overdue</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-rose-600 dark:text-rose-400">{metrics?.overdue || 0}</p>
          <span className="text-[10px] text-rose-500/80 font-medium">SLA breach risk</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Blocked</span>
            <ShieldAlert className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-black text-slate-700 dark:text-slate-300">{metrics?.blocked || 0}</p>
          <span className="text-[10px] text-slate-400">Needs resolution</span>
        </div>
      </div>

      {/* CHARTS & VISUAL BREAKDOWNS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status Breakdown Bar */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Tasks by Status</h3>
          <p className="text-xs text-slate-400 mb-4">Distribution across execution stages</p>

          <div className="space-y-3">
            {metrics?.tasksByStatus.map((item) => (
              <div key={item.status} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-slate-700 dark:text-slate-300">{item.status}</span>
                  <span className="text-slate-500 font-bold">{item.count}</span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500"
                    style={{ 
                      width: `${Math.min(100, Math.max(8, (item.count / (metrics.totalTasks || 1)) * 100))}%`,
                      backgroundColor: item.color 
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Allocation */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Priority Allocation</h3>
          <p className="text-xs text-slate-400 mb-4">SLA sensitivity categorization</p>

          <div className="grid grid-cols-2 gap-3">
            {metrics?.tasksByPriority.map((p) => (
              <div key={p.priority} className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{p.priority}</p>
                <p className="text-2xl font-extrabold mt-1" style={{ color: p.color }}>{p.count}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Team Workload */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Team Workload</h3>
            <button
              onClick={() => onNavigate('teams')}
              className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline flex items-center gap-1"
            >
              <span>Manage Teams</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <p className="text-xs text-slate-400 mb-4">Task volume per team</p>

          <div className="space-y-3">
            {metrics?.teamWorkload.map((team) => (
              <div key={team.teamName} className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{team.teamName}</span>
                <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 rounded-full text-xs font-bold">
                  {team.taskCount} tasks
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RECENT TASKS & ACTIVITY FEED */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Work & Task Execution</h3>
            <p className="text-xs text-slate-400">Click any task to inspect details, checklist items, and workflow history</p>
          </div>
          <button
            onClick={() => onNavigate('tasks')}
            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            <span>View All Tasks</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-3">Task ID / Title</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Assignee</th>
                <th className="py-3 px-3">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {recentTasks.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => onSelectTask(t)}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-3">
                    <span className="font-mono text-[10px] font-bold text-blue-600 dark:text-blue-400 mr-2">{t.id}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{t.title}</span>
                  </td>
                  <td className="py-3 px-3">
                    <PriorityBadge priority={t.priority} />
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <img
                        src={t.assigneeAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
                        alt={t.assigneeName}
                        className="w-5 h-5 rounded-full object-cover"
                      />
                      <span className="text-slate-700 dark:text-slate-300">{t.assigneeName}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-500 font-medium">{t.dueDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
