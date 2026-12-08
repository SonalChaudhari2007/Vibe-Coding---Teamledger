import React from 'react';
import {
  LayoutDashboard,
  KanbanSquare,
  Scale,
  History,
  Wallet,
  RotateCcw,
  GraduationCap,
  Briefcase,
  X,
} from 'lucide-react';
import { NavSection, WorkspaceMode } from '../types/teamledger';

interface SidebarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  mode: WorkspaceMode;
  pendingReviewCount: number;
  overdueCount: number;
  unsettledCount: number;
  onRequestReset: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'tasks', label: 'Task Board', icon: KanbanSquare },
  { id: 'accountability', label: 'Accountability', icon: Scale },
  { id: 'audit', label: 'Audit Log', icon: History },
  { id: 'budget', label: 'Budget & Splits', icon: Wallet },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  onSelectNav,
  mode,
  pendingReviewCount,
  overdueCount,
  unsettledCount,
  onRequestReset,
  mobileOpen,
  onCloseMobile,
}) => {
  const content = (
    <div className="flex h-full flex-col justify-between bg-[#0E121B] border-r border-white/[0.08] px-4 py-5 select-none">
      <div>
        {/* Brand Wordmark */}
        <div className="flex items-center justify-between px-2 pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/25">
              <Scale className="h-4 w-4" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-white block leading-none">
                TeamLedger
              </span>
              <span className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                {mode === 'campus' ? (
                  <>
                    <GraduationCap className="h-3.5 w-3.5 text-[#A855F7]" />
                    <span>Campus Workspace</span>
                  </>
                ) : (
                  <>
                    <Briefcase className="h-3.5 w-3.5 text-[#00E599]" />
                    <span>Industry Workspace</span>
                  </>
                )}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-2 text-slate-400 hover:bg-white/[0.06] hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="Workspace Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            let countLabel: string | null = null;
            let countTone = 'text-slate-400';

            if (item.id === 'tasks' && (pendingReviewCount > 0 || overdueCount > 0)) {
              countLabel = `${pendingReviewCount + overdueCount}`;
              countTone = overdueCount > 0 ? 'text-[#FF4D6D] font-semibold' : 'text-[#FACC15] font-semibold';
            } else if (item.id === 'budget' && unsettledCount > 0) {
              countLabel = `${unsettledCount}`;
              countTone = 'text-[#FF4D6D] font-semibold';
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#7C3AED]/20 text-white border border-[#A855F7]/45'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive ? 'text-[#A855F7]' : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {countLabel && (
                  <span className={`font-mono text-xs tabular-nums ${countTone}`}>
                    {countLabel}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Workspace Controls */}
      <div className="border-t border-white/[0.08] pt-4 space-y-3">
        <div className="px-2 text-xs text-slate-400 leading-relaxed">
          All edits, proof reviews, and expenses are stamped to the active member &amp; saved locally.
        </div>
        <button
          type="button"
          onClick={onRequestReset}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.1] bg-[#131822] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white transition-colors whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
          <span>Reset Demo Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
