import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { dbInstance } from './server/db';
import { 
  User, Organization, Department, Team, Task, Workflow, AutomationRule, 
  ApprovalRequest, SLARule, Notification, AuditLog 
} from './src/types';

const app = express();
const PORT = 3000;

app.use(express.json());

// Helper middleware to extract organization isolation context
const getTenantContext = (req: express.Request) => {
  const orgHeader = req.headers['x-organization-id'] as string;
  const db = dbInstance.getDb();
  
  // Default to primary org if not explicitly supplied
  const organizationId = orgHeader || db.organizations[0]?.id || 'org-grace-soft-tech';
  return { organizationId, db };
};

// ==========================================
// 1. AUTHENTICATION ENDPOINTS
// ==========================================

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const db = dbInstance.getDb();

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  // Find user by email
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  if (user.status === 'Inactive') {
    return res.status(403).json({ error: 'Your account has been disabled. Contact your administrator.' });
  }

  // Fetch tenant organization
  const organization = db.organizations.find(o => o.id === user.organizationId);

  // Update last login
  user.lastLoginAt = new Date().toISOString();
  dbInstance.saveData();

  // Log audit
  dbInstance.logAudit(
    user.organizationId,
    user.id,
    user.fullName,
    user.email,
    'USER_LOGIN',
    'Auth',
    user.id,
    'Login Success'
  );

  return res.json({
    token: `token_${user.id}_${Date.now()}`,
    user,
    organization
  });
});

app.post('/api/auth/register', (req, res) => {
  const { userDetails, orgDetails, initialSetup } = req.body;
  const db = dbInstance.getDb();

  if (!userDetails?.email || !userDetails?.fullName || !orgDetails?.companyName) {
    return res.status(400).json({ error: 'Missing required registration details.' });
  }

  // Check if user email exists
  const existingUser = db.users.find(u => u.email.toLowerCase() === userDetails.email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: 'An account with this email address already exists.' });
  }

  // Create new Organization
  const newOrgId = 'org-' + Date.now();
  const newOrg: Organization = {
    id: newOrgId,
    name: orgDetails.companyName,
    email: orgDetails.companyEmail || userDetails.email,
    phone: orgDetails.phone || userDetails.mobile || '+1 555-0100',
    address: 'HQ Office',
    website: orgDetails.website || 'https://' + orgDetails.companyName.toLowerCase().replace(/\s+/g, '') + '.com',
    timeZone: orgDetails.timeZone || 'America/Los_Angeles (UTC-7)',
    currency: 'USD ($)',
    dateFormat: 'YYYY-MM-DD',
    industry: orgDetails.industry || 'Technology',
    createdAt: new Date().toISOString()
  };
  db.organizations.push(newOrg);

  // Create default Branch
  const newBranch = {
    id: 'br-' + Date.now(),
    organizationId: newOrgId,
    name: orgDetails.companyName + ' HQ',
    code: 'HQ-1',
    city: 'San Francisco',
    country: orgDetails.country || 'United States',
    isHeadquarters: true
  };
  db.branches.push(newBranch);

  // Create default Department
  const deptName = initialSetup?.department || 'Operations';
  const newDept: Department = {
    id: 'dept-' + Date.now(),
    organizationId: newOrgId,
    branchId: newBranch.id,
    name: deptName,
    code: deptName.substring(0, 4).toUpperCase(),
    description: 'Primary business operational unit.'
  };
  db.departments.push(newDept);

  // Create default Team
  const teamName = initialSetup?.team || 'Core Team';
  const newTeam: Team = {
    id: 'team-' + Date.now(),
    organizationId: newOrgId,
    departmentId: newDept.id,
    name: teamName,
    memberCount: 1
  };
  db.teams.push(newTeam);

  // Create Admin User
  const newAdminUser: User = {
    id: 'usr-admin-' + Date.now(),
    organizationId: newOrgId,
    fullName: userDetails.fullName,
    email: userDetails.email,
    mobile: userDetails.mobile || '',
    role: 'Organization Admin',
    departmentId: newDept.id,
    teamId: newTeam.id,
    status: 'Active',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
    lastLoginAt: new Date().toISOString(),
    createdAt: new Date().toISOString()
  };
  db.users.push(newAdminUser);

  // Update Dept head & Team leader
  newDept.headUserId = newAdminUser.id;
  newTeam.leaderUserId = newAdminUser.id;

  // Create a default SLA rule
  db.slaRules.push({
    id: 'sla-' + Date.now(),
    organizationId: newOrgId,
    name: 'High Severity SLA',
    priority: 'High',
    resolutionTimeHours: 24,
    warningTimeHours: 18,
    escalateToUserId: newAdminUser.id,
    isActive: true
  });

  dbInstance.saveData();

  // Log Audit
  dbInstance.logAudit(
    newOrgId,
    newAdminUser.id,
    newAdminUser.fullName,
    newAdminUser.email,
    'ORGANIZATION_REGISTERED',
    'Auth',
    newOrgId,
    `Registered company: ${newOrg.name}`
  );

  return res.json({
    token: `token_${newAdminUser.id}_${Date.now()}`,
    user: newAdminUser,
    organization: newOrg
  });
});

app.get('/api/auth/me', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const userId = req.headers['x-user-id'] as string || 'usr-admin-1';

  const user = db.users.find(u => u.id === userId);
  const organization = db.organizations.find(o => o.id === (user ? user.organizationId : organizationId));

  if (!user) {
    return res.status(404).json({ error: 'User session not found.' });
  }

  return res.json({ user, organization });
});

// ==========================================
// 2. ORGANIZATION & STRUCTURE ENDPOINTS
// ==========================================

app.get('/api/org', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const org = db.organizations.find(o => o.id === organizationId);
  return res.json(org || db.organizations[0]);
});

app.put('/api/org', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const index = db.organizations.findIndex(o => o.id === organizationId);
  
  if (index !== -1) {
    db.organizations[index] = { ...db.organizations[index], ...req.body };
    dbInstance.saveData();
    return res.json(db.organizations[index]);
  }
  return res.status(404).json({ error: 'Organization not found' });
});

app.get('/api/org/branches', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const branches = db.branches.filter(b => b.organizationId === organizationId);
  return res.json(branches);
});

app.get('/api/org/departments', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const depts = db.departments.filter(d => d.organizationId === organizationId);
  return res.json(depts);
});

app.post('/api/org/departments', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const { name, code, description, headUserId } = req.body;

  const newDept = {
    id: 'dept-' + Date.now(),
    organizationId,
    name,
    code: code || name.substring(0, 4).toUpperCase(),
    description: description || '',
    headUserId
  };

  db.departments.push(newDept);
  dbInstance.saveData();
  return res.json(newDept);
});

app.get('/api/org/teams', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const teams = db.teams.filter(t => t.organizationId === organizationId);
  return res.json(teams);
});

app.post('/api/org/teams', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const { name, departmentId, leaderUserId } = req.body;

  const newTeam = {
    id: 'team-' + Date.now(),
    organizationId,
    departmentId,
    name,
    leaderUserId,
    memberCount: 1
  };

  db.teams.push(newTeam);
  dbInstance.saveData();
  return res.json(newTeam);
});

// ==========================================
// 3. USER MANAGEMENT & ROLES
// ==========================================

app.get('/api/users', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const users = db.users.filter(u => u.organizationId === organizationId);
  return res.json(users);
});

