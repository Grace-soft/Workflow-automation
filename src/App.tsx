import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';

// Auth views
import { LoginPage } from './components/auth/LoginPage';
import { RegisterPage } from './components/auth/RegisterPage';

// Layout
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';

// Main views
import { MainDashboard } from './components/dashboard/MainDashboard';
import { TaskListView } from './components/tasks/TaskListView';
import { TaskDetailDrawer } from './components/tasks/TaskDetailDrawer';
import { CreateTaskModal } from './components/tasks/CreateTaskModal';
import { KanbanBoard } from './components/kanban/KanbanBoard';
import { WorkflowList } from './components/workflows/WorkflowList';
import { WorkflowBuilder } from './components/workflows/WorkflowBuilder';
import { AutomationRuleBuilder } from './components/automation/AutomationRuleBuilder';
import { ApprovalManagement } from './components/approvals/ApprovalManagement';
import { SLAManagement } from './components/sla/SLAManagement';
import { ReportsView } from './components/reports/ReportsView';
import { AuditLogView } from './components/audit/AuditLogView';
import { SettingsView } from './components/settings/SettingsView';
import { GlobalSearchModal } from './components/search/GlobalSearchModal';

// Manufacturing views
import { ManufacturingDashboard } from './components/manufacturing/ManufacturingDashboard';
import { ProductionOrdersView } from './components/manufacturing/ProductionOrdersView';
import { WorkOrdersView } from './components/manufacturing/WorkOrdersView';
import { WIPKanbanBoard } from './components/manufacturing/WIPKanbanBoard';
import { QualityControlModule } from './components/manufacturing/QualityControlModule';
import { NCRManagementView } from './components/manufacturing/NCRManagementView';
import { ReworkManagementView } from './components/manufacturing/ReworkManagementView';
import { CAPAManagementView } from './components/manufacturing/CAPAManagementView';
import { BatchTraceabilityView } from './components/manufacturing/BatchTraceabilityView';
import { MachinesView } from './components/manufacturing/MachinesView';
import { WorkCentersView } from './components/manufacturing/WorkCentersView';
import { ProductMasterView } from './components/manufacturing/ProductMasterView';
import { MaterialMasterView } from './components/manufacturing/MaterialMasterView';
import { ProductionPlanView } from './components/manufacturing/ProductionPlanView';
import { MastersOverview } from './components/masters/MastersOverview';

import { Task, Workflow as WorkflowType } from './types';

