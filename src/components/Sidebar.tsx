import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Moon,
  Sun,
  MoreHorizontal,
  ChevronDown,
  ChevronRight,
  Layers,
  RotateCcw,
  X,
  Table2,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { ActiveView, Workspace } from '../types';
import { KueLogo } from './KueLogo';

interface SidebarProps {
  workspaces: Workspace[];
  activeWorkspaceId: string;
  activeView: ActiveView;
  deletedCount: number;
  darkMode: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogoClick: () => void;
  onSelectWorkspace: (workspaceId: string) => void;
  onOpenNewProject: () => void;
  onNavigateView: (view: ActiveView) => void;
  onToggleDarkMode: () => void;
  onResetDemo: () => void;
  onRenameWorkspace: (workspaceId: string, name: string) => void;
  onDeleteWorkspace: (workspaceId: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  workspaces,
  activeWorkspaceId,
  activeView,
  deletedCount,
  darkMode,
  mobileOpen,
  onCloseMobile,
  onLogoClick,
  onSelectWorkspace,
  onOpenNewProject,
  onNavigateView,
  onToggleDarkMode,
  onResetDemo,
  onRenameWorkspace,
  onDeleteWorkspace,
}) => {
  const [expandedWorkspaces, setExpandedWorkspaces] = useState<Record<string, boolean>>({});
  const [menuWorkspaceId, setMenuWorkspaceId] = useState<string | null>(null);
  const [editingWsId, setEditingWsId] = useState<string | null>(null);
  const [editWsName, setEditWsName] = useState('');

  const toggleExpand = (wsId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedWorkspaces((prev) => ({ ...prev, [wsId]: !prev[wsId] }));
  };

  const commitRename = (wsId: string) => {
    const trimmed = editWsName.trim();
    if (trimmed) {
      onRenameWorkspace(wsId, trimmed);
    }
    setEditingWsId(null);
  };

  const sidebarContent = (
    <aside className="flex flex-col h-full w-[256px] bg-[#F8FAFC] dark:bg-[#141724] border-r border-[#E8E7EE] dark:border-[#24293D] select-none shrink-0">
      {/* Brand Header */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between">
        <button
          onClick={() => {
            onLogoClick();
            onCloseMobile();
          }}
          className="flex items-center gap-3 text-left group focus:outline-none"
        >
          <KueLogo
            size={36}
            className="shrink-0 shadow-[0_6px_14px_-4px_rgba(129,131,255,0.55)] rounded-[10px] transition-transform duration-200 group-hover:scale-105"
          />
          <div className="min-w-0">
            <div className="text-[16px] font-bold tracking-tight text-[#1A1B20] dark:text-white leading-tight">
              Kue App
            </div>
            <div className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] leading-tight mt-0.5">
              Management Hub
            </div>
          </div>
        </button>

        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:bg-[#E8E7EE]/70 dark:hover:bg-[#24293D]"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary CTA: + New Project */}
      <div className="px-4 pb-5">
        <button
          onClick={() => {
            onOpenNewProject();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#8183FF] hover:bg-[#6E70F5] active:scale-[0.99] text-white text-[13.5px] font-semibold shadow-[0_8px_18px_-4px_rgba(129,131,255,0.55)] transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New Workspace</span>
        </button>
      </div>

      {/* Workspaces List */}
      <div className="flex-1 overflow-y-auto px-3 pb-16 space-y-1">
        <div className="px-2 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">
          Workspaces
        </div>
        {workspaces.map((ws) => {
          const isActive = ws.id === activeWorkspaceId && activeView !== 'trash';
          const isExpanded = !!expandedWorkspaces[ws.id];

          return (
            <div key={ws.id} className="relative">
              <div
                onClick={() => {
                  onSelectWorkspace(ws.id);
                  if (activeView === 'trash') onNavigateView('calendar');
                  onCloseMobile();
                }}
                className={`group flex items-center justify-between px-3 py-2.5 rounded-[12px] cursor-pointer transition-colors ${isActive
                  ? 'bg-[#EEF0FF] dark:bg-[#232747] text-[#6161FF] dark:text-[#A5A7FF] font-semibold'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1D2133] font-medium'
                  }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <button
                    onClick={(e) => toggleExpand(ws.id, e)}
                    className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 text-current opacity-75"
                    aria-label={isExpanded ? 'Collapse workspace' : 'Expand workspace'}
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <Layers className="w-4 h-4 shrink-0 text-[#8183FF]" />
                  {editingWsId === ws.id ? (
                    <input
                      autoFocus
                      value={editWsName}
                      onChange={(e) => setEditWsName(e.target.value)}
                      onBlur={() => commitRename(ws.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(ws.id);
                        if (e.key === 'Escape') setEditingWsId(null);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full bg-white dark:bg-[#0F111A] text-[#1A1B20] dark:text-white text-[13.5px] px-1.5 py-0.5 rounded border border-[#8183FF] outline-none"
                    />
                  ) : (
                    <span className="truncate text-[13.5px]">{ws.name}</span>
                  )}
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuWorkspaceId(menuWorkspaceId === ws.id ? null : ws.id);
                  }}
                  className="p-1 rounded-md text-[#94A3B8] hover:text-[#475569] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                  aria-label="Workspace options"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>

              {/* Workspace Context Dropdown */}
              {menuWorkspaceId === ws.id && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setMenuWorkspaceId(null)}
                  />
                  <div className="absolute right-2 top-11 z-30 w-44 rounded-[12px] bg-white dark:bg-[#1C2032] border border-[#E8E7EE] dark:border-[#2C324B] shadow-xl py-1.5 text-[13px]">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingWsId(ws.id);
                        setEditWsName(ws.name);
                        setMenuWorkspaceId(null);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#F8FAFC] dark:hover:bg-[#252A40] text-[#334155] dark:text-[#E2E8F0]"
                    >
                      Rename workspace
                    </button>
                    {workspaces.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteWorkspace(ws.id);
                          setMenuWorkspaceId(null);
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                      >
                        Delete workspace
                      </button>
                    )}
                  </div>
                </>
              )}

              {/* Expanded Quick Board Links */}
              {isExpanded && (
                <div className="mt-1 ml-6 pl-3 border-l border-[#E2E8F0] dark:border-[#2A3046] space-y-0.5 pb-1">
                  <button
                    onClick={() => {
                      onSelectWorkspace(ws.id);
                      onNavigateView('table');
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${isActive && activeView === 'table'
                      ? 'text-[#6161FF] dark:text-[#A5A7FF] bg-[#EEF0FF]/60 dark:bg-[#232747]/70 font-semibold'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#1E293B] dark:hover:text-white'
                      }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    <span>Main Table</span>
                  </button>
                  <button
                    onClick={() => {
                      onSelectWorkspace(ws.id);
                      onNavigateView('calendar');
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${isActive && activeView === 'calendar'
                      ? 'text-[#6161FF] dark:text-[#A5A7FF] bg-[#EEF0FF]/60 dark:bg-[#232747]/70 font-semibold'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#1E293B] dark:hover:text-white'
                      }`}
                  >
                    <CalendarIcon className="w-3.5 h-3.5" />
                    <span>Calendar</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Sidebar Footer */}
      <div className="px-3 py-4 border-t border-[#E8E7EE] dark:border-[#24293D] space-y-1">
        <button
          onClick={() => {
            onNavigateView('trash');
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[12px] text-[13.5px] font-medium transition-colors cursor-pointer ${activeView === 'trash'
            ? 'bg-[#EEF0FF] dark:bg-[#232747] text-[#6161FF] dark:text-[#A5A7FF] font-semibold'
            : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1D2133]'
            }`}
        >
          <span className="flex items-center gap-2.5">
            <Trash2 className="w-4 h-4" />
            <span>Deleted Items</span>
          </span>
          {deletedCount > 0 && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E8E7EE] dark:bg-[#2A304A] text-[#475569] dark:text-[#CBD5E1]">
              {deletedCount}
            </span>
          )}
        </button>

        <button
          onClick={onToggleDarkMode}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-[12px] text-[13.5px] font-medium text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1D2133] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </span>
          <span
            className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center ${darkMode ? 'bg-[#8183FF] justify-end' : 'bg-[#CBD5E1] justify-start'
              }`}
          >
            <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm block" />
          </span>
        </button>

        <button
          onClick={() => {
            onResetDemo();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[12px] text-[12px] font-medium text-[#94A3B8] hover:text-[#475569] dark:hover:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1D2133] transition-colors cursor-pointer"
          title="Restore default APIWatch demo data"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Data</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <div className="hidden lg:flex h-full shrink-0">{sidebarContent}</div>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1A1B20]/40 backdrop-blur-[2px] transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full shadow-2xl animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
