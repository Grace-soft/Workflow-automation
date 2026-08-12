import React, { useState, useEffect } from 'react';
import { 
  Kanban, Plus, CheckSquare, Paperclip, Clock, 
  ChevronRight, ChevronLeft, MoreHorizontal, AlertCircle 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Task, TaskStatus } from '../../types';
import { PriorityBadge, SLABadge } from '../common/Badge';

interface KanbanBoardProps {
  onOpenCreateTask: () => void;
  onSelectTask: (task: Task) => void;
}

const KANBAN_COLUMNS: { id: TaskStatus; label: string; color: string }[] = [
  { id: 'New', label: 'BACKLOG', color: 'border-t-slate-400' },
  { id: 'Assigned', label: 'TO DO', color: 'border-t-indigo-500' },
  { id: 'In Progress', label: 'IN PROGRESS', color: 'border-t-blue-500' },
  { id: 'Waiting', label: 'WAITING', color: 'border-t-amber-500' },
  { id: 'Review', label: 'REVIEW', color: 'border-t-purple-500' },
  { id: 'Completed', label: 'DONE', color: 'border-t-emerald-500' },
];

export function KanbanBoard({ onOpenCreateTask, onSelectTask }: KanbanBoardProps) {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = async () => {
    try {
      const headers = { 'x-organization-id': organization?.id || '' };
      const res = await fetch('/api/tasks', { headers });
      if (res.ok) {
        setTasks(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [organization?.id]);

  const handleMoveTask = async (task: Task, newStatus: TaskStatus) => {
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        showToast('info', 'Stage Moved', `Task ${task.id} moved to ${newStatus}`);
        fetchTasks();
      }
    } catch (e) {
      showToast('error', 'Stage Move Failed');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Kanban className="w-6 h-6 text-blue-600" />
            Kanban & Work-In-Progress (WIP) Board
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Visualize task workflow stages, WIP bottleneck management, and stage transition audit logs
          </p>
        </div>

        <button
          onClick={onOpenCreateTask}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2 shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Work Item</span>
        </button>
      </div>

      {/* Kanban Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading WIP board...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 overflow-x-auto pb-6 min-h-[70vh]">
          {KANBAN_COLUMNS.map((col) => {
            const columnTasks = tasks.filter(t => t.status === col.id);

            return (
              <div
                key={col.id}
                className={`bg-slate-100/70 dark:bg-slate-900/60 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 flex flex-col border-t-4 ${col.color}`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between px-1 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black tracking-wider text-slate-700 dark:text-slate-300">
                      {col.label}
                    </span>
                    <span className="px-2 py-0.5 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[10px] rounded-full border border-slate-200 dark:border-slate-700 shadow-2xs">
                      {columnTasks.length}
                    </span>
                  </div>
                </div>

                {/* Task Cards in Column */}
                <div className="flex-1 space-y-3 overflow-y-auto">
                  {columnTasks.length === 0 ? (
                    <div className="p-4 text-center text-[11px] text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                      No tasks in {col.label}
                    </div>
                  ) : (
                    columnTasks.map((t) => (
                      <div
                        key={t.id}
                        className="bg-white dark:bg-slate-850 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-all space-y-3 group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 px-1.5 py-0.5 rounded">
                            {t.id}
                          </span>
                          <PriorityBadge priority={t.priority} />
                        </div>

                        <h4
                          onClick={() => onSelectTask(t)}
                          className="font-bold text-xs text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors leading-snug line-clamp-2"
                        >
                          {t.title}
                        </h4>

                        {/* Assignee & SLA */}
                        <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 dark:border-slate-800/80">
                          <div className="flex items-center gap-1.5">
                            <img
                              src={t.assigneeAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
                              alt={t.assigneeName}
                              className="w-4 h-4 rounded-full object-cover"
                            />
                            <span className="text-slate-600 dark:text-slate-400 truncate max-w-[80px]">
                              {t.assigneeName?.split(' ')[0]}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-slate-400">
                            {t.checklist?.length > 0 && (
                              <span className="flex items-center gap-0.5 text-[10px]">
                                <CheckSquare className="w-3 h-3 text-slate-400" />
                                {t.checklist.filter(c => c.isCompleted).length}/{t.checklist.length}
                              </span>
                            )}
                            <Clock className="w-3 h-3" />
                          </div>
                        </div>

                        {/* Move Actions Bar */}
                        <div className="flex items-center justify-between pt-1 text-[10px]">
                          <span className="text-slate-400 font-medium">{t.dueDate}</span>
                          <div className="flex items-center gap-1">
                            {col.id !== 'New' && (
                              <button
                                onClick={() => {
                                  const idx = KANBAN_COLUMNS.findIndex(c => c.id === col.id);
                                  if (idx > 0) handleMoveTask(t, KANBAN_COLUMNS[idx - 1].id);
                                }}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                title="Move Left"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {col.id !== 'Completed' && (
                              <button
                                onClick={() => {
                                  const idx = KANBAN_COLUMNS.findIndex(c => c.id === col.id);
                                  if (idx < KANBAN_COLUMNS.length - 1) handleMoveTask(t, KANBAN_COLUMNS[idx + 1].id);
                                }}
                                className="p-1 hover:bg-blue-50 dark:hover:bg-blue-950 rounded text-blue-600 hover:text-blue-700"
                                title="Move Right"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
