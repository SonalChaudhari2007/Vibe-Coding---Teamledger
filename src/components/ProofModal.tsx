import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  MemberRole,
  ProofSubmission,
  SubjectWorkspace,
  TaskItem,
  TeamMember,
} from '../types/teamledger';
import { formatTimestamp } from '../utils/ledgerEngine';

export interface ProofSubmitPayload {
  deliverableUrl: string;
  summaryNote: string;
  previewType: ProofSubmission['previewType'];
  previewDataUrl?: string;
}

interface ProofModalProps {
  task: TaskItem | null;
  blockedNotice?: string;
  subject?: SubjectWorkspace;
  assignee?: TeamMember;
  activeRole: MemberRole;
  onSwitchToLeader: () => void;
  onClose: () => void;
  onSubmitProof: (taskId: string, payload: ProofSubmitPayload) => void;
  onApproveProof: (taskId: string, comment: string) => void;
  onRequestRevision: (taskId: string, feedback: string) => void;
}

const PREVIEW_PRESETS: {
  id: ProofSubmission['previewType'];
  label: string;
}[] = [
  { id: 'none', label: 'Link Only' },
  { id: 'wireframe_pr', label: 'PR / Code Diff' },
  { id: 'lab_snapshot', label: 'Model / Metrics' },
  { id: 'slide_deck', label: 'Doc / Slide Deck' },
  { id: 'receipt_scan', label: 'Photo / Receipt' },
];

