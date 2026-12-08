import { createInitialTeamLedgerState } from '../data/demoData';
import { ModeDataset, TeamLedgerState } from '../types/teamledger';

const STORAGE_KEY = 'teamledger_workspace_v1';

const BOLD_COLOR_MAP: Record<string, string> = {
  '#C4B5FD': '#A855F7',
  '#6EE7B7': '#00E599',
  '#FDE047': '#FACC15',
  '#FDA4AF': '#FF4D6D',
};

const DEMO_BUDGET_CAP_USD_TO_INR: Record<string, { oldCap: number; newCap: number }> = {
  'c-math': { oldCap: 120, newCap: 2500 },
  'c-ml': { oldCap: 240, newCap: 10000 },
  'c-se': { oldCap: 300, newCap: 12000 },
  'i-launch': { oldCap: 1500, newCap: 50000 },
  'i-backend': { oldCap: 2400, newCap: 80000 },
  'i-client': { oldCap: 900, newCap: 30000 },
};

const DEMO_EXPENSE_USD_TO_INR: Record<
  string,
  { oldAmount: number; newAmount: number; shares: { memberId: string; amount: number; percentage?: number }[] }
> = {
  'ce-1': {
    oldAmount: 36,
    newAmount: 1200,
    shares: [
      { memberId: 'c-m1', amount: 300 },
      { memberId: 'c-m2', amount: 300 },
      { memberId: 'c-m3', amount: 300 },
      { memberId: 'c-m4', amount: 300 },
    ],
  },
  'ce-2': {
    oldAmount: 84,
    newAmount: 6800,
    shares: [
      { memberId: 'c-m1', amount: 1700, percentage: 25 },
      { memberId: 'c-m2', amount: 1700, percentage: 25 },
      { memberId: 'c-m3', amount: 1700, percentage: 25 },
      { memberId: 'c-m4', amount: 1700, percentage: 25 },
    ],
  },
  'ce-3': {
    oldAmount: 98,
    newAmount: 5200,
    shares: [
      { memberId: 'c-m1', amount: 1600 },
      { memberId: 'c-m2', amount: 1200 },
      { memberId: 'c-m3', amount: 1200 },
      { memberId: 'c-m4', amount: 1200 },
    ],
  },
  'ce-4': {
    oldAmount: 28,
    newAmount: 1400,
    shares: [
      { memberId: 'c-m1', amount: 350 },
      { memberId: 'c-m2', amount: 350 },
      { memberId: 'c-m3', amount: 350 },
      { memberId: 'c-m4', amount: 350 },
    ],
  },
  'ie-1': {
    oldAmount: 320,
    newAmount: 24000,
    shares: [
      { memberId: 'i-m1', amount: 6000 },
      { memberId: 'i-m2', amount: 6000 },
      { memberId: 'i-m3', amount: 6000 },
      { memberId: 'i-m4', amount: 6000 },
    ],
  },
  'ie-2': {
    oldAmount: 460,
    newAmount: 36000,
    shares: [
      { memberId: 'i-m1', amount: 9000, percentage: 25 },
      { memberId: 'i-m2', amount: 14400, percentage: 40 },
      { memberId: 'i-m3', amount: 5400, percentage: 15 },
      { memberId: 'i-m4', amount: 7200, percentage: 20 },
    ],
  },
  'ie-3': {
    oldAmount: 180,
    newAmount: 12000,
    shares: [
      { memberId: 'i-m1', amount: 3000 },
      { memberId: 'i-m2', amount: 3000 },
      { memberId: 'i-m3', amount: 3000 },
      { memberId: 'i-m4', amount: 3000 },
    ],
  },
};

function upgradeDatasetPaletteAndCurrency(dataset: ModeDataset, migrateCurrency: boolean): ModeDataset {
  return {
    ...dataset,
    members: dataset.members.map((m) => ({
      ...m,
      accentColor: BOLD_COLOR_MAP[m.accentColor] ?? m.accentColor,
    })),
    subjects: dataset.subjects.map((s) => {
      const capUpgrade = migrateCurrency ? DEMO_BUDGET_CAP_USD_TO_INR[s.id] : undefined;
      return {
        ...s,
        accentHex: BOLD_COLOR_MAP[s.accentHex] ?? s.accentHex,
        budgetCap: capUpgrade && s.budgetCap === capUpgrade.oldCap ? capUpgrade.newCap : s.budgetCap,
      };
    }),
    expenses: migrateCurrency
      ? dataset.expenses.map((exp) => {
          const expUpgrade = DEMO_EXPENSE_USD_TO_INR[exp.id];
          if (expUpgrade && exp.amount === expUpgrade.oldAmount) {
            return {
              ...exp,
              amount: expUpgrade.newAmount,
              shares: expUpgrade.shares,
            };
          }
          return exp;
        })
      : dataset.expenses,
    auditLogs: migrateCurrency
      ? dataset.auditLogs.map((log) => {
          if (log.id === 'ca-3' && log.summary.includes('$28.00')) {
            return {
              ...log,
              summary: 'Logged ₹1,400 expense "Capstone Demo Poster Board & Foam Mounts"',
              details: 'Equal Split (₹350 per member) · Paid by Rohan Verma',
            };
          }
          if (log.id === 'ia-2' && log.summary.includes('$180.00')) {
            return {
              ...log,
              summary: 'Logged ₹12,000 expense "On-Site Security Audit Workshop Catering"',
              details: 'Equal Split (₹3,000 per member) · Paid by Elena Vance',
            };
          }
          return {
            ...log,
            summary: log.summary.replace(/\$(\d)/g, '₹$1'),
            details: log.details ? log.details.replace(/\$(\d)/g, '₹$1') : log.details,
          };
        })
      : dataset.auditLogs,
  };
}

export function loadTeamLedgerState(): TeamLedgerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialTeamLedgerState('campus');
    }
    const parsed = JSON.parse(raw) as TeamLedgerState;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.datasets ||
      !parsed.datasets.campus ||
      !parsed.datasets.industry
    ) {
      return createInitialTeamLedgerState('campus');
    }
    const migrateCurrency = parsed.currency !== 'INR';
    return {
      ...parsed,
      currency: 'INR',
      datasets: {
        campus: upgradeDatasetPaletteAndCurrency(parsed.datasets.campus, migrateCurrency),
        industry: upgradeDatasetPaletteAndCurrency(parsed.datasets.industry, migrateCurrency),
      },
    };
  } catch {
    return createInitialTeamLedgerState('campus');
  }
}

export function saveTeamLedgerState(state: TeamLedgerState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetTeamLedgerState(currentMode: TeamLedgerState['mode']): TeamLedgerState {
  const fresh = createInitialTeamLedgerState(currentMode);
  saveTeamLedgerState(fresh);
  return fresh;
}
