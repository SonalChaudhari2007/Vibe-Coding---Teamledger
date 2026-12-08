import React, { useState, useMemo } from 'react';
import { Lock, Search } from 'lucide-react';
import {
  AuditActionType,
  AuditLogEntry,
  SubjectWorkspace,
  TeamMember,
} from '../types/teamledger';
import { formatTimestamp } from '../utils/ledgerEngine';

interface AuditLogViewProps {
  auditLogs: AuditLogEntry[];
  subjects: SubjectWorkspace[];
  members: TeamMember[];
  selectedSubjectId: string;
}

const ACTION_LABELS: Record<AuditActionType, { label: string; color: string }> = {
  TASK_CREATED: { label: 'Task Created', color: '#A855F7' },
  TASK_EDITED: { label: 'Task Edited', color: '#A855F7' },
  DEADLINE_CHANGED: { label: 'Deadline Changed', color: '#FACC15' },
  TASK_REASSIGNED: { label: 'Task Reassigned', color: '#FACC15' },
  TASK_STATUS_MOVED: { label: 'Status Changed', color: '#38BDF8' },
  TASK_DELETED: { label: 'Task Deleted', color: '#FF4D6D' },
  PROOF_SUBMITTED: { label: 'Proof Submitted', color: '#A855F7' },
  PROOF_APPROVED: { label: 'Proof Verified', color: '#00E599' },
  REVISION_REQUESTED: { label: 'Revision Requested', color: '#FF4D6D' },
  EXPENSE_ADDED: { label: 'Expense Logged', color: '#FACC15' },
  EXPENSE_SETTLED: { label: 'Balance Settled', color: '#00E599' },
};

export const AuditLogView: React.FC<AuditLogViewProps> = ({
  auditLogs,
  subjects,
  members,
  selectedSubjectId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [actorFilter, setActorFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (
        selectedSubjectId !== 'all' &&
        entry.subjectId !== selectedSubjectId &&
        entry.subjectId !== 'global'
      ) {
        return false;
      }
      if (actorFilter !== 'all' && entry.actorId !== actorFilter) return false;
      if (actionFilter !== 'all' && entry.actionType !== actionFilter) return false;
      if (q) {
        const hay = `${entry.summary} ${entry.details ?? ''} ${entry.actorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [auditLogs, selectedSubjectId, actorFilter, actionFilter, searchQuery]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-white/[0.08] bg-[#131822] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg font-semibold text-white flex items-center gap-2">
            <span>Immutable Activity &amp; Audit Log</span>
            <Lock className="h-4 w-4 text-[#A855F7]" />
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Append-only history stamped automatically with the acting member name and role. Entries cannot be altered or deleted.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
          {filteredLogs.length} record{filteredLogs.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#131822] p-3.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter audit summaries, actors, or feedback..."
            className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] pl-8 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#A855F7] focus:outline-none"
          />
        </div>

        <select
          value={actorFilter}
          onChange={(e) => setActorFilter(e.target.value)}
          aria-label="Filter by Actor"
          className="rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-slate-200 focus:border-[#A855F7] focus:outline-none"
        >
          <option value="all">All Actors</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          aria-label="Filter by Action Type"
          className="rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-slate-200 focus:border-[#A855F7] focus:outline-none"
        >
          <option value="all">All Action Types</option>
          {Object.entries(ACTION_LABELS).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>
      </div>

      {/* Log Table */}
      <div className="rounded-xl border border-white/[0.08] bg-[#131822] overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No audit records match your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400">
                  <th className="py-3 px-5">Timestamp</th>
                  <th className="py-3 px-4">Acting Member &amp; Role</th>
                  <th className="py-3 px-4">Scope</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-5">Event Summary &amp; Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {filteredLogs.map((entry) => {
                  const subj = subjectMap.get(entry.subjectId);
                  const meta = ACTION_LABELS[entry.actionType];

                  return (
                    <tr key={entry.id} className="hover:bg-white/[0.02] align-top">
                      <td className="py-3.5 px-5 font-mono text-slate-400 tabular-nums whitespace-nowrap">
                        {formatTimestamp(entry.timestamp)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-white">{entry.actorName}</div>
                        <div
                          className={`text-[11px] font-medium ${
                            entry.actorRole === 'Team Leader'
                              ? 'text-[#A855F7]'
                              : 'text-[#00E599]'
                          }`}
                        >
                          {entry.actorRole}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold whitespace-nowrap">
                        {subj ? (
                          <span style={{ color: subj.accentHex }}>{subj.code}</span>
                        ) : (
                          <span className="text-slate-400">GLOBAL</span>
                        )}
                      </td>
                      <td
                        className="py-3.5 px-4 font-semibold whitespace-nowrap"
                        style={{ color: meta.color }}
                      >
                        {meta.label}
                      </td>
                      <td className="py-3.5 px-5 min-w-[260px]">
                        <div className="text-slate-100 leading-relaxed">{entry.summary}</div>
                        {entry.details && (
                          <div className="mt-1 text-[11px] text-slate-400">
                            {entry.details}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
