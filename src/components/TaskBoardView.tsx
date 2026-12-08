import React, { useState, useMemo } from 'react';
import {
  Search,
  Columns3,
  List,
  Pencil,
  Trash2,
  Play,
  FileCheck2,
  CheckCircle2,
  Lock,
  ExternalLink,
  AlertCircle,
  Plus,
} from 'lucide-react';
import {
  MemberRole,
  SubjectWorkspace,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TeamMember,
} from '../types/teamledger';
import { formatRelativeDeadline } from '../utils/ledgerEngine';

interface TaskBoardViewProps {
  tasks: TaskItem[];
  subjects: SubjectWorkspace[];
  members: TeamMember[];
  selectedSubjectId: string;
  activeRole: MemberRole;
  onMoveStatus: (task: TaskItem, targetStatus: TaskStatus) => void;
  onOpenProofModal: (task: TaskItem, blockedNotice?: string) => void;
  onOpenEditTask: (task: TaskItem) => void;
  onRequestDeleteTask: (task: TaskItem) => void;
  onOpenNewTask: () => void;
}

const COLUMNS: {
  id: TaskStatus;
  label: string;
  accentHex: string;
  emptyHint: string;
}[] = [
  {
    id: 'todo',
    label: 'To Do',
    accentHex: '#38BDF8',
    emptyHint: 'No queued tasks.',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    accentHex: '#FACC15',
    emptyHint: 'No active tasks.',
  },
  {
    id: 'pending_verification',
    label: 'Pending Verification',
    accentHex: '#A855F7',
    emptyHint: 'No proofs awaiting review.',
  },
  {
    id: 'completed',
    label: 'Verified Completed',
    accentHex: '#00E599',
    emptyHint: 'No verified tasks yet.',
  },
];

const PRIORITY_STYLES: Record<TaskPriority, { label: string; color: string }> = {
  low: { label: 'Low', color: '#38BDF8' },
  medium: { label: 'Medium', color: '#A855F7' },
  high: { label: 'High', color: '#FACC15' },
  critical: { label: 'Critical', color: '#FF4D6D' },
};

