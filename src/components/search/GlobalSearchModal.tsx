import React, { useState, useEffect } from 'react';
import { Search, X, CheckSquare, Workflow, User, Layers, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Task, Workflow as WorkflowType } from '../../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTask: (task: Task) => void;
  onNavigate: (view: string) => void;
}

export function GlobalSearchModal({ isOpen, onClose, onSelectTask, onNavigate }: GlobalSearchModalProps) {
  if (!isOpen) return null;

  const { organization } = useAuth();
  const [query, setQuery] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowType[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (query.trim().length >= 2) {
      setLoading(true);
      const headers = { 'x-organization-id': organization?.id || '' };
      Promise.all([
        fetch('/api/tasks', { headers }),
        fetch('/api/workflows', { headers })
      ]).then(async ([r1, r2]) => {
        if (r1.ok) {
          const allTasks: Task[] = await r1.json();
          setTasks(allTasks.filter(t => 
            t.title.toLowerCase().includes(query.toLowerCase()) || 
            t.id.toLowerCase().includes(query.toLowerCase()) ||
            t.description.toLowerCase().includes(query.toLowerCase())
          ));
        }
        if (r2.ok) {
          const allWfs: WorkflowType[] = await r2.json();
          setWorkflows(allWfs.filter(w => 
            w.name.toLowerCase().includes(query.toLowerCase()) ||
            w.description.toLowerCase().includes(query.toLowerCase())
          ));
        }
      }).finally(() => setLoading(false));
    } else {
      setTasks([]);
      setWorkflows([]);
    }
  }, [query, organization?.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <Search className="w-5 h-5 text-blue-600" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks by ID or name, workflows, departments, or users..."
            autoFocus
            className="flex-1 bg-transparent text-sm font-semibold text-slate-900 dark:text-white focus:outline-none"
          />
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 max-h-[60vh] overflow-y-auto space-y-4 text-xs">
          {loading && <p className="text-center text-slate-400 py-4">Searching database...</p>}

          {!loading && query.trim().length >= 2 && tasks.length === 0 && workflows.length === 0 && (
            <p className="text-center text-slate-400 py-8">No matching records found for "{query}".</p>
          )}

          {tasks.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Matching Tasks ({tasks.length})</p>
              <div className="space-y-1">
                {tasks.map(t => (
                  <div
                    key={t.id}
                    onClick={() => {
                      onSelectTask(t);
                      onClose();
                    }}
                    className="p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-xl border border-slate-200/60 dark:border-slate-800 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                      <div>
                        <span className="font-mono font-bold text-blue-600 dark:text-blue-400 mr-2">{t.id}</span>
                        <span className="font-semibold text-slate-900 dark:text-white">{t.title}</span>
                      </div>
                    </div>
                    <span className="text-slate-400 font-medium">{t.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {workflows.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Matching Workflows ({workflows.length})</p>
              <div className="space-y-1">
                {workflows.map(w => (
                  <div
                    key={w.id}
                    onClick={() => {
                      onNavigate('workflows');
                      onClose();
                    }}
                    className="p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-xl border border-slate-200/60 dark:border-slate-800 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Workflow className="w-4 h-4 text-purple-600" />
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{w.name}</p>
                        <p className="text-[10px] text-slate-400">{w.description}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