app.post('/api/users', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const { fullName, email, mobile, role, departmentId, teamId } = req.body;

  if (!fullName || !email) {
    return res.status(400).json({ error: 'Full name and email are required.' });
  }

  const existing = db.users.find(u => u.organizationId === organizationId && u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'User with this email already exists in organization.' });
  }

  const newUser: User = {
    id: 'usr-' + Date.now(),
    organizationId,
    fullName,
    email,
    mobile: mobile || '',
    role: role || 'Employee',
    departmentId: departmentId || db.departments[0]?.id || '',
    teamId: teamId || db.teams[0]?.id || '',
    status: 'Active',
    avatarUrl: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 1000000)}?auto=format&fit=crop&q=80&w=150`,
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'Admin',
    'admin@gracesofttech.com',
    'USER_CREATED',
    'Users',
    newUser.id,
    `Created user: ${newUser.fullName} (${newUser.email})`
  );

  return res.json(newUser);
});

app.put('/api/users/:id', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const userId = req.params.id;
  const index = db.users.findIndex(u => u.id === userId && u.organizationId === organizationId);

  if (index !== -1) {
    db.users[index] = { ...db.users[index], ...req.body };
    dbInstance.saveData();
    return res.json(db.users[index]);
  }
  return res.status(404).json({ error: 'User not found.' });
});

app.put('/api/users/:id/status', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const userId = req.params.id;
  const { status } = req.body;

  const user = db.users.find(u => u.id === userId && u.organizationId === organizationId);
  if (user) {
    const prev = user.status;
    user.status = status;
    dbInstance.saveData();

    dbInstance.logAudit(
      organizationId,
      'usr-admin-1',
      'Admin',
      'admin@gracesofttech.com',
      'USER_STATUS_CHANGED',
      'Users',
      user.id,
      `User ${user.fullName} status set to ${status}`,
      prev,
      status
    );

    return res.json(user);
  }
  return res.status(404).json({ error: 'User not found.' });
});

// ==========================================
// 4. TASK MANAGEMENT
// ==========================================

app.get('/api/tasks', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  let tasks = db.tasks.filter(t => t.organizationId === organizationId);

  const { status, priority, assigneeId, departmentId, search } = req.query;

  if (status) tasks = tasks.filter(t => t.status === status);
  if (priority) tasks = tasks.filter(t => t.priority === priority);
  if (assigneeId) tasks = tasks.filter(t => t.assigneeId === assigneeId);
  if (departmentId) tasks = tasks.filter(t => t.departmentId === departmentId);
  if (search) {
    const query = String(search).toLowerCase();
    tasks = tasks.filter(t => 
      t.title.toLowerCase().includes(query) || 
      t.id.toLowerCase().includes(query) ||
      t.description.toLowerCase().includes(query)
    );
  }

  return res.json(tasks);
});

app.post('/api/tasks', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const { title, description, priority, assigneeId, departmentId, teamId, workflowId, stageId, dueDate, estimatedHours, tags } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Task title is required.' });
  }

  const assignee = db.users.find(u => u.id === assigneeId);
  const taskCount = db.tasks.filter(t => t.organizationId === organizationId).length;
  const taskId = `GFX-${100 + taskCount + 1}`;

  const newTask: Task = {
    id: taskId,
    organizationId,
    title,
    description: description || '',
    departmentId: departmentId || db.departments[0]?.id || '',
    teamId: teamId || db.teams[0]?.id || '',
    workflowId,
    stageId,
    stageName: stageId ? 'Initial Stage' : undefined,
    assigneeId: assigneeId || '',
    assigneeName: assignee ? assignee.fullName : 'Unassigned',
    assigneeAvatar: assignee?.avatarUrl,
    createdById: 'usr-admin-1',
    createdByName: 'David Sterling',
    priority: priority || 'Medium',
    status: 'New',
    startDate: new Date().toISOString().split('T')[0],
    dueDate: dueDate || new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    estimatedHours: Number(estimatedHours) || 8,
    actualHours: 0,
    progressPercentage: 0,
    tags: tags || ['Workflow'],
    checklist: [],
    attachments: [],
    dependencies: [],
    slaHours: priority === 'Critical' ? 4 : priority === 'High' ? 24 : 48,
    slaStatus: 'On Track',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.tasks.unshift(newTask);

  // Trigger automation rules
  db.automationRules.forEach(rule => {
    if (rule.organizationId === organizationId && rule.isActive && rule.trigger.event === 'task_created') {
      rule.executionCount++;
      rule.lastExecutedAt = new Date().toISOString();

      // Example action execution: send notification
      db.notifications.unshift({
        id: 'notif-' + Date.now(),
        organizationId,
        userId: assigneeId || 'usr-admin-1',
        title: 'New Task Assigned',
        message: `Task ${newTask.id}: "${newTask.title}" has been created and assigned.`,
        type: 'task_assigned',
        linkId: newTask.id,
        isRead: false,
        createdAt: new Date().toISOString()
      });
    }
  });

  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'TASK_CREATED',
    'Tasks',
    newTask.id,
    newTask.title
  );

  return res.json(newTask);
});

app.put('/api/tasks/:id', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const taskId = req.params.id;
  const index = db.tasks.findIndex(t => t.id === taskId && t.organizationId === organizationId);

  if (index !== -1) {
    const prev = { ...db.tasks[index] };
    const updated = { ...db.tasks[index], ...req.body, updatedAt: new Date().toISOString() };

    // Update assignee details if assigneeId changed
    if (req.body.assigneeId && req.body.assigneeId !== prev.assigneeId) {
      const user = db.users.find(u => u.id === req.body.assigneeId);
      if (user) {
        updated.assigneeName = user.fullName;
        updated.assigneeAvatar = user.avatarUrl;
      }
    }

    db.tasks[index] = updated;

    // Automation rule triggers on status or stage change
    if (req.body.status && req.body.status !== prev.status) {
      db.automationRules.forEach(rule => {
        if (rule.organizationId === organizationId && rule.isActive && rule.trigger.event === 'status_changed') {
          rule.executionCount++;
          rule.lastExecutedAt = new Date().toISOString();
        }
      });
    }

    dbInstance.saveData();

    dbInstance.logAudit(
      organizationId,
      'usr-admin-1',
      'David Sterling',
      'gracesofttech2020@gmail.com',
      'TASK_UPDATED',
      'Tasks',
      taskId,
      updated.title,
      `Status: ${prev.status}`,
      `Status: ${updated.status}`
    );

    return res.json(updated);
  }
  return res.status(404).json({ error: 'Task not found.' });
});

app.delete('/api/tasks/:id', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const taskId = req.params.id;
  const index = db.tasks.findIndex(t => t.id === taskId && t.organizationId === organizationId);

  if (index !== -1) {
    const deleted = db.tasks.splice(index, 1)[0];
    dbInstance.saveData();

    dbInstance.logAudit(
      organizationId,
      'usr-admin-1',
      'David Sterling',
      'gracesofttech2020@gmail.com',
      'TASK_DELETED',
      'Tasks',
      taskId,
      deleted.title
    );

    return res.json({ success: true, id: taskId });
  }
  return res.status(404).json({ error: 'Task not found.' });
});

// Checklist item toggle
app.put('/api/tasks/:id/checklist', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const taskId = req.params.id;
  const { checklist } = req.body;

  const task = db.tasks.find(t => t.id === taskId && t.organizationId === organizationId);
  if (task) {
    task.checklist = checklist;
    // recalculate progress
    if (checklist.length > 0) {
      const completed = checklist.filter((item: any) => item.isCompleted).length;
      task.progressPercentage = Math.round((completed / checklist.length) * 100);
      if (task.progressPercentage === 100 && task.status !== 'Completed') {
        task.status = 'Review';
      }
    }
    dbInstance.saveData();
    return res.json(task);
  }
  return res.status(404).json({ error: 'Task not found.' });
});

// ==========================================
// 5. WORKFLOW BUILDER
// ==========================================

app.get('/api/workflows', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const workflows = db.workflows.filter(w => w.organizationId === organizationId);
  return res.json(workflows);
});

app.post('/api/workflows', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const { name, description, departmentId, stages, priority, defaultSlaHours } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Workflow name is required.' });
  }

  const newWorkflow: Workflow = {
    id: 'wf-' + Date.now(),
    organizationId,
    name,
    description: description || '',
    departmentId: departmentId || db.departments[0]?.id || '',
    ownerId: 'usr-admin-1',
    isActive: true,
    priority: priority || 'Medium',
    defaultSlaHours: Number(defaultSlaHours) || 24,
    stages: stages || [
      { id: 'stg-1', name: 'Backlog', order: 1, color: '#64748B' },
      { id: 'stg-2', name: 'In Progress', order: 2, color: '#3B82F6' },
      { id: 'stg-3', name: 'Completed', order: 3, color: '#10B981' }
    ],
    createdAt: new Date().toISOString()
  };

  db.workflows.unshift(newWorkflow);
  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'WORKFLOW_CREATED',
    'Workflows',
    newWorkflow.id,
    newWorkflow.name
  );

  return res.json(newWorkflow);
});

// ==========================================
// 6. AUTOMATION ENGINE
// ==========================================

app.get('/api/automation', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const rules = db.automationRules.filter(r => r.organizationId === organizationId);
  return res.json(rules);
});

app.post('/api/automation', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const { name, description, trigger, conditions, actions } = req.body;

  const newRule: AutomationRule = {
    id: 'rule-' + Date.now(),
    organizationId,
    name,
    description: description || '',
    isActive: true,
    trigger,
    conditions: conditions || [],
    actions: actions || [],
    executionCount: 0
  };

  db.automationRules.unshift(newRule);
  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'AUTOMATION_RULE_CREATED',
    'Automation',
    newRule.id,
    newRule.name
  );

  return res.json(newRule);
});

app.post('/api/automation/:id/trigger', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const ruleId = req.params.id;
  const rule = db.automationRules.find(r => r.id === ruleId && r.organizationId === organizationId);

  if (rule) {
    rule.executionCount++;
    rule.lastExecutedAt = new Date().toISOString();
    dbInstance.saveData();

    return res.json({ success: true, message: `Rule "${rule.name}" triggered manually.`, rule });
  }
  return res.status(404).json({ error: 'Automation rule not found.' });
});

// ==========================================
// 7. APPROVAL MANAGEMENT
// ==========================================

app.get('/api/approvals', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const approvals = db.approvalRequests.filter(a => a.organizationId === organizationId);
  return res.json(approvals);
});

app.post('/api/approvals/:id/action', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const approvalId = req.params.id;
  const { action, comments } = req.body; // action: 'Approved' | 'Rejected' | 'Changes Requested'

  const approval = db.approvalRequests.find(a => a.id === approvalId && a.organizationId === organizationId);
  if (approval) {
    approval.status = action;
    approval.comments = comments;
    approval.completedAt = new Date().toISOString();

    // Update corresponding task status if approved
    const task = db.tasks.find(t => t.id === approval.taskId);
    if (task) {
      if (action === 'Approved') {
        task.status = 'In Progress';
      } else if (action === 'Rejected') {
        task.status = 'Blocked';
      }
    }

    dbInstance.saveData();

    dbInstance.logAudit(
      organizationId,
      'usr-admin-1',
      'David Sterling',
      'gracesofttech2020@gmail.com',
      `APPROVAL_${action.toUpperCase()}`,
      'Approvals',
      approval.id,
      approval.taskTitle,
      'Pending',
      action
    );

    return res.json(approval);
  }
  return res.status(404).json({ error: 'Approval request not found.' });
});

// ==========================================
// 8. SLA & REPORTS
// ==========================================

app.get('/api/sla', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const slas = db.slaRules.filter(s => s.organizationId === organizationId);
  return res.json(slas);
});

app.get('/api/reports/summary', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const tasks = db.tasks.filter(t => t.organizationId === organizationId);

  const totalTasks = tasks.length;
  const myTasks = tasks.filter(t => t.assigneeId === 'usr-admin-1').length;
  const inProgress = tasks.filter(t => t.status === 'In Progress').length;
  const pendingApproval = tasks.filter(t => t.status === 'Review' || t.status === 'Waiting').length;
  const completed = tasks.filter(t => t.status === 'Completed').length;
  const overdue = tasks.filter(t => t.slaStatus === 'Breached' || (new Date(t.dueDate) < new Date() && t.status !== 'Completed')).length;
  const blocked = tasks.filter(t => t.status === 'Blocked').length;

  const tasksByStatus = [
    { status: 'New', count: tasks.filter(t => t.status === 'New').length, color: '#64748B' },
    { status: 'In Progress', count: inProgress, color: '#3B82F6' },
    { status: 'Review/Waiting', count: pendingApproval, color: '#F59E0B' },
    { status: 'Blocked', count: blocked, color: '#EF4444' },
    { status: 'Completed', count: completed, color: '#10B981' },
  ];

  const tasksByPriority = [
    { priority: 'Critical', count: tasks.filter(t => t.priority === 'Critical').length, color: '#EF4444' },
    { priority: 'High', count: tasks.filter(t => t.priority === 'High').length, color: '#F97316' },
    { priority: 'Medium', count: tasks.filter(t => t.priority === 'Medium').length, color: '#EAB308' },
    { priority: 'Low', count: tasks.filter(t => t.priority === 'Low').length, color: '#10B981' },
  ];

  const teamWorkload = db.teams
    .filter(tm => tm.organizationId === organizationId)
    .map(tm => ({
      teamName: tm.name,
      taskCount: tasks.filter(t => t.teamId === tm.id).length
    }));

  return res.json({
    totalTasks,
    myTasks,
    inProgress,
    pendingApproval,
    completed,
    overdue,
    blocked,
    slaBreachedCount: overdue,
    tasksByStatus,
    tasksByPriority,
    teamWorkload,
    completionTrend: [
      { date: 'Aug 07', completed: 2, created: 3 },
      { date: 'Aug 08', completed: 4, created: 5 },
      { date: 'Aug 09', completed: 3, created: 2 },
      { date: 'Aug 10', completed: 6, created: 4 },
      { date: 'Aug 11', completed: 5, created: 6 },
      { date: 'Aug 12', completed: 8, created: 7 },
    ]
  });
});

// ==========================================
// 9. AUDIT & NOTIFICATIONS & GLOBAL SEARCH
// ==========================================

app.get('/api/audit', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const logs = db.auditLogs.filter(a => a.organizationId === organizationId);
  return res.json(logs);
});

app.get('/api/notifications', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const notifs = db.notifications.filter(n => n.organizationId === organizationId);
  return res.json(notifs);
});

app.post('/api/notifications/read-all', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  db.notifications.forEach(n => {
    if (n.organizationId === organizationId) {
      n.isRead = true;
    }
  });
  dbInstance.saveData();
  return res.json({ success: true });
});

app.get('/api/search', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const query = String(req.query.q || '').toLowerCase();

  if (!query) {
    return res.json({ tasks: [], users: [], workflows: [], teams: [] });
  }

  const tasks = db.tasks.filter(t => 
    t.organizationId === organizationId && 
    (t.title.toLowerCase().includes(query) || t.id.toLowerCase().includes(query) || t.description.toLowerCase().includes(query))
  );

  const users = db.users.filter(u => 
    u.organizationId === organizationId && 
    (u.fullName.toLowerCase().includes(query) || u.email.toLowerCase().includes(query) || u.role.toLowerCase().includes(query))
  );

  const workflows = db.workflows.filter(w => 
    w.organizationId === organizationId && 
    (w.name.toLowerCase().includes(query) || w.description.toLowerCase().includes(query))
  );

  const teams = db.teams.filter(t => 
    t.organizationId === organizationId && 
    t.name.toLowerCase().includes(query)
  );

  return res.json({ tasks, users, workflows, teams });
});

// ==========================================
// MANUFACTURING & QUALITY CONTROL ENDPOINTS
// ==========================================

// Dashboard Metrics
app.get('/api/mfg/dashboard-metrics', (req, res) => {
  const { organizationId, db } = getTenantContext(req);

  const pos = db.productionOrders?.filter(p => p.organizationId === organizationId) || [];
  const wos = db.workOrders?.filter(w => w.organizationId === organizationId) || [];
  const qcis = db.qcInspections?.filter(q => q.organizationId === organizationId) || [];
  const ncrs = db.ncrs?.filter(n => n.organizationId === organizationId) || [];
  const capas = db.capas?.filter(c => c.organizationId === organizationId) || [];
  const reworks = db.reworks?.filter(r => r.organizationId === organizationId) || [];
  const machines = db.machines?.filter(m => m.organizationId === organizationId) || [];

  const qcPassed = qcis.filter(q => q.result === 'Pass').length;
  const qcFailed = qcis.filter(q => q.result === 'Fail').length;

  const metrics = {
    productionOrders: pos.length,
    todaysProduction: wos.filter(w => w.status === 'Completed' || w.status === 'In Progress').reduce((acc, curr) => acc + (curr.completedQuantity || 0), 0),
    wipCount: wos.filter(w => w.status === 'In Progress' || w.status === 'QC Pending' || w.status === 'Assigned').length,
    pendingQC: wos.filter(w => w.qcStatus === 'Pending' || w.status === 'QC Pending').length + qcis.filter(q => q.result === 'Hold').length,
    qcPassed,
    qcFailed,
    reworkPending: reworks.filter(r => r.result === 'Pending').length,
    ncrOpen: ncrs.filter(n => n.status !== 'Closed').length,
    capaOpen: capas.filter(c => c.status !== 'Closed').length,
    productionDelayed: pos.filter(p => p.status !== 'Completed' && new Date(p.expectedCompletionDate) < new Date()).length,
    plannedVsActual: [
      { period: 'Mon', planned: 200, actual: 190 },
      { period: 'Tue', planned: 220, actual: 215 },
      { period: 'Wed', planned: 250, actual: 240 },
      { period: 'Thu', planned: 240, actual: 235 },
      { period: 'Fri', planned: 260, actual: 250 },
      { period: 'Sat', planned: 180, actual: 175 },
    ],
    qualityBreakdown: [
      { category: 'QC Passed', count: qcPassed || 12, color: '#10b981' },
      { category: 'QC Failed', count: qcFailed || 2, color: '#ef4444' },
      { category: 'Rework In-Progress', count: reworks.filter(r => r.result === 'Pending').length || 1, color: '#f59e0b' },
      { category: 'Scrapped/Rejected', count: ncrs.filter(n => n.status === 'Rejected').length || 1, color: '#6b7280' },
    ],
    machineStatusBreakdown: [
      { status: 'Running', count: machines.filter(m => m.status === 'Running').length || 2, color: '#10b981' },
      { status: 'Idle', count: machines.filter(m => m.status === 'Idle').length || 1, color: '#3b82f6' },
      { status: 'Breakdown', count: machines.filter(m => m.status === 'Breakdown').length || 1, color: '#ef4444' },
      { status: 'Maintenance', count: machines.filter(m => m.status === 'Maintenance').length || 0, color: '#f59e0b' },
    ]
  };

  return res.json(metrics);
});

// Products & Master Catalog
app.get('/api/mfg/products', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  return res.json(db.products?.filter(p => p.organizationId === organizationId) || []);
});

app.post('/api/mfg/products', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  
  const productCode = (req.body.productCode || '').trim();
  const name = (req.body.name || '').trim();
  const productType = req.body.productType || 'Finished Goods';
  const unit = req.body.unit || req.body.uom || 'Units';

  if (!productCode || !name) {
    return res.status(400).json({ error: 'Product Code and Product Name are required.' });
  }

  // Validate Product Code Uniqueness within Organization
  const existingCode = db.products?.find(
    p => p.organizationId === organizationId && p.productCode.toLowerCase() === productCode.toLowerCase()
  );
  if (existingCode) {
    return res.status(400).json({ error: `Product Code "${productCode}" already exists in your organization.` });
  }

  const status = req.body.status || 'Active';
  const newProduct: any = {
    id: 'prd-' + Date.now(),
    organizationId,
    productCode,
    name,
    productName: name,
    description: req.body.description || '',
    productType,
    category: req.body.category || 'General',
    subCategory: req.body.subCategory || '',
    brand: req.body.brand || '',
    unit,
    uom: unit,
    alternateUom: req.body.alternateUom || '',
    conversionFactor: Number(req.body.conversionFactor || 1),

    // Identification
    sku: req.body.sku || '',
    barcode: req.body.barcode || '',
    hsnCode: req.body.hsnCode || '',
    batchTracking: req.body.batchTracking === true || req.body.batchTracking === 'Yes',
    serialTracking: req.body.serialTracking === true || req.body.serialTracking === 'Yes',
    expiryTracking: req.body.expiryTracking === true || req.body.expiryTracking === 'Yes',

    // Manufacturing Details
    manufacturingType: req.body.manufacturingType || 'Make',
    productionUom: req.body.productionUom || unit,
    standardProductionTime: Number(req.body.standardProductionTime || 0),
    standardBatchQuantity: Number(req.body.standardBatchQuantity || 100),
    leadTime: Number(req.body.leadTime || 1),
    defaultWorkCenterId: req.body.defaultWorkCenterId || '',
    defaultWorkCenterName: req.body.defaultWorkCenterName || '',
    defaultOperationId: req.body.defaultOperationId || '',
    defaultOperationName: req.body.defaultOperationName || '',
    qcRequired: req.body.qcRequired === true || req.body.qcRequired === 'Yes',
    defaultQcPlanId: req.body.defaultQcPlanId || '',
    defaultQcPlanNo: req.body.defaultQcPlanNo || '',
    inspectionType: req.body.inspectionType || 'In-Process',

    // Inventory Details
    openingStock: Number(req.body.openingStock || 0),
    minStock: Number(req.body.minStock || 0),
    maxStock: Number(req.body.maxStock || 1000),
    reorderLevel: Number(req.body.reorderLevel || 10),
    safetyStock: Number(req.body.safetyStock || 5),
    warehouse: req.body.warehouse || 'Main Warehouse',
    storageLocation: req.body.storageLocation || '',

    // Costing
    standardCost: Number(req.body.standardCost || 0),
    purchaseCost: Number(req.body.purchaseCost || 0),
    productionCost: Number(req.body.productionCost || 0),
    sellingPrice: Number(req.body.sellingPrice || 0),
    currency: req.body.currency || 'USD ($)',

    bomItems: req.body.bomItems || [],
    status,
    isActive: status === 'Active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (!db.products) db.products = [];
  db.products.unshift(newProduct);
  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'CREATE_PRODUCT',
    'Manufacturing',
    newProduct.id,
    `${newProduct.productCode} - ${newProduct.name}`
  );

  return res.status(201).json(newProduct);
});

app.put('/api/mfg/products/:id', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const product = db.products?.find(p => p.id === req.params.id && p.organizationId === organizationId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const newCode = (req.body.productCode || product.productCode).trim();
  if (newCode.toLowerCase() !== product.productCode.toLowerCase()) {
    const existingCode = db.products?.find(
      p => p.organizationId === organizationId && p.id !== product.id && p.productCode.toLowerCase() === newCode.toLowerCase()
    );
    if (existingCode) {
      return res.status(400).json({ error: `Product Code "${newCode}" is already used by another product.` });
    }
  }

  const prevName = product.name;
  product.productCode = newCode;
  product.name = req.body.name || product.name;
  product.productName = product.name;
  product.description = req.body.description !== undefined ? req.body.description : product.description;
  product.productType = req.body.productType || product.productType;
  product.category = req.body.category || product.category;
  product.subCategory = req.body.subCategory !== undefined ? req.body.subCategory : product.subCategory;
  product.brand = req.body.brand !== undefined ? req.body.brand : product.brand;
  product.unit = req.body.unit || req.body.uom || product.unit;
  product.uom = product.unit;
  product.alternateUom = req.body.alternateUom !== undefined ? req.body.alternateUom : product.alternateUom;
  if (req.body.conversionFactor !== undefined) product.conversionFactor = Number(req.body.conversionFactor);

  // Identification
  if (req.body.sku !== undefined) product.sku = req.body.sku;
  if (req.body.barcode !== undefined) product.barcode = req.body.barcode;
  if (req.body.hsnCode !== undefined) product.hsnCode = req.body.hsnCode;
  if (req.body.batchTracking !== undefined) product.batchTracking = req.body.batchTracking === true || req.body.batchTracking === 'Yes';
  if (req.body.serialTracking !== undefined) product.serialTracking = req.body.serialTracking === true || req.body.serialTracking === 'Yes';
  if (req.body.expiryTracking !== undefined) product.expiryTracking = req.body.expiryTracking === true || req.body.expiryTracking === 'Yes';

  // Manufacturing Details
  if (req.body.manufacturingType) product.manufacturingType = req.body.manufacturingType;
  if (req.body.productionUom !== undefined) product.productionUom = req.body.productionUom;
  if (req.body.standardProductionTime !== undefined) product.standardProductionTime = Number(req.body.standardProductionTime);
  if (req.body.standardBatchQuantity !== undefined) product.standardBatchQuantity = Number(req.body.standardBatchQuantity);
  if (req.body.leadTime !== undefined) product.leadTime = Number(req.body.leadTime);
  if (req.body.defaultWorkCenterId !== undefined) product.defaultWorkCenterId = req.body.defaultWorkCenterId;
  if (req.body.defaultWorkCenterName !== undefined) product.defaultWorkCenterName = req.body.defaultWorkCenterName;
  if (req.body.defaultOperationId !== undefined) product.defaultOperationId = req.body.defaultOperationId;
  if (req.body.defaultOperationName !== undefined) product.defaultOperationName = req.body.defaultOperationName;
  if (req.body.qcRequired !== undefined) product.qcRequired = req.body.qcRequired === true || req.body.qcRequired === 'Yes';
  if (req.body.defaultQcPlanId !== undefined) product.defaultQcPlanId = req.body.defaultQcPlanId;
  if (req.body.defaultQcPlanNo !== undefined) product.defaultQcPlanNo = req.body.defaultQcPlanNo;
  if (req.body.inspectionType !== undefined) product.inspectionType = req.body.inspectionType;

  // Inventory Details
  if (req.body.openingStock !== undefined) product.openingStock = Number(req.body.openingStock);
  if (req.body.minStock !== undefined) product.minStock = Number(req.body.minStock);
  if (req.body.maxStock !== undefined) product.maxStock = Number(req.body.maxStock);
  if (req.body.reorderLevel !== undefined) product.reorderLevel = Number(req.body.reorderLevel);
  if (req.body.safetyStock !== undefined) product.safetyStock = Number(req.body.safetyStock);
  if (req.body.warehouse !== undefined) product.warehouse = req.body.warehouse;
  if (req.body.storageLocation !== undefined) product.storageLocation = req.body.storageLocation;

  // Costing
  if (req.body.standardCost !== undefined) product.standardCost = Number(req.body.standardCost);
  if (req.body.purchaseCost !== undefined) product.purchaseCost = Number(req.body.purchaseCost);
  if (req.body.productionCost !== undefined) product.productionCost = Number(req.body.productionCost);
  if (req.body.sellingPrice !== undefined) product.sellingPrice = Number(req.body.sellingPrice);
  if (req.body.currency !== undefined) product.currency = req.body.currency;

  if (req.body.bomItems) product.bomItems = req.body.bomItems;
  if (req.body.status) {
    product.status = req.body.status;
    product.isActive = req.body.status === 'Active';
  }

  product.updatedAt = new Date().toISOString();
  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'UPDATE_PRODUCT',
    'Manufacturing',
    product.id,
    `${product.productCode} - ${product.name}`
  );

  return res.json(product);
});

app.put('/api/mfg/products/:id/status', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const product = db.products?.find(p => p.id === req.params.id && p.organizationId === organizationId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const newStatus = req.body.status || (product.status === 'Active' ? 'Inactive' : 'Active');
  product.status = newStatus;
  product.isActive = newStatus === 'Active';
  product.updatedAt = new Date().toISOString();

  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'PRODUCT_STATUS_TOGGLE',
    'Manufacturing',
    product.id,
    `${product.name} set to ${product.status}`
  );

  return res.json(product);
});

app.delete('/api/mfg/products/:id', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const index = db.products?.findIndex(p => p.id === req.params.id && p.organizationId === organizationId);
  if (index === undefined || index === -1) return res.status(404).json({ error: 'Product not found' });

  const deleted = db.products.splice(index, 1)[0];
  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'DELETE_PRODUCT',
    'Manufacturing',
    deleted.id,
    `${deleted.productCode} - ${deleted.name}`
  );

  return res.json({ success: true, id: deleted.id });
});

app.post('/api/mfg/products/import', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const items = req.body.items || [];
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'No product items provided for import.' });
  }

  let importedCount = 0;
  let skippedCount = 0;

  if (!db.products) db.products = [];

  for (const item of items) {
    const code = (item.productCode || item.code || '').trim();
    const name = (item.name || item.productName || '').trim();

    if (!code || !name) {
      skippedCount++;
      continue;
    }

    const exists = db.products.some(
      p => p.organizationId === organizationId && p.productCode.toLowerCase() === code.toLowerCase()
    );
    if (exists) {
      skippedCount++;
      continue;
    }

    const newPrd: any = {
      id: 'prd-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      organizationId,
      productCode: code,
      name,
      productName: name,
      description: item.description || '',
      productType: item.productType || 'Finished Goods',
      category: item.category || 'General',
      subCategory: item.subCategory || '',
      brand: item.brand || '',
      unit: item.unit || item.uom || 'Units',
      uom: item.unit || item.uom || 'Units',
      alternateUom: item.alternateUom || '',
      conversionFactor: Number(item.conversionFactor || 1),
      sku: item.sku || '',
      barcode: item.barcode || '',
      hsnCode: item.hsnCode || '',
      batchTracking: item.batchTracking === true || item.batchTracking === 'Yes',
      serialTracking: item.serialTracking === true || item.serialTracking === 'Yes',
      expiryTracking: item.expiryTracking === true || item.expiryTracking === 'Yes',
      manufacturingType: item.manufacturingType || 'Make',
      productionUom: item.productionUom || 'Units',
      standardProductionTime: Number(item.standardProductionTime || 30),
      standardBatchQuantity: Number(item.standardBatchQuantity || 100),
      leadTime: Number(item.leadTime || 3),
      defaultWorkCenterId: item.defaultWorkCenterId || '',
      defaultWorkCenterName: item.defaultWorkCenterName || '',
      defaultOperationId: item.defaultOperationId || '',
      defaultOperationName: item.defaultOperationName || '',
      qcRequired: item.qcRequired === true || item.qcRequired === 'Yes',
      defaultQcPlanId: item.defaultQcPlanId || '',
      defaultQcPlanNo: item.defaultQcPlanNo || '',
      inspectionType: item.inspectionType || 'In-Process',
      openingStock: Number(item.openingStock || 0),
      minStock: Number(item.minStock || 0),
      maxStock: Number(item.maxStock || 1000),
      reorderLevel: Number(item.reorderLevel || 10),
      safetyStock: Number(item.safetyStock || 5),
      warehouse: item.warehouse || 'Main Warehouse',
      storageLocation: item.storageLocation || '',
      standardCost: Number(item.standardCost || 0),
      purchaseCost: Number(item.purchaseCost || 0),
      productionCost: Number(item.productionCost || 0),
      sellingPrice: Number(item.sellingPrice || 0),
      currency: item.currency || 'USD ($)',
      bomItems: [],
      status: item.status || 'Active',
      isActive: (item.status || 'Active') === 'Active',
      createdAt: new Date().toISOString(),
    };

    db.products.unshift(newPrd);
    importedCount++;
  }

  dbInstance.saveData();
  return res.json({ importedCount, skippedCount, total: items.length });
});

// ==========================================
// MATERIAL MASTER ENDPOINTS
// ==========================================
app.get('/api/mfg/materials', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  if (!db.materials || db.materials.length === 0) {
    db.materials = [
      {
        id: 'mat-101',
        organizationId,
        materialCode: 'RM-STEEL-SHEET',
        materialName: 'Cold Rolled Steel Sheet 2mm',
        materialType: 'Raw Material',
        category: 'Metals',
        unit: 'Kg',
        hsnCode: '72091600',
        purchaseRate: 85.00,
        supplier: 'Apex Steel Industries',
        reorderLevel: 500,
        status: 'Active',
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'mat-102',
        organizationId,
        materialCode: 'RM-ALU-INGOT',
        materialName: 'Aluminum 6061 Ingot',
        materialType: 'Raw Material',
        category: 'Metals',
        unit: 'Kg',
        hsnCode: '76011010',
        purchaseRate: 145.00,
        supplier: 'Kaiser Aluminum',
        reorderLevel: 250,
        status: 'Active',
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'mat-103',
        organizationId,
        materialCode: 'PK-BOX-500',
        materialName: 'Heavy Duty Corrugated Box',
        materialType: 'Packing Material',
        category: 'Packaging',
        unit: 'Nos',
        hsnCode: '48191010',
        purchaseRate: 12.50,
        supplier: 'PackRight Solutions',
        reorderLevel: 1000,
        status: 'Active',
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'mat-104',
        organizationId,
        materialCode: 'CS-LUB-OIL',
        materialName: 'Synthetic CNC Lubricant Oil ISO VG 68',
        materialType: 'Consumable',
        category: 'Consumables',
        unit: 'Liters',
        hsnCode: '27101980',
        purchaseRate: 350.00,
        supplier: 'Shell Industrial Lubricants',
        reorderLevel: 100,
        status: 'Active',
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ];
    dbInstance.saveData();
  }
  return res.json(db.materials.filter(m => m.organizationId === organizationId));
});

app.post('/api/mfg/materials', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const { materialCode, materialName, materialType, category, unit, hsnCode, purchaseRate, supplier, reorderLevel, status } = req.body;

  if (!materialCode || !materialCode.trim()) {
    return res.status(400).json({ error: 'Material Code is required' });
  }
  if (!materialName || !materialName.trim()) {
    return res.status(400).json({ error: 'Material Name is required' });
  }
  if (!unit || !unit.trim()) {
    return res.status(400).json({ error: 'Unit is required' });
  }

  if (!db.materials) db.materials = [];

  const codeTrimmed = materialCode.trim();
  const exists = db.materials.some(
    m => m.organizationId === organizationId && m.materialCode.toLowerCase() === codeTrimmed.toLowerCase()
  );

  if (exists) {
    return res.status(400).json({ error: `Material Code "${codeTrimmed}" already exists` });
  }

  const newMat: any = {
    id: 'mat-' + Date.now(),
    organizationId,
    materialCode: codeTrimmed,
    materialName: materialName.trim(),
    materialType: materialType || 'Raw Material',
    category: category || 'General',
    unit: unit.trim(),
    hsnCode: hsnCode || '',
    purchaseRate: Number(purchaseRate || 0),
    supplier: supplier || '',
    reorderLevel: Number(reorderLevel || 0),
    status: status || 'Active',
    isActive: (status || 'Active') === 'Active',
    createdAt: new Date().toISOString()
  };

  db.materials.unshift(newMat);
  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'CREATE_MATERIAL',
    'Manufacturing',
    newMat.id,
    `${newMat.materialCode} - ${newMat.materialName}`
  );

  return res.status(201).json(newMat);
});

app.put('/api/mfg/materials/:id', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const material = db.materials?.find(m => m.id === req.params.id && m.organizationId === organizationId);
  if (!material) return res.status(404).json({ error: 'Material not found' });

  const { materialCode, materialName, materialType, category, unit, hsnCode, purchaseRate, supplier, reorderLevel, status } = req.body;

  if (materialCode !== undefined) {
    if (!materialCode.trim()) {
      return res.status(400).json({ error: 'Material Code is required' });
    }
    const codeTrimmed = materialCode.trim();
    const exists = db.materials.some(
      m => m.id !== material.id && m.organizationId === organizationId && m.materialCode.toLowerCase() === codeTrimmed.toLowerCase()
    );
    if (exists) {
      return res.status(400).json({ error: `Material Code "${codeTrimmed}" already exists` });
    }
    material.materialCode = codeTrimmed;
  }

  if (materialName !== undefined) {
    if (!materialName.trim()) {
      return res.status(400).json({ error: 'Material Name is required' });
    }
    material.materialName = materialName.trim();
  }

  if (unit !== undefined) {
    if (!unit.trim()) {
      return res.status(400).json({ error: 'Unit is required' });
    }
    material.unit = unit.trim();
  }

  if (materialType !== undefined) material.materialType = materialType;
  if (category !== undefined) material.category = category;
  if (hsnCode !== undefined) material.hsnCode = hsnCode;
  if (purchaseRate !== undefined) material.purchaseRate = Number(purchaseRate);
  if (supplier !== undefined) material.supplier = supplier;
  if (reorderLevel !== undefined) material.reorderLevel = Number(reorderLevel);
  if (status !== undefined) {
    material.status = status;
    material.isActive = status === 'Active';
  }

  material.updatedAt = new Date().toISOString();
  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'UPDATE_MATERIAL',
    'Manufacturing',
    material.id,
    `${material.materialCode} - ${material.materialName}`
  );

  return res.json(material);
});

app.put('/api/mfg/materials/:id/status', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const material = db.materials?.find(m => m.id === req.params.id && m.organizationId === organizationId);
  if (!material) return res.status(404).json({ error: 'Material not found' });

  const newStatus = req.body.status || (material.status === 'Active' ? 'Inactive' : 'Active');
  material.status = newStatus;
  material.isActive = newStatus === 'Active';
  material.updatedAt = new Date().toISOString();

  dbInstance.saveData();
  return res.json(material);
});

app.delete('/api/mfg/materials/:id', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const index = db.materials?.findIndex(m => m.id === req.params.id && m.organizationId === organizationId);
  if (index === undefined || index === -1) return res.status(404).json({ error: 'Material not found' });

  const deleted = db.materials.splice(index, 1)[0];
  dbInstance.saveData();
  return res.json({ success: true, id: deleted.id });
});

// ==========================================
// PRODUCTION PLAN ENDPOINTS
// ==========================================
app.get('/api/mfg/production-plans', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  if (!db.productionPlans || db.productionPlans.length === 0) {
    db.productionPlans = [
      {
        id: 'plan-2026-001',
        organizationId,
        planNo: 'PLAN-2026-001',
        planDate: new Date().toISOString().split('T')[0],
        productId: 'prd-101',
        productCode: 'PRD-ALU-CASING',
        productName: 'Precision Aluminum Casing v3',
        plannedQuantity: 500,
        unit: 'Units',
        requiredDate: new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
        priority: 'High',
        remarks: 'Monthly aerospace batch target',
        status: 'Planned',
        materialsRequired: [
          {
            id: 'mat-req-1',
            materialId: 'mat-102',
            materialCode: 'RM-ALU-INGOT',
            materialName: 'Aluminum 6061 Ingot',
            requiredQuantity: 600,
            unit: 'Kg'
          },
          {
            id: 'mat-req-2',
            materialId: 'mat-103',
            materialCode: 'PK-BOX-500',
            materialName: 'Heavy Duty Corrugated Box',
            requiredQuantity: 50,
            unit: 'Nos'
          }
        ],
        createdAt: new Date().toISOString()
      },
      {
        id: 'plan-2026-002',
        organizationId,
        planNo: 'PLAN-2026-002',
        planDate: new Date().toISOString().split('T')[0],
        productId: 'prd-102',
        productCode: 'PRD-PCB-ALPHA',
        productName: 'Alpha Core Microcontroller Board',
        plannedQuantity: 250,
        unit: 'Units',
        requiredDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
        priority: 'Normal',
        remarks: 'Automotive assembly order',
        status: 'In Progress',
        materialsRequired: [],
        createdAt: new Date().toISOString()
      }
    ];
    dbInstance.saveData();
  }
  return res.json(db.productionPlans.filter(p => p.organizationId === organizationId));
});

app.post('/api/mfg/production-plans', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const { productId, plannedQuantity, requiredDate, priority, remarks, planDate, materialsRequired } = req.body;

  if (!productId) {
    return res.status(400).json({ error: 'Product is required' });
  }

  const product = db.products?.find(p => p.id === productId);
  if (!product) {
    return res.status(400).json({ error: 'Selected product does not exist in Product Master' });
  }

  const qtyNum = Number(plannedQuantity);
  if (isNaN(qtyNum) || qtyNum <= 0) {
    return res.status(400).json({ error: 'Quantity must be greater than zero' });
  }

  if (!requiredDate) {
    return res.status(400).json({ error: 'Required Date is required' });
  }

  if (!db.productionPlans) db.productionPlans = [];

  const count = db.productionPlans.length + 1;
  const planNo = 'PLAN-2026-' + String(count).padStart(3, '0');

  const newPlan: any = {
    id: 'plan-' + Date.now(),
    organizationId,
    planNo,
    planDate: planDate || new Date().toISOString().split('T')[0],
    productId: product.id,
    productCode: product.productCode,
    productName: product.name || product.productName,
    plannedQuantity: qtyNum,
    unit: product.unit || product.uom || 'Units',
    requiredDate,
    priority: priority || 'Normal',
    remarks: remarks || '',
    status: 'Draft',
    materialsRequired: Array.isArray(materialsRequired) ? materialsRequired : [],
    createdAt: new Date().toISOString()
  };

  db.productionPlans.unshift(newPlan);
  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'CREATE_PRODUCTION_PLAN',
    'Manufacturing',
    newPlan.id,
    `${newPlan.planNo} - ${newPlan.productName}`
  );

  return res.status(201).json(newPlan);
});

app.put('/api/mfg/production-plans/:id', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const plan = db.productionPlans?.find(p => p.id === req.params.id && p.organizationId === organizationId);
  if (!plan) return res.status(404).json({ error: 'Production Plan not found' });

  const { productId, plannedQuantity, requiredDate, priority, remarks, status, materialsRequired } = req.body;

  if (productId !== undefined) {
    const product = db.products?.find(p => p.id === productId);
    if (!product) {
      return res.status(400).json({ error: 'Selected product does not exist in Product Master' });
    }
    plan.productId = product.id;
    plan.productCode = product.productCode;
    plan.productName = product.name || product.productName;
    plan.unit = product.unit || product.uom || 'Units';
  }

  if (plannedQuantity !== undefined) {
    const qtyNum = Number(plannedQuantity);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      return res.status(400).json({ error: 'Quantity must be greater than zero' });
    }
    plan.plannedQuantity = qtyNum;
  }

  if (requiredDate !== undefined) {
    if (!requiredDate) {
      return res.status(400).json({ error: 'Required Date is required' });
    }
    plan.requiredDate = requiredDate;
  }

  if (priority !== undefined) plan.priority = priority;
  if (remarks !== undefined) plan.remarks = remarks;
  if (status !== undefined) plan.status = status;
  if (materialsRequired !== undefined) plan.materialsRequired = materialsRequired;

  plan.updatedAt = new Date().toISOString();
  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'UPDATE_PRODUCTION_PLAN',
    'Manufacturing',
    plan.id,
    `${plan.planNo} - ${plan.productName}`
  );

  return res.json(plan);
});

app.put('/api/mfg/production-plans/:id/status', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const plan = db.productionPlans?.find(p => p.id === req.params.id && p.organizationId === organizationId);
  if (!plan) return res.status(404).json({ error: 'Production Plan not found' });

  const prevStatus = plan.status;
  plan.status = req.body.status;
  plan.updatedAt = new Date().toISOString();

  // If status moved to 'In Progress', check if Production Order exists or create one
  if (req.body.status === 'In Progress') {
    if (!db.productionOrders) db.productionOrders = [];
    const existingPo = db.productionOrders.find(po => po.productCode === plan.productCode && po.status !== 'Completed');
    if (!existingPo) {
      const poNo = 'PO-2026-' + String(db.productionOrders.length + 1).padStart(3, '0');
      const newPO: any = {
        id: poNo,
        organizationId,
        date: new Date().toISOString(),
        productId: plan.productId,
        productCode: plan.productCode,
        productName: plan.productName,
        bomId: 'bom-default',
        plannedQuantity: plan.plannedQuantity,
        targetQuantity: plan.plannedQuantity,
        completedQuantity: 0,
        rejectedQuantity: 0,
        startDate: new Date().toISOString(),
        expectedCompletionDate: plan.requiredDate,
        departmentId: 'dept-mfg-1',
        workCenterId: 'wc-1',
        priority: plan.priority,
        status: 'In Production',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.productionOrders.unshift(newPO);
    }
  }

  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'PRODUCTION_PLAN_STATUS_CHANGE',
    'Manufacturing',
    plan.id,
    `${plan.planNo} status changed from ${prevStatus} to ${plan.status}`
  );

  return res.json(plan);
});

app.delete('/api/mfg/production-plans/:id', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const index = db.productionPlans?.findIndex(p => p.id === req.params.id && p.organizationId === organizationId);
  if (index === undefined || index === -1) return res.status(404).json({ error: 'Production Plan not found' });

  const deleted = db.productionPlans.splice(index, 1)[0];
  dbInstance.saveData();
  return res.json({ success: true, id: deleted.id });
});

// Operation Master Endpoints
app.get('/api/mfg/operations', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  if (!db.operations) {
    db.operations = [
      { id: 'op-cnc-mill', organizationId, code: 'OP-CNC-01', name: 'CNC Milling & Precision Machining', description: '5-Axis milling', standardTimeMinutes: 45, defaultWorkCenterId: 'wc-1', defaultWorkCenterName: 'Machining Center A', isActive: true, createdAt: new Date().toISOString() },
      { id: 'op-smt-place', organizationId, code: 'OP-SMT-02', name: 'SMT Pick & Place Assembly', description: 'Surface mount placement', standardTimeMinutes: 20, defaultWorkCenterId: 'wc-2', defaultWorkCenterName: 'SMT Line 1', isActive: true, createdAt: new Date().toISOString() },
      { id: 'op-coat-booth', organizationId, code: 'OP-COAT-03', name: 'Powder Coating & Anodizing', description: 'Surface finishing', standardTimeMinutes: 30, defaultWorkCenterId: 'wc-4', defaultWorkCenterName: 'Finishing Station', isActive: true, createdAt: new Date().toISOString() }
    ];
  }
  return res.json(db.operations.filter(o => o.organizationId === organizationId));
});

app.post('/api/mfg/operations', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const newOp: any = {
    id: 'op-' + Date.now(),
    organizationId,
    code: req.body.code || 'OP-' + Date.now().toString().slice(-4),
    name: req.body.name,
    description: req.body.description || '',
    defaultWorkCenterId: req.body.defaultWorkCenterId || '',
    defaultWorkCenterName: req.body.defaultWorkCenterName || '',
    standardTimeMinutes: Number(req.body.standardTimeMinutes || 30),
    isActive: true,
    createdAt: new Date().toISOString()
  };
  if (!db.operations) db.operations = [];
  db.operations.push(newOp);
  dbInstance.saveData();
  return res.status(201).json(newOp);
});

// Defect Master Endpoints
app.get('/api/mfg/defects', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  if (!db.defects) {
    db.defects = [
      { id: 'def-1', organizationId, code: 'DEF-DIM-01', name: 'Dimensional Undersize', category: 'Machining', severity: 'Major', description: 'Cut or drilled feature exceeds lower limit', isActive: true, createdAt: new Date().toISOString() },
      { id: 'def-2', organizationId, code: 'DEF-SURF-02', name: 'Rough Surface Scratch', category: 'Finishing', severity: 'Minor', description: 'Ra exceeds maximum allowable roughness', isActive: true, createdAt: new Date().toISOString() },
      { id: 'def-3', organizationId, code: 'DEF-SMT-03', name: 'SMT Solder Bridge / Short', category: 'Electronics', severity: 'Critical', description: 'Bridge between adjacent pins', isActive: true, createdAt: new Date().toISOString() }
    ];
  }
  return res.json(db.defects.filter(d => d.organizationId === organizationId));
});

app.post('/api/mfg/defects', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const newDef: any = {
    id: 'def-' + Date.now(),
    organizationId,
    code: req.body.code || 'DEF-' + Date.now().toString().slice(-4),
    name: req.body.name,
    category: req.body.category || 'General',
    severity: req.body.severity || 'Major',
    description: req.body.description || '',
    isActive: true,
    createdAt: new Date().toISOString()
  };
  if (!db.defects) db.defects = [];
  db.defects.push(newDef);
  dbInstance.saveData();
  return res.status(201).json(newDef);
});

// Machines
app.get('/api/mfg/machines', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  return res.json(db.machines?.filter(m => m.organizationId === organizationId) || []);
});

app.post('/api/mfg/machines', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const newMachine = {
    id: 'mch-' + Date.now(),
    organizationId,
    machineCode: req.body.machineCode || 'MCH-' + Date.now().toString().slice(-4),
    name: req.body.name,
    machineType: req.body.machineType || 'General',
    departmentId: req.body.departmentId || 'dept-mfg-1',
    workCenterId: req.body.workCenterId || 'wc-1',
    location: req.body.location || 'Factory Floor',
    status: req.body.status || 'Running',
    maintenanceDueDate: req.body.maintenanceDueDate || new Date(Date.now() + 30*86400000).toISOString(),
    operatingHours: Number(req.body.operatingHours || 0),
  };
  if (!db.machines) db.machines = [];
  db.machines.push(newMachine);
  dbInstance.saveData();
  return res.status(201).json(newMachine);
});

app.put('/api/mfg/machines/:id/status', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const machine = db.machines?.find(m => m.id === req.params.id && m.organizationId === organizationId);
  if (!machine) return res.status(404).json({ error: 'Machine not found' });

  const prev = machine.status;
  machine.status = req.body.status;
  dbInstance.saveData();

  dbInstance.logAudit(organizationId, 'usr-admin-1', 'Operator', 'op@gracesofttech.com', 'MACHINE_STATUS_CHANGE', 'Manufacturing', machine.id, machine.name, prev, machine.status);
  return res.json(machine);
});

// Work Centers
app.get('/api/mfg/work-centers', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  return res.json(db.workCenters?.filter(w => w.organizationId === organizationId) || []);
});

app.post('/api/mfg/work-centers', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const newWc = {
    id: 'wc-' + Date.now(),
    organizationId,
    code: req.body.code || 'WC-' + Date.now().toString().slice(-4),
    name: req.body.name,
    departmentId: req.body.departmentId || 'dept-mfg-1',
    capacityPerDay: Number(req.body.capacityPerDay || 100),
    capacityUnit: req.body.capacityUnit || 'Units/Day',
    machineIds: req.body.machineIds || [],
    supervisorName: req.body.supervisorName || 'Department Lead',
    status: req.body.status || 'Active',
  };
  if (!db.workCenters) db.workCenters = [];
  db.workCenters.push(newWc);
  dbInstance.saveData();
  return res.status(201).json(newWc);
});

// Production Orders
app.get('/api/mfg/production-orders', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  return res.json(db.productionOrders?.filter(p => p.organizationId === organizationId) || []);
});

app.post('/api/mfg/production-orders', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const poNo = 'PO-2026-' + (db.productionOrders ? String(db.productionOrders.length + 1).padStart(3, '0') : '001');
  
  const newPO: any = {
    id: poNo,
    organizationId,
    date: new Date().toISOString(),
    productId: req.body.productId,
    productCode: req.body.productCode || 'PRD-CUSTOM',
    productName: req.body.productName,
    bomId: req.body.bomId || 'bom-default',
    plannedQuantity: Number(req.body.plannedQuantity || 100),
    targetQuantity: Number(req.body.targetQuantity || req.body.plannedQuantity || 100),
    completedQuantity: 0,
    rejectedQuantity: 0,
    startDate: req.body.startDate || new Date().toISOString(),
    expectedCompletionDate: req.body.expectedCompletionDate || new Date(Date.now() + 7*86400000).toISOString(),
    departmentId: req.body.departmentId || 'dept-mfg-1',
    workCenterId: req.body.workCenterId || 'wc-1',
    machineId: req.body.machineId,
    operatorId: req.body.operatorId,
    operatorName: req.body.operatorName,
    priority: req.body.priority || 'Medium',
    status: 'Planned',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (!db.productionOrders) db.productionOrders = [];
  db.productionOrders.unshift(newPO);
  dbInstance.saveData();

  dbInstance.logAudit(organizationId, 'usr-admin-1', 'David Sterling', 'gracesofttech2020@gmail.com', 'CREATE_PRODUCTION_ORDER', 'Manufacturing', newPO.id, newPO.productName);
  return res.status(201).json(newPO);
});

app.put('/api/mfg/production-orders/:id/status', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const po = db.productionOrders?.find(p => p.id === req.params.id && p.organizationId === organizationId);
  if (!po) return res.status(404).json({ error: 'Production Order not found' });

  const prev = po.status;
  po.status = req.body.status;
  po.updatedAt = new Date().toISOString();

  // If status is "Released", auto-create a Work Order if requested
  if (req.body.status === 'Released' && req.body.autoCreateWorkOrder) {
    const woNo = 'WO-2026-' + (db.workOrders ? String(db.workOrders.length + 101) : '101');
    const newWO: any = {
      id: woNo,
      organizationId,
      productionOrderId: po.id,
      productionOrderNo: po.id,
      productId: po.productId,
      productName: po.productName,
      batchNo: 'BAT-2026-' + Date.now().toString().slice(-4),
      quantity: po.plannedQuantity,
      completedQuantity: 0,
      rejectedQuantity: 0,
      workCenterId: po.workCenterId,
      machineId: po.machineId || 'mch-1',
      operatorId: po.operatorId || 'usr-emp-1',
      operatorName: po.operatorName || 'Alex Rivera',
      status: 'Assigned',
      wipStage: 'MATERIAL READY',
      priority: po.priority,
      dueDate: po.expectedCompletionDate,
      qcStatus: 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (!db.workOrders) db.workOrders = [];
    db.workOrders.unshift(newWO);
  }

  dbInstance.saveData();
  dbInstance.logAudit(organizationId, 'usr-admin-1', 'David Sterling', 'gracesofttech2020@gmail.com', 'PO_STATUS_CHANGE', 'Manufacturing', po.id, po.productName, prev, po.status);
  return res.json(po);
});

// Work Orders
app.get('/api/mfg/work-orders', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  return res.json(db.workOrders?.filter(w => w.organizationId === organizationId) || []);
});

app.post('/api/mfg/work-orders', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const woNo = 'WO-2026-' + (db.workOrders ? String(db.workOrders.length + 101) : '101');

  const newWO: any = {
    id: woNo,
    organizationId,
    productionOrderId: req.body.productionOrderId || 'PO-2026-001',
    productionOrderNo: req.body.productionOrderNo || 'PO-2026-001',
    productId: req.body.productId || 'prd-101',
    productName: req.body.productName || 'Precision Item',
    batchNo: req.body.batchNo || 'BAT-2026-' + Date.now().toString().slice(-4),
    quantity: Number(req.body.quantity || 100),
    completedQuantity: 0,
    rejectedQuantity: 0,
    workCenterId: req.body.workCenterId || 'wc-1',
    machineId: req.body.machineId || 'mch-1',
    operatorId: req.body.operatorId || 'usr-emp-1',
    operatorName: req.body.operatorName || 'Alex Rivera',
    status: req.body.status || 'New',
    wipStage: req.body.wipStage || 'PLANNED',
    priority: req.body.priority || 'Medium',
    dueDate: req.body.dueDate || new Date(Date.now() + 5*86400000).toISOString(),
    qcStatus: 'Pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (!db.workOrders) db.workOrders = [];
  db.workOrders.unshift(newWO);
  dbInstance.saveData();

  dbInstance.logAudit(organizationId, 'usr-admin-1', 'David Sterling', 'gracesofttech2020@gmail.com', 'CREATE_WORK_ORDER', 'Manufacturing', newWO.id, newWO.productName);
  return res.status(201).json(newWO);
});

app.put('/api/mfg/work-orders/:id', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const wo = db.workOrders?.find(w => w.id === req.params.id && w.organizationId === organizationId);
  if (!wo) return res.status(404).json({ error: 'Work Order not found' });

  const prevStage = wo.wipStage;
  const prevStatus = wo.status;

  if (req.body.status) wo.status = req.body.status;
  if (req.body.wipStage) wo.wipStage = req.body.wipStage;
  if (req.body.completedQuantity !== undefined) wo.completedQuantity = Number(req.body.completedQuantity);
  if (req.body.rejectedQuantity !== undefined) wo.rejectedQuantity = Number(req.body.rejectedQuantity);
  if (req.body.qcStatus) wo.qcStatus = req.body.qcStatus;
  wo.updatedAt = new Date().toISOString();

  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    'usr-admin-1',
    'David Sterling',
    'gracesofttech2020@gmail.com',
    'WORK_ORDER_UPDATE',
    'Manufacturing',
    wo.id,
    `${wo.productName} (${wo.batchNo})`,
    `${prevStatus} / ${prevStage}`,
    `${wo.status} / ${wo.wipStage}`
  );

  return res.json(wo);
});

// QC Parameters & Plans
app.get('/api/mfg/qc-parameters', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  return res.json(db.qcParameters?.filter(q => q.organizationId === organizationId) || []);
});

app.post('/api/mfg/qc-parameters', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const newParam = {
    id: 'par-' + Date.now(),
    organizationId,
    parameterId: req.body.parameterId || 'PAR-' + Date.now().toString().slice(-4),
    parameterName: req.body.parameterName,
    description: req.body.description || '',
    measurementType: req.body.measurementType || 'Numeric',
    unit: req.body.unit || '',
    minValue: req.body.minValue ? Number(req.body.minValue) : undefined,
    maxValue: req.body.maxValue ? Number(req.body.maxValue) : undefined,
    targetValue: req.body.targetValue ? Number(req.body.targetValue) : undefined,
    specification: req.body.specification || 'Standard Spec',
    isActive: true,
  };
  if (!db.qcParameters) db.qcParameters = [];
  db.qcParameters.push(newParam);
  dbInstance.saveData();
  return res.status(201).json(newParam);
});

app.get('/api/mfg/qc-plans', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  return res.json(db.qcPlans?.filter(q => q.organizationId === organizationId) || []);
});

app.post('/api/mfg/qc-plans', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const newPlan: any = {
    id: 'qcp-' + Date.now(),
    organizationId,
    planNo: req.body.planNo || 'QCP-' + Date.now().toString().slice(-4),
    productId: req.body.productId,
    productCode: req.body.productCode || 'PRD-01',
    productName: req.body.productName,
    revision: req.body.revision || 'Rev 1.0',
    inspectionType: req.body.inspectionType || 'In-Process',
    samplingMethod: req.body.samplingMethod || 'AQL 1.0 Normal',
    sampleQuantity: Number(req.body.sampleQuantity || 5),
    parameters: req.body.parameters || [],
    acceptanceCriteria: req.body.acceptanceCriteria || 'Zero critical defects',
    effectiveDate: req.body.effectiveDate || new Date().toISOString().split('T')[0],
    status: 'Active',
    createdAt: new Date().toISOString(),
  };
  if (!db.qcPlans) db.qcPlans = [];
  db.qcPlans.push(newPlan);
  dbInstance.saveData();
  return res.status(201).json(newPlan);
});

// QC Inspections & Fast Entry Submission
app.get('/api/mfg/qc-inspections', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  return res.json(db.qcInspections?.filter(q => q.organizationId === organizationId) || []);
});

app.post('/api/mfg/qc-inspections', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const qciNo = 'QCI-2026-' + Date.now().toString().slice(-6);

  const inspectionResult = req.body.result || 'Pass';

  const newInspection = {
    id: 'qci-' + Date.now(),
    organizationId,
    inspectionNo: qciNo,
    inspectionType: req.body.inspectionType || 'In-Process',
    referenceNo: req.body.referenceNo || req.body.workOrderId,
    supplierName: req.body.supplierName,
    workOrderId: req.body.workOrderId,
    productionOrderId: req.body.productionOrderId,
    productId: req.body.productId,
    productName: req.body.productName || 'Inspected Product',
    batchNo: req.body.batchNo || 'BAT-2026-X',
    operationStage: req.body.operationStage || 'Quality Inspection',
    workCenterId: req.body.workCenterId,
    machineId: req.body.machineId,
    operatorId: req.body.operatorId,
    inspectorId: req.body.inspectorId || 'usr-mgr-1',
    inspectorName: req.body.inspectorName || 'Sarah Jenkins',
    sampleQuantity: Number(req.body.sampleQuantity || 10),
    qcPlanId: req.body.qcPlanId || 'qcp-1',
    qcPlanNo: req.body.qcPlanNo || 'QCP-STANDARD',
    parameterValues: req.body.parameterValues || [],
    result: inspectionResult,
    remarks: req.body.remarks || '',
    inspectionDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };

  if (!db.qcInspections) db.qcInspections = [];
  db.qcInspections.unshift(newInspection);

  // AUTOMATED WORKFLOW TRIGGER ON QC FAIL:
  if (inspectionResult === 'Fail') {
    // 1. Pause Work Order if associated
    if (req.body.workOrderId) {
      const wo = db.workOrders?.find(w => w.id === req.body.workOrderId);
      if (wo) {
        wo.status = 'Paused';
        wo.qcStatus = 'Failed';
        wo.wipStage = 'REWORK';
      }
    }

    // 2. Automatically create NCR Record
    const ncrNo = 'NCR-2026-' + (db.ncrs ? String(db.ncrs.length + 1).padStart(3, '0') : '001');
    const newNCR = {
      id: 'ncr-' + Date.now(),
      organizationId,
      ncrNumber: ncrNo,
      date: new Date().toISOString(),
      source: (req.body.inspectionType + ' QC') as any,
      inspectionId: newInspection.id,
      productId: newInspection.productId,
      productName: newInspection.productName,
      batchNo: newInspection.batchNo,
      workOrderId: newInspection.workOrderId,
      workOrderNo: newInspection.workOrderId,
      quantity: newInspection.sampleQuantity,
      defect: 'QC Inspection Failure: ' + (req.body.remarks || 'Out of specification parameter values detected'),
      defectCategory: 'Non-Conformance',
      severity: 'Major' as any,
      description: `Automated NCR raised following ${newInspection.inspectionType} QC Failure on inspection ${newInspection.inspectionNo}.`,
      detectedByUserId: newInspection.inspectorId,
      detectedByUserName: newInspection.inspectorName,
      responsibleDepartmentId: 'dept-mfg-1',
      responsibleDepartmentName: 'Manufacturing Operations',
      status: 'Open' as any,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (!db.ncrs) db.ncrs = [];
    db.ncrs.unshift(newNCR);

    // 3. Automatically create Rework Work Order
    const rwkNo = 'RWK-2026-' + (db.reworks ? String(db.reworks.length + 1).padStart(3, '0') : '001');
    const newRework = {
      id: 'rwk-' + Date.now(),
      organizationId,
      reworkNo: rwkNo,
      originalWorkOrderId: newInspection.workOrderId || 'WO-2026-101',
      originalWorkOrderNo: newInspection.workOrderId || 'WO-2026-101',
      ncrId: newNCR.id,
      productId: newInspection.productId,
      productName: newInspection.productName,
      batchNo: newInspection.batchNo,
      quantity: newInspection.sampleQuantity,
      defect: newNCR.defect,
      reworkReason: 'Mandatory re-machining and re-inspection triggered by automated workflow rule.',
      assignedTeamId: 'team-mfg-core',
      assignedTeamName: 'Quality & Machining Team',
      assignedOperatorId: newInspection.operatorId || 'usr-emp-1',
      assignedOperatorName: 'Alex Rivera',
      startDate: new Date().toISOString(),
      result: 'Pending' as any,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (!db.reworks) db.reworks = [];
    db.reworks.unshift(newRework);

    // 4. Send Notification
    if (!db.notifications) db.notifications = [];
    db.notifications.unshift({
      id: 'notif-' + Date.now(),
      organizationId,
      userId: 'usr-admin-1',
      title: '🚨 QC FAILURE: Automated NCR & Rework Created',
      message: `Inspection ${qciNo} for Batch ${newInspection.batchNo} failed. Work order paused, NCR ${ncrNo} & Rework Order ${rwkNo} issued automatically.`,
      type: 'automation_triggered',
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  } else if (inspectionResult === 'Pass' && req.body.workOrderId) {
    const wo = db.workOrders?.find(w => w.id === req.body.workOrderId);
    if (wo) {
      wo.qcStatus = 'Passed';
      if (req.body.inspectionType === 'Final') {
        wo.status = 'Completed';
        wo.wipStage = 'COMPLETED';
      }
    }
  }

  dbInstance.saveData();

  dbInstance.logAudit(
    organizationId,
    newInspection.inspectorId,
    newInspection.inspectorName,
    'quality@gracesofttech.com',
    'SUBMIT_QC_INSPECTION',
    'QualityControl',
    newInspection.id,
    `${newInspection.inspectionType} QC - ${newInspection.productName} (${newInspection.result})`
  );

  return res.status(201).json(newInspection);
});

// NCRs
app.get('/api/mfg/ncrs', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  return res.json(db.ncrs?.filter(n => n.organizationId === organizationId) || []);
});

app.put('/api/mfg/ncrs/:id/status', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const ncr = db.ncrs?.find(n => n.id === req.params.id && n.organizationId === organizationId);
  if (!ncr) return res.status(404).json({ error: 'NCR not found' });

  const prev = ncr.status;
  ncr.status = req.body.status;
  if (req.body.investigationNotes) ncr.investigationNotes = req.body.investigationNotes;
  if (req.body.actionTaken) ncr.actionTaken = req.body.actionTaken;
  if (req.body.status === 'Closed') ncr.closedAt = new Date().toISOString();
  ncr.updatedAt = new Date().toISOString();

  dbInstance.saveData();
  dbInstance.logAudit(organizationId, 'usr-admin-1', 'Quality Manager', 'qm@gracesofttech.com', 'NCR_STATUS_UPDATE', 'QualityControl', ncr.id, ncr.ncrNumber, prev, ncr.status);
  return res.json(ncr);
});

// Reworks
app.get('/api/mfg/reworks', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  return res.json(db.reworks?.filter(r => r.organizationId === organizationId) || []);
});

app.put('/api/mfg/reworks/:id/status', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const rwk = db.reworks?.find(r => r.id === req.params.id && r.organizationId === organizationId);
  if (!rwk) return res.status(404).json({ error: 'Rework order not found' });

  rwk.result = req.body.result || 'Pass';
  rwk.completionDate = new Date().toISOString();
  rwk.updatedAt = new Date().toISOString();

  // If rework passed, update associated work order back to In Progress / QC Pending
  if (rwk.result === 'Pass') {
    const wo = db.workOrders?.find(w => w.id === rwk.originalWorkOrderId);
    if (wo) {
      wo.status = 'In Progress';
      wo.wipStage = 'FINAL QC';
      wo.qcStatus = 'Pending';
    }
  }

  dbInstance.saveData();
  dbInstance.logAudit(organizationId, 'usr-admin-1', 'Production Supervisor', 'sup@gracesofttech.com', 'REWORK_COMPLETED', 'Manufacturing', rwk.id, rwk.reworkNo, 'Pending', rwk.result);
  return res.json(rwk);
});

// CAPAs
app.get('/api/mfg/capas', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  return res.json(db.capas?.filter(c => c.organizationId === organizationId) || []);
});

app.post('/api/mfg/capas', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const capaNo = 'CAPA-2026-' + (db.capas ? String(db.capas.length + 1).padStart(3, '0') : '001');

  const newCAPA = {
    id: 'capa-' + Date.now(),
    organizationId,
    capaNo,
    ncrId: req.body.ncrId || 'ncr-1',
    ncrNumber: req.body.ncrNumber || 'NCR-2026-001',
    problemDescription: req.body.problemDescription,
    rootCause: req.body.rootCause,
    correctiveAction: req.body.correctiveAction,
    preventiveAction: req.body.preventiveAction,
    responsibleUserId: req.body.responsibleUserId || 'usr-admin-1',
    responsibleUserName: req.body.responsibleUserName || 'David Sterling',
    targetDate: req.body.targetDate || new Date(Date.now() + 10*86400000).toISOString(),
    effectivenessRating: 'Pending Verification' as any,
    status: 'Open' as any,
    isOverdue: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (!db.capas) db.capas = [];
  db.capas.unshift(newCAPA);
  dbInstance.saveData();

  dbInstance.logAudit(organizationId, 'usr-admin-1', 'David Sterling', 'gracesofttech2020@gmail.com', 'CREATE_CAPA', 'QualityControl', newCAPA.id, newCAPA.capaNo);
  return res.status(201).json(newCAPA);
});

app.put('/api/mfg/capas/:id/status', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const capa = db.capas?.find(c => c.id === req.params.id && c.organizationId === organizationId);
  if (!capa) return res.status(404).json({ error: 'CAPA record not found' });

  const prev = capa.status;
  capa.status = req.body.status;
  if (req.body.verificationNotes) capa.verificationNotes = req.body.verificationNotes;
  if (req.body.effectivenessRating) capa.effectivenessRating = req.body.effectivenessRating;
  if (req.body.status === 'Closed') capa.closedAt = new Date().toISOString();
  capa.updatedAt = new Date().toISOString();

  dbInstance.saveData();
  dbInstance.logAudit(organizationId, 'usr-admin-1', 'Quality Director', 'qd@gracesofttech.com', 'CAPA_STATUS_UPDATE', 'QualityControl', capa.id, capa.capaNo, prev, capa.status);
  return res.json(capa);
});

// Batch Traceability
app.get('/api/mfg/traceability/:batchNo', (req, res) => {
  const { organizationId, db } = getTenantContext(req);
  const record = db.batchTraceability?.find(b => b.batchNo.toLowerCase() === req.params.batchNo.toLowerCase() && b.organizationId === organizationId);
  if (record) return res.json(record);

  // Fallback / Auto-generate traceability node if searching any existing batch
  const defaultTrace = db.batchTraceability?.[0] || {
    batchNo: req.params.batchNo,
    organizationId,
    productId: 'prd-101',
    productCode: 'PRD-ALU-CASING',
    productName: 'Precision Enclosure ' + req.params.batchNo,
    rawMaterialBatches: [
      { materialName: 'High-Grade Aluminum Ingot', batchNo: 'RM-BATCH-402', supplier: 'Metals Corp Global', grnNo: 'GRN-2026-102' }
    ],
    productionOrderNo: 'PO-2026-001',
    workOrderNo: 'WO-2026-101',
    workCenterName: 'Machining Center A',
    machineName: 'Haas 5-Axis Precision CNC Mill',
    operatorName: 'Alex Rivera',
    inProcessQcResult: 'Pass' as any,
    finalQcResult: 'Pass' as any,
    finishedGoodsBatchNo: 'FG-' + req.params.batchNo,
    quantityProduced: 250,
    unit: 'Units',
    releaseStatus: 'Released' as any,
    historyTimeline: [
      { step: 'Material Receipt & Inspection', timestamp: '2026-08-01T08:00:00Z', details: 'GRN-2026-102 supplier chemical composition passed.', status: 'Completed', operatorOrUser: 'QC Desk' },
      { step: 'Production Work Order WO-2026-101', timestamp: '2026-08-10T09:00:00Z', details: 'Machining started on Haas CNC Mill.', status: 'Completed', operatorOrUser: 'Alex Rivera' },
      { step: 'In-Process QC Verification', timestamp: '2026-08-10T14:30:00Z', details: 'Dimensional check 10.0mm passed.', status: 'QC Passed', operatorOrUser: 'Sarah Jenkins' },
      { step: 'Final QC & Certificate of Conformance', timestamp: '2026-08-11T16:00:00Z', details: 'Final inspection passed 100%. Released to warehouse.', status: 'QC Passed', operatorOrUser: 'David Sterling' }
    ]
  };

  return res.json(defaultTrace);
});


// ==========================================
// VITE MIDDLEWARE & SERVER LISTEN
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Grace FlowX Server active on http://0.0.0.0:${PORT}`);
  });
}

startServer();
