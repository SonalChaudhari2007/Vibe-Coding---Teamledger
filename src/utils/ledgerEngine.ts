import {
  ExpenseItem,
  MemberRole,
  SettlementRecord,
  SubjectWorkspace,
  TaskItem,
  TeamMember,
} from '../types/teamledger';

export interface MemberContributionStats {
  member: TeamMember;
  verifiedPoints: number;
  assignedPoints: number;
  contributionPercent: number;
  completedCount: number;
  pendingVerificationCount: number;
  inProgressCount: number;
  todoCount: number;
  overdueCount: number;
  onTimeCount: number;
  lateCount: number;
  onTimeRate: number | null;
  revisionCount: number;
  totalTasks: number;
}

export interface AccountabilityAlert {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  category: 'overdue' | 'deadline' | 'imbalance' | 'zero_verified' | 'pending_review' | 'revision';
  title: string;
  description: string;
  subjectId?: string;
  taskId?: string;
}

export interface MemberBalance {
  member: TeamMember;
  totalPaid: number;
  totalShare: number;
  netBalance: number; // positive = owed money, negative = owes money
}

export interface DebtTransfer {
  id: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
}

export function isTaskOverdue(task: TaskItem, nowMs: number = Date.now()): boolean {
  if (task.status === 'completed') return false;
  return new Date(task.deadline).getTime() < nowMs;
}

export function isDeadlineSoon(task: TaskItem, nowMs: number = Date.now()): boolean {
  if (task.status === 'completed') return false;
  const diff = new Date(task.deadline).getTime() - nowMs;
  return diff >= 0 && diff <= 48 * 3600 * 1000;
}

