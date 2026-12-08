import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import {
  AuditLogEntry,
  MemberRole,
  NavSection,
  SubjectWorkspace,
  TaskItem,
  TeamMember,
  WorkspaceMode,
} from '../types/teamledger';
import {
  AccountabilityAlert,
  DebtTransfer,
  MemberContributionStats,
  formatCurrency,
  formatRelativeDeadline,
  formatTimestamp,
} from '../utils/ledgerEngine';
import { CircularProgress } from './CircularProgress';

interface OverviewViewProps {
  mode: WorkspaceMode;
  activeRole: MemberRole;
  selectedSubjectId: string;
  subjects: SubjectWorkspace[];
  members: TeamMember[];
  tasks: TaskItem[];
  contributionStats: MemberContributionStats[];
  totalVerifiedPoints: number;
  totalAssignedPoints: number;
  alerts: AccountabilityAlert[];
  transfers: DebtTransfer[];
  totalSpend: number;
  auditLogs: AuditLogEntry[];
  onNavigate: (nav: NavSection) => void;
  onOpenProofModal: (task: TaskItem) => void;
  onSwitchToLeader: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  mode,
  activeRole,
  selectedSubjectId,
  subjects,
  members,
  tasks,
  contributionStats,
  totalVerifiedPoints,
  totalAssignedPoints,
  alerts,
  transfers,
  totalSpend,
  auditLogs,
  onNavigate,
  onOpenProofModal,
  onSwitchToLeader,
}) => {
  const scopedTasks =
    selectedSubjectId === 'all'
      ? tasks
      : tasks.filter((t) => t.subjectId === selectedSubjectId);

  const scopedLogs = (
    selectedSubjectId === 'all'
      ? auditLogs
      : auditLogs.filter((l) => l.subjectId === selectedSubjectId)
  ).slice(0, 5);

  const pendingQueue = scopedTasks.filter((t) => t.status === 'pending_verification');
  const overdueTasks = scopedTasks.filter(
    (t) => t.status !== 'completed' && new Date(t.deadline).getTime() < Date.now()
  );

  const totalUnsettledAmount = transfers.reduce((sum, t) => sum + t.amount, 0);
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const verifiedPct =
    totalAssignedPoints > 0
      ? Math.round((totalVerifiedPoints / totalAssignedPoints) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/[0.1] bg-[#131822] p-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <CheckCircle2 className="h-4 w-4 text-[#00E599] shrink-0" />
              <span>Verified Progress</span>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                {totalVerifiedPoints}
              </span>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                / {totalAssignedPoints} pts
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Verified points completed
            </p>
          </div>

          <CircularProgress
            percent={verifiedPct}
            size={66}
            strokeWidth={6}
            color="#00E599"
          />
        </div>

        <div className="rounded-xl border border-white/[0.1] bg-[#131822] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Pending Proof Review</span>
            <FileCheck2 className="h-4 w-4 text-[#A855F7]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {pendingQueue.length}
            </span>
            <span className="text-xs text-slate-400">
              submission{pendingQueue.length === 1 ? '' : 's'} queued
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#A855F7] hover:underline"
          >
            <span>Open verification board</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="rounded-xl border border-white/[0.1] bg-[#131822] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Overdue &amp; Bottlenecks</span>
            <Clock className="h-4 w-4 text-[#FF4D6D]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span
              className={`font-mono text-2xl font-semibold tabular-nums ${
                overdueTasks.length > 0 ? 'text-[#FF4D6D]' : 'text-[#00E599]'
              }`}
            >
              {overdueTasks.length}
            </span>
            <span className="text-xs text-slate-400">
              overdue · {alerts.length} total alert{alerts.length === 1 ? '' : 's'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('accountability')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#FF4D6D] hover:underline"
          >
            <span>Inspect accountability</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="rounded-xl border border-white/[0.1] bg-[#131822] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Shared Budget &amp; Splits</span>
            <Wallet className="h-4 w-4 text-[#FACC15]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {formatCurrency(totalSpend)}
            </span>
            <span className="text-xs text-slate-400 tabular-nums">
              · {formatCurrency(totalUnsettledAmount)} unsettled
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budget')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#FACC15] hover:underline"
          >
            <span>View settlement matrix</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Verification Queue + Fairness Alerts */}
        <div className="xl:col-span-7 space-y-6">
          {/* Verification Queue */}
          <section className="rounded-xl border border-white/[0.08] bg-[#131822] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/[0.07]">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Proof-of-Work Verification Queue
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Tasks cannot reach Verified Completed without Leader review of submitted artifacts.
                </p>
              </div>
              {activeRole !== 'Team Leader' && pendingQueue.length > 0 && (
                <button
                  type="button"
                  onClick={onSwitchToLeader}
                  className="rounded-lg bg-[#7C3AED] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
                >
                  Switch to Leader to Verify
                </button>
              )}
            </div>

            {pendingQueue.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-300">
                  No submissions awaiting verification in this scope.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Submit proof on any To Do or In Progress task to populate this queue.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {pendingQueue.map((task) => {
                  const assignee = memberMap.get(task.assigneeId);
                  const subject = subjectMap.get(task.subjectId);
                  const deadlineInfo = formatRelativeDeadline(task.deadline, task.status);
                  return (
                    <div
                      key={task.id}
                      className="py-4 first:pt-4 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          {subject && (
                            <span
                              className="font-mono font-semibold"
                              style={{ color: subject.accentHex }}
                            >
                              {subject.code}
                            </span>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-200 font-medium">
                            {assignee?.name}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-semibold text-[#FACC15] tabular-nums">
                            {task.points} pts
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              deadlineInfo.isOverdue
                                ? 'text-[#FF4D6D] font-semibold'
                                : deadlineInfo.isSoon
                                ? 'text-[#FACC15] font-medium'
                                : 'text-slate-400'
                            }
                          >
                            {deadlineInfo.label}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-medium text-white truncate">
                          {task.title}
                        </p>
                        {task.proof && (
                          <p className="mt-1 text-xs text-slate-400 line-clamp-1">
                            Proof note: {task.proof.summaryNote}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenProofModal(task)}
                        className="shrink-0 rounded-lg bg-[#7C3AED] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
                      >
                        {activeRole === 'Team Leader' ? 'Inspect & Verify' : 'View Proof'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Fairness & Bottleneck Alerts */}
          <section className="rounded-xl border border-white/[0.08] bg-[#131822] p-5">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.07]">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Fairness &amp; Bottleneck Alerts
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Automated checks for overdue deliverables, free-riding gaps, and workload skew.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('accountability')}
                className="text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
              >
                Full breakdown
              </button>
            </div>

            {alerts.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm font-medium text-[#00E599]">
                  Balanced workload and zero overdue bottlenecks detected.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {alerts.slice(0, 5).map((alert) => {
                  const tone =
                    alert.severity === 'critical'
                      ? 'text-[#FF4D6D]'
                      : alert.severity === 'warning'
                      ? 'text-[#FACC15]'
                      : 'text-[#A855F7]';

                  const Icon =
                    alert.severity === 'critical' ? ShieldAlert : AlertTriangle;

                  const linkedTask = alert.taskId
                    ? tasks.find((t) => t.id === alert.taskId)
                    : undefined;

                  return (
                    <div
                      key={alert.id}
                      className="py-3.5 first:pt-4 last:pb-1 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${tone}`} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-100">
                            {alert.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {alert.description}
                          </p>
                        </div>
                      </div>

                      {linkedTask && linkedTask.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => onOpenProofModal(linkedTask)}
                          className="shrink-0 rounded-lg border border-[#A855F7]/40 bg-[#7C3AED]/20 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#7C3AED]/35 transition-colors whitespace-nowrap"
                        >
                          Submit Proof
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column (5 cols): Contribution Snapshot + Recent Audit Trail */}
        <div className="xl:col-span-5 space-y-6">
          {/* Contribution Snapshot */}
          <section className="rounded-xl border border-white/[0.08] bg-[#131822] p-5">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.07]">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Verified Contribution Share
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {mode === 'campus'
                    ? 'Objective points credited after proof verification.'
                    : 'Verified workstream output weighted by points.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('accountability')}
                className="text-xs font-semibold text-[#A855F7] hover:underline whitespace-nowrap"
              >
                Matrix
              </button>
            </div>

            {/* Multi-color combined contribution line */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Combined Contribution Line</span>
                <span className="font-mono tabular-nums text-slate-200">{totalVerifiedPoints} verified pts</span>
              </div>
              <div className="h-3 w-full rounded-full bg-white/[0.08] overflow-hidden flex">
                {totalVerifiedPoints > 0 &&
                  contributionStats
                    .filter((row) => row.contributionPercent > 0)
                    .map((row) => (
                      <div
                        key={row.member.id}
                        title={`${row.member.name}: ${row.contributionPercent}% (${row.verifiedPoints} pts)`}
                        className="h-full transition-all duration-300 border-r border-[#0B0E14] last:border-r-0"
                        style={{
                          width: `${row.contributionPercent}%`,
                          backgroundColor: row.member.accentColor,
                        }}
                      />
                    ))}
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {contributionStats.map((row) => {
                const isSkewedHigh = row.contributionPercent > 40;
                const isZero = row.verifiedPoints === 0 && totalVerifiedPoints > 0;
                const lineColor = row.member.accentColor;

                return (
                  <div key={row.member.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold text-[#07090E]"
                          style={{ backgroundColor: lineColor }}
                        >
                          {row.member.initials}
                        </span>
                        <span className="font-medium text-slate-100 truncate">
                          {row.member.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-xs tabular-nums shrink-0">
                        <span className="text-slate-300">
                          {row.verifiedPoints} pts
                        </span>
                        <span className="text-slate-500">·</span>
                        <span
                          className="font-bold"
                          style={{ color: isZero ? '#FF4D6D' : lineColor }}
                        >
                          {row.contributionPercent}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(row.contributionPercent, row.verifiedPoints > 0 ? 4 : 0)}%`,
                          backgroundColor: lineColor,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>
                        {row.completedCount} verified · {row.pendingVerificationCount} pending
                        {isZero ? (
                          <span className="text-[#FF4D6D] font-medium"> · 0 verified</span>
                        ) : isSkewedHigh ? (
                          <span className="text-[#FACC15] font-medium"> · &gt;40% load</span>
                        ) : null}
                      </span>
                      <span className="tabular-nums">
                        On-time: {row.onTimeRate !== null ? `${row.onTimeRate}%` : '—'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent Audit Trail */}
          <section className="rounded-xl border border-white/[0.08] bg-[#131822] p-5">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.07]">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Recent Audit Trail
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Timestamped, actor-attributed activity history.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('audit')}
                className="text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
              >
                View all
              </button>
            </div>

            {scopedLogs.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No audit events recorded for this filter yet.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {scopedLogs.map((log) => {
                  const subj = subjectMap.get(log.subjectId);
                  return (
                    <div key={log.id} className="py-3 first:pt-3.5 last:pb-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span className="truncate">
                          <span className="font-medium text-slate-200">
                            {log.actorName}
                          </span>{' '}
                          · {log.actorRole}
                          {subj ? ` · ${subj.code}` : ''}
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          {formatTimestamp(log.timestamp)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-200 leading-relaxed">
                        {log.summary}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
