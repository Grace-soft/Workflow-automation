import React, { useState, useEffect } from 'react';
import { 
  Search, Bell, HelpCircle, UserCheck, LogOut, ChevronDown, 
  Workflow, Building2, Shield, Settings, CheckCheck 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Notification } from '../../types';

interface HeaderProps {
  onOpenSearch: () => void;
  onNavigate?: (view: string) => void;
  onOpenCreateTask?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export function Header({ onOpenSearch, onNavigate }: HeaderProps) {
  const { user, organization, logout, switchDemoUser } = useAuth();
  const { showToast } = useToast();
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showRoleSwitcher, setShowRoleSwitcher] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [organization?.id]);

  const markAllRead = async () => {
    try {
      await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'x-organization-id': organization?.id || '' }
      });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      showToast('success', 'Notifications Marked Read');
    } catch (e) {
      console.error(e);
    }
  };

  const handleDemoSwitch = async (userId: string, roleName: string) => {
    await switchDemoUser(userId);
    setShowRoleSwitcher(false);
    showToast('info', 'Switched User Persona', `Now acting as ${roleName}`);
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between">
      {/* Left branding mobile indicator & Search trigger */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSearch}
          className="flex items-center gap-3 px-3.5 py-2 text-sm text-slate-500 bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700/80 dark:text-slate-300 rounded-xl transition-all border border-slate-200/60 dark:border-slate-700/60 w-48 lg:w-72"
        >
          <Search className="w-4 h-4 text-slate-400" />
          <span className="flex-1 text-left truncate">Search tasks, users...</span>
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-white dark:bg-slate-900 border rounded shadow-xs">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right control panel */}
      <div className="flex items-center gap-3">
        {/* Role & Persona Quick Switcher */}
        <div className="relative">
          <button
            onClick={() => setShowRoleSwitcher(!showRoleSwitcher)}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 transition-colors"
            title="Switch User Persona & Roles"
          >
            <Shield className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span className="hidden sm:inline font-semibold">{user?.role}</span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>

          {showRoleSwitcher && (
            <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Switch User Persona</p>
              </div>
              <button
                onClick={() => handleDemoSwitch('usr-admin-1', 'David Sterling (Org Admin)')}
                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 ${user?.id === 'usr-admin-1' ? 'font-bold text-blue-600' : 'text-slate-700 dark:text-slate-300'}`}
              >
                <div>
                  <p className="font-semibold">David Sterling</p>
                  <p className="text-[10px] text-slate-400">Organization Admin</p>
                </div>
                {user?.id === 'usr-admin-1' && <UserCheck className="w-4 h-4 text-blue-600" />}
              </button>
              <button
                onClick={() => handleDemoSwitch('usr-super-admin', 'Super Admin')}
                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 ${user?.id === 'usr-super-admin' ? 'font-bold text-blue-600' : 'text-slate-700 dark:text-slate-300'}`}
              >
                <div>
                  <p className="font-semibold">Grace Soft Tech Admin</p>
                  <p className="text-[10px] text-slate-400">Super Admin</p>
                </div>
                {user?.id === 'usr-super-admin' && <UserCheck className="w-4 h-4 text-blue-600" />}
              </button>
              <button
                onClick={() => handleDemoSwitch('usr-mgr-1', 'Elena Rostova (Manager)')}
                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 ${user?.id === 'usr-mgr-1' ? 'font-bold text-blue-600' : 'text-slate-700 dark:text-slate-300'}`}
              >
                <div>
                  <p className="font-semibold">Elena Rostova</p>
                  <p className="text-[10px] text-slate-400">Manager (Ops)</p>
                </div>
                {user?.id === 'usr-mgr-1' && <UserCheck className="w-4 h-4 text-blue-600" />}
              </button>
              <button
                onClick={() => handleDemoSwitch('usr-lead-1', 'Marcus Vance (Team Leader)')}
                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 ${user?.id === 'usr-lead-1' ? 'font-bold text-blue-600' : 'text-slate-700 dark:text-slate-300'}`}
              >
                <div>
                  <p className="font-semibold">Marcus Vance</p>
                  <p className="text-[10px] text-slate-400">Team Leader (Sales)</p>
                </div>
                {user?.id === 'usr-lead-1' && <UserCheck className="w-4 h-4 text-blue-600" />}
              </button>
              <button
                onClick={() => handleDemoSwitch('usr-emp-1', 'Aisha Patel (Employee)')}
                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 ${user?.id === 'usr-emp-1' ? 'font-bold text-blue-600' : 'text-slate-700 dark:text-slate-300'}`}
              >
                <div>
                  <p className="font-semibold">Aisha Patel</p>
                  <p className="text-[10px] text-slate-400">Employee (Dev)</p>
                </div>
                {user?.id === 'usr-emp-1' && <UserCheck className="w-4 h-4 text-blue-600" />}
              </button>
            </div>
          )}
        </div>

        {/* Notifications Icon & Drawer */}
        <div className="relative">
          <button
            onClick={() => setShowNotifDrawer(!showNotifDrawer)}
            className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifDrawer && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 py-3 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">Notifications</h4>
                  <p className="text-xs text-slate-400">{unreadCount} unread updates</p>
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-medium"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No notifications right now.
                  </div>
                ) : (
                  notifications.map(n => (
                    <div
                      key={n.id}
                      className={`p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${!n.isRead ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-xs ${!n.isRead ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
                          {n.title}
                        </p>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {n.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Help Modal trigger */}
        <button
          onClick={() => setShowHelpModal(true)}
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Grace FlowX Guide & Help"
        >
          <HelpCircle className="w-5 h-5" />
        </button>

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <img
              src={user?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
              alt={user?.fullName}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-blue-500/30"
            />
            <div className="hidden md:block text-left">
              <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">{user?.fullName}</p>
              <p className="text-[10px] text-slate-400 truncate max-w-[110px]">{organization?.name}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-900 dark:text-white">{user?.fullName}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 rounded">
                  {user?.role}
                </span>
              </div>
              <button
                onClick={() => {
                  setShowUserMenu(false);
                  onNavigate?.('settings');
                }}
                className="w-full px-4 py-2 text-left text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
              >
                <Settings className="w-4 h-4 text-slate-400" />
                Organization & User Settings
              </button>
              <button
                onClick={() => {
                  setShowUserMenu(false);
                  logout();
                }}
                className="w-full px-4 py-2 text-left text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2 border-t border-slate-100 dark:border-slate-800"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
              <Workflow className="w-5 h-5 text-blue-600" />
              About Grace FlowX
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Powered by <strong className="text-blue-600">Grace Soft Tech</strong> — B2B Workflow Automation & Work Management Platform.
            </p>
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <p className="font-semibold text-slate-900 dark:text-white">🚀 Quick Navigation Highlights:</p>
                <ul className="list-disc list-inside mt-1 space-y-1 text-slate-500">
                  <li><strong>Workflows:</strong> Visual stage builder with triggers, approval rules, and SLAs.</li>
                  <li><strong>Kanban WIP:</strong> Drag-and-drop tasks with stage audit records.</li>
                  <li><strong>Automation Engine:</strong> WHEN / IF / THEN rule builder.</li>
                  <li><strong>Approvals:</strong> Multi-tier approval request workflows.</li>
                  <li><strong>Role Switcher:</strong> Easily test as Org Admin, Manager, Team Leader, or Employee!</li>
                </ul>
              </div>
            </div>
            <button
              onClick={() => setShowHelpModal(false)}
              className="w-full py-2.5 bg-blue-600 text-white font-medium text-xs rounded-xl hover:bg-blue-700 transition-colors"
            >
              Close Guide
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