export function formatRelativeDeadline(deadlineIso: string, status: TaskItem['status']): {
  label: string;
  isOverdue: boolean;
  isSoon: boolean;
} {
  const target = new Date(deadlineIso).getTime();
  const now = Date.now();
  const diffMs = target - now;

  if (status === 'completed') {
    return {
      label: new Date(deadlineIso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      isOverdue: false,
      isSoon: false,
    };
  }

  const absHours = Math.round(Math.abs(diffMs) / 3600000);
  const absDays = Math.floor(absHours / 24);

  if (diffMs < 0) {
    const label = absHours < 24 ? `${absHours}h overdue` : `${absDays}d overdue`;
    return { label, isOverdue: true, isSoon: false };
  }

  if (absHours < 24) {
    return { label: `Due in ${Math.max(1, absHours)}h`, isOverdue: false, isSoon: true };
  }

  if (absHours <= 48) {
    return { label: `Due in ${absDays}d ${absHours % 24}h`, isOverdue: false, isSoon: true };
  }

  return {
    label: new Date(deadlineIso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    isOverdue: false,
    isSoon: false,
  };
}

export function formatCurrency(amount: number): string {
  const abs = Math.abs(amount);
  const hasPaise = Math.round(abs * 100) % 100 !== 0;
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return amount < -0.005 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function computeMemberContributions(
  tasks: TaskItem[],
  members: TeamMember[],
  selectedSubjectId: string
): {
  stats: MemberContributionStats[];
  totalVerifiedPoints: number;
  totalAssignedPoints: number;
} {
  const scopedTasks =
    selectedSubjectId === 'all'
      ? tasks
      : tasks.filter((t) => t.subjectId === selectedSubjectId);

  const totalVerifiedPoints = scopedTasks
    .filter((t) => t.status === 'completed')
    .reduce((acc, t) => acc + t.points, 0);

  const totalAssignedPoints = scopedTasks.reduce((acc, t) => acc + t.points, 0);
  const nowMs = Date.now();

  const stats: MemberContributionStats[] = members.map((member) => {
    const memberTasks = scopedTasks.filter((t) => t.assigneeId === member.id);
    const verifiedPoints = memberTasks
      .filter((t) => t.status === 'completed')
      .reduce((sum, t) => sum + t.points, 0);
    const assignedPoints = memberTasks.reduce((sum, t) => sum + t.points, 0);

    const completedCount = memberTasks.filter((t) => t.status === 'completed').length;
    const pendingVerificationCount = memberTasks.filter(
      (t) => t.status === 'pending_verification'
    ).length;
    const inProgressCount = memberTasks.filter((t) => t.status === 'in_progress').length;
    const todoCount = memberTasks.filter((t) => t.status === 'todo').length;
    const overdueCount = memberTasks.filter((t) => isTaskOverdue(t, nowMs)).length;

    let onTimeCount = 0;
    let lateCount = 0;
    for (const t of memberTasks) {
      if (t.proof) {
        if (t.proof.isLateSubmission) lateCount += 1;
        else onTimeCount += 1;
      }
    }
    const onTimeRate =
      onTimeCount + lateCount > 0
        ? Math.round((onTimeCount / (onTimeCount + lateCount)) * 100)
        : null;

    const revisionCount = memberTasks.reduce((sum, t) => sum + t.revisionCount, 0);
    const contributionPercent =
      totalVerifiedPoints > 0
        ? Math.round((verifiedPoints / totalVerifiedPoints) * 1000) / 10
        : 0;

    return {
      member,
      verifiedPoints,
      assignedPoints,
      contributionPercent,
      completedCount,
      pendingVerificationCount,
      inProgressCount,
      todoCount,
      overdueCount,
      onTimeCount,
      lateCount,
      onTimeRate,
      revisionCount,
      totalTasks: memberTasks.length,
    };
  });

  stats.sort((a, b) => b.verifiedPoints - a.verifiedPoints || b.assignedPoints - a.assignedPoints);

  return { stats, totalVerifiedPoints, totalAssignedPoints };
}

export function computeFairnessAndBottleneckAlerts(
  tasks: TaskItem[],
  members: TeamMember[],
  subjects: SubjectWorkspace[],
  selectedSubjectId: string
): AccountabilityAlert[] {
  const scopedTasks =
    selectedSubjectId === 'all'
      ? tasks
      : tasks.filter((t) => t.subjectId === selectedSubjectId);

  const alerts: AccountabilityAlert[] = [];
  const nowMs = Date.now();
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  // 1. Overdue tasks
  for (const task of scopedTasks) {
    if (isTaskOverdue(task, nowMs)) {
      const assignee = memberMap.get(task.assigneeId)?.name ?? 'Unassigned';
      const subject = subjectMap.get(task.subjectId);
      const rel = formatRelativeDeadline(task.deadline, task.status);
      alerts.push({
        id: `alert-overdue-${task.id}`,
        severity: 'critical',
        category: 'overdue',
        title: `Overdue: ${task.title}`,
        description: `${assignee} · ${subject ? subject.code : ''} · ${rel.label} (${task.points} pts at risk)`,
        subjectId: task.subjectId,
        taskId: task.id,
      });
    }
  }

  // 2. Upcoming deadlines (within 48h)
  for (const task of scopedTasks) {
    if (isDeadlineSoon(task, nowMs) && task.status !== 'pending_verification') {
      const assignee = memberMap.get(task.assigneeId)?.name ?? 'Unassigned';
      const subject = subjectMap.get(task.subjectId);
      const rel = formatRelativeDeadline(task.deadline, task.status);
      alerts.push({
        id: `alert-soon-${task.id}`,
        severity: 'warning',
        category: 'deadline',
        title: `Upcoming deadline: ${task.title}`,
        description: `${assignee} · ${subject ? subject.code : ''} · ${rel.label} · Proof not submitted yet`,
        subjectId: task.subjectId,
        taskId: task.id,
      });
    }
  }

  // 3. Workload imbalance (>40% verified points) & 0 verified points
  const { stats, totalVerifiedPoints } = computeMemberContributions(
    tasks,
    members,
    selectedSubjectId
  );

  if (totalVerifiedPoints > 0) {
    for (const row of stats) {
      if (row.contributionPercent > 40) {
        alerts.push({
          id: `alert-heavy-${row.member.id}-${selectedSubjectId}`,
          severity: 'warning',
          category: 'imbalance',
          title: `Workload skew: ${row.member.name} holds ${row.contributionPercent}% of verified points`,
          description: `${row.verifiedPoints} of ${totalVerifiedPoints} verified points completed by one member. Consider rebalancing upcoming assignments.`,
        });
      }
      if (row.verifiedPoints === 0) {
        const scopeName =
          selectedSubjectId === 'all'
            ? 'the active workspace'
            : subjectMap.get(selectedSubjectId)?.name ?? 'this subject';
        alerts.push({
          id: `alert-zero-${row.member.id}-${selectedSubjectId}`,
          severity: 'critical',
          category: 'zero_verified',
          title: `Zero verified points: ${row.member.name}`,
          description: `Has 0 verified points in ${scopeName} (${row.assignedPoints} pts currently assigned or pending).`,
        });
      }
    }
  }

  // 4. Pending verification queue waiting on Team Leader
  const pendingReviewCount = scopedTasks.filter(
    (t) => t.status === 'pending_verification'
  ).length;
  if (pendingReviewCount > 0) {
    alerts.push({
      id: `alert-pending-${selectedSubjectId}`,
      severity: 'info',
      category: 'pending_review',
      title: `${pendingReviewCount} proof submission${pendingReviewCount > 1 ? 's' : ''} awaiting Leader verification`,
      description: 'Inspect submitted deliverable links and approve points or request revisions.',
    });
  }

  return alerts;
}

export function computeBalancesAndSettlements(
  expenses: ExpenseItem[],
  settlements: SettlementRecord[],
  members: TeamMember[],
  selectedSubjectId: string
): {
  balances: MemberBalance[];
  transfers: DebtTransfer[];
  totalSpend: number;
} {
  const scopedExpenses =
    selectedSubjectId === 'all'
      ? expenses
      : expenses.filter((e) => e.subjectId === selectedSubjectId);

  const scopedSettlements =
    selectedSubjectId === 'all'
      ? settlements
      : settlements.filter((s) => s.subjectId === selectedSubjectId);

  const paidCents = new Map<string, number>();
  const shareCents = new Map<string, number>();
  const netCents = new Map<string, number>();

  for (const m of members) {
    paidCents.set(m.id, 0);
    shareCents.set(m.id, 0);
    netCents.set(m.id, 0);
  }

  let totalSpendCents = 0;

  for (const exp of scopedExpenses) {
    const amountCents = Math.round(exp.amount * 100);
    totalSpendCents += amountCents;

    paidCents.set(exp.paidById, (paidCents.get(exp.paidById) ?? 0) + amountCents);
    netCents.set(exp.paidById, (netCents.get(exp.paidById) ?? 0) + amountCents);

    for (const share of exp.shares) {
      const sCents = Math.round(share.amount * 100);
      shareCents.set(share.memberId, (shareCents.get(share.memberId) ?? 0) + sCents);
      netCents.set(share.memberId, (netCents.get(share.memberId) ?? 0) - sCents);
    }
  }

  for (const stl of scopedSettlements) {
    const sCents = Math.round(stl.amount * 100);
    // Payer gave money -> increases their net balance toward 0
    netCents.set(stl.fromMemberId, (netCents.get(stl.fromMemberId) ?? 0) + sCents);
    // Receiver got money -> decreases their positive net balance toward 0
    netCents.set(stl.toMemberId, (netCents.get(stl.toMemberId) ?? 0) - sCents);
  }

  const balances: MemberBalance[] = members.map((member) => ({
    member,
    totalPaid: (paidCents.get(member.id) ?? 0) / 100,
    totalShare: (shareCents.get(member.id) ?? 0) / 100,
    netBalance: (netCents.get(member.id) ?? 0) / 100,
  }));

  // Greedy settlement solver in cents
  const debtors: { memberId: string; cents: number }[] = [];
  const creditors: { memberId: string; cents: number }[] = [];

  for (const m of members) {
    const net = netCents.get(m.id) ?? 0;
    if (net < -1) debtors.push({ memberId: m.id, cents: -net });
    else if (net > 1) creditors.push({ memberId: m.id, cents: net });
  }

  debtors.sort((a, b) => b.cents - a.cents);
  creditors.sort((a, b) => b.cents - a.cents);

  const transfers: DebtTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settleCents = Math.min(debtor.cents, creditor.cents);

    if (settleCents > 1) {
      transfers.push({
        id: `tx-${debtor.memberId}-${creditor.memberId}`,
        fromMemberId: debtor.memberId,
        toMemberId: creditor.memberId,
        amount: settleCents / 100,
      });
    }

    debtor.cents -= settleCents;
    creditor.cents -= settleCents;

    if (debtor.cents <= 1) i++;
    if (creditor.cents <= 1) j++;
  }

  return {
    balances,
    transfers,
    totalSpend: totalSpendCents / 100,
  };
}

export function buildEqualShares(
  totalAmount: number,
  memberIds: string[]
): { memberId: string; amount: number }[] {
  if (memberIds.length === 0) return [];
  const totalCents = Math.round(totalAmount * 100);
  const baseCents = Math.floor(totalCents / memberIds.length);
  const remainder = totalCents - baseCents * memberIds.length;

  return memberIds.map((memberId, index) => ({
    memberId,
    amount: (baseCents + (index < remainder ? 1 : 0)) / 100,
  }));
}

export function getRoleBadgeLabel(role: MemberRole): string {
  return role === 'Team Leader' ? 'Team Leader' : 'Team Member';
}
