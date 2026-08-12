/**
 * Grace FlowX - Core Type Definitions
 * Enterprise SaaS Workflow Automation & Work Management
 * Powered by Grace Soft Tech
 */

export type UserRole = 
  | 'Super Admin'
  | 'Organization Admin'
  | 'Manager'
  | 'Team Leader'
  | 'Employee'
  | 'Viewer';

export type PermissionAction = 
  | 'View'
  | 'Create'
  | 'Edit'
  | 'Delete'
  | 'Assign'
  | 'Approve'
  | 'Export'
  | 'Manage';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type TaskStatus = 
  | 'New'
  | 'Assigned'
  | 'In Progress'
  | 'Waiting'
  | 'Blocked'
  | 'Review'
  | 'Completed'
  | 'Cancelled';

export type SLAStatus = 'On Track' | 'At Risk' | 'Breached' | 'Completed';

export interface Organization {
  id: string;
  name: string;
  logo?: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  gstVatNumber?: string;
  timeZone: string;
  currency: string;
  dateFormat: string;
  industry?: string;
  createdAt: string;
}

export interface Branch {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  city: string;
  country: string;
  isHeadquarters: boolean;
}

export interface Department {
  id: string;
  organizationId: string;
  branchId?: string;
  name: string;
  code: string;
  headUserId?: string;
  description?: string;
}

export interface Team {
  id: string;
  organizationId: string;
  departmentId: string;
  name: string;
  leaderUserId?: string;
  memberCount?: number;
}

export interface User {
  id: string;
  organizationId: string;
  fullName: string;
  email: string;
  mobile: string;
  role: UserRole;
  departmentId: string;
  teamId: string;
  status: 'Active' | 'Inactive' | 'Pending';
  avatarUrl?: string;
  lastLoginAt?: string;
  createdAt: string;
}

export interface RolePermissions {
  role: UserRole;
  permissions: {
    tasks: PermissionAction[];
    workflows: PermissionAction[];
    approvals: PermissionAction[];
    users: PermissionAction[];
    reports: PermissionAction[];
    settings: PermissionAction[];
  };
}

export interface WorkflowStage {
  id: string;
  name: string;
  order: number;
  color?: string;
  autoAssigneeId?: string;
  slaHours?: number;
  requiresApproval?: boolean;
}

export interface Workflow {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  departmentId: string;
  ownerId: string;
  isActive: boolean;
  priority: TaskPriority;
  defaultSlaHours: number;
  defaultTeamId?: string;
  stages: WorkflowStage[];
  createdAt: string;
}

export interface TaskChecklistItem {
  id: string;
  title: string;
  isCompleted: boolean;
  assignedToUserId?: string;
}

export interface TaskAttachment {
  id: string;
  name: string;
  url: string;
  fileSize: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  mentions?: string[];
  createdAt: string;
}

