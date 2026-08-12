import React, { useState, useEffect } from 'react';
import { 
  Settings, Building2, Users, Shield, Layers, 
  Plus, Check, UserPlus, Power, Edit3 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Organization, User, Department, Team, Branch, UserRole } from '../../types';

export function SettingsView() {
  const { user, organization, reloadSession, hasPermission } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'org' | 'branches' | 'depts' | 'users' | 'roles'>('org');

  // Organization state
  const [companyName, setCompanyName] = useState(organization?.name || 'Grace Soft Tech');
  const [email, setEmail] = useState(organization?.email || 'contact@gracesofttech.com');
  const [phone, setPhone] = useState(organization?.phone || '+1 (800) 555-0199');
  const [address, setAddress] = useState(organization?.address || '75 Tech Innovation Center, San Francisco, CA');
  const [website, setWebsite] = useState(organization?.website || 'https://gracesofttech.com');
  const [timeZone, setTimeZone] = useState(organization?.timeZone || 'America/Los_Angeles (UTC-7)');
  const [currency, setCurrency] = useState(organization?.currency || 'USD ($)');

  // Users & Structure state
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  // Add User Modal
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('Employee');
  const [newDeptId, setNewDeptId] = useState('');
  const [newTeamId, setNewTeamId] = useState('');

  const fetchSettingsData = async () => {
    const headers = { 'x-organization-id': organization?.id || '' };
    try {
      const [uRes, dRes, tRes, bRes] = await Promise.all([
        fetch('/api/users', { headers }),
        fetch('/api/org/departments', { headers }),
        fetch('/api/org/teams', { headers }),
        fetch('/api/org/branches', { headers })
      ]);

      if (uRes.ok) setUsers(await uRes.json());
      if (dRes.ok) setDepartments(await dRes.json());
      if (tRes.ok) setTeams(await tRes.json());
      if (bRes.ok) setBranches(await bRes.json());
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchSettingsData();
  }, [organization?.id]);

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/org', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({
          name: companyName,
          email,
          phone,
          address,
          website,
          timeZone,
          currency
        })
      });

      if (res.ok) {
        showToast('success', 'Organization Profile Saved');
        reloadSession();
      }
    } catch (e) {
      showToast('error', 'Update Failed');
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'Active' ? 'Inactive' : 'Active';
    try {
      const res = await fetch(`/api/users/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({ status: nextStatus })
      });

      if (res.ok) {
        showToast('info', 'User Status Updated', `User set to ${nextStatus}`);
        fetchSettingsData();
      }
    } catch (e) {
      showToast('error', 'Status Update Failed');
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName || !newEmail) return;

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({
          fullName: newFullName,
          email: newEmail,
          role: newRole,
          departmentId: newDeptId || departments[0]?.id,
          teamId: newTeamId || teams[0]?.id
        })
      });

      if (res.ok) {
        showToast('success', 'User Invited', `Added ${newFullName} to workspace.`);
        setShowAddUserModal(false);
        setNewFullName('');
        setNewEmail('');
        fetchSettingsData();
      }
    } catch (e) {
      showToast('error', 'Failed adding user');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Settings className="w-6 h-6 text-blue-600" />
            Organization & Administration Settings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure company details, multi-tier departments, team structures, users, and role permissions matrix
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex gap-6 text-xs font-bold">
        <button
          onClick={() => setActiveTab('org')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'org' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Organization Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('depts')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'depts' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Departments & Teams</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'users' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Users & Members ({users.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('roles')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'roles' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Role Permission Matrix</span>
        </button>
      </div>

      {/* TAB 1: ORGANIZATION PROFILE */}
      {activeTab === 'org' && (
        <form onSubmit={handleSaveOrg} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider mb-2">Company Information</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Company Name</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Company Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Website</label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Time Zone</label>
              <input
                type="text"
                value={timeZone}
                onChange={(e) => setTimeZone(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Currency</label>
              <input
                type="text"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md"
            >
              Save Organization Settings
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: DEPARTMENTS & TEAMS */}
      {activeTab === 'depts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Departments</h3>
            <div className="space-y-2">
              {departments.map(d => (
                <div key={d.id} className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                  <p className="font-bold text-xs text-slate-900 dark:text-white">{d.name} ({d.code})</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{d.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Teams</h3>
            <div className="space-y-2">
              {teams.map(t => (
                <div key={t.id} className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center">
                  <div>
                    <p className="font-bold text-xs text-slate-900 dark:text-white">{t.name}</p>
                    <p className="text-[10px] text-slate-400">Department ID: {t.departmentId}</p>
                  </div>
                  <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950 text-blue-600 text-[10px] font-bold rounded">
                    {t.memberCount} members
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: USERS */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowAddUserModal(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add User / Member</span>
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-3">Role</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Last Login</th>
                  <th className="py-3.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <img src={u.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'} className="w-7 h-7 rounded-full object-cover" />
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{u.fullName}</p>
                          <p className="text-[10px] text-slate-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="font-semibold text-blue-600 dark:text-blue-400">{u.role}</span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                        u.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-slate-400 text-[11px]">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        onClick={() => handleToggleUserStatus(u.id, u.status)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors ${
                          u.status === 'Active' ? 'bg-rose-50 text-rose-600 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                        }`}
                      >
                        {u.status === 'Active' ? 'Disable' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: ROLE MATRIX */}
      {activeTab === 'roles' && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">Role Access Permission Matrix</h3>
          <p className="text-xs text-slate-400">Configured authorization actions across system modules</p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-3 px-3">Role Name</th>
                  <th className="py-3 px-3">Tasks</th>
                  <th className="py-3 px-3">Workflows</th>
                  <th className="py-3 px-3">Approvals</th>
                  <th className="py-3 px-3">Users</th>
                  <th className="py-3 px-3">Settings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td className="py-3 px-3 font-bold text-purple-600">Super Admin</td>
                  <td className="py-3 px-3 text-emerald-600 font-bold">FULL ACCESS</td>
                  <td className="py-3 px-3 text-emerald-600 font-bold">FULL ACCESS</td>
                  <td className="py-3 px-3 text-emerald-600 font-bold">FULL ACCESS</td>
                  <td className="py-3 px-3 text-emerald-600 font-bold">FULL ACCESS</td>
                  <td className="py-3 px-3 text-emerald-600 font-bold">FULL ACCESS</td>
                </tr>
                <tr>
                  <td className="py-3 px-3 font-bold text-blue-600">Organization Admin</td>
                  <td className="py-3 px-3 text-emerald-600 font-bold">FULL ACCESS</td>
                  <td className="py-3 px-3 text-emerald-600 font-bold">FULL ACCESS</td>
                  <td className="py-3 px-3 text-emerald-600 font-bold">FULL ACCESS</td>
                  <td className="py-3 px-3 text-emerald-600 font-bold">FULL ACCESS</td>
                  <td className="py-3 px-3 text-emerald-600 font-bold">FULL ACCESS</td>
                </tr>
                <tr>
                  <td className="py-3 px-3 font-bold text-amber-600">Manager</td>
                  <td className="py-3 px-3 font-medium">View, Create, Edit, Approve</td>
                  <td className="py-3 px-3 font-medium">View, Create, Edit</td>
                  <td className="py-3 px-3 font-medium">Approve, Reject</td>
                  <td className="py-3 px-3 font-medium">View</td>
                  <td className="py-3 px-3 text-slate-400">Read-Only</td>
                </tr>
                <tr>
                  <td className="py-3 px-3 font-bold text-slate-700 dark:text-slate-300">Employee</td>
                  <td className="py-3 px-3 font-medium">View, Update Assigned</td>
                  <td className="py-3 px-3 font-medium">View</td>
                  <td className="py-3 px-3 font-medium">Request Approval</td>
                  <td className="py-3 px-3 text-slate-400">View Team</td>
                  <td className="py-3 px-3 text-slate-400">No Access</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Invite New User</h3>
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="e.g. John Doe"
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Work Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="john@company.com"
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">System Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                >
                  <option value="Employee">Employee</option>
                  <option value="Team Leader">Team Leader</option>
                  <option value="Manager">Manager</option>
                  <option value="Organization Admin">Organization Admin</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl"
                >
                  Invite User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
