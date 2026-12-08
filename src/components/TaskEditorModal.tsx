import React, { useState, useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import {
  MemberRole,
  SubjectWorkspace,
  TaskItem,
  TaskPriority,
  TeamMember,
  WorkspaceMode,
} from '../types/teamledger';

export interface TaskFormPayload {
  subjectId: string;
  title: string;
  description: string;
  assigneeId: string;
  deadline: string;
  priority: TaskPriority;
  points: number;
}

interface TaskEditorModalProps {
  isOpen: boolean;
  mode: WorkspaceMode;
  activeRole: MemberRole;
  editingTask: TaskItem | null;
  subjects: SubjectWorkspace[];
  members: TeamMember[];
  defaultSubjectId: string;
  defaultAssigneeId: string;
  onSwitchToLeader: () => void;
  onClose: () => void;
  onSave: (payload: TaskFormPayload, existingTaskId?: string) => void;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const TaskEditorModal: React.FC<TaskEditorModalProps> = ({
  isOpen,
  mode,
  activeRole,
  editingTask,
  subjects,
  members,
  defaultSubjectId,
  defaultAssigneeId,
  onSwitchToLeader,
  onClose,
  onSave,
}) => {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState(members[0]?.id ?? '');
  const [deadlineLocal, setDeadlineLocal] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [points, setPoints] = useState<string>('20');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingTask) {
      setSubjectId(editingTask.subjectId);
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setAssigneeId(editingTask.assigneeId);
      setDeadlineLocal(toDatetimeLocalValue(editingTask.deadline));
      setPriority(editingTask.priority);
      setPoints(String(editingTask.points));
    } else {
      setSubjectId(
        defaultSubjectId !== 'all' ? defaultSubjectId : subjects[0]?.id ?? ''
      );
      setTitle('');
      setDescription('');
      setAssigneeId(defaultAssigneeId || members[0]?.id || '');
      const twoDaysLater = new Date(Date.now() + 48 * 3600 * 1000);
      setDeadlineLocal(toDatetimeLocalValue(twoDaysLater.toISOString()));
      setPriority('high');
      setPoints('20');
    }
  }, [isOpen, editingTask, defaultSubjectId, defaultAssigneeId, subjects, members]);

  if (!isOpen) return null;

  const isLeader = activeRole === 'Team Leader';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLeader) {
      setError('Switch to Team Leader role to create or edit tasks.');
      return;
    }
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    if (!deadlineLocal) {
      setError('Valid deadline date and time are required.');
      return;
    }
    const parsedDeadline = new Date(deadlineLocal);
    if (Number.isNaN(parsedDeadline.getTime())) {
      setError('Deadline format is invalid.');
      return;
    }
    const parsedPoints = Number(points);
    if (!Number.isFinite(parsedPoints) || parsedPoints < 5 || parsedPoints > 100) {
      setError('Weightage points must be between 5 and 100.');
      return;
    }

    onSave(
      {
        subjectId,
        title: title.trim(),
        description: description.trim() || 'Deliverable tracked with proof-of-work.',
        assigneeId,
        deadline: parsedDeadline.toISOString(),
        priority,
        points: Math.round(parsedPoints),
      },
      editingTask?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-editor-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-white/[0.12] bg-[#131822] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div>
            <h2 id="task-editor-title" className="font-display text-base font-semibold text-white">
              {editingTask ? 'Edit Task & Deadline' : 'Create New Task'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Changes are automatically attributed in the Audit Log.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.07] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!isLeader && (
          <div className="mx-5 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#FACC15]/40 bg-[#FACC15]/15 px-3.5 py-2.5 text-xs text-[#FACC15]">
            <span>Only Team Leaders can create or edit task definitions and deadlines.</span>
            <button
              type="button"
              onClick={onSwitchToLeader}
              className="inline-flex items-center gap-1 rounded-md bg-[#7C3AED] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#6D28D9]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Switch to Leader</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-[#FF4D6D]/45 bg-[#FF4D6D]/15 px-3 py-2 text-xs text-[#FF4D6D]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Task Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={!isLeader}
              placeholder="e.g., Implement OAuth token verification & unit tests"
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#A855F7] focus:outline-none disabled:opacity-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {mode === 'campus' ? 'Subject / Course' : 'Workstream'}
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                disabled={!isLeader}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-white focus:border-[#A855F7] focus:outline-none disabled:opacity-50"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Assignee
              </label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                disabled={!isLeader}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-white focus:border-[#A855F7] focus:outline-none disabled:opacity-50"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-1">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                disabled={!isLeader}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-white focus:border-[#A855F7] focus:outline-none disabled:opacity-50"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div className="sm:col-span-1">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Weightage Points
              </label>
              <input
                type="number"
                min={5}
                max={100}
                step={5}
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                disabled={!isLeader}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs font-mono text-white tabular-nums focus:border-[#A855F7] focus:outline-none disabled:opacity-50"
              />
            </div>

            <div className="sm:col-span-1">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Deadline
              </label>
              <input
                type="datetime-local"
                value={deadlineLocal}
                onChange={(e) => setDeadlineLocal(e.target.value)}
                disabled={!isLeader}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-2.5 py-2 text-xs font-mono text-white focus:border-[#A855F7] focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Acceptance Criteria / Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={!isLeader}
              placeholder="Specify expected deliverable format (PR, Figma link, lab report, test coverage)..."
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#A855F7] focus:outline-none disabled:opacity-50"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/[0.1] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.05]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isLeader}
              className="rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-40 transition-colors"
            >
              {editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