export const TaskBoardView: React.FC<TaskBoardViewProps> = ({
  tasks,
  subjects,
  members,
  selectedSubjectId,
  activeRole,
  onMoveStatus,
  onOpenProofModal,
  onOpenEditTask,
  onRequestDeleteTask,
  onOpenNewTask,
}) => {
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (selectedSubjectId !== 'all' && t.subjectId !== selectedSubjectId) return false;
      if (assigneeFilter !== 'all' && t.assigneeId !== assigneeFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (q) {
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchDesc = t.description.toLowerCase().includes(q);
        const subj = subjectMap.get(t.subjectId);
        const matchSubj =
          subj &&
          (subj.name.toLowerCase().includes(q) || subj.code.toLowerCase().includes(q));
        if (!matchTitle && !matchDesc && !matchSubj) return false;
      }
      return true;
    });
  }, [tasks, selectedSubjectId, assigneeFilter, priorityFilter, searchQuery, subjectMap]);

  const handleAttemptDirectComplete = (task: TaskItem) => {
    if (!task.proof) {
      onOpenProofModal(
        task,
        'Completion blocked: TeamLedger requires a deliverable link and work summary before any task can be verified as Completed.'
      );
      return;
    }
    onMoveStatus(task, 'completed');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#131822] p-3.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks or subject code..."
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] pl-8 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#A855F7] focus:outline-none"
            />
          </div>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            aria-label="Filter by Assignee"
            className="rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-slate-200 focus:border-[#A855F7] focus:outline-none"
          >
            <option value="all">All Members</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by Priority"
            className="rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-slate-200 focus:border-[#A855F7] focus:outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className="flex items-center rounded-lg border border-white/[0.1] bg-[#0B0E14] p-0.5"
            role="group"
            aria-label="Board Layout Mode"
          >
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'kanban'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              <span>Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNewTask}
            className="flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {/* Empty global state */}
      {filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#131822] p-12 text-center">
          <p className="text-sm font-medium text-slate-200">
            No tasks match your current filters.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Clear search filters or create a new task for this workspace.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setAssigneeFilter('all');
              setPriorityFilter('all');
            }}
            className="mt-4 rounded-lg border border-white/[0.12] bg-white/[0.05] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.1] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'kanban' ? (
        /* Kanban Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);

            return (
              <div
                key={col.id}
                className="rounded-xl border border-white/[0.08] bg-[#0F141D] p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between px-1 pb-2 border-b border-white/[0.07]">
                  <h3
                    className="font-display text-xs font-semibold tracking-wide"
                    style={{ color: col.accentHex }}
                  >
                    {col.label}
                  </h3>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {colTasks.length}
                  </span>
                </div>

                {colTasks.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    {col.emptyHint}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {colTasks.map((task) => {
                      const assignee = memberMap.get(task.assigneeId);
                      const subject = subjectMap.get(task.subjectId);
                      const deadlineInfo = formatRelativeDeadline(
                        task.deadline,
                        task.status
                      );
                      const prio = PRIORITY_STYLES[task.priority];
                      const latestRevision =
                        task.status === 'in_progress' && task.proofHistory.length > 0
                          ? task.proofHistory[task.proofHistory.length - 1]
                          : undefined;

                      return (
                        <article
                          key={task.id}
                          className="rounded-lg border border-white/[0.08] bg-[#131822] p-3.5 hover:border-white/[0.16] transition-colors space-y-3"
                        >
                          {/* Quiet unboxed metadata line */}
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-1.5 min-w-0 truncate">
                              {subject && (
                                <span
                                  className="font-mono font-semibold"
                                  style={{ color: subject.accentHex }}
                                >
                                  {subject.code}
                                </span>
                              )}
                              <span className="text-slate-600" aria-hidden="true">
                                ·
                              </span>
                              <span style={{ color: prio.color }}>{prio.label}</span>
                              <span className="text-slate-600" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-mono font-semibold text-[#FACC15] tabular-nums">
                                {task.points} pts
                              </span>
                            </div>

                            {activeRole === 'Team Leader' && (
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onOpenEditTask(task)}
                                  aria-label={`Edit ${task.title}`}
                                  title="Edit task & deadline"
                                  className="rounded p-1 text-slate-400 hover:bg-white/[0.07] hover:text-white transition-colors"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRequestDeleteTask(task)}
                                  aria-label={`Delete ${task.title}`}
                                  title="Delete task"
                                  className="rounded p-1 text-slate-400 hover:bg-[#FF4D6D]/20 hover:text-[#FF4D6D] transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Title & Description */}
                          <div>
                            <h4 className="text-sm font-semibold text-white leading-snug">
                              {task.title}
                            </h4>
                            <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                              {task.description}
                            </p>
                          </div>

                          {/* Revision feedback callout if returned by leader */}
                          {latestRevision?.reviewComment && (
                            <div className="rounded-md border border-[#FF4D6D]/40 bg-[#FF4D6D]/15 px-2.5 py-2 text-[11px] text-[#FF4D6D]">
                              <span className="font-semibold">Revision requested:</span>{' '}
                              {latestRevision.reviewComment}
                            </div>
                          )}

                          {/* Assignee & Deadline */}
                          <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              {assignee && (
                                <span
                                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[10px] font-bold text-[#07090E]"
                                  style={{ backgroundColor: assignee.accentColor }}
                                >
                                  {assignee.initials}
                                </span>
                              )}
                              <span className="text-slate-300 truncate">
                                {assignee?.name}
                              </span>
                            </div>

                            <span
                              className={`font-mono text-[11px] tabular-nums shrink-0 ${
                                deadlineInfo.isOverdue
                                  ? 'text-[#FF4D6D] font-bold'
                                  : deadlineInfo.isSoon
                                  ? 'text-[#FACC15] font-semibold'
                                  : 'text-slate-400'
                              }`}
                            >
                              {deadlineInfo.label}
                            </span>
                          </div>

                          {/* Action Footer */}
                          <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center gap-2">
                            {task.status === 'todo' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onMoveStatus(task, 'in_progress')}
                                  className="flex items-center gap-1 rounded-md border border-[#FACC15]/40 bg-[#FACC15]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#FACC15] hover:bg-[#FACC15]/25 transition-colors whitespace-nowrap"
                                >
                                  <Play className="h-3 w-3" />
                                  <span>Start</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenProofModal(task)}
                                  className="flex items-center gap-1 rounded-md bg-[#7C3AED] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
                                >
                                  <FileCheck2 className="h-3 w-3" />
                                  <span>Submit Proof</span>
                                </button>
                              </>
                            )}

                            {task.status === 'in_progress' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onOpenProofModal(task)}
                                  className="flex-1 flex items-center justify-center gap-1.5 rounded-md bg-[#7C3AED] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
                                >
                                  <FileCheck2 className="h-3.5 w-3.5" />
                                  <span>Submit Proof</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAttemptDirectComplete(task)}
                                  title="Requires proof of work"
                                  className="flex items-center gap-1 rounded-md border border-white/[0.12] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors whitespace-nowrap"
                                >
                                  <Lock className="h-3 w-3" />
                                  <span>Complete</span>
                                </button>
                              </>
                            )}

                            {task.status === 'pending_verification' && (
                              <button
                                type="button"
                                onClick={() => onOpenProofModal(task)}
                                className="w-full flex items-center justify-center gap-1.5 rounded-md bg-[#7C3AED] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
                              >
                                <FileCheck2 className="h-3.5 w-3.5" />
                                <span>
                                  {activeRole === 'Team Leader'
                                    ? 'Inspect & Verify Proof'
                                    : 'View Submitted Proof'}
                                </span>
                              </button>
                            )}

                            {task.status === 'completed' && (
                              <button
                                type="button"
                                onClick={() => onOpenProofModal(task)}
                                className="w-full flex items-center justify-center gap-1.5 rounded-md border border-[#00E599]/50 bg-[#00E599]/18 px-3 py-1.5 text-[11px] font-semibold text-[#00E599] hover:bg-[#00E599]/28 transition-colors whitespace-nowrap"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Verified Proof</span>
                                <ExternalLink className="h-3 w-3 opacity-85" />
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* High-Density Tabular List View */
        <div className="rounded-xl border border-white/[0.08] bg-[#131822] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400">
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Task</th>
                  <th className="py-3 px-4">Assignee</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Deadline</th>
                  <th className="py-3 px-4 text-right">Points</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {filteredTasks.map((task) => {
                  const subj = subjectMap.get(task.subjectId);
                  const assignee = memberMap.get(task.assigneeId);
                  const deadlineInfo = formatRelativeDeadline(task.deadline, task.status);
                  const prio = PRIORITY_STYLES[task.priority];
                  const col = COLUMNS.find((c) => c.id === task.status);

                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono whitespace-nowrap">
                        {subj ? (
                          <span style={{ color: subj.accentHex }}>{subj.code}</span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 max-w-[280px]">
                        <div className="font-medium text-white truncate">
                          {task.title}
                        </div>
                        {task.revisionCount > 0 && task.status !== 'completed' && (
                          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#FF4D6D] font-medium">
                            <AlertCircle className="h-3 w-3" />
                            <span>{task.revisionCount} revision(s)</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-200">
                        {assignee?.name}
                      </td>
                      <td
                        className="py-3 px-4 whitespace-nowrap font-semibold"
                        style={{ color: prio.color }}
                      >
                        {prio.label}
                      </td>
                      <td
                        className={`py-3 px-4 font-mono tabular-nums whitespace-nowrap ${
                          deadlineInfo.isOverdue
                            ? 'text-[#FF4D6D] font-bold'
                            : deadlineInfo.isSoon
                            ? 'text-[#FACC15] font-semibold'
                            : 'text-slate-400'
                        }`}
                      >
                        {deadlineInfo.label}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#FACC15]">
                        {task.points}
                      </td>
                      <td
                        className="py-3 px-4 font-semibold whitespace-nowrap"
                        style={{ color: col?.accentHex }}
                      >
                        {col?.label}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenProofModal(task)}
                            className="rounded border border-[#A855F7]/40 bg-[#7C3AED]/25 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#7C3AED]/45 transition-colors"
                          >
                            {task.status === 'pending_verification'
                              ? activeRole === 'Team Leader'
                                ? 'Verify'
                                : 'View Proof'
                              : task.status === 'completed'
                              ? 'Proof'
                              : 'Submit Proof'}
                          </button>

                          {activeRole === 'Team Leader' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenEditTask(task)}
                                aria-label={`Edit ${task.title}`}
                                className="rounded p-1 text-slate-400 hover:text-white"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRequestDeleteTask(task)}
                                aria-label={`Delete ${task.title}`}
                                className="rounded p-1 text-slate-400 hover:text-[#FF4D6D]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