function AppContent() {
  const { isAuthenticated, loading } = useAuth();

  // Navigation State
  const [currentView, setCurrentView] = useState<string>('dashboard');
  const [authView, setAuthView] = useState<'login' | 'register'>('login');

  // Selected Workflow for Builder
  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowType | null>(null);
  const [isBuildingWorkflow, setIsBuildingWorkflow] = useState(false);

  // Task Detail Drawer state
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Create Task Modal
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);

  // Global Search Modal
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    if (next === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-sm font-bold tracking-wider text-slate-300">Grace FlowX SaaS Application</h2>
        <p className="text-xs text-slate-500 mt-1">Bootstrapping enterprise workspace session...</p>
      </div>
    );
  }

  // Unauthenticated screen
  if (!isAuthenticated) {
    if (authView === 'register') {
      return <RegisterPage onSwitchToLogin={() => setAuthView('login')} />;
    }
    return <LoginPage onSwitchToRegister={() => setAuthView('register')} />;
  }

  return (
    <div className={`min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200`}>
      {/* Application Shell Header */}
      <Header
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCreateTask={() => setIsCreateTaskOpen(true)}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigate={(view) => {
          setCurrentView(view);
          setIsBuildingWorkflow(false);
        }}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <Sidebar
          currentView={currentView}
          onNavigate={(view) => {
            setCurrentView(view);
            setIsBuildingWorkflow(false);
          }}
          onOpenCreateTask={() => setIsCreateTaskOpen(true)}
        />

        {/* Main View Area */}
        <main className="flex-1 overflow-y-auto bg-slate-50/50 dark:bg-slate-950/50 pb-12">
          {currentView === 'dashboard' && (
            <MainDashboard
              onNavigate={setCurrentView}
              onOpenCreateTask={() => setIsCreateTaskOpen(true)}
              onSelectTask={setSelectedTask}
            />
          )}

          {currentView === 'tasks' && (
            <TaskListView
              onOpenCreateTask={() => setIsCreateTaskOpen(true)}
              onSelectTask={setSelectedTask}
            />
          )}

          {currentView === 'my-tasks' && (
            <TaskListView
              filterMyTasksOnly
              onOpenCreateTask={() => setIsCreateTaskOpen(true)}
              onSelectTask={setSelectedTask}
            />
          )}

          {currentView === 'kanban' && (
            <KanbanBoard
              onOpenCreateTask={() => setIsCreateTaskOpen(true)}
              onSelectTask={setSelectedTask}
            />
          )}

          {currentView === 'workflows' && (
            isBuildingWorkflow ? (
              <WorkflowBuilder
                workflow={selectedWorkflow}
                onBack={() => setIsBuildingWorkflow(false)}
                onSaved={() => setIsBuildingWorkflow(false)}
              />
            ) : (
              <WorkflowList
                onSelectWorkflow={(wf) => {
                  setSelectedWorkflow(wf);
                  setIsBuildingWorkflow(true);
                }}
                onCreateNewWorkflow={() => {
                  setSelectedWorkflow(null);
                  setIsBuildingWorkflow(true);
                }}
              />
            )
          )}

          {currentView === 'automation' && <AutomationRuleBuilder />}

          {currentView === 'approvals' && <ApprovalManagement />}

          {currentView === 'sla' && <SLAManagement />}

          {currentView === 'reports' && <ReportsView />}

          {currentView === 'audit' && <AuditLogView />}

          {(currentView === 'settings' || currentView === 'depts' || currentView === 'teams' || currentView === 'users' || currentView === 'roles') && (
            <SettingsView />
          )}

          {/* MASTERS VIEWS */}
          {(currentView === 'masters' || currentView === 'masters-overview') && (
            <MastersOverview onNavigate={setCurrentView} />
          )}

          {/* MANUFACTURING VIEWS */}
          {currentView === 'mfg-dashboard' && <ManufacturingDashboard onNavigate={setCurrentView} />}
          {currentView === 'mfg-production-plan' && <ProductionPlanView onNavigate={setCurrentView} />}
          {(currentView === 'mfg-materials' || currentView === 'mfg-material-master') && (
            <MaterialMasterView onNavigate={setCurrentView} />
          )}
          {currentView === 'mfg-production' && <ProductionOrdersView onNavigate={setCurrentView} />}
          {currentView === 'mfg-work-orders' && <WorkOrdersView onNavigate={setCurrentView} />}
          {currentView === 'mfg-wip' && <WIPKanbanBoard onNavigate={setCurrentView} />}
          {currentView === 'mfg-qc' && <QualityControlModule onNavigate={setCurrentView} />}
          {currentView === 'mfg-ncr' && <NCRManagementView onNavigate={setCurrentView} />}
          {currentView === 'mfg-rework' && <ReworkManagementView onNavigate={setCurrentView} />}
          {currentView === 'mfg-capa' && <CAPAManagementView onNavigate={setCurrentView} />}
          {currentView === 'mfg-traceability' && <BatchTraceabilityView onNavigate={setCurrentView} />}
          {currentView === 'mfg-machines' && <MachinesView onNavigate={setCurrentView} />}
          {currentView === 'mfg-work-centers' && <WorkCentersView onNavigate={setCurrentView} />}
          {(currentView === 'mfg-products' || currentView === 'mfg-product-master' || currentView === 'mfg-bom' || currentView === 'mfg-qc-parameters' || currentView === 'mfg-qc-plans' || currentView === 'mfg-operations' || currentView === 'mfg-defects') && (
            <ProductMasterView onNavigate={setCurrentView} />
          )}
        </main>
      </div>

      {/* Task Detail Side Drawer */}
      <TaskDetailDrawer
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onTaskUpdated={() => {
          // Trigger view refresh
        }}
      />

      {/* Create Task Form Modal */}
      <CreateTaskModal
        isOpen={isCreateTaskOpen}
        onClose={() => setIsCreateTaskOpen(false)}
        onTaskCreated={() => {
          // Task created refresh
        }}
      />

      {/* Global Search Modal */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectTask={setSelectedTask}
        onNavigate={setCurrentView}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}
