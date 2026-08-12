import React, { useState } from 'react';
import { 
  X, Clock, User, CheckSquare, Plus, Paperclip, 
  MessageSquare, History, Check, AlertTriangle, Send 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Task, TaskPriority, TaskStatus, TaskChecklistItem } from '../../types';
import { PriorityBadge, StatusBadge, SLABadge } from '../common/Badge';

interface TaskDetailDrawerProps {
  task: Task | null;
  onClose: () => void;
  onTaskUpdated: () => void;
}

export function TaskDetailDrawer({ task, onClose, onTaskUpdated }: TaskDetailDrawerProps) {
  if (!task) return null;

  const { user, organization } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'checklist' | 'comments' | 'attachments' | 'history'>('checklist');
  
  // Editable fields
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [checklist, setChecklist] = useState<TaskChecklistItem[]>(task.checklist || []);
  const [newComment, setNewComment] = useState('');
  const [comments, setComments] = useState<any[]>([
    { id: 'c1', userName: 'Elena Rostova', userAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150', content: 'Reviewed technical requirements. SLA timer looks good.', createdAt: '2026-08-11T16:00:00Z' },
    { id: 'c2', userName: 'David Sterling', userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150', content: 'Updating status and dependencies.', createdAt: '2026-08-12T01:00:00Z' }
  ]);

  const handleUpdateStatus = async (newStatus: TaskStatus) => {
    setStatus(newStatus);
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
        showToast('success', 'Status Updated', `Task set to ${newStatus}`);
        onTaskUpdated();
      }
    } catch (e) {
      showToast('error', 'Update Failed');
    }
  };

  const handleUpdatePriority = async (newPriority: TaskPriority) => {
    setPriority(newPriority);
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({ priority: newPriority })
      });
      if (res.ok) {
        showToast('success', 'Priority Updated', `Set to ${newPriority}`);
        onTaskUpdated();
      }
    } catch (e) {
      showToast('error', 'Update Failed');
    }
  };

  const handleToggleChecklist = async (itemId: string) => {
    const updated = checklist.map(item => 
      item.id === itemId ? { ...item, isCompleted: !item.isCompleted } : item
    );
    setChecklist(updated);

    try {
      await fetch(`/api/tasks/${task.id}/checklist`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({ checklist: updated })
      });
      onTaskUpdated();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddChecklistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistTitle.trim()) return;

    const newItem: TaskChecklistItem = {
      id: 'chk-' + Date.now(),
      title: newChecklistTitle,
      isCompleted: false
    };

    const updated = [...checklist, newItem];
    setChecklist(updated);
    setNewChecklistTitle('');

    try {
      await fetch(`/api/tasks/${task.id}/checklist`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({ checklist: updated })
      });
      showToast('success', 'Checklist Item Added');
      onTaskUpdated();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const created = {
      id: 'c-' + Date.now(),
      userName: user?.fullName || 'Current User',
      userAvatar: user?.avatarUrl,
      content: newComment,
      createdAt: new Date().toISOString()
    };

    setComments([created, ...comments]);
    setNewComment('');
    showToast('success', 'Comment Added');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col z-10 animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs font-black text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                {task.id}
              </span>
              <SLABadge status={task.slaStatus} />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">{task.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Attribute Controls Bar */}
        <div className="px-6 py-3.5 bg-slate-100/60 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Status</span>
            <select
              value={status}
              onChange={(e) => handleUpdateStatus(e.target.value as TaskStatus)}
              className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="New">New</option>
              <option value="In Progress">In Progress</option>
              <option value="Waiting">Waiting</option>
              <option value="Blocked">Blocked</option>
              <option value="Review">Review</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Priority</span>
            <select
              value={priority}
              onChange={(e) => handleUpdatePriority(e.target.value as TaskPriority)}
              className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Assignee</span>
            <div className="flex items-center gap-1.5 pt-0.5">
              <img
                src={task.assigneeAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
                alt={task.assigneeName}
                className="w-5 h-5 rounded-full object-cover"
              />
              <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">{task.assigneeName}</span>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Due Date</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300 block pt-0.5">{task.dueDate}</span>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Description */}
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Description</h4>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
              {task.description || 'No additional description provided.'}
            </p>
          </div>

          {/* Tabs header */}
          <div className="border-b border-slate-200 dark:border-slate-800 flex gap-4 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('checklist')}
              className={`pb-2 flex items-center gap-1.5 transition-colors ${activeTab === 'checklist' ? 'border-b-2 border-blue-600 text-blue-600 dark:text-blue-400' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <CheckSquare className="w-4 h-4" />
              <span>Checklist ({checklist.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('comments')}
              className={`pb-2 flex items-center gap-1.5 transition-colors ${activeTab === 'comments' ? 'border-b-2 border-blue-600 text-blue-600 dark:text-blue-400' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Comments ({comments.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('attachments')}
              className={`pb-2 flex items-center gap-1.5 transition-colors ${activeTab === 'attachments' ? 'border-b-2 border-blue-600 text-blue-600 dark:text-blue-400' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <Paperclip className="w-4 h-4" />
              <span>Attachments ({task.attachments?.length || 0})</span>
            </button>
          </div>

          {/* TAB 1: CHECKLIST */}
          {activeTab === 'checklist' && (
            <div className="space-y-4">
              <form onSubmit={handleAddChecklistItem} className="flex gap-2">
                <input
                  type="text"
                  value={newChecklistTitle}
                  onChange={(e) => setNewChecklistTitle(e.target.value)}
                  placeholder="Add a checklist item..."
                  className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>

              <div className="space-y-2">
                {checklist.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No checklist items yet.</p>
                ) : (
                  checklist.map(item => (
                    <div
                      key={item.id}
                      onClick={() => handleToggleChecklist(item.id)}
                      className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                        item.isCompleted 
                          ? 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 text-slate-400 line-through' 
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                        item.isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300'
                      }`}>
                        {item.isCompleted && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span className="text-xs font-medium">{item.title}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 2: COMMENTS */}
          {activeTab === 'comments' && (
            <div className="space-y-4">
              <form onSubmit={handleAddComment} className="flex gap-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Write a comment or mention team members..."
                  className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Post</span>
                </button>
              </form>

              <div className="space-y-3 pt-2">
                {comments.map(c => (
                  <div key={c.id} className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/60 dark:border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <img src={c.userAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'} className="w-5 h-5 rounded-full object-cover" />
                        <span className="font-bold text-xs text-slate-900 dark:text-white">{c.userName}</span>
                      </div>
                      <span className="text-[10px] text-slate-400">{new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pl-7">{c.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: ATTACHMENTS */}
          {activeTab === 'attachments' && (
            <div className="space-y-3">
              {task.attachments && task.attachments.length > 0 ? (
                task.attachments.map(a => (
                  <div key={a.id} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Paperclip className="w-4 h-4 text-blue-600" />
                      <div>
                        <p className="font-semibold text-xs text-slate-800 dark:text-slate-200">{a.name}</p>
                        <p className="text-[10px] text-slate-400">{a.fileSize} • Uploaded by {a.uploadedBy}</p>
                      </div>
                    </div>
                    <a href="#" onClick={(e) => { e.preventDefault(); alert(`Downloading ${a.name}`); }} className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline">
                      Download
                    </a>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  No attachments added yet. Drag & drop files or click to upload.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
