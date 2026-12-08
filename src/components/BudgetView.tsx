import React, { useMemo } from 'react';
import { ArrowRight, CheckCircle2, Plus, Receipt } from 'lucide-react';
import {
  ExpenseItem,
  SettlementRecord,
  SubjectWorkspace,
  TeamMember,
  WorkspaceMode,
} from '../types/teamledger';
import {
  DebtTransfer,
  MemberBalance,
  formatCurrency,
  formatTimestamp,
} from '../utils/ledgerEngine';
import { CircularProgress } from './CircularProgress';

interface BudgetViewProps {
  mode: WorkspaceMode;
  selectedSubjectId: string;
  subjects: SubjectWorkspace[];
  members: TeamMember[];
  expenses: ExpenseItem[];
  settlements: SettlementRecord[];
  balances: MemberBalance[];
  transfers: DebtTransfer[];
  totalSpend: number;
  onOpenAddExpense: () => void;
  onMarkSettled: (transfer: DebtTransfer) => void;
}

export const BudgetView: React.FC<BudgetViewProps> = ({
  mode,
  selectedSubjectId,
  subjects,
  members,
  expenses,
  settlements,
  balances,
  transfers,
  totalSpend,
  onOpenAddExpense,
  onMarkSettled,
}) => {
  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const scopedSubjects =
    selectedSubjectId === 'all'
      ? subjects
      : subjects.filter((s) => s.id === selectedSubjectId);

  const scopedExpenses =
    selectedSubjectId === 'all'
      ? expenses
      : expenses.filter((e) => e.subjectId === selectedSubjectId);

  const scopedSettlements =
    selectedSubjectId === 'all'
      ? settlements
      : settlements.filter((s) => s.subjectId === selectedSubjectId);

  return (
    <div className="space-y-6">
      {/* Header + Add Expense CTA */}
      <div className="rounded-xl border border-white/[0.08] bg-[#131822] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-white">
            Group Budget &amp; Expense Splitter
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Track {mode === 'campus' ? 'subject' : 'workstream'} budgets, split shared costs equally, by exact amounts, or by percentage, and settle debts in one click.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddExpense}
          className="flex items-center gap-1.5 rounded-lg bg-[#00E599] px-4 py-2 text-xs font-semibold text-[#07090E] hover:bg-[#34F5B2] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Subject Budget Caps & Deadlines */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {scopedSubjects.map((subj) => {
          const spent = expenses
            .filter((e) => e.subjectId === subj.id)
            .reduce((sum, e) => sum + e.amount, 0);
          const pct = Math.min(100, Math.round((spent / subj.budgetCap) * 100));
          const overBudget = spent > subj.budgetCap;

          return (
            <div
              key={subj.id}
              className="rounded-xl border border-white/[0.08] bg-[#131822] p-4 flex items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-semibold" style={{ color: subj.accentHex }}>
                    {subj.code}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    Due {subj.budgetDeadline}
                  </span>
                </div>
                <div className="text-sm font-semibold text-white truncate">{subj.name}</div>
                <div className="font-mono text-xs tabular-nums">
                  <span className={overBudget ? 'text-[#FF4D6D] font-semibold' : 'text-slate-200'}>
                    {formatCurrency(spent)}
                  </span>{' '}
                  <span className="text-slate-400">/ {formatCurrency(subj.budgetCap)} cap</span>
                </div>
              </div>

              <CircularProgress
                percent={pct}
                size={54}
                strokeWidth={5}
                color={overBudget ? '#FF4D6D' : subj.accentHex}
              />
            </div>
          );
        })}
      </div>

      {/* Who Owes Whom Settlement Matrix + Net Balances */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Settlement Transfers (7 cols) */}
        <section className="xl:col-span-7 rounded-xl border border-white/[0.08] bg-[#131822] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Who Owes Whom — Settlement Matrix
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Minimized transfers required to bring all member balances to zero.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-300 tabular-nums">
              Total Spend: {formatCurrency(totalSpend)}
            </span>
          </div>

          {transfers.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center gap-2 text-center">
              <CheckCircle2 className="h-5 w-5 text-[#00E599]" />
              <p className="text-sm font-semibold text-[#00E599]">
                All shared balances are settled!
              </p>
              <p className="text-xs text-slate-400">
                Log a new shared expense to calculate updated split transfers.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {transfers.map((tx) => {
                const from = memberMap.get(tx.fromMemberId);
                const to = memberMap.get(tx.toMemberId);

                return (
                  <div
                    key={tx.id}
                    className="py-3.5 first:pt-2 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 text-sm min-w-0">
                      <span className="font-semibold text-[#FF4D6D] truncate">
                        {from?.name}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                      <span className="font-semibold text-[#00E599] truncate">
                        {to?.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-semibold text-white tabular-nums">
                        {formatCurrency(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onMarkSettled(tx)}
                        className="rounded-lg bg-[#00E599] px-3 py-1.5 text-xs font-semibold text-[#07090E] hover:bg-[#34F5B2] transition-colors whitespace-nowrap"
                      >
                        Mark Settled
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Recorded Settlements */}
          {scopedSettlements.length > 0 && (
            <div className="pt-4 border-t border-white/[0.07]">
              <h3 className="text-xs font-medium text-slate-400 mb-2">
                Settled Transfers ({scopedSettlements.length})
              </h3>
              <div className="space-y-1.5">
                {scopedSettlements.map((stl) => {
                  const from = memberMap.get(stl.fromMemberId);
                  const to = memberMap.get(stl.toMemberId);
                  return (
                    <div
                      key={stl.id}
                      className="flex items-center justify-between text-xs text-slate-400 py-1"
                    >
                      <span>
                        {from?.name} paid {to?.name} ·{' '}
                        <span className="text-slate-500">
                          recorded by {stl.settledByName}
                        </span>
                      </span>
                      <span className="font-mono font-semibold text-[#00E599] tabular-nums">
                        {formatCurrency(stl.amount)} · Settled
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Member Net Balances (5 cols) */}
        <section className="xl:col-span-5 rounded-xl border border-white/[0.08] bg-[#131822] p-5 space-y-4">
          <div className="pb-3 border-b border-white/[0.07]">
            <h2 className="font-display text-base font-semibold text-white">
              Member Net Balances
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Paid minus split share across this scope.
            </p>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {balances.map((b) => {
              const isPositive = b.netBalance > 0.01;
              const isNegative = b.netBalance < -0.01;

              return (
                <div
                  key={b.member.id}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold text-[#0B0E14]"
                      style={{ backgroundColor: b.member.accentColor }}
                    >
                      {b.member.initials}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">
                        {b.member.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                        Paid {formatCurrency(b.totalPaid)} · Share{' '}
                        {formatCurrency(b.totalShare)}
                      </div>
                    </div>
                  </div>

                  <div className="text-right font-mono text-xs font-bold tabular-nums shrink-0">
                    {isPositive ? (
                      <span className="text-[#00E599]">
                        +{formatCurrency(b.netBalance)} owed
                      </span>
                    ) : isNegative ? (
                      <span className="text-[#FF4D6D]">
                        {formatCurrency(b.netBalance)} owes
                      </span>
                    ) : (
                      <span className="text-slate-400">{formatCurrency(0)} settled</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Expense Ledger Table */}
      <section className="rounded-xl border border-white/[0.08] bg-[#131822] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#FACC15]" />
            <span>Logged Shared Expenses ({scopedExpenses.length})</span>
          </h2>
        </div>

        {scopedExpenses.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-300">No expenses logged in this scope yet.</p>
            <button
              type="button"
              onClick={onOpenAddExpense}
              className="mt-3 rounded-lg bg-[#00E599] px-4 py-2 text-xs font-semibold text-[#07090E] hover:bg-[#34F5B2]"
            >
              Add First Expense
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400">
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Description &amp; Category</th>
                  <th className="py-3 px-4">Paid By</th>
                  <th className="py-3 px-4">Split Method</th>
                  <th className="py-3 px-5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {scopedExpenses.map((exp) => {
                  const subj = subjectMap.get(exp.subjectId);
                  const payer = memberMap.get(exp.paidById);
                  const splitLabel =
                    exp.splitMethod === 'equal'
                      ? 'Equal Split'
                      : exp.splitMethod === 'exact'
                      ? 'Exact Amount'
                      : 'Percentage Split';

                  return (
                    <tr key={exp.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5 font-mono text-slate-400 tabular-nums whitespace-nowrap">
                        {exp.date}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold whitespace-nowrap">
                        {subj ? (
                          <span style={{ color: subj.accentHex }}>{subj.code}</span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-white">{exp.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {exp.category} · Logged by {exp.createdByName} (
                          {formatTimestamp(exp.createdAt)})
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-200">
                        {payer?.name}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-medium text-[#A855F7]">
                        {splitLabel}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-semibold text-white tabular-nums whitespace-nowrap">
                        {formatCurrency(exp.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
