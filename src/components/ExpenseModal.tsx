import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import {
  ExpenseShare,
  SplitMethod,
  SubjectWorkspace,
  TeamMember,
  WorkspaceMode,
} from '../types/teamledger';
import { buildEqualShares, formatCurrency } from '../utils/ledgerEngine';

export interface ExpenseFormPayload {
  subjectId: string;
  title: string;
  category: string;
  amount: number;
  paidById: string;
  date: string;
  splitMethod: SplitMethod;
  shares: ExpenseShare[];
}

interface ExpenseModalProps {
  isOpen: boolean;
  mode: WorkspaceMode;
  subjects: SubjectWorkspace[];
  members: TeamMember[];
  defaultSubjectId: string;
  defaultPayerId: string;
  onClose: () => void;
  onSave: (payload: ExpenseFormPayload) => void;
}

const CAMPUS_CATEGORIES = [
  'Printing & Binding',
  'Hardware Components',
  'Lab Software & Compute',
  'Event Materials',
  'Research & Datasets',
];

const INDUSTRY_CATEGORIES = [
  'Cloud & APIs',
  'Design Assets',
  'Client Hospitality',
  'Hardware & Testing',
  'Software Licenses',
];

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  mode,
  subjects,
  members,
  defaultSubjectId,
  defaultPayerId,
  onClose,
  onSave,
}) => {
  const categories = mode === 'campus' ? CAMPUS_CATEGORIES : INDUSTRY_CATEGORIES;

  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(categories[0]);
  const [amountStr, setAmountStr] = useState('1000');
  const [paidById, setPaidById] = useState(defaultPayerId);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('equal');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [exactInputs, setExactInputs] = useState<Record<string, string>>({});
  const [pctInputs, setPctInputs] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSubjectId(defaultSubjectId !== 'all' ? defaultSubjectId : subjects[0]?.id ?? '');
    setTitle('');
    setCategory(mode === 'campus' ? CAMPUS_CATEGORIES[0] : INDUSTRY_CATEGORIES[0]);
    setAmountStr('1000');
    setPaidById(defaultPayerId || members[0]?.id || '');
    setDate(new Date().toISOString().slice(0, 10));
    setSplitMethod('equal');
    setSelectedIds(members.map((m) => m.id));

    const equalPct = Math.floor(100 / Math.max(1, members.length));
    const remPct = 100 - equalPct * members.length;
    const defaultPerMember = Math.round((1000 / Math.max(1, members.length)) * 100) / 100;
    const initExact: Record<string, string> = {};
    const initPct: Record<string, string> = {};
    members.forEach((m, idx) => {
      initExact[m.id] = String(defaultPerMember);
      initPct[m.id] = String(equalPct + (idx < remPct ? 1 : 0));
    });
    setExactInputs(initExact);
    setPctInputs(initPct);
  }, [isOpen, defaultSubjectId, defaultPayerId, subjects, members, mode]);

  if (!isOpen) return null;

  const totalAmount = Number(amountStr);
  const validAmount = Number.isFinite(totalAmount) && totalAmount > 0;

  const exactSum = members.reduce((sum, m) => sum + (Number(exactInputs[m.id]) || 0), 0);
  const pctSum = members.reduce((sum, m) => sum + (Number(pctInputs[m.id]) || 0), 0);

  const toggleParticipant = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Expense description is required.');
      return;
    }
    if (!validAmount) {
      setError('Expense amount must be greater than ₹0.00.');
      return;
    }

    let shares: ExpenseShare[] = [];

    if (splitMethod === 'equal') {
      if (selectedIds.length === 0) {
        setError('Select at least one team member to split equally.');
        return;
      }
      shares = buildEqualShares(totalAmount, selectedIds);
    } else if (splitMethod === 'exact') {
      if (Math.abs(exactSum - totalAmount) > 0.015) {
        setError(
          `Exact split amounts must sum to ${formatCurrency(totalAmount)} (currently ${formatCurrency(
            exactSum
          )}).`
        );
        return;
      }
      shares = members
        .map((m) => ({
          memberId: m.id,
          amount: Math.round((Number(exactInputs[m.id]) || 0) * 100) / 100,
        }))
        .filter((s) => s.amount > 0);
    } else {
      if (Math.abs(pctSum - 100) > 0.01) {
        setError(`Percentage split must equal 100% (currently ${pctSum.toFixed(1)}%).`);
        return;
      }
      const totalCents = Math.round(totalAmount * 100);
      let allocatedCents = 0;
      const nonZero = members.filter((m) => (Number(pctInputs[m.id]) || 0) > 0);
      shares = nonZero.map((m, idx) => {
        const pct = Number(pctInputs[m.id]) || 0;
        const cents =
          idx === nonZero.length - 1
            ? totalCents - allocatedCents
            : Math.round((totalCents * pct) / 100);
        allocatedCents += cents;
        return {
          memberId: m.id,
          amount: cents / 100,
          percentage: pct,
        };
      });
    }

    onSave({
      subjectId,
      title: title.trim(),
      category,
      amount: Math.round(totalAmount * 100) / 100,
      paidById,
      date,
      splitMethod,
      shares,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="my-auto w-full max-w-lg rounded-xl border border-white/[0.12] bg-[#131822] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div>
            <h2 id="expense-modal-title" className="font-display text-base font-semibold text-white">
              Add Shared Expense
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Automatically updates Who Owes Whom balances and Audit Log.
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="rounded-lg border border-[#FF4D6D]/45 bg-[#FF4D6D]/15 px-3 py-2 text-xs text-[#FF4D6D]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Expense Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Binding & Color Report Printing"
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#00E599] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {mode === 'campus' ? 'Subject' : 'Workstream'}
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-white focus:border-[#00E599] focus:outline-none"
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
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-white focus:border-[#00E599] focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Amount (₹)
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs font-mono text-white tabular-nums focus:border-[#00E599] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Paid By
              </label>
              <select
                value={paidById}
                onChange={(e) => setPaidById(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-3 py-2 text-xs text-white focus:border-[#00E599] focus:outline-none"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E14] px-2.5 py-2 text-xs font-mono text-white focus:border-[#00E599] focus:outline-none"
              />
            </div>
          </div>

          {/* Split Method Selector */}
          <div className="space-y-3 pt-1">
            <label className="block text-xs font-medium text-slate-300">
              Split Method
            </label>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-white/[0.1] bg-[#0B0E14] p-1">
              {(
                [
                  { id: 'equal', label: 'Equal Split' },
                  { id: 'exact', label: 'Exact Amount' },
                  { id: 'percentage', label: 'Percentage Split' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSplitMethod(tab.id)}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    splitMethod === tab.id
                      ? 'bg-white/[0.1] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Split Breakdown Inputs */}
            <div className="rounded-lg border border-white/[0.08] bg-[#0B0E14] p-3 space-y-2.5">
              {splitMethod === 'equal' && (
                <>
                  {members.map((m) => {
                    const checked = selectedIds.includes(m.id);
                    const perPerson =
                      checked && validAmount && selectedIds.length > 0
                        ? totalAmount / selectedIds.length
                        : 0;
                    return (
                      <label
                        key={m.id}
                        className="flex items-center justify-between text-xs cursor-pointer py-0.5"
                      >
                        <span className="flex items-center gap-2 text-slate-200">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleParticipant(m.id)}
                            className="accent-[#00E599]"
                          />
                          <span>{m.name}</span>
                        </span>
                        <span className="font-mono text-slate-400 tabular-nums">
                          {formatCurrency(perPerson)}
                        </span>
                      </label>
                    );
                  })}
                </>
              )}

              {splitMethod === 'exact' && (
                <>
                  {members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-slate-200">{m.name}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-500 font-mono">₹</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={exactInputs[m.id] ?? '0'}
                          onChange={(e) =>
                            setExactInputs((prev) => ({
                              ...prev,
                              [m.id]: e.target.value,
                            }))
                          }
                          className="w-24 rounded border border-white/[0.1] bg-[#131822] px-2 py-1 text-right font-mono text-white tabular-nums focus:border-[#00E599] focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-white/[0.07] flex justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-slate-400">Allocated Total</span>
                    <span
                      className={
                        validAmount && Math.abs(exactSum - totalAmount) <= 0.015
                          ? 'text-[#00E599]'
                          : 'text-[#FF4D6D]'
                      }
                    >
                      {formatCurrency(exactSum)} / {formatCurrency(validAmount ? totalAmount : 0)}
                    </span>
                  </div>
                </>
              )}

              {splitMethod === 'percentage' && (
                <>
                  {members.map((m) => {
                    const pct = Number(pctInputs[m.id]) || 0;
                    const calcShare = validAmount ? (totalAmount * pct) / 100 : 0;
                    return (
                      <div key={m.id} className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-slate-200">{m.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                            ({formatCurrency(calcShare)})
                          </span>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="1"
                            value={pctInputs[m.id] ?? '0'}
                            onChange={(e) =>
                              setPctInputs((prev) => ({
                                ...prev,
                                [m.id]: e.target.value,
                              }))
                            }
                            className="w-16 rounded border border-white/[0.1] bg-[#131822] px-2 py-1 text-right font-mono text-white tabular-nums focus:border-[#00E599] focus:outline-none"
                          />
                          <span className="text-slate-400 font-mono">%</span>
                        </div>
                      </div>
                    );
                  })}
                  <div className="pt-2 border-t border-white/[0.07] flex justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-slate-400">Percentage Sum</span>
                    <span
                      className={
                        Math.abs(pctSum - 100) <= 0.01 ? 'text-[#00E599]' : 'text-[#FF4D6D]'
                      }
                    >
                      {pctSum.toFixed(0)}% / 100%
                    </span>
                  </div>
                </>
              )}
            </div>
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
              className="rounded-lg bg-[#00E599] px-4 py-2 text-xs font-semibold text-[#07090E] hover:bg-[#34F5B2] transition-colors"
            >
              Log Expense
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
