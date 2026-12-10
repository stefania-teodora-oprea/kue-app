import React, { useState } from 'react';
import {
  Menu,
  Search,
  ListFilter,
  X,
  Calendar as CalendarIcon,
  Table2,
  Trash2,
  ArrowLeft,
} from 'lucide-react';
import { ActiveFilters, ActiveView, Group, StatusLabel, Workspace } from '../types';
import { formatLongDate } from '../utils/dateUtils';

interface TopHeaderProps {
  workspace: Workspace;
  activeView: ActiveView;
  searchQuery: string;
  filters: ActiveFilters;
  statusLabels: StatusLabel[];
  groups: Group[];
  deletedCount: number;
  onOpenMobileMenu: () => void;
  onChangeView: (view: ActiveView) => void;
  onSearchChange: (q: string) => void;
  onOpenFilterModal: () => void;
  onClearStatusFilter: () => void;
  onClearDateFilter: () => void;
  onClearGroupFilter: () => void;
  onClearAllFilters: () => void;
  onRenameWorkspace: (name: string) => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  workspace,
  activeView,
  searchQuery,
  filters,
  statusLabels,
  groups,
  deletedCount,
  onOpenMobileMenu,
  onChangeView,
  onSearchChange,
  onOpenFilterModal,
  onClearStatusFilter,
  onClearDateFilter,
  onClearGroupFilter,
  onClearAllFilters,
  onRenameWorkspace,
}) => {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(workspace.name);

  const isTrashView = activeView === 'trash';

  const activeFilterCount =
    (filters.statusIds.length > 0 ? 1 : 0) +
    (filters.groupIds.length > 0 ? 1 : 0) +
    (filters.dateStart ? 1 : 0);

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== workspace.name) {
      onRenameWorkspace(trimmed);
    }
    setEditingTitle(false);
  };

  return (
    <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#141724]/95 backdrop-blur-md border-b border-[#E8E7EE] dark:border-[#24293D] shadow-[0_2px_10px_-4px_rgba(41,44,73,0.06)]">
      <div className="px-4 sm:px-6 lg:px-8 h-16 lg:h-[78px] flex items-center justify-between gap-3">
        {/* Left: Mobile Hamburger + Context-Aware Title & Nav */}
        <div className="flex items-center gap-3 sm:gap-6 lg:gap-8 min-w-0">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 -ml-1.5 rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F4F3F9] dark:hover:bg-[#1F2438]"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {isTrashView ? (
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#EEF0FF] dark:bg-[#232747] text-[#8183FF] flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <span className="text-[17px] sm:text-[19px] font-bold text-[#1A1B20] dark:text-white truncate">
                  Deleted Items
                </span>
                {deletedCount > 0 && (
                  <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded-full bg-[#F1F5F9] dark:bg-[#232840] text-[#64748B] dark:text-[#CBD5E1] shrink-0">
                    {deletedCount}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onChangeView('calendar')}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#6161FF] dark:hover:text-[#A5A7FF] hover:bg-[#F4F3F9] dark:hover:bg-[#1E2235] transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to {workspace.name}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Editable Workspace Title */}
              <div className="min-w-0">
                {editingTitle ? (
                  <input
                    autoFocus
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={commitTitle}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitTitle();
                      if (e.key === 'Escape') {
                        setTitleDraft(workspace.name);
                        setEditingTitle(false);
                      }
                    }}
                    className="text-[17px] sm:text-[19px] font-bold text-[#8183FF] bg-[#F4F3F9] dark:bg-[#1E2235] px-2.5 py-0.5 rounded-lg border border-[#8183FF] outline-none w-40 sm:w-52"
                  />
                ) : (
                  <button
                    onClick={() => {
                      setTitleDraft(workspace.name);
                      setEditingTitle(true);
                    }}
                    title="Click to rename workspace"
                    className="text-[17px] sm:text-[19px] font-bold text-[#8183FF] hover:text-[#6161FF] truncate max-w-[140px] sm:max-w-[220px] text-left transition-colors cursor-text"
                  >
                    {workspace.name}
                  </button>
                )}
              </div>

              {/* Desktop View Tabs (Main Table / Calendar) */}
              <nav className="hidden md:flex items-center gap-6 h-full" aria-label="Board Views">
                <button
                  onClick={() => onChangeView('table')}
                  className={`relative py-2 text-[14px] font-medium transition-colors cursor-pointer ${
                    activeView === 'table'
                      ? 'text-[#8183FF] font-semibold'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white'
                  }`}
                >
                  Main Table
                  {activeView === 'table' && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#8183FF]" />
                  )}
                </button>
                <button
                  onClick={() => onChangeView('calendar')}
                  className={`relative py-2 text-[14px] font-medium transition-colors cursor-pointer ${
                    activeView === 'calendar'
                      ? 'text-[#8183FF] font-semibold'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white'
                  }`}
                >
                  Calendar
                  {activeView === 'calendar' && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#8183FF]" />
                  )}
                </button>
              </nav>
            </>
          )}
        </div>

        {/* Right: Search Input (+ Filter Funnel on Board Views only) */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={isTrashView ? 'Search deleted items...' : 'Search...'}
              className="w-36 sm:w-56 lg:w-[270px] pl-10 pr-8 py-2 sm:py-2.5 rounded-[12px] bg-[#F4F3F9] dark:bg-[#1D2133] text-[13.5px] text-[#1A1B20] dark:text-white placeholder:text-[#94A3B8] border border-transparent focus:border-[#8183FF]/50 focus:bg-white dark:focus:bg-[#191D2E] focus:ring-2 focus:ring-[#8183FF]/15 outline-none transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 p-0.5 rounded-full text-[#94A3B8] hover:text-[#475569] dark:hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {!isTrashView && (
            <button
              onClick={onOpenFilterModal}
              className={`relative p-2.5 rounded-[12px] border transition-all cursor-pointer ${
                activeFilterCount > 0
                  ? 'bg-[#EEF0FF] dark:bg-[#24284A] border-[#8183FF]/40 text-[#6161FF] dark:text-[#A5A7FF]'
                  : 'bg-transparent border-transparent hover:bg-[#F4F3F9] dark:hover:bg-[#1D2133] text-[#475569] dark:text-[#CBD5E1]'
              }`}
              title={`Filter ${activeView === 'calendar' ? 'Calendar' : 'Main Table'}`}
              aria-label="Open filters"
            >
              <ListFilter className="w-4.5 h-4.5" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-[#8183FF] text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Mobile View Switcher Bar (< md) — Only on Board Views */}
      {!isTrashView && (
        <div className="flex md:hidden items-center px-4 pb-2.5 gap-2">
          <button
            onClick={() => onChangeView('table')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-[13px] font-semibold transition-all ${
              activeView === 'table'
                ? 'bg-[#8183FF] text-white shadow-sm'
                : 'bg-[#F4F3F9] dark:bg-[#1D2133] text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Main Table</span>
          </button>
          <button
            onClick={() => onChangeView('calendar')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-[13px] font-semibold transition-all ${
              activeView === 'calendar'
                ? 'bg-[#8183FF] text-white shadow-sm'
                : 'bg-[#F4F3F9] dark:bg-[#1D2133] text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Calendar</span>
          </button>
        </div>
      )}

      {/* Active Filter Chips Strip — Scoped to Current View (Hidden on Trash) */}
      {!isTrashView &&
        (filters.statusIds.length > 0 || filters.dateStart || filters.groupIds.length > 0) && (
          <div className="px-4 sm:px-6 lg:px-8 py-2 bg-[#FAF9FF] dark:bg-[#171B2B] border-t border-[#ECEBF5] dark:border-[#24293D] flex flex-wrap items-center gap-2 text-[12px]">
            <span className="text-[#64748B] dark:text-[#94A3B8] font-medium">
              {activeView === 'calendar' ? 'Calendar filters:' : 'Table filters:'}
            </span>

            {filters.statusIds.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#232842] border border-[#8183FF]/30 text-[#475569] dark:text-[#E2E8F0] shadow-xs">
                <span className="font-semibold text-[#6161FF] dark:text-[#A5A7FF]">Status:</span>
                <span>
                  {filters.statusIds
                    .map((id) => statusLabels.find((s) => s.id === id)?.label || id)
                    .join(', ')}
                </span>
                <button
                  onClick={onClearStatusFilter}
                  className="ml-0.5 p-0.5 rounded-full hover:bg-[#F1F5F9] dark:hover:bg-[#32395B] cursor-pointer"
                  aria-label="Clear status filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {filters.groupIds.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#232842] border border-[#8183FF]/30 text-[#475569] dark:text-[#E2E8F0] shadow-xs">
                <span className="font-semibold text-[#6161FF] dark:text-[#A5A7FF]">Group:</span>
                <span>
                  {filters.groupIds
                    .map((id) => groups.find((g) => g.id === id)?.name || id)
                    .join(', ')}
                </span>
                <button
                  onClick={onClearGroupFilter}
                  className="ml-0.5 p-0.5 rounded-full hover:bg-[#F1F5F9] dark:hover:bg-[#32395B] cursor-pointer"
                  aria-label="Clear group filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {filters.dateStart && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#232842] border border-[#8183FF]/30 text-[#475569] dark:text-[#E2E8F0] shadow-xs">
                <span className="font-semibold text-[#6161FF] dark:text-[#A5A7FF]">Date:</span>
                <span>
                  {formatLongDate(filters.dateStart)}
                  {filters.dateEnd && filters.dateEnd !== filters.dateStart
                    ? ` – ${formatLongDate(filters.dateEnd)}`
                    : ''}
                </span>
                <button
                  onClick={onClearDateFilter}
                  className="ml-0.5 p-0.5 rounded-full hover:bg-[#F1F5F9] dark:hover:bg-[#32395B] cursor-pointer"
                  aria-label="Clear date filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            <button
              type="button"
              onClick={onClearAllFilters}
              className="ml-auto text-[11.5px] font-semibold text-[#8183FF] hover:underline cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}
    </header>
  );
};
