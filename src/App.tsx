import { useState, useEffect, useMemo, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import { TaskBoardView } from './components/TaskBoardView';
import { AccountabilityView } from './components/AccountabilityView';
import { AuditLogView } from './components/AuditLogView';
import { BudgetView } from './components/BudgetView';
import { TaskEditorModal, TaskFormPayload } from './components/TaskEditorModal';
import { ProofModal, ProofSubmitPayload } from './components/ProofModal';
import { ExpenseModal, ExpenseFormPayload } from './components/ExpenseModal';
import { ConfirmModal } from './components/ConfirmModal';
import {
  AuditActionType,
  AuditLogEntry,
  ExpenseItem,
  MemberRole,
  ModeDataset,
  NavSection,
  ProofSubmission,
  SettlementRecord,
  TaskItem,
  TaskStatus,
  TeamLedgerState,
  WorkspaceMode,
} from './types/teamledger';
import {
  DebtTransfer,
  computeBalancesAndSettlements,
  computeFairnessAndBottleneckAlerts,
  computeMemberContributions,
  formatCurrency,
} from './utils/ledgerEngine';
import {
  loadTeamLedgerState,
  resetTeamLedgerState,
  saveTeamLedgerState,
} from './utils/storage';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const [ledgerState, setLedgerState] = useState<TeamLedgerState>(() =>
    loadTeamLedgerState()
  );
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [proofTargetTaskId, setProofTargetTaskId] = useState<string | null>(null);
  const [proofBlockedNotice, setProofBlockedNotice] = useState<string | undefined>(
    undefined
  );
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [deleteTargetTask, setDeleteTargetTask] = useState<TaskItem | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Transient confirmation banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    saveTeamLedgerState(ledgerState);
  }, [ledgerState]);

  const mode = ledgerState.mode;
  const dataset = ledgerState.datasets[mode];
  const activeMember =
    dataset.members.find((m) => m.id === dataset.activeMemberId) ?? dataset.members[0];
  const activeRole = dataset.activeRole;

  const updateCurrentDataset = useCallback(
    (updater: (prev: ModeDataset) => ModeDataset) => {
      setLedgerState((prev) => ({
        ...prev,
        datasets: {
          ...prev.datasets,
          [prev.mode]: updater(prev.datasets[prev.mode]),
        },
      }));
    },
    []
  );

  const buildAuditEntry = useCallback(
    (
      subjectId: string,
      actionType: AuditActionType,
      summary: string,
      details?: string,
      actorOverride?: { id: string; name: string; role: MemberRole }
    ): AuditLogEntry => {
      const actor = actorOverride ?? {
        id: activeMember.id,
        name: activeMember.name,
        role: activeRole,
      };
      return {
        id: makeId('aud'),
        timestamp: new Date().toISOString(),
        subjectId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        actionType,
        summary,
        details,
      };
    },
    [activeMember.id, activeMember.name, activeRole]
  );

  // Derived analytics
  const { stats: contributionStats, totalVerifiedPoints, totalAssignedPoints } =
    useMemo(
      () =>
        computeMemberContributions(
          dataset.tasks,
          dataset.members,
          dataset.selectedSubjectId
        ),
      [dataset.tasks, dataset.members, dataset.selectedSubjectId]
    );

  const alerts = useMemo(
    () =>
      computeFairnessAndBottleneckAlerts(
        dataset.tasks,
        dataset.members,
        dataset.subjects,
        dataset.selectedSubjectId
      ),
    [dataset.tasks, dataset.members, dataset.subjects, dataset.selectedSubjectId]
  );

  const { balances, transfers, totalSpend } = useMemo(
    () =>
      computeBalancesAndSettlements(
        dataset.expenses,
        dataset.settlements,
        dataset.members,
        dataset.selectedSubjectId
      ),
    [dataset.expenses, dataset.settlements, dataset.members, dataset.selectedSubjectId]
  );

  const scopedTasks = useMemo(
    () =>
      dataset.selectedSubjectId === 'all'
        ? dataset.tasks
        : dataset.tasks.filter((t) => t.subjectId === dataset.selectedSubjectId),
    [dataset.tasks, dataset.selectedSubjectId]
  );

  const pendingReviewCount = scopedTasks.filter(
    (t) => t.status === 'pending_verification'
  ).length;
  const overdueCount = scopedTasks.filter(
    (t) => t.status !== 'completed' && new Date(t.deadline).getTime() < Date.now()
  ).length;

  // Handlers
  const handleChangeMode = (newMode: WorkspaceMode) => {
    if (newMode === ledgerState.mode) return;
    setLedgerState((prev) => ({ ...prev, mode: newMode }));
    showToast(
      `Switched to ${newMode === 'campus' ? 'Campus Mode' : 'Industry Mode'}`
    );
  };

  const handleSelectSubject = (subjectId: string) => {
    updateCurrentDataset((prev) => ({ ...prev, selectedSubjectId: subjectId }));
  };

  const handleSelectMember = (memberId: string) => {
    const member = dataset.members.find((m) => m.id === memberId);
    if (!member) return;
    updateCurrentDataset((prev) => ({
      ...prev,
      activeMemberId: memberId,
      activeRole: member.defaultRole,
    }));
    showToast(`Acting as ${member.name} (${member.defaultRole})`);
  };

  const handleToggleRole = (role: MemberRole) => {
    updateCurrentDataset((prev) => ({ ...prev, activeRole: role }));
    showToast(`Role switched to ${role}`);
  };

  const handleSaveTask = (payload: TaskFormPayload, existingTaskId?: string) => {
    const nowIso = new Date().toISOString();
    const assignee = dataset.members.find((m) => m.id === payload.assigneeId);

    if (!existingTaskId) {
      const newTask: TaskItem = {
        id: makeId('task'),
        subjectId: payload.subjectId,
        title: payload.title,
        description: payload.description,
        assigneeId: payload.assigneeId,
        deadline: payload.deadline,
        priority: payload.priority,
        points: payload.points,
        status: 'todo',
        revisionCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
        lastEditedByName: activeMember.name,
        lastEditedByRole: activeRole,
        proofHistory: [],
      };

      const log = buildAuditEntry(
        payload.subjectId,
        'TASK_CREATED',
        `Created task "${payload.title}" (${payload.points} pts)`,
        `Assigned to ${assignee?.name ?? 'Member'} · Priority: ${payload.priority}`
      );

      updateCurrentDataset((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
        auditLogs: [log, ...prev.auditLogs],
      }));
      showToast(`Created "${payload.title}"`);
      return;
    }

    updateCurrentDataset((prev) => {
      const oldTask = prev.tasks.find((t) => t.id === existingTaskId);
      if (!oldTask) return prev;

      const updatedTasks = prev.tasks.map((t) =>
        t.id === existingTaskId
          ? {
              ...t,
              ...payload,
              updatedAt: nowIso,
              lastEditedByName: activeMember.name,
              lastEditedByRole: activeRole,
            }
          : t
      );

      const newLogs: AuditLogEntry[] = [];
      if (oldTask.deadline !== payload.deadline) {
        newLogs.push(
          buildAuditEntry(
            payload.subjectId,
            'DEADLINE_CHANGED',
            `Updated deadline for "${payload.title}"`,
            `New deadline: ${new Date(payload.deadline).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })}`
          )
        );
      }
      if (oldTask.assigneeId !== payload.assigneeId) {
        const oldName =
          prev.members.find((m) => m.id === oldTask.assigneeId)?.name ?? 'Member';
        newLogs.push(
          buildAuditEntry(
            payload.subjectId,
            'TASK_REASSIGNED',
            `Reassigned "${payload.title}" from ${oldName} to ${assignee?.name ?? 'Member'}`
          )
        );
      }
      if (newLogs.length === 0) {
        newLogs.push(
          buildAuditEntry(
            payload.subjectId,
            'TASK_EDITED',
            `Edited task details for "${payload.title}"`,
            `Weightage: ${payload.points} pts · Priority: ${payload.priority}`
          )
        );
      }

      return {
        ...prev,
        tasks: updatedTasks,
        auditLogs: [...newLogs, ...prev.auditLogs],
      };
    });
    showToast(`Updated "${payload.title}"`);
  };

  const handleConfirmDeleteTask = () => {
    if (!deleteTargetTask) return;
    const task = deleteTargetTask;
    setDeleteTargetTask(null);

    const log = buildAuditEntry(
      task.subjectId,
      'TASK_DELETED',
      `Deleted task "${task.title}"`,
      `Removed ${task.points} pts item previously assigned to ${
        dataset.members.find((m) => m.id === task.assigneeId)?.name ?? 'Member'
      }`
    );

    updateCurrentDataset((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== task.id),
      auditLogs: [log, ...prev.auditLogs],
    }));
    showToast(`Deleted "${task.title}"`);
  };

  const handleMoveStatus = (task: TaskItem, targetStatus: TaskStatus) => {
    if (
      (targetStatus === 'completed' || targetStatus === 'pending_verification') &&
      !task.proof
    ) {
      setProofTargetTaskId(task.id);
      setProofBlockedNotice(
        'Completion blocked: TeamLedger requires completion proof before any task can be marked Completed.'
      );
      return;
    }

    const log = buildAuditEntry(
      task.subjectId,
      'TASK_STATUS_MOVED',
      `Moved "${task.title}" to ${targetStatus.replace('_', ' ')}`
    );

    updateCurrentDataset((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              status: targetStatus,
              updatedAt: new Date().toISOString(),
              lastEditedByName: activeMember.name,
              lastEditedByRole: activeRole,
            }
          : t
      ),
      auditLogs: [log, ...prev.auditLogs],
    }));
  };

  const handleSubmitProof = (taskId: string, payload: ProofSubmitPayload) => {
    const nowIso = new Date().toISOString();

    updateCurrentDataset((prev) => {
      const task = prev.tasks.find((t) => t.id === taskId);
      if (!task) return prev;

      const isLate = Date.now() > new Date(task.deadline).getTime();
      const newProof: ProofSubmission = {
        id: makeId('prf'),
        deliverableUrl: payload.deliverableUrl,
        summaryNote: payload.summaryNote,
        previewType: payload.previewType,
        previewDataUrl: payload.previewDataUrl,
        submittedById: activeMember.id,
        submittedByName: activeMember.name,
        submittedByRole: activeRole,
        submittedAt: nowIso,
        isLateSubmission: isLate,
        reviewStatus: 'pending',
      };

      const log = buildAuditEntry(
        task.subjectId,
        'PROOF_SUBMITTED',
        `Submitted completion proof for "${task.title}"`,
        `Deliverable: ${payload.deliverableUrl}${isLate ? ' (Submitted past deadline)' : ''}`
      );

      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'pending_verification',
                proof: newProof,
                updatedAt: nowIso,
                lastEditedByName: activeMember.name,
                lastEditedByRole: activeRole,
              }
            : t
        ),
        auditLogs: [log, ...prev.auditLogs],
      };
    });

    showToast('Completion proof submitted for Leader verification');
  };

  const handleApproveProof = (taskId: string, comment: string) => {
    const nowIso = new Date().toISOString();

    updateCurrentDataset((prev) => {
      const task = prev.tasks.find((t) => t.id === taskId);
      if (!task || !task.proof) return prev;

      const assigneeName =
        prev.members.find((m) => m.id === task.assigneeId)?.name ?? 'Member';

      const updatedProof: ProofSubmission = {
        ...task.proof,
        reviewStatus: 'approved',
        reviewedById: activeMember.id,
        reviewedByName: activeMember.name,
        reviewedByRole: activeRole,
        reviewedAt: nowIso,
        reviewComment: comment,
      };

      const log = buildAuditEntry(
        task.subjectId,
        'PROOF_APPROVED',
        `Verified & credited ${task.points} pts to ${assigneeName} for "${task.title}"`,
        `Comment: ${comment}`
      );

      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'completed',
                proof: updatedProof,
                updatedAt: nowIso,
                lastEditedByName: activeMember.name,
                lastEditedByRole: activeRole,
              }
            : t
        ),
        auditLogs: [log, ...prev.auditLogs],
      };
    });

    showToast('Proof approved and points credited');
  };

  const handleRequestRevision = (taskId: string, feedback: string) => {
    const nowIso = new Date().toISOString();

    updateCurrentDataset((prev) => {
      const task = prev.tasks.find((t) => t.id === taskId);
      if (!task || !task.proof) return prev;

      const archivedProof: ProofSubmission = {
        ...task.proof,
        reviewStatus: 'revision_requested',
        reviewedById: activeMember.id,
        reviewedByName: activeMember.name,
        reviewedByRole: activeRole,
        reviewedAt: nowIso,
        reviewComment: feedback,
      };

      const log = buildAuditEntry(
        task.subjectId,
        'REVISION_REQUESTED',
        `Requested revision on "${task.title}"`,
        `Feedback: ${feedback}`
      );

      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'in_progress',
                revisionCount: t.revisionCount + 1,
                proof: undefined,
                proofHistory: [...t.proofHistory, archivedProof],
                updatedAt: nowIso,
                lastEditedByName: activeMember.name,
                lastEditedByRole: activeRole,
              }
            : t
        ),
        auditLogs: [log, ...prev.auditLogs],
      };
    });

    showToast('Revision requested and logged to Audit Trail');
  };

  const handleAddExpense = (payload: ExpenseFormPayload) => {
    const nowIso = new Date().toISOString();
    const payerName =
      dataset.members.find((m) => m.id === payload.paidById)?.name ?? 'Member';

    const newExpense: ExpenseItem = {
      id: makeId('exp'),
      subjectId: payload.subjectId,
      title: payload.title,
      category: payload.category,
      amount: payload.amount,
      paidById: payload.paidById,
      date: payload.date,
      splitMethod: payload.splitMethod,
      shares: payload.shares,
      createdByName: activeMember.name,
      createdByRole: activeRole,
      createdAt: nowIso,
    };

    const splitLabel =
      payload.splitMethod === 'equal'
        ? 'Equal Split'
        : payload.splitMethod === 'exact'
        ? 'Exact Amount'
        : 'Percentage Split';

    const log = buildAuditEntry(
      payload.subjectId,
      'EXPENSE_ADDED',
      `Logged ${formatCurrency(payload.amount)} expense "${payload.title}"`,
      `${splitLabel} across ${payload.shares.length} member(s) · Paid by ${payerName}`
    );

    updateCurrentDataset((prev) => ({
      ...prev,
      expenses: [newExpense, ...prev.expenses],
      auditLogs: [log, ...prev.auditLogs],
    }));
    showToast(`Added ${formatCurrency(payload.amount)} shared expense`);
  };

  const handleMarkSettled = (transfer: DebtTransfer) => {
    const nowIso = new Date().toISOString();
    const fromName =
      dataset.members.find((m) => m.id === transfer.fromMemberId)?.name ?? 'Member';
    const toName =
      dataset.members.find((m) => m.id === transfer.toMemberId)?.name ?? 'Member';
    const scopeId =
      dataset.selectedSubjectId === 'all' ? 'global' : dataset.selectedSubjectId;

    const record: SettlementRecord = {
      id: makeId('stl'),
      subjectId: scopeId,
      fromMemberId: transfer.fromMemberId,
      toMemberId: transfer.toMemberId,
      amount: transfer.amount,
      settledAt: nowIso,
      settledByName: activeMember.name,
      settledByRole: activeRole,
    };

    const log = buildAuditEntry(
      scopeId,
      'EXPENSE_SETTLED',
      `Marked ${formatCurrency(transfer.amount)} settled (${fromName} → ${toName})`,
      `Settlement recorded by ${activeMember.name} (${activeRole})`
    );

    updateCurrentDataset((prev) => ({
      ...prev,
      settlements: [record, ...prev.settlements],
      auditLogs: [log, ...prev.auditLogs],
    }));
    showToast(`Settled ${formatCurrency(transfer.amount)} (${fromName} → ${toName})`);
  };

  const handleResetDemoData = () => {
    setResetConfirmOpen(false);
    const fresh = resetTeamLedgerState(mode);
    setLedgerState(fresh);
    showToast('Demo data restored to initial state');
  };

  const proofTargetTask =
    dataset.tasks.find((t) => t.id === proofTargetTaskId) ?? null;

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        mode={mode}
        pendingReviewCount={pendingReviewCount}
        overdueCount={overdueCount}
        unsettledCount={transfers.length}
        onRequestReset={() => setResetConfirmOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          mode={mode}
          onChangeMode={handleChangeMode}
          activeNav={activeNav}
          subjects={dataset.subjects}
          selectedSubjectId={dataset.selectedSubjectId}
          onSelectSubject={handleSelectSubject}
          members={dataset.members}
          activeMember={activeMember}
          activeRole={activeRole}
          onSelectMember={handleSelectMember}
          onToggleRole={handleToggleRole}
          onOpenNewTask={() => {
            setEditingTask(null);
            setTaskModalOpen(true);
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 py-6 max-w-[1440px] w-full mx-auto">
          {activeNav === 'overview' && (
            <OverviewView
              mode={mode}
              activeRole={activeRole}
              selectedSubjectId={dataset.selectedSubjectId}
              subjects={dataset.subjects}
              members={dataset.members}
              tasks={dataset.tasks}
              contributionStats={contributionStats}
              totalVerifiedPoints={totalVerifiedPoints}
              totalAssignedPoints={totalAssignedPoints}
              alerts={alerts}
              transfers={transfers}
              totalSpend={totalSpend}
              auditLogs={dataset.auditLogs}
              onNavigate={setActiveNav}
              onOpenProofModal={(task) => {
                setProofBlockedNotice(undefined);
                setProofTargetTaskId(task.id);
              }}
              onSwitchToLeader={() => handleToggleRole('Team Leader')}
            />
          )}

          {activeNav === 'tasks' && (
            <TaskBoardView
              tasks={dataset.tasks}
              subjects={dataset.subjects}
              members={dataset.members}
              selectedSubjectId={dataset.selectedSubjectId}
              activeRole={activeRole}
              onMoveStatus={handleMoveStatus}
              onOpenProofModal={(task, blockedNotice) => {
                setProofBlockedNotice(blockedNotice);
                setProofTargetTaskId(task.id);
              }}
              onOpenEditTask={(task) => {
                setEditingTask(task);
                setTaskModalOpen(true);
              }}
              onRequestDeleteTask={(task) => setDeleteTargetTask(task)}
              onOpenNewTask={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
            />
          )}

          {activeNav === 'accountability' && (
            <AccountabilityView
              mode={mode}
              selectedSubjectId={dataset.selectedSubjectId}
              subjects={dataset.subjects}
              members={dataset.members}
              tasks={dataset.tasks}
              contributionStats={contributionStats}
              totalVerifiedPoints={totalVerifiedPoints}
              alerts={alerts}
              onSelectSubject={handleSelectSubject}
            />
          )}

          {activeNav === 'audit' && (
            <AuditLogView
              auditLogs={dataset.auditLogs}
              subjects={dataset.subjects}
              members={dataset.members}
              selectedSubjectId={dataset.selectedSubjectId}
            />
          )}

          {activeNav === 'budget' && (
            <BudgetView
              mode={mode}
              selectedSubjectId={dataset.selectedSubjectId}
              subjects={dataset.subjects}
              members={dataset.members}
              expenses={dataset.expenses}
              settlements={dataset.settlements}
              balances={balances}
              transfers={transfers}
              totalSpend={totalSpend}
              onOpenAddExpense={() => setExpenseModalOpen(true)}
              onMarkSettled={handleMarkSettled}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <TaskEditorModal
        isOpen={taskModalOpen}
        mode={mode}
        activeRole={activeRole}
        editingTask={editingTask}
        subjects={dataset.subjects}
        members={dataset.members}
        defaultSubjectId={dataset.selectedSubjectId}
        defaultAssigneeId={activeMember.id}
        onSwitchToLeader={() => handleToggleRole('Team Leader')}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
      />

      <ProofModal
        task={proofTargetTask}
        blockedNotice={proofBlockedNotice}
        subject={
          proofTargetTask
            ? dataset.subjects.find((s) => s.id === proofTargetTask.subjectId)
            : undefined
        }
        assignee={
          proofTargetTask
            ? dataset.members.find((m) => m.id === proofTargetTask.assigneeId)
            : undefined
        }
        activeRole={activeRole}
        onSwitchToLeader={() => handleToggleRole('Team Leader')}
        onClose={() => {
          setProofTargetTaskId(null);
          setProofBlockedNotice(undefined);
        }}
        onSubmitProof={handleSubmitProof}
        onApproveProof={handleApproveProof}
        onRequestRevision={handleRequestRevision}
      />

      <ExpenseModal
        isOpen={expenseModalOpen}
        mode={mode}
        subjects={dataset.subjects}
        members={dataset.members}
        defaultSubjectId={dataset.selectedSubjectId}
        defaultPayerId={activeMember.id}
        onClose={() => setExpenseModalOpen(false)}
        onSave={handleAddExpense}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTargetTask)}
        title="Delete Task"
        description={
          deleteTargetTask
            ? `Permanently remove "${deleteTargetTask.title}" (${deleteTargetTask.points} pts)? This deletion will be recorded in the Immutable Audit Log.`
            : ''
        }
        confirmLabel="Delete Task"
        onConfirm={handleConfirmDeleteTask}
        onCancel={() => setDeleteTargetTask(null)}
      />

      <ConfirmModal
        isOpen={resetConfirmOpen}
        title="Reset Demo Data"
        description="Restore all Campus Mode subjects, Industry Mode workstreams, tasks, proofs, expenses, and audit logs to the original pre-seeded state?"
        confirmLabel="Reset Workspace"
        onConfirm={handleResetDemoData}
        onCancel={() => setResetConfirmOpen(false)}
      />

      {/* Transient Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-white/[0.14] bg-[#171E2E] px-4 py-2.5 text-xs font-medium text-white shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