const ArtifactPreviewCard: React.FC<{
  previewType: ProofSubmission['previewType'];
  previewDataUrl?: string;
  deliverableUrl: string;
}> = ({ previewType, previewDataUrl, deliverableUrl }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (previewType === 'none') return null;

  if ((previewType === 'upload' || previewType === 'url') && previewDataUrl && !imgFailed) {
    return (
      <div className="rounded-lg border border-white/[0.1] bg-[#0B0E14] overflow-hidden">
        <img
          src={previewDataUrl}
          alt="Submitted deliverable preview"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="max-h-48 w-full object-contain bg-[#090C11]"
        />
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-white/[0.1] bg-[#0B0E14] p-3.5">
      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2.5">
        <span className="flex items-center gap-1.5 font-medium text-slate-200">
          {previewType === 'wireframe_pr' ? (
            <FileCode2 className="h-3.5 w-3.5 text-[#00E599]" />
          ) : previewType === 'lab_snapshot' ? (
            <Layers className="h-3.5 w-3.5 text-[#A855F7]" />
          ) : (
            <ImageIcon className="h-3.5 w-3.5 text-[#FACC15]" />
          )}
          <span>
            {previewType === 'wireframe_pr'
              ? 'Pull Request & Test Checks Snapshot'
              : previewType === 'lab_snapshot'
              ? 'Evaluation Matrix & Benchmark Snapshot'
              : previewType === 'slide_deck'
              ? 'Document / Presentation Export Preview'
              : 'Artifact Photo / Receipt Preview'}
          </span>
        </span>
        <span className="font-mono text-slate-500 truncate max-w-[180px]">
          {deliverableUrl || 'attached'}
        </span>
      </div>

      {/* Crisp domain-authentic preview */}
      {previewType === 'wireframe_pr' && (
        <div className="space-y-1.5 font-mono text-[11px]">
          <div className="flex items-center justify-between text-[#00E599] bg-[#00E599]/15 rounded px-2.5 py-1">
            <span>+ 184 additions · - 22 deletions</span>
            <span>CI Checks: 4/4 Passed</span>
          </div>
          <div className="text-slate-400 px-1">
            src/routes/telemetry.ts · tests/telemetry.spec.ts
          </div>
        </div>
      )}

      {previewType === 'lab_snapshot' && (
        <div className="grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
          <div className="rounded bg-white/[0.04] p-2">
            <div className="text-slate-400">Macro F1</div>
            <div className="text-[#00E599] font-semibold mt-0.5">94.8%</div>
          </div>
          <div className="rounded bg-white/[0.04] p-2">
            <div className="text-slate-400">Val Loss</div>
            <div className="text-[#A855F7] font-semibold mt-0.5">0.142</div>
          </div>
          <div className="rounded bg-white/[0.04] p-2">
            <div className="text-slate-400">Samples</div>
            <div className="text-[#FACC15] font-semibold mt-0.5">1,800</div>
          </div>
        </div>
      )}

      {(previewType === 'slide_deck' || previewType === 'receipt_scan' || imgFailed) && (
        <div className="flex items-center justify-between rounded bg-white/[0.04] px-3 py-2.5 text-xs text-slate-300">
          <span>Attached visual proof artifact verified for inspection.</span>
          <span className="font-mono text-[11px] text-[#A855F7]">PDF / PNG</span>
        </div>
      )}
    </div>
  );
};

export const ProofModal: React.FC<ProofModalProps> = ({
  task,
  blockedNotice,
  subject,
  assignee,
  activeRole,
  onSwitchToLeader,
  onClose,
  onSubmitProof,
  onApproveProof,
  onRequestRevision,
}) => {
  const [deliverableUrl, setDeliverableUrl] = useState('');
  const [summaryNote, setSummaryNote] = useState('');
  const [previewType, setPreviewType] = useState<ProofSubmission['previewType']>('wireframe_pr');
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [reviewComment, setReviewComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resubmitting, setResubmitting] = useState(false);

  useEffect(() => {
    if (!task) return;
    setError(null);
    setReviewComment('');
    setResubmitting(false);

    if (task.proof && (task.status === 'pending_verification' || task.status === 'completed')) {
      setDeliverableUrl(task.proof.deliverableUrl);
      setSummaryNote(task.proof.summaryNote);
      setPreviewType(task.proof.previewType);
      setPreviewDataUrl(task.proof.previewDataUrl ?? '');
    } else {
      setDeliverableUrl('');
      setSummaryNote('');
      setPreviewType('wireframe_pr');
      setPreviewDataUrl('');
    }
  }, [task]);

  if (!task) return null;

  const isSubmissionMode =
    task.status === 'todo' || task.status === 'in_progress' || resubmitting;
  const isVerificationMode = task.status === 'pending_verification' && !resubmitting;
  const isCompletedMode = task.status === 'completed';

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setError('Screenshot preview must be under 1 MB to keep local storage lightweight.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewType('upload');
        setPreviewDataUrl(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitProofForm = (e: React.FormEvent) => {
    e.preventDefault();
    const urlTrimmed = deliverableUrl.trim();
    if (!urlTrimmed) {
      setError('Deliverable link or photo/model URL is required before submitting.');
      return;
    }
    try {
      const parsed = new URL(urlTrimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setError('URL must start with https:// or http://');
        return;
      }
    } catch {
      setError('Please enter a valid deliverable URL (e.g. https://github.com/...).');
      return;
    }

    if (summaryNote.trim().length < 8) {
      setError('Please enter a clear work summary note (at least 8 characters).');
      return;
    }

    onSubmitProof(task.id, {
      deliverableUrl: urlTrimmed,
      summaryNote: summaryNote.trim(),
      previewType,
      previewDataUrl: previewDataUrl.trim() || undefined,
    });
    onClose();
  };

  const handleApprove = () => {
    if (activeRole !== 'Team Leader') {
      setError('Only a Team Leader can approve proof and credit points.');
      return;
    }
    onApproveProof(task.id, reviewComment.trim() || 'Deliverable verified against criteria.');
    onClose();
  };

  const handleRevision = () => {
    if (activeRole !== 'Team Leader') {
      setError('Only a Team Leader can request revisions.');
      return;
    }
    if (reviewComment.trim().length < 5) {
      setError('Please provide explicit feedback explaining what needs revision.');
      return;
    }
    onRequestRevision(task.id, reviewComment.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="proof-modal-title"
    >
      <div className="my-auto w-full max-w-xl rounded-xl border border-white/[0.12] bg-[#131822] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              {subject && (
                <span className="font-mono font-semibold" style={{ color: subject.accentHex }}>
                  {subject.code}
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span>{assignee?.name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#FACC15] tabular-nums">{task.points} pts</span>
            </div>
            <h2 id="proof-modal-title" className="mt-1 font-display text-base font-semibold text-white">
              {isSubmissionMode
                ? 'Submit Completion Proof'
                : isVerificationMode
                ? 'Inspect & Verify Completion Proof'
                : 'Verified Completion Proof'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close proof modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.07] hover:text-white shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Blocked direct completion notice */}
          {blockedNotice && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#FACC15]/45 bg-[#FACC15]/15 px-3.5 py-2.5 text-xs text-[#FACC15]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{blockedNotice}</span>
            </div>
          )}

          {/* Task title summary */}
          <div className="rounded-lg border border-white/[0.07] bg-[#0B0E14] px-3.5 py-2.5">
            <div className="text-xs font-medium text-slate-400">Task Deliverable</div>
            <div className="mt-0.5 text-sm font-medium text-white">{task.title}</div>
          </div>

          {error && (
            <div className="rounded-lg border border-[#FF4D6D]/45 bg-[#FF4D6D]/15 px-3 py-2 text-xs text-[#FF4D6D]">
              {error}
            </div>
          )}

          {/* SUBMISSION MODE */}
          {isSubmissionMode && (
            <form onSubmit={handleSubmitProofForm} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Deliverable Link or Photo/Model URL <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  type="url"
                  value={deliverableUrl}
                  onChange={(e) => setDeliverableUrl(e.target.value)}
                  placeholder="https://github.com/org/repo/pull/42 or Google Doc / Figma link"
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs font-mono text-white placeholder:text-slate-500 focus:border-[#A855F7] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Work Summary Note <span className="text-[#FF4D6D]">*</span>
                </label>
                <textarea
                  rows={3}
                  value={summaryNote}
                  onChange={(e) => setSummaryNote(e.target.value)}
                  placeholder="Describe what was built, tested, or documented for verification..."
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#A855F7] focus:outline-none"
                />
              </div>

              {/* Optional Screenshot / Artifact Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-300">
                    Optional Screenshot / Artifact Preview
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-[#A855F7] hover:underline">
                    <Upload className="h-3 w-3" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PREVIEW_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setPreviewType(preset.id);
                        if (preset.id !== 'upload' && preset.id !== 'url') {
                          setPreviewDataUrl('');
                        }
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                        previewType === preset.id
                          ? 'border-[#A855F7] bg-[#7C3AED] text-white'
                          : 'border-white/[0.08] bg-[#0B0E14] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <ArtifactPreviewCard
                  previewType={previewType}
                  previewDataUrl={previewDataUrl}
                  deliverableUrl={deliverableUrl}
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
                  className="rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9] transition-colors"
                >
                  Submit for Verification
                </button>
              </div>
            </form>
          )}

          {/* VERIFICATION OR COMPLETED INSPECTION MODE */}
          {!isSubmissionMode && task.proof && (
            <div className="space-y-4">
              <div className="rounded-lg border border-white/[0.08] bg-[#0B0E14] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400">
                    Submitted by{' '}
                    <span className="font-medium text-white">
                      {task.proof.submittedByName}
                    </span>{' '}
                    ({task.proof.submittedByRole})
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    {formatTimestamp(task.proof.submittedAt)}
                    {task.proof.isLateSubmission && (
                      <span className="ml-2 text-[#FF4D6D] font-semibold">(Late)</span>
                    )}
                  </span>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-slate-400">
                    Deliverable Link
                  </div>
                  <a
                    href={task.proof.deliverableUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-mono text-[#A855F7] hover:underline break-all"
                  >
                    <span>{task.proof.deliverableUrl}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-slate-400">
                    Work Summary
                  </div>
                  <p className="mt-0.5 text-xs text-slate-200 leading-relaxed">
                    {task.proof.summaryNote}
                  </p>
                </div>

                <ArtifactPreviewCard
                  previewType={task.proof.previewType}
                  previewDataUrl={task.proof.previewDataUrl}
                  deliverableUrl={task.proof.deliverableUrl}
                />
              </div>

              {/* Completed Badge Info */}
              {isCompletedMode && task.proof.reviewedByName && (
                <div className="flex items-start gap-2.5 rounded-lg border border-[#00E599]/45 bg-[#00E599]/15 px-3.5 py-3 text-xs text-[#00E599]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">
                      Approved &amp; {task.points} pts credited by {task.proof.reviewedByName} (
                      {task.proof.reviewedByRole})
                    </div>
                    {task.proof.reviewComment && (
                      <div className="mt-0.5 text-slate-200">
                        Note: {task.proof.reviewComment}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Leader Verification Controls */}
              {isVerificationMode && (
                <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                  {activeRole !== 'Team Leader' ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#A855F7]/40 bg-[#7C3AED]/15 px-3.5 py-3 text-xs">
                      <span className="text-slate-200">
                        Awaiting Team Leader verification. You can update your proof or switch to Leader role to review.
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setResubmitting(true)}
                          className="rounded-md border border-white/[0.15] px-2.5 py-1 text-xs font-medium text-white hover:bg-white/[0.06]"
                        >
                          Update Proof
                        </button>
                        <button
                          type="button"
                          onClick={onSwitchToLeader}
                          className="inline-flex items-center gap-1 rounded-md bg-[#7C3AED] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Switch to Leader</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Leader Review Feedback (Required if requesting revision)
                        </label>
                        <textarea
                          rows={2}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Add approval note or specific changes needed..."
                          className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#A855F7] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={handleRevision}
                          className="flex items-center gap-1.5 rounded-lg border border-[#FF4D6D]/50 bg-[#FF4D6D]/18 px-3.5 py-2 text-xs font-semibold text-[#FF4D6D] hover:bg-[#FF4D6D]/28 transition-colors"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Request Revision</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleApprove}
                          className="flex items-center gap-1.5 rounded-lg bg-[#00E599] px-4 py-2 text-xs font-semibold text-[#07090E] hover:bg-[#34F5B2] transition-colors"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve &amp; Credit {task.points} pts</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Previous Revision History */}
              {task.proofHistory.length > 0 && (
                <div className="pt-3 border-t border-white/[0.08] space-y-2">
                  <div className="text-xs font-medium text-slate-400">
                    Prior Revision History ({task.proofHistory.length})
                  </div>
                  {task.proofHistory.map((prev) => (
                    <div
                      key={prev.id}
                      className="rounded-lg border border-white/[0.06] bg-[#0B0E14] px-3 py-2 text-[11px] text-slate-400"
                    >
                      <div className="flex justify-between">
                        <span>{prev.submittedByName}</span>
                        <span className="font-mono">{formatTimestamp(prev.submittedAt)}</span>
                      </div>
                      {prev.reviewComment && (
                        <div className="mt-1 text-[#FF4D6D]">
                          Leader feedback: {prev.reviewComment}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
