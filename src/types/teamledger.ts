export type WorkspaceMode = 'campus' | 'industry';

export type MemberRole = 'Team Leader' | 'Team Member';

export type NavSection =
  | 'overview'
  | 'tasks'
  | 'accountability'
  | 'audit'
  | 'budget';

export type TaskStatus =
  | 'todo'
  | 'in_progress'
  | 'pending_verification'
  | 'completed';

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  title: string;
  defaultRole: MemberRole;
  accentColor: string;
}

export interface SubjectWorkspace {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  accentHex: string;
  budgetCap: number;
  budgetDeadline: string; // ISO date
}

export interface ProofSubmission {
  id: string;
  deliverableUrl: string;
  summaryNote: string;
  previewType: 'none' | 'url' | 'upload' | 'wireframe_pr' | 'lab_snapshot' | 'slide_deck' | 'receipt_scan';
  previewDataUrl?: string;
  submittedById: string;
  submittedByName: string;
  submittedByRole: MemberRole;
  submittedAt: string; // ISO timestamp
  isLateSubmission: boolean;
  reviewStatus: 'pending' | 'approved' | 'revision_requested';
  reviewedById?: string;
  reviewedByName?: string;
  reviewedByRole?: MemberRole;
  reviewedAt?: string;
  reviewComment?: string;
}

export interface TaskItem {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  assigneeId: string;
  deadline: string; // ISO date-time or YYYY-MM-DDTHH:mm
  priority: TaskPriority;
  points: number;
  status: TaskStatus;
  revisionCount: number;
  createdAt: string;
  updatedAt: string;
  lastEditedByName: string;
  lastEditedByRole: MemberRole;
  proof?: ProofSubmission;
  proofHistory: ProofSubmission[];
}

export type SplitMethod = 'equal' | 'exact' | 'percentage';

export interface ExpenseShare {
  memberId: string;
  amount: number;
  percentage?: number;
}

export interface ExpenseItem {
  id: string;
  subjectId: string;
  title: string;
  category: string;
  amount: number;
  paidById: string;
  date: string; // YYYY-MM-DD
  splitMethod: SplitMethod;
  shares: ExpenseShare[];
  createdByName: string;
  createdByRole: MemberRole;
  createdAt: string;
}

export interface SettlementRecord {
  id: string;
  subjectId: string; // specific subject or 'global'
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  settledAt: string;
  settledByName: string;
  settledByRole: MemberRole;
}

export type AuditActionType =
  | 'TASK_CREATED'
  | 'TASK_EDITED'
  | 'DEADLINE_CHANGED'
  | 'TASK_REASSIGNED'
  | 'TASK_STATUS_MOVED'
  | 'TASK_DELETED'
  | 'PROOF_SUBMITTED'
  | 'PROOF_APPROVED'
  | 'REVISION_REQUESTED'
  | 'EXPENSE_ADDED'
  | 'EXPENSE_SETTLED';

export interface AuditLogEntry {
  id: string;
  timestamp: string; // ISO timestamp
  subjectId: string;
  actorId: string;
  actorName: string;
  actorRole: MemberRole;
  actionType: AuditActionType;
  summary: string;
  details?: string;
}

export interface ModeDataset {
  subjects: SubjectWorkspace[];
  members: TeamMember[];
  tasks: TaskItem[];
  expenses: ExpenseItem[];
  settlements: SettlementRecord[];
  auditLogs: AuditLogEntry[];
  activeMemberId: string;
  activeRole: MemberRole;
  selectedSubjectId: string; // 'all' or subjectId
}

export interface TeamLedgerState {
  version: number;
  currency?: 'INR';
  mode: WorkspaceMode;
  datasets: Record<WorkspaceMode, ModeDataset>;
}
