import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  ChevronDown,
  ShieldCheck,
  UserCheck,
  Plus,
  GraduationCap,
  Briefcase,
  Layers,
} from 'lucide-react';
import {
  MemberRole,
  NavSection,
  SubjectWorkspace,
  TeamMember,
  WorkspaceMode,
} from '../types/teamledger';

interface TopBarProps {
  mode: WorkspaceMode;
  onChangeMode: (mode: WorkspaceMode) => void;
  activeNav: NavSection;
  subjects: SubjectWorkspace[];
  selectedSubjectId: string;
  onSelectSubject: (subjectId: string) => void;
  members: TeamMember[];
  activeMember: TeamMember;
  activeRole: MemberRole;
  onSelectMember: (memberId: string) => void;
  onToggleRole: (role: MemberRole) => void;
  onOpenNewTask: () => void;
  onOpenMobileMenu: () => void;
}

const NAV_TITLES: Record<NavSection, string> = {
  overview: 'Overview',
  tasks: 'Task Board',
  accountability: 'Accountability & Contributions',
  audit: 'Immutable Audit Log',
  budget: 'Budget & Expense Splits',
};

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  onChangeMode,
  activeNav,
  subjects,
  selectedSubjectId,
  onSelectSubject,
  members,
  activeMember,
  activeRole,
  onSelectMember,
  onToggleRole,
  onOpenNewTask,
  onOpenMobileMenu,
}) => {
  const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMemberDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentSubject = subjects.find((s) => s.id === selectedSubjectId);
  const scopeLabel = currentSubject
    ? currentSubject.name
    : mode === 'campus'
    ? 'All Subjects'
    : 'All Workstreams';

  return (
    <div className="sticky top-0 z-30 bg-[#0B0E14]/90 backdrop-blur-md border-b border-white/[0.08]">
      {/* Primary Top Header */}
      <header className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
        {/* Left: Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open menu"
            className="lg:hidden rounded-lg border border-white/[0.1] bg-[#131822] p-2 text-slate-300 hover:text-white shrink-0"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="hidden sm:inline text-slate-400 whitespace-nowrap shrink-0">
              {NAV_TITLES[activeNav]}
            </span>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">
              /
            </span>
            <span className="font-display font-semibold text-white truncate">
              {scopeLabel}
            </span>
          </div>
        </div>

        {/* Right: Instant Active Member & Role Switcher + Primary CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Member Identity Switcher */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setMemberDropdownOpen((prev) => !prev)}
              aria-expanded={memberDropdownOpen}
              className="flex items-center gap-2.5 rounded-lg border border-white/[0.1] bg-[#131822] px-3 py-1.5 text-sm hover:border-white/[0.2] transition-colors whitespace-nowrap shrink-0"
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold text-[#0B0E14]"
                style={{ backgroundColor: activeMember.accentColor }}
              >
                {activeMember.initials}
              </span>
              <span className="font-medium text-slate-100 max-w-[110px] sm:max-w-none truncate">
                {activeMember.name}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            </button>

            {memberDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-white/[0.12] bg-[#131822] p-2 shadow-2xl z-50">
                <div className="px-2.5 py-1.5 text-xs font-medium text-slate-400">
                  Switch Acting Member (No Login)
                </div>
                <div className="mt-1 space-y-1">
                  {members.map((m) => {
                    const selected = m.id === activeMember.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onSelectMember(m.id);
                          setMemberDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                          selected
                            ? 'bg-white/[0.08] text-white'
                            : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold text-[#0B0E14]"
                            style={{ backgroundColor: m.accentColor }}
                          >
                            {m.initials}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium leading-tight">
                              {m.name}
                            </span>
                            <span className="block truncate text-xs text-slate-400">
                              {m.title}
                            </span>
                          </span>
                        </span>
                        {selected && (
                          <span className="text-xs font-mono font-semibold text-[#00E599] shrink-0">
                            Active
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 1-Click Role Switcher */}
          <div
            className="hidden md:flex items-center rounded-lg border border-white/[0.12] bg-[#131822] p-0.5 shrink-0"
            role="group"
            aria-label="Acting Role Switcher"
          >
            <button
              type="button"
              onClick={() => onToggleRole('Team Leader')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeRole === 'Team Leader'
                  ? 'bg-[#7C3AED] text-white border border-[#A855F7]'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Team Leader</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleRole('Team Member')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeRole === 'Team Member'
                  ? 'bg-[#00E599] text-[#07090E] border border-[#00E599]'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>Team Member</span>
            </button>
          </div>

          {/* Primary Action */}
          <button
            type="button"
            onClick={onOpenNewTask}
            className="flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>New Task</span>
          </button>
        </div>
      </header>

      {/* Workspace Control Strip: Subject/Workstream Switcher + Campus/Industry Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] bg-[#0E121B]/70 px-4 sm:px-6 py-2.5">
        {/* Subject / Workstream Tabs */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0"
          role="tablist"
          aria-label="Subject or Workstream Filter"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedSubjectId === 'all'}
            onClick={() => onSelectSubject('all')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedSubjectId === 'all'
                ? 'bg-white/[0.1] text-white border border-white/[0.14]'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] border border-transparent'
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-slate-400" />
            <span>{mode === 'campus' ? 'All Subjects' : 'All Workstreams'}</span>
          </button>

          {subjects.map((subj) => {
            const isActive = selectedSubjectId === subj.id;
            return (
              <button
                key={subj.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectSubject(subj.id)}
                className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#171E2E] text-white border border-white/[0.16]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <span
                  className="font-mono text-[11px] font-semibold"
                  style={{ color: subj.accentHex }}
                >
                  {subj.code}
                </span>
                <span>{subj.name}</span>
              </button>
            );
          })}
        </div>

        {/* Right side: Mobile Role Toggle + Campus / Industry Toggle */}
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {/* Mobile compact role toggle */}
          <button
            type="button"
            onClick={() =>
              onToggleRole(activeRole === 'Team Leader' ? 'Team Member' : 'Team Leader')
            }
            className={`md:hidden flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeRole === 'Team Leader'
                ? 'border-[#A855F7] bg-[#7C3AED] text-white'
                : 'border-[#00E599] bg-[#00E599] text-[#07090E]'
            }`}
          >
            {activeRole === 'Team Leader' ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <UserCheck className="h-3.5 w-3.5" />
            )}
            <span>{activeRole === 'Team Leader' ? 'Leader' : 'Member'}</span>
          </button>

          {/* Campus / Industry Mode Switch */}
          <div
            className="flex items-center rounded-lg border border-white/[0.12] bg-[#131822] p-0.5 shrink-0"
            role="group"
            aria-label="Workspace Vertical Mode"
          >
            <button
              type="button"
              onClick={() => onChangeMode('campus')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'campus'
                  ? 'bg-[#7C3AED]/25 text-white border border-[#A855F7]/50'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5 text-[#A855F7]" />
              <span>Campus Mode</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('industry')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'industry'
                  ? 'bg-[#00E599]/20 text-white border border-[#00E599]/50'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5 text-[#00E599]" />
              <span>Industry Mode</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
