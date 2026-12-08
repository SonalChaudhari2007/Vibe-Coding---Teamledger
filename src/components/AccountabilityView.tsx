import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  SubjectWorkspace,
  TaskItem,
  TeamMember,
  WorkspaceMode,
} from '../types/teamledger';
import {
  AccountabilityAlert,
  MemberContributionStats,
  computeMemberContributions,
} from '../utils/ledgerEngine';
import { CircularProgress } from './CircularProgress';

interface AccountabilityViewProps {
  mode: WorkspaceMode;
  selectedSubjectId: string;
  subjects: SubjectWorkspace[];
  members: TeamMember[];
  tasks: TaskItem[];
  contributionStats: MemberContributionStats[];
  totalVerifiedPoints: number;
  alerts: AccountabilityAlert[];
  onSelectSubject: (subjectId: string) => void;
}

export const AccountabilityView: React.FC<AccountabilityViewProps> = ({
  mode,
  selectedSubjectId,
  subjects,
  members,
  tasks,
  contributionStats,
  totalVerifiedPoints,
  alerts,
  onSelectSubject,
}) => {
  const scopeTitle =
    selectedSubjectId === 'all'
      ? mode === 'campus'
        ? 'All Subjects (Global Contribution View)'
        : 'All Workstreams (Global Contribution View)'
      : subjects.find((s) => s.id === selectedSubjectId)?.name ?? 'Selected Scope';

  const matrixBySubject = subjects.map((subject) => {
    const { stats, totalVerifiedPoints: subjVerified } = computeMemberContributions(
      tasks,
      members,
      subject.id
    );
    return {
      subject,
      subjVerified,
      byMemberId: new Map(stats.map((s) => [s.member.id, s])),
    };
  });

  const scopedTasks =
    selectedSubjectId === 'all'
      ? tasks
      : tasks.filter((t) => t.subjectId === selectedSubjectId);
  const totalAssignedPoints = scopedTasks.reduce((sum, t) => sum + t.points, 0);
  const progressPct =
    totalAssignedPoints > 0
      ? Math.round((totalVerifiedPoints / totalAssignedPoints) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="rounded-xl border border-white/[0.08] bg-[#131822] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-white">
            Anti-Blame-Shifting Contribution Engine
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Showing verified output for <span className="text-slate-200 font-medium">{scopeTitle}</span>. Points are credited strictly after proof submission and Leader verification.
          </p>
        </div>
        <div className="flex items-center gap-3.5 shrink-0">
          <div className="text-right font-mono text-xs tabular-nums">
            <div className="text-slate-400">Verified Progress</div>
            <div className="text-white font-semibold mt-0.5">
              <span className="text-[#00E599]">{totalVerifiedPoints}</span> / {totalAssignedPoints} pts
            </div>
          </div>
          <CircularProgress
            percent={progressPct}
            size={56}
            strokeWidth={5}
            color="#00E599"
          />
        </div>
      </div>

      {/* Member Accountability Breakdown Table */}
      <section className="rounded-xl border border-white/[0.08] bg-[#131822] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.07] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-white">
              Member Contribution Ledger
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              {contributionStats.map((row) => (
                <span key={row.member.id} className="inline-flex items-center gap-1.5 text-slate-300">
                  <span
                    className="inline-block h-2 w-4 rounded-xs"
                    style={{ backgroundColor: row.member.accentColor }}
                    aria-hidden="true"
                  />
                  <span>{row.member.name.split(' ')[0]}</span>
                  <span className="font-mono text-[11px] tabular-nums" style={{ color: row.member.accentColor }}>
                    {row.contributionPercent}%
                  </span>
                </span>
              ))}
            </div>
          </div>

          {/* Multi-Color Team Contribution Line */}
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

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400">
                <th className="py-3 px-5">Member</th>
                <th className="py-3 px-4 text-right">Verified Pts</th>
                <th className="py-3 px-4 text-right">Share %</th>
                <th className="py-3 px-4 w-48">Contribution Line</th>
                <th className="py-3 px-4 text-right">Assigned Pts</th>
                <th className="py-3 px-4 text-right">On-Time Rate</th>
                <th className="py-3 px-4 text-right">Revisions</th>
                <th className="py-3 px-5 text-right">Overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {contributionStats.map((row) => {
                const isZero = row.verifiedPoints === 0 && totalVerifiedPoints > 0;
                const lineColor = row.member.accentColor;

                return (
                  <tr key={row.member.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold text-[#0B0E14]"
                          style={{ backgroundColor: lineColor }}
                        >
                          {row.member.initials}
                        </span>
                        <div>
                          <div className="font-medium text-white">{row.member.name}</div>
                          <div className="text-[11px] text-slate-400">{row.member.title}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-white tabular-nums">
                      {row.verifiedPoints}
                    </td>
                    <td
                      className="py-3.5 px-4 text-right font-mono font-bold tabular-nums"
                      style={{ color: isZero ? '#FF4D6D' : lineColor }}
                    >
                      {row.contributionPercent}%
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(row.contributionPercent, row.verifiedPoints > 0 ? 4 : 0)}%`,
                            backgroundColor: lineColor,
                          }}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-300 tabular-nums">
                      {row.assignedPoints}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {row.onTimeRate !== null ? (
                        <span
                          className={
                            row.onTimeRate >= 80 ? 'text-[#00E599] font-semibold' : 'text-[#FACC15] font-semibold'
                          }
                        >
                          {row.onTimeRate}%
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-300 tabular-nums">
                      {row.revisionCount}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                      <span
                        className={
                          row.overdueCount > 0
                            ? 'text-[#FF4D6D] font-bold'
                            : 'text-slate-400'
                        }
                      >
                        {row.overdueCount}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Cross-Subject / Cross-Workstream Matrix */}
      <section className="rounded-xl border border-white/[0.08] bg-[#131822] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              {mode === 'campus'
                ? 'Cross-Subject Contribution Matrix'
                : 'Cross-Workstream Contribution Matrix'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Click any {mode === 'campus' ? 'subject' : 'workstream'} column to isolate its tasks and audit trail.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400">
                <th className="py-3 px-5">Team Member</th>
                {matrixBySubject.map(({ subject }) => (
                  <th key={subject.id} className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onSelectSubject(subject.id)}
                      className="text-left hover:underline"
                    >
                      <span
                        className="block font-mono text-[11px] font-semibold"
                        style={{ color: subject.accentHex }}
                      >
                        {subject.code}
                      </span>
                      <span className="block text-xs text-slate-200">{subject.name}</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {members.map((member) => (
                <tr key={member.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5 font-medium text-white">{member.name}</td>
                  {matrixBySubject.map(({ subject, subjVerified, byMemberId }) => {
                    const cell = byMemberId.get(member.id);
                    const verified = cell?.verifiedPoints ?? 0;
                    const assigned = cell?.assignedPoints ?? 0;
                    const pct = cell?.contributionPercent ?? 0;
                    const isZeroFlag = verified === 0 && subjVerified > 0;

                    return (
                      <td key={subject.id} className="py-3.5 px-4 font-mono tabular-nums">
                        <div className="flex items-baseline gap-2">
                          <span
                            className={
                              isZeroFlag
                                ? 'text-[#FF4D6D] font-bold'
                                : 'text-slate-100 font-semibold'
                            }
                          >
                            {verified} pts
                          </span>
                          <span className="text-[11px] text-slate-400">
                            ({pct}%)
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {assigned} pts assigned
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Fairness & Bottleneck Diagnostics */}
      <section className="rounded-xl border border-white/[0.08] bg-[#131822] p-5">
        <h2 className="font-display text-base font-semibold text-white pb-3 border-b border-white/[0.07]">
          Fairness &amp; Bottleneck Diagnostics ({alerts.length})
        </h2>

        {alerts.length === 0 ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm font-medium text-[#00E599]">
            <CheckCircle2 className="h-4 w-4" />
            <span>No workload skew, zero-point flags, or overdue tasks in this scope.</span>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {alerts.map((alert) => {
              const tone =
                alert.severity === 'critical'
                  ? 'text-[#FF4D6D]'
                  : alert.severity === 'warning'
                  ? 'text-[#FACC15]'
                  : 'text-[#A855F7]';
              const Icon = alert.severity === 'critical' ? ShieldAlert : AlertTriangle;

              return (
                <div key={alert.id} className="py-3.5 flex items-start gap-3">
                  <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${tone}`} />
                  <div>
                    <div className="text-sm font-medium text-slate-100">{alert.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{alert.description}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
