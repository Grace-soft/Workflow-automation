import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, Plus, Clock, CheckSquare, 
  Trash2, Eye, User, Layers, ArrowUpDown 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Task, TaskPriority, TaskStatus } from '../../types';
import { PriorityBadge, StatusBadge, SLABadge } from '../common/Badge';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface TaskListViewProps {
  filterMyTasksOnly?: boolean;
  onOpenCreateTask: () => void;
  onSelectTask: (task: Task) => void;
}

export function TaskListView({ filterMyTasksOnly = false, onOpenCreateTask, onSelectTask }: TaskListViewProps) {
  const { user, organization, hasPermission } = useAuth();
  const { showToast } = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedPriority, setSelectedPriority] = useState<string>('ALL');

  const [deleteTaskId, setDeleteTaskId] = useState<string | null>(null);

  const fetchTasks = async () => {
    try {
      const headers = { 'x-organization-id': organization?.id || '' };
      const res = await fetch('/api/tasks', { headers });
      if (res.ok) {
        let data: Task[] = await res.json();
        if (filterMyTasksOnly && user) {
          data = data.filter(t => t.assigneeId === user.id);
        }
        setTasks(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [organization?.id, filterMyTasksOnly, user?.id]);

  const handleDeleteTask = async () => {
    if (!deleteTaskId) return;
    try {
      const res = await fetch(`/api/tasks/${deleteTaskId}`, {
        method: 'DELETE',
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) {
        showToast('success', 'Task Deleted', `Task ${deleteTaskId} removed.`);
        fetchTasks();
      }
    } catch (e) {
      showToast('error', 'Delete Failed');
    } finally {
      setDeleteTaskId(null);
    }
  };

  const filteredTasks = tasks.filter(t => {
    const matchesSearch = 
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = selectedStatus === 'ALL' || t.status === selectedStatus;
    const matchesPriority = selectedPriority === 'ALL' || t.priority === selectedPriority;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-blue-600" />
            {filterMyTasksOnly ? 'My Assigned Tasks' : 'All Organization Tasks'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage work items, checklist progress, assignees, and SLA target dates
          </p>
        </div>

        {hasPermission('tasks', 'Create') && (
          <button
            onClick={onOpenCreateTask}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2 shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>New Task</span>
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, ID, or keyword..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="New">New</option>
            <option value="In Progress">In Progress</option>
            <option value="Waiting">Waiting</option>
            <option value="Blocked">Blocked</option>
            <option value="Review">Review</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
      </div>

      {/* Task List Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading tasks...</div>
        ) : filteredTasks.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 space-y-2">
            <Layers className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
            <p className="font-semibold text-slate-600 dark:text-slate-400">No matching tasks found.</p>
            <p className="text-[11px]">Try adjusting your search query or filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4">ID & Title</th>
                  <th className="py-3.5 px-3">Priority</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Assignee</th>
                  <th className="py-3.5 px-3">Checklist</th>
                  <th className="py-3.5 px-3">Due Date</th>
                  <th className="py-3.5 px-3">SLA Status</th>
                  <th className="py-3.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {filteredTasks.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors group"
                  >
                    <td className="py-3.5 px-4 cursor-pointer" onClick={() => onSelectTask(t)}>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400 shrink-0">{t.id}</span>
                        <span className="font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors line-clamp-1">{t.title}</span>
                      </div>
                      {t.stageName && (
                        <p className="text-[10px] text-slate-400 mt-0.5">Stage: {t.stageName}</p>
                      )}
                    </td>

                    <td className="py-3.5 px-3">
                      <PriorityBadge priority={t.priority} />
                    </td>

                    <td className="py-3.5 px-3">
                      <StatusBadge status={t.status} />
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2">
                        <img
                          src={t.assigneeAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
                          alt={t.assigneeName}
                          className="w-5 h-5 rounded-full object-cover ring-1 ring-slate-200"
                        />
                        <span className="text-slate-700 dark:text-slate-300 font-medium truncate max-w-[120px]">
                          {t.assigneeName || 'Unassigned'}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${t.progressPercentage}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-500">{t.progressPercentage}%</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 font-medium text-slate-600 dark:text-slate-300">
                      {t.dueDate}
                    </td>

                    <td className="py-3.5 px-3">
                      <SLABadge status={t.slaStatus} />
                    </td>

                    <td className="py-3.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onSelectTask(t)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {hasPermission('tasks', 'Delete') && (
                          <button
                            onClick={() => setDeleteTaskId(t.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors"
                            title="Delete Task"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteTaskId}
        onClose={() => setDeleteTaskId(null)}
        onConfirm={handleDeleteTask}
        title="Delete Task"
        message={`Are you sure you want to permanently delete task ${deleteTaskId}? This action will be recorded in the audit log.`}
        confirmLabel="Delete Task"
      />
    </div>
  );
}
