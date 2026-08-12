import React from 'react';
import { TaskPriority, TaskStatus, SLAStatus } from '../../types';

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  let bg = 'bg-slate-100 text-slate-700 border-slate-200';
  if (priority === 'Critical') bg = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50';
  if (priority === 'High') bg = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50';
  if (priority === 'Medium') bg = 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/50';
  if (priority === 'Low') bg = 'bg-slate-100 text-slate-600 border-slate-200';

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${
        priority === 'Critical' ? 'bg-rose-500 animate-pulse' :
        priority === 'High' ? 'bg-amber-500' :
        priority === 'Medium' ? 'bg-blue-500' : 'bg-slate-400'
      }`} />
      {priority}
    </span>
  );
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  let bg = 'bg-slate-100 text-slate-700 border-slate-200';
  if (status === 'New') bg = 'bg-slate-100 text-slate-700 border-slate-200';
  if (status === 'Assigned') bg = 'bg-indigo-50 text-indigo-700 border-indigo-200';
  if (status === 'In Progress') bg = 'bg-blue-50 text-blue-700 border-blue-200';
  if (status === 'Waiting') bg = 'bg-amber-50 text-amber-700 border-amber-200';
  if (status === 'Blocked') bg = 'bg-rose-50 text-rose-700 border-rose-200';
  if (status === 'Review') bg = 'bg-purple-50 text-purple-700 border-purple-200';
  if (status === 'Completed') bg = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'Cancelled') bg = 'bg-slate-100 text-slate-500 border-slate-200';

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${bg}`}>
      {status}
    </span>
  );
}

export function SLABadge({ status }: { status: SLAStatus }) {
  let bg = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'At Risk') bg = 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse';
  if (status === 'Breached') bg = 'bg-rose-50 text-rose-700 border-rose-200 font-semibold';
  if (status === 'Completed') bg = 'bg-slate-100 text-slate-600 border-slate-200';

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap ${bg}`}>
      SLA: {status}
    </span>
  );
}
