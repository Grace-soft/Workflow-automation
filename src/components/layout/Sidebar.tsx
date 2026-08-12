import React, { useState } from 'react';
import { 
  LayoutDashboard, CheckSquare, Kanban, Workflow, Zap, 
  CheckCircle2, Users, FileBarChart2, ShieldCheck, Settings, 
  ChevronRight, ChevronDown, Layers, Clock, Plus, Calendar,
  Factory, ClipboardList, ShieldAlert, RefreshCw, Award,
  Network, Cpu, Building2, Wrench, Package, Box, Sliders, Database,
  ListOrdered, AlertOctagon
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  currentView?: string;
  activeView?: string;
  onNavigate?: (view: string) => void;
  onOpenCreateTask?: () => void;
}

export function Sidebar({ currentView, activeView, onNavigate, onOpenCreateTask }: SidebarProps) {
  const { user, organization } = useAuth();

  const [mastersOpen, setMastersOpen] = useState(true);
  const [mfgOpen, setMfgOpen] = useState(true);
  const [qcOpen, setQcOpen] = useState(true);
  const [workflowOpen, setWorkflowOpen] = useState(true);
  const [workOpen, setWorkOpen] = useState(false);

  const active = currentView || activeView || 'dashboard';
  const isActive = (view: string) => active === view;

  // Active module checks to ensure mutual exclusivity
  const isMastersActive = ['masters', 'masters-overview', 'mfg-products', 'mfg-product-master', 'mfg-materials', 'mfg-material-master'].includes(active);
  const isMfgActive = ['mfg-dashboard', 'mfg-production-plan', 'mfg-production', 'mfg-work-orders', 'mfg-wip', 'mfg-traceability', 'mfg-capa'].includes(active);
  const isQcActive = ['mfg-qc', 'mfg-ncr', 'mfg-rework'].includes(active);
  const isWorkflowActive = ['workflows', 'workflow-builder', 'automation', 'approvals', 'sla'].includes(active);

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800 transition-all duration-300">
      {/* Brand & Organization Title */}
      <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800/80 bg-slate-950/40">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 font-black text-lg">
          G
        </div>
        <div className="flex-1 overflow-hidden">
          <h1 className="font-extrabold text-white text-base tracking-tight leading-none flex items-center gap-1.5">
            Grace FlowX
          </h1>
          <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
            {organization?.name || 'Grace Soft Tech'}
          </p>
        </div>
      </div>

      {/* Quick Action Button */}
      <div className="p-4">
        <button
          onClick={() => onOpenCreateTask?.()}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-blue-600/25 transition-all transform active:scale-98"
        >
          <Plus className="w-4 h-4" />
          <span>New Task / Request</span>
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-2 py-2 text-xs">
        {/* Main Dashboard */}
        <button
          onClick={() => onNavigate?.('dashboard')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
            isActive('dashboard') 
              ? 'bg-blue-600/25 text-white font-bold border border-blue-500/40 shadow-sm' 
              : 'text-slate-200 font-medium hover:text-white hover:bg-slate-800'
          }`}
        >
          <LayoutDashboard className={`w-4 h-4 ${isActive('dashboard') ? 'text-blue-400' : 'text-slate-300'}`} />
          <span>Dashboard</span>
        </button>

        {/* 1. MASTERS (SEPARATE MAIN NAVIGATION MODULE) */}
        <div className="pt-1">
          <div className="flex items-center justify-between">
            <button
              onClick={() => onNavigate?.('masters')}
              className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] font-extrabold tracking-wider uppercase transition-all ${
                isMastersActive
                  ? 'bg-indigo-600/25 text-indigo-300 border border-indigo-500/40 shadow-sm'
                  : 'text-indigo-400 hover:text-indigo-300 hover:bg-slate-800/80'
              }`}
            >
              <Database className="w-3.5 h-3.5 text-indigo-400" />
              <span>Masters</span>
            </button>
            <button
              onClick={() => setMastersOpen(!mastersOpen)}
              className="p-1.5 text-slate-400 hover:text-white rounded-md"
            >
              {mastersOpen ? <ChevronDown className="w-3.5 h-3.5 text-indigo-400" /> : <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />}
            </button>
          </div>

          {mastersOpen && (
            <div className="pl-3 mt-1 space-y-1 border-l-2 border-indigo-500/20 ml-2">
              <button
                onClick={() => onNavigate?.('mfg-products')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('mfg-products') || isActive('mfg-product-master')
                    ? 'bg-indigo-600/30 text-white font-bold border border-indigo-500/50 shadow-sm' 
                    : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <Package className="w-4 h-4 text-indigo-400" />
                <span>Product Master</span>
              </button>

              <button
                onClick={() => onNavigate?.('mfg-material-master')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('mfg-materials') || isActive('mfg-material-master')
                    ? 'bg-indigo-600/30 text-white font-bold border border-indigo-500/50 shadow-sm' 
                    : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <Box className="w-4 h-4 text-amber-400" />
                <span>Material Master</span>
              </button>
            </div>
          )}
        </div>

        {/* 2. MANUFACTURING MODULE (OPERATIONAL ONLY) */}
        <div className="pt-1">
          <div className="flex items-center justify-between">
            <button
              onClick={() => onNavigate?.('mfg-dashboard')}
              className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] font-extrabold tracking-wider uppercase transition-all ${
                isMfgActive
                  ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40 shadow-sm'
                  : 'text-amber-400 hover:text-amber-300 hover:bg-slate-800/80'
              }`}
            >
              <Factory className="w-3.5 h-3.5 text-amber-400" />
              <span>Manufacturing</span>
            </button>
            <button
              onClick={() => setMfgOpen(!mfgOpen)}
              className="p-1.5 text-slate-400 hover:text-white rounded-md"
            >
              {mfgOpen ? <ChevronDown className="w-3.5 h-3.5 text-amber-400" /> : <ChevronRight className="w-3.5 h-3.5 text-amber-400" />}
            </button>
          </div>

          {mfgOpen && (
            <div className="pl-3 mt-1 space-y-1 border-l-2 border-amber-500/20 ml-2">
              <button
                onClick={() => onNavigate?.('mfg-production-plan')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('mfg-production-plan') 
                    ? 'bg-amber-500/25 text-white font-bold border border-amber-500/40 shadow-sm' 
                    : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>Production Plan</span>
              </button>

              <button
                onClick={() => onNavigate?.('mfg-production')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('mfg-production') 
                    ? 'bg-amber-500/25 text-white font-bold border border-amber-500/40 shadow-sm' 
                    : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <Factory className="w-4 h-4 text-amber-400" />
                <span>Production Orders</span>
              </button>

              <button
                onClick={() => onNavigate?.('mfg-wip')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('mfg-wip') 
                    ? 'bg-amber-500/25 text-white font-bold border border-amber-500/40 shadow-sm' 
                    : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <Layers className="w-4 h-4 text-indigo-400" />
                <span>WIP Management</span>
              </button>

              <button
                onClick={() => onNavigate?.('mfg-work-orders')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('mfg-work-orders') 
                    ? 'bg-amber-500/25 text-white font-bold border border-amber-500/40 shadow-sm' 
                    : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <ClipboardList className="w-4 h-4 text-blue-400" />
                <span>Work Orders</span>
              </button>
            </div>
          )}
        </div>

        {/* 3. QUALITY CONTROL */}
        <div className="pt-1">
          <div className="flex items-center justify-between">
            <button
              onClick={() => onNavigate?.('mfg-qc')}
              className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] font-extrabold tracking-wider uppercase transition-all ${
                isQcActive
                  ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40 shadow-sm'
                  : 'text-emerald-400 hover:text-emerald-300 hover:bg-slate-800/80'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-emerald-400" />
              <span>Quality Control</span>
            </button>
            <button
              onClick={() => setQcOpen(!qcOpen)}
              className="p-1.5 text-slate-400 hover:text-white rounded-md"
            >
              {qcOpen ? <ChevronDown className="w-3.5 h-3.5 text-emerald-400" /> : <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />}
            </button>
          </div>

          {qcOpen && (
            <div className="pl-3 mt-1 space-y-1 border-l-2 border-emerald-500/20 ml-2">
              <button
                onClick={() => onNavigate?.('mfg-qc')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('mfg-qc') 
                    ? 'bg-emerald-600/25 text-white font-bold border border-emerald-500/40 shadow-sm' 
                    : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <Award className="w-4 h-4 text-emerald-400" />
                <span>QC Inspection</span>
              </button>

              <button
                onClick={() => onNavigate?.('mfg-rework')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('mfg-rework') 
                    ? 'bg-emerald-600/25 text-white font-bold border border-emerald-500/40 shadow-sm' 
                    : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <RefreshCw className="w-4 h-4 text-amber-400" />
                <span>Rejection / Rework</span>
              </button>

              <button
                onClick={() => onNavigate?.('mfg-ncr')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('mfg-ncr') 
                    ? 'bg-emerald-600/25 text-white font-bold border border-emerald-500/40 shadow-sm' 
                    : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <span>NCR</span>
              </button>
            </div>
          )}
        </div>

        {/* 4. WORKFLOW */}
        <div className="pt-1">
          <div className="flex items-center justify-between">
            <button
              onClick={() => onNavigate?.('workflows')}
              className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] font-extrabold tracking-wider uppercase transition-all ${
                isWorkflowActive
                  ? 'bg-blue-600/25 text-blue-300 border border-blue-500/40 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <Workflow className="w-3.5 h-3.5 text-blue-400" />
              <span>Workflow</span>
            </button>
            <button
              onClick={() => setWorkflowOpen(!workflowOpen)}
              className="p-1.5 text-slate-400 hover:text-white rounded-md"
            >
              {workflowOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
            </button>
          </div>

          {workflowOpen && (
            <div className="pl-3 mt-1 space-y-1 border-l-2 border-blue-500/20 ml-2">
              <button
                onClick={() => onNavigate?.('workflows')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('workflows') || isActive('workflow-builder')
                    ? 'bg-blue-600/25 text-white font-bold border border-blue-500/40 shadow-sm' 
                    : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <Workflow className="w-4 h-4 text-slate-300" />
                <span>Workflow Builder</span>
              </button>

              <button
                onClick={() => onNavigate?.('automation')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('automation') 
                    ? 'bg-blue-600/25 text-white font-bold border border-blue-500/40 shadow-sm' 
                    : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Automation Rules</span>
              </button>
            </div>
          )}
        </div>

        {/* 5. REPORTS */}
        <button
          onClick={() => onNavigate?.('reports')}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
            isActive('reports') 
              ? 'bg-blue-600/25 text-white font-bold border border-blue-500/40 shadow-sm' 
              : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
          }`}
        >
          <FileBarChart2 className="w-4 h-4 text-slate-300" />
          <span>Reports</span>
        </button>

        {/* 6. SETTINGS */}
        <button
          onClick={() => onNavigate?.('settings')}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
            isActive('settings') || isActive('teams') || isActive('depts') || isActive('users') || isActive('roles')
              ? 'bg-blue-600/25 text-white font-bold border border-blue-500/40 shadow-sm' 
              : 'text-slate-300 font-medium hover:text-white hover:bg-slate-800'
          }`}
        >
          <Settings className="w-4 h-4 text-slate-300" />
          <span>Settings</span>
        </button>

        {/* TASKS / WORK MANAGEMENT OPTIONAL DRAWER */}
        <div className="pt-2 border-t border-slate-800/80 mt-2">
          <button
            onClick={() => setWorkOpen(!workOpen)}
            className="w-full flex items-center justify-between px-3 py-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase hover:text-slate-200"
          >
            <span>Work Management</span>
            {workOpen ? <ChevronDown className="w-3 h-3 text-slate-400" /> : <ChevronRight className="w-3 h-3 text-slate-400" />}
          </button>

          {workOpen && (
            <div className="pl-2 mt-1 space-y-1">
              <button
                onClick={() => onNavigate?.('my-tasks')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('my-tasks') 
                    ? 'bg-blue-600/25 text-white font-bold border border-blue-500/40 shadow-sm' 
                    : 'text-slate-400 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5 text-slate-400" />
                <span>My Tasks</span>
              </button>

              <button
                onClick={() => onNavigate?.('tasks')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('tasks') 
                    ? 'bg-blue-600/25 text-white font-bold border border-blue-500/40 shadow-sm' 
                    : 'text-slate-400 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                <span>All Tasks</span>
              </button>

              <button
                onClick={() => onNavigate?.('kanban')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                  isActive('kanban') 
                    ? 'bg-blue-600/25 text-white font-bold border border-blue-500/40 shadow-sm' 
                    : 'text-slate-400 font-medium hover:text-white hover:bg-slate-800'
                }`}
              >
                <Kanban className="w-3.5 h-3.5 text-slate-400" />
                <span>Kanban / WIP</span>
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Footer Branding Banner */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/40 text-[11px] text-slate-400 text-center">
        <p className="font-semibold text-slate-300">Grace FlowX v2.4</p>
        <p className="text-[10px] text-slate-500 mt-0.5">Powered by Grace Soft Tech</p>
      </div>
    </aside>
  );
}