export interface TaskActivityLog {
  id: string;
  taskId: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface Task {
  id: string; // e.g. "GFX-101"
  organizationId: string;
  title: string;
  description: string;
  departmentId: string;
  teamId: string;
  workflowId?: string;
  stageId?: string;
  stageName?: string;
  assigneeId?: string;
  assigneeName?: string;
  assigneeAvatar?: string;
  createdById: string;
  createdByName: string;
  priority: TaskPriority;
  status: TaskStatus;
  startDate: string;
  dueDate: string;
  estimatedHours: number;
  actualHours: number;
  progressPercentage: number;
  tags: string[];
  checklist: TaskChecklistItem[];
  attachments: TaskAttachment[];
  dependencies: string[]; // task IDs
  slaHours: number;
  slaStatus: SLAStatus;
  slaBreachTime?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AutomationRule {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  isActive: boolean;
  trigger: {
    event: 'task_created' | 'status_changed' | 'stage_changed' | 'task_overdue' | 'approval_requested';
    targetStatus?: TaskStatus;
  };
  conditions: {
    field: 'priority' | 'departmentId' | 'status' | 'assigneeId';
    operator: 'equals' | 'not_equals' | 'greater_than';
    value: string;
  }[];
  actions: {
    type: 'assign_user' | 'change_status' | 'send_notification' | 'request_approval' | 'escalate';
    payload: Record<string, any>;
  }[];
  executionCount: number;
  lastExecutedAt?: string;
}

export interface ApprovalRequest {
  id: string;
  organizationId: string;
  taskId: string;
  taskTitle: string;
  requestedByUserId: string;
  requestedByUserName: string;
  currentApproverId: string;
  currentApproverName: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Changes Requested';
  comments?: string;
  approvalChain: {
    step: number;
    roleOrUserId: string;
    approverName: string;
    status: 'Pending' | 'Approved' | 'Rejected';
    actionDate?: string;
    comment?: string;
  }[];
  createdAt: string;
  completedAt?: string;
}

export interface SLARule {
  id: string;
  organizationId: string;
  name: string;
  priority: TaskPriority;
  resolutionTimeHours: number;
  warningTimeHours: number;
  escalateToUserId?: string;
  isActive: boolean;
}

export interface Notification {
  id: string;
  organizationId: string;
  userId: string;
  title: string;
  message: string;
  type: 'task_assigned' | 'approval_required' | 'sla_warning' | 'automation_triggered' | 'mention' | 'task_updated';
  linkId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  organizationId: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  module: 'Auth' | 'Tasks' | 'Workflows' | 'Users' | 'Approvals' | 'Settings' | 'Automation' | 'Manufacturing' | 'QualityControl';
  recordId: string;
  recordTitle?: string;
  details?: string;
  timestamp: string;
  ipAddress?: string;
  previousValue?: string;
  newValue?: string;
}

export interface DashboardMetrics {
  totalTasks: number;
  myTasks: number;
  inProgress: number;
  pendingApproval: number;
  completed: number;
  overdue: number;
  blocked: number;
  slaBreachedCount: number;
  tasksByStatus: { status: string; count: number; color: string }[];
  tasksByPriority: { priority: string; count: number; color: string }[];
  teamWorkload: { teamName: string; taskCount: number }[];
  completionTrend: { date: string; completed: number; created: number }[];
}

// ==========================================
// MANUFACTURING & QUALITY CONTROL TYPES
// ==========================================

export type ProductionOrderStatus = 
  | 'Planned'
  | 'Released'
  | 'In Production'
  | 'QC Pending'
  | 'Completed';

export type WorkOrderStatus = 
  | 'New'
  | 'Assigned'
  | 'In Progress'
  | 'Paused'
  | 'Completed'
  | 'QC Pending'
  | 'Closed';

export type MachineStatus = 'Running' | 'Idle' | 'Breakdown' | 'Maintenance' | 'Inactive';

export type QCMeasurementType = 'Numeric' | 'Text' | 'Pass/Fail' | 'Boolean' | 'Dropdown';

export type QCInspectionType = 'Incoming' | 'In-Process' | 'Final';

export type QCResult = 'Pass' | 'Fail' | 'Hold' | 'Conditional';

export type NCRSeverity = 'Minor' | 'Major' | 'Critical';

export type NCRStatus = 
  | 'Open'
  | 'Under Investigation'
  | 'Action Required'
  | 'Rework'
  | 'Rejected'
  | 'Closed';

export type CAPAStatus = 
  | 'Open'
  | 'Investigation'
  | 'Action Assigned'
  | 'Implementation'
  | 'Verification'
  | 'Closed';

export type ProductType = 
  | 'Raw Material'
  | 'Semi Finished'
  | 'Finished Goods'
  | 'Consumable'
  | 'Packing Material'
  | 'Spare'
  | 'Service';

export type ManufacturingType = 'Make' | 'Buy' | 'Make & Buy';

export interface BOMItem {
  id: string;
  materialProductId?: string;
  materialCode: string;
  materialName: string;
  requiredQuantity: number;
  unit: string;
  unitCost: number;
}

export interface BOMMaster {
  id: string; // e.g. BOM-2026-001
  organizationId: string;
  bomNumber: string;
  productId: string;
  productCode: string;
  productName: string;
  revision: string;
  outputQuantity: number;
  uom: string;
  items: BOMItem[];
  totalCost: number;
  remarks?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Product {
  id: string; // e.g., prd-101
  organizationId: string;
  productCode: string;
  name: string; // Product Name
  productName?: string; // Alias for compatibility
  description: string;
  productType: ProductType;
  category: string;
  subCategory?: string;
  brand?: string;
  unit: string; // UOM
  uom?: string; // Alias for compatibility
  alternateUom?: string;
  conversionFactor?: number;

  // Identification
  sku?: string;
  barcode?: string;
  hsnCode?: string;
  batchTracking: boolean; // Batch Applicable
  serialTracking: boolean; // Serial Number Applicable
  expiryTracking: boolean; // Expiry Tracking

  // Manufacturing Details
  manufacturingType: ManufacturingType;
  productionUom?: string;
  standardProductionTime?: number; // In minutes
  standardBatchQuantity?: number;
  leadTime?: number; // Days
  defaultWorkCenterId?: string;
  defaultWorkCenterName?: string;
  defaultOperationId?: string;
  defaultOperationName?: string;
  qcRequired: boolean; // QC Required
  defaultQcPlanId?: string;
  defaultQcPlanNo?: string;
  inspectionType?: QCInspectionType;

  // Inventory Details
  openingStock: number;
  minStock: number;
  maxStock: number;
  reorderLevel: number;
  safetyStock: number;
  warehouse?: string;
  storageLocation?: string;

  // Cost Information
  standardCost: number;
  purchaseCost?: number;
  productionCost?: number;
  sellingPrice?: number;
  currency?: string;

  // BOM & Status
  bomItems?: BOMItem[];
  status: 'Active' | 'Inactive';
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type MaterialType = 'Raw Material' | 'Packing Material' | 'Consumable';

export interface Material {
  id: string;
  organizationId: string;
  materialCode: string;
  materialName: string;
  materialType: MaterialType;
  category: string;
  unit: string;
  hsnCode?: string;
  purchaseRate: number;
  supplier?: string;
  reorderLevel: number;
  status: 'Active' | 'Inactive';
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type ProductionPlanPriority = 'Low' | 'Normal' | 'High' | 'Urgent';
export type ProductionPlanStatus = 'Draft' | 'Planned' | 'In Progress' | 'Completed' | 'Cancelled';

export interface RequiredMaterialItem {
  id: string;
  materialId: string;
  materialCode: string;
  materialName: string;
  requiredQuantity: number;
  unit: string;
}

export interface ProductionPlan {
  id: string;
  organizationId: string;
  planNo: string;
  planDate: string;
  productId: string;
  productCode: string;
  productName: string;
  plannedQuantity: number;
  unit: string;
  requiredDate: string;
  priority: ProductionPlanPriority;
  remarks?: string;
  status: ProductionPlanStatus;
  materialsRequired?: RequiredMaterialItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface OperationMaster {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  description: string;
  defaultWorkCenterId?: string;
  defaultWorkCenterName?: string;
  standardTimeMinutes: number;
  sequenceOrder?: number;
  isActive: boolean;
  createdAt: string;
}

export interface DefectMaster {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  category: string;
  severity: NCRSeverity;
  description: string;
  isActive: boolean;
  createdAt: string;
}

export interface Machine {
  id: string;
  organizationId: string;
  machineCode: string;
  name: string;
  machineType: string;
  departmentId: string;
  departmentName?: string;
  workCenterId: string;
  workCenterName?: string;
  location: string;
  status: MachineStatus;
  lastMaintenanceDate?: string;
  maintenanceDueDate: string;
  operatingHours?: number;
}

export interface WorkCenter {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  departmentId: string;
  departmentName?: string;
  capacityPerDay: number;
  capacityUnit: string;
  machineIds: string[];
  supervisorId?: string;
  supervisorName?: string;
  status: 'Active' | 'Maintenance' | 'Inactive';
}

export interface ProductionOrder {
  id: string; // e.g., PO-2026-001
  organizationId: string;
  date: string;
  productId: string;
  productCode: string;
  productName: string;
  bomId: string;
  plannedQuantity: number;
  targetQuantity: number;
  completedQuantity: number;
  rejectedQuantity: number;
  startDate: string;
  expectedCompletionDate: string;
  departmentId: string;
  departmentName?: string;
  workCenterId: string;
  workCenterName?: string;
  machineId?: string;
  machineName?: string;
  operatorId?: string;
  operatorName?: string;
  priority: TaskPriority;
  status: ProductionOrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface WorkOrder {
  id: string; // e.g. WO-2026-101
  organizationId: string;
  productionOrderId: string;
  productionOrderNo: string;
  productId: string;
  productName: string;
  batchNo: string;
  quantity: number;
  completedQuantity: number;
  rejectedQuantity: number;
  workCenterId: string;
  workCenterName?: string;
  machineId: string;
  machineName?: string;
  operatorId: string;
  operatorName: string;
  startTime?: string;
  endTime?: string;
  status: WorkOrderStatus;
  wipStage: 'PLANNED' | 'MATERIAL READY' | 'IN PRODUCTION' | 'IN-PROCESS QC' | 'WAITING' | 'REWORK' | 'FINAL QC' | 'COMPLETED';
  priority: TaskPriority;
  dueDate: string;
  qcStatus: 'Pending' | 'Passed' | 'Failed' | 'Conditional' | 'N/A';
  createdAt: string;
  updatedAt: string;
}

export interface QCParameter {
  id: string;
  organizationId: string;
  parameterId: string; // e.g. PAR-THICK-01
  parameterName: string;
  description: string;
  measurementType: QCMeasurementType;
  unit?: string;
  minValue?: number;
  maxValue?: number;
  targetValue?: number;
  specification: string;
  options?: string[]; // For dropdown
  isActive: boolean;
}

export interface QCPlanParameter {
  parameterId: string;
  parameterName: string;
  measurementType: QCMeasurementType;
  unit?: string;
  minValue?: number;
  maxValue?: number;
  targetValue?: number;
  specification: string;
  isMandatory: boolean;
}

export interface QCPlan {
  id: string; // e.g. QCP-2026-01
  organizationId: string;
  planNo: string;
  productId: string;
  productCode: string;
  productName: string;
  revision: string;
  inspectionType: QCInspectionType;
  samplingMethod: string;
  sampleQuantity: number;
  parameters: QCPlanParameter[];
  acceptanceCriteria: string;
  approvedByUserId?: string;
  approvedByUserName?: string;
  effectiveDate: string;
  status: 'Draft' | 'Active' | 'Archived';
  createdAt: string;
}

export interface QCParameterValue {
  parameterId: string;
  parameterName: string;
  measurementType: QCMeasurementType;
  unit?: string;
  specification: string;
  minValue?: number;
  maxValue?: number;
  actualValue: string | number | boolean;
  result: 'Pass' | 'Fail';
}

export interface QCInspection {
  id: string; // e.g. QCI-2026-501
  organizationId: string;
  inspectionNo: string;
  inspectionType: QCInspectionType;
  referenceNo?: string; // GRN Ref, WO Ref, or PO Ref
  supplierName?: string; // For Incoming QC
  workOrderId?: string;
  productionOrderId?: string;
  productId: string;
  productName: string;
  batchNo: string;
  operationStage?: string;
  workCenterId?: string;
  machineId?: string;
  operatorId?: string;
  inspectorId: string;
  inspectorName: string;
  sampleQuantity: number;
  receivedQuantity?: number;
  qcPlanId: string;
  qcPlanNo: string;
  parameterValues: QCParameterValue[];
  result: QCResult;
  remarks: string;
  inspectionDate: string;
  createdAt: string;
}

export interface NCRRecord {
  id: string; // e.g. NCR-2026-001
  organizationId: string;
  ncrNumber: string;
  date: string;
  source: 'Incoming QC' | 'In-Process QC' | 'Final QC' | 'Customer Return' | 'Audit';
  inspectionId?: string;
  productId: string;
  productName: string;
  batchNo: string;
  workOrderId?: string;
  workOrderNo?: string;
  quantity: number;
  defect: string;
  defectCategory: string;
  severity: NCRSeverity;
  description: string;
  detectedByUserId: string;
  detectedByUserName: string;
  responsibleDepartmentId: string;
  responsibleDepartmentName?: string;
  status: NCRStatus;
  investigationNotes?: string;
  actionTaken?: string;
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReworkOrder {
  id: string; // e.g. RWK-2026-001
  organizationId: string;
  reworkNo: string;
  originalWorkOrderId: string;
  originalWorkOrderNo: string;
  ncrId: string;
  productId: string;
  productName: string;
  batchNo: string;
  quantity: number;
  defect: string;
  reworkReason: string;
  assignedTeamId: string;
  assignedTeamName?: string;
  assignedOperatorId: string;
  assignedOperatorName: string;
  startDate: string;
  completionDate?: string;
  result: 'Pending' | 'Pass' | 'Fail';
  remarks?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CAPARecord {
  id: string; // e.g. CAPA-2026-001
  organizationId: string;
  capaNo: string;
  ncrId: string;
  ncrNumber: string;
  problemDescription: string;
  rootCause: string;
  correctiveAction: string;
  preventiveAction: string;
  responsibleUserId: string;
  responsibleUserName: string;
  targetDate: string;
  verificationNotes?: string;
  effectivenessRating?: 'Effective' | 'Partially Effective' | 'Ineffective' | 'Pending Verification';
  status: CAPAStatus;
  isOverdue?: boolean;
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BatchTraceabilityNode {
  step: string;
  timestamp: string;
  details: string;
  status: 'Completed' | 'In Progress' | 'QC Passed' | 'QC Failed' | 'Pending';
  operatorOrUser?: string;
  machineOrLocation?: string;
  referenceId?: string;
}

export interface BatchTraceabilityRecord {
  batchNo: string;
  organizationId: string;
  productId: string;
  productCode: string;
  productName: string;
  rawMaterialBatches: { materialName: string; batchNo: string; supplier: string; grnNo: string }[];
  productionOrderNo: string;
  workOrderNo: string;
  workCenterName: string;
  machineName: string;
  operatorName: string;
  inProcessQcResult: QCResult;
  finalQcResult: QCResult;
  finishedGoodsBatchNo: string;
  quantityProduced: number;
  unit: string;
  releaseStatus: 'Released' | 'Quarantined' | 'On Hold' | 'Pending QC';
  historyTimeline: BatchTraceabilityNode[];
}

export interface ManufacturingDashboardMetrics {
  productionOrders: number;
  todaysProduction: number;
  wipCount: number;
  pendingQC: number;
  qcPassed: number;
  qcFailed: number;
  reworkPending: number;
  ncrOpen: number;
  capaOpen: number;
  productionDelayed: number;
  plannedVsActual: { period: string; planned: number; actual: number }[];
  qualityBreakdown: { category: string; count: number; color: string }[];
  machineStatusBreakdown: { status: string; count: number; color: string }[];
}

