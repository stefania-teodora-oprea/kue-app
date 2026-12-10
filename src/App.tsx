import React, { useEffect, useMemo, useState } from 'react';
import {
  ActiveFilters,
  ActiveView,
  AppState,
  AssetAttachment,
  CalendarColorMode,
  ColumnType,
  DeletedTaskItem,
  DeletedWorkspace,
  PlatformTag,
  StatusLabel,
  TaskItem,
} from './types';
import {
  createInitialState,
  DEFAULT_BOARD_COLUMNS,
  DEFAULT_PLATFORM_TAGS,
  STATUS_COLOR_PALETTE,
} from './data/seedData';
import {
  addDaysIso,
  clampDayInMonth,
  diffDaysIso,
  formatDateRangeReadable,
  getTodayIso,
  isDateOverlap,
  pad2,
  parseIsoDate,
  toIsoDate,
} from './utils/dateUtils';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { MainTableView } from './components/MainTableView';
import { CalendarView } from './components/CalendarView';
import { TrashView } from './components/TrashView';
import { TaskDetailModal } from './components/TaskDetailModal';
import { AssetPreviewModal } from './components/AssetPreviewModal';
import { AddColumnModal } from './components/AddColumnModal';
import { EditStatusLabelsModal } from './components/EditStatusLabelsModal';
import { EditPlatformTagsModal } from './components/EditPlatformTagsModal';
import { FilterModal } from './components/FilterModal';
import { NewProjectModal } from './components/NewProjectModal';
import { QuickAddPostModal } from './components/QuickAddPostModal';

const STORAGE_KEY = 'kue-app-state-v1';

const NEW_GROUP_COLORS = ['#10B981', '#0073EA', '#784BD1', '#FFCB00', '#FDAB3D', '#FF5AC4', '#00CFF4'];

const EMPTY_FILTERS: ActiveFilters = {
  statusIds: [],
  dateStart: null,
  dateEnd: null,
  groupIds: [],
};

const LEGACY_PLATFORM_COLOR_MAP: Record<string, string> = {
  '#475569': '#222534',
  '#0073ea': '#378ADD',
  '#db2777': '#FF158A',
  '#ea580c': '#FF642E',
  '#dc2626': '#E2445C',
};

const DEMO_ITEM_ID_RE = /^item-(?:[1-9]|1[0-5])$/;
const DEMO_DELETED_ID_RE = /^del-[12]$/;

function shiftIsoToCurrentMonth(iso: string, year: number, monthIndex: number): string {
  const parsed = parseIsoDate(iso);
  const clampedDay = clampDayInMonth(year, monthIndex, parsed.getDate());
  return toIsoDate(year, monthIndex, clampedDay);
}

function loadState(): AppState {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentYearMonth = `${currentYear}-${pad2(currentMonth + 1)}`;
  const todayIso = getTodayIso();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (parsed && Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0) {
        const fallback = createInitialState();
        const rawColumns = Array.isArray(parsed.columns)
          ? parsed.columns
          : [
            ...DEFAULT_BOARD_COLUMNS.map((c) => ({ ...c })),
            ...(Array.isArray(parsed.customColumns) ? parsed.customColumns : []),
          ];
        // Ensure the core Status column is always present (protected like Title)
        const hasCoreStatus = rawColumns.some((c) => c.builtInKey === 'status');
        const migratedColumns = hasCoreStatus
          ? rawColumns
          : [{ ...DEFAULT_BOARD_COLUMNS[0] }, ...rawColumns];

        // If the browser's saved demo data came from an earlier month, roll seeded demo posts
        // forward into the current month while preserving all user edits and custom posts.
        const monthRolledOver = parsed.seededYearMonth !== currentYearMonth;
        const baseItems = Array.isArray(parsed.items) ? parsed.items : fallback.items;
        const baseDeletedItems = Array.isArray(parsed.deletedItems)
          ? parsed.deletedItems
          : fallback.deletedItems;

        const refreshedItems = monthRolledOver
          ? baseItems.map((item) => {
            if (!DEMO_ITEM_ID_RE.test(item.id) || !item.startDate) return item;
            if (item.startDate.startsWith(currentYearMonth)) return item;
            if (item.id === 'item-12') {
              return { ...item, startDate: todayIso, endDate: undefined };
            }
            const nextStart = shiftIsoToCurrentMonth(item.startDate, currentYear, currentMonth);
            let nextEnd: string | undefined = undefined;
            if (item.endDate && item.endDate >= item.startDate) {
              const dur = diffDaysIso(item.startDate, item.endDate);
              nextEnd = dur > 0 ? addDaysIso(nextStart, dur) : undefined;
            }
            return { ...item, startDate: nextStart, endDate: nextEnd };
          })
          : baseItems;

        const refreshedDeletedItems = monthRolledOver
          ? baseDeletedItems.map((item) => {
            if (!DEMO_DELETED_ID_RE.test(item.id) || !item.startDate) return item;
            if (item.startDate.startsWith(currentYearMonth)) return item;
            return {
              ...item,
              startDate: shiftIsoToCurrentMonth(item.startDate, currentYear, currentMonth),
            };
          })
          : baseDeletedItems;

        return {
          ...fallback,
          ...parsed,
          items: refreshedItems,
          deletedItems: refreshedDeletedItems,
          seededYearMonth: currentYearMonth,
          columns: migratedColumns,
          platformTags:
            Array.isArray(parsed.platformTags) && parsed.platformTags.length > 0
              ? parsed.platformTags.map((t) => ({
                  ...t,
                  color: LEGACY_PLATFORM_COLOR_MAP[t.color.toLowerCase()] || t.color,
                }))
              : DEFAULT_PLATFORM_TAGS,
          deletedWorkspaces: Array.isArray(parsed.deletedWorkspaces)
            ? parsed.deletedWorkspaces
            : [],
          calendarColorMode:
            parsed.calendarColorMode === 'group' ? 'group' : 'status',
        };
      }
    }
  } catch {
    // Fallback to fresh demo seed state
  }
  return createInitialState();
}

function applyItemFilters(
  items: TaskItem[],
  searchQuery: string,
  filters: ActiveFilters
): TaskItem[] {
  const q = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    if (q) {
      const inTitle = item.title.toLowerCase().includes(q);
      const inCopy = item.copy.toLowerCase().includes(q);
      const inPlatforms = item.platforms.some((p) => p.toLowerCase().includes(q));
      const inCustom = Object.values(item.customValues || {}).some((val) => {
        if (typeof val === 'string') return val.toLowerCase().includes(q);
        if (Array.isArray(val)) {
          return val.some((entry) =>
            typeof entry === 'string'
              ? entry.toLowerCase().includes(q)
              : entry.name.toLowerCase().includes(q)
          );
        }
        return false;
      });
      if (!inTitle && !inCopy && !inPlatforms && !inCustom) return false;
    }
    if (filters.statusIds.length > 0 && !filters.statusIds.includes(item.statusId)) {
      return false;
    }
    if (filters.dateStart) {
      const rangeEnd = filters.dateEnd || filters.dateStart;
      if (!item.startDate || !isDateOverlap(item.startDate, item.endDate, filters.dateStart, rangeEnd)) {
        return false;
      }
    }
    if (filters.groupIds.length > 0 && !filters.groupIds.includes(item.groupId)) {
      return false;
    }
    return true;
  });
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Independent view-scoped search & filters (Main Table acts as full database; Calendar filters don't affect Main Table)
  const [boardSearchQuery, setBoardSearchQuery] = useState('');
  const [trashSearchQuery, setTrashSearchQuery] = useState('');
  const [calendarFilters, setCalendarFilters] = useState<ActiveFilters>(EMPTY_FILTERS);
  const [tableFilters, setTableFilters] = useState<ActiveFilters>(EMPTY_FILTERS);

  // Modals
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<AssetAttachment | null>(null);
  const [addColumnOpen, setAddColumnOpen] = useState(false);
  const [editingStatusColId, setEditingStatusColId] = useState<string | null>(null);
  const [editingTagsColId, setEditingTagsColId] = useState<string | null>(null);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [quickAddDate, setQuickAddDate] = useState<string | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors on very large file uploads
    }
  }, [state]);

  // Escape key closes the topmost open modal cleanly (popovers capture Escape first)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (editingStatusColId) setEditingStatusColId(null);
      else if (editingTagsColId) setEditingTagsColId(null);
      else if (previewAsset) setPreviewAsset(null);
      else if (addColumnOpen) setAddColumnOpen(false);
      else if (filterModalOpen) setFilterModalOpen(false);
      else if (newProjectOpen) setNewProjectOpen(false);
      else if (quickAddDate) setQuickAddDate(null);
      else if (selectedTaskId) setSelectedTaskId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    editingStatusColId,
    editingTagsColId,
    previewAsset,
    addColumnOpen,
    filterModalOpen,
    newProjectOpen,
    quickAddDate,
    selectedTaskId,
  ]);

  // Apply Dark Mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  const activeWorkspace =
    state.workspaces.find((w) => w.id === state.activeWorkspaceId) || state.workspaces[0];

  const workspaceGroups = useMemo(
    () => state.groups.filter((g) => g.workspaceId === activeWorkspace.id),
    [state.groups, activeWorkspace.id]
  );

  const workspaceItems = useMemo(
    () => state.items.filter((i) => i.workspaceId === activeWorkspace.id),
    [state.items, activeWorkspace.id]
  );

  const calendarItems = useMemo(
    () => applyItemFilters(workspaceItems, boardSearchQuery, calendarFilters),
    [workspaceItems, boardSearchQuery, calendarFilters]
  );

  const tableItems = useMemo(
    () => applyItemFilters(workspaceItems, boardSearchQuery, tableFilters),
    [workspaceItems, boardSearchQuery, tableFilters]
  );

  const activeViewFilters =
    state.activeView === 'calendar' ? calendarFilters : tableFilters;

  const updateActiveViewFilters = (updater: (prev: ActiveFilters) => ActiveFilters) => {
    if (state.activeView === 'calendar') {
      setCalendarFilters(updater);
    } else if (state.activeView === 'table') {
      setTableFilters(updater);
    }
  };

  const totalDeletedCount =
    state.deletedItems.length + state.deletedWorkspaces.length;

  const selectedTask = useMemo(
    () => state.items.find((i) => i.id === selectedTaskId) || null,
    [state.items, selectedTaskId]
  );

  // Handlers
  const setActiveView = (activeView: ActiveView) =>
    setState((prev) => ({ ...prev, activeView }));

  const handleSelectWorkspace = (workspaceId: string) => {
    setState((prev) => ({ ...prev, activeWorkspaceId: workspaceId }));
    setCalendarFilters((f) => ({ ...f, groupIds: [] }));
    setTableFilters((f) => ({ ...f, groupIds: [] }));
  };

  const handleCreateProject = (name: string, description: string) => {
    const wsId = `ws-${Date.now()}`;
    const defaultGroups = [
      { id: `grp-${Date.now()}-1`, workspaceId: wsId, name: 'Group 1', color: '#10B981' },
      { id: `grp-${Date.now()}-2`, workspaceId: wsId, name: 'Group 2', color: '#0073EA' },
      { id: `grp-${Date.now()}-3`, workspaceId: wsId, name: 'Group 3', color: '#784BD1' },
    ];
    setState((prev) => ({
      ...prev,
      workspaces: [...prev.workspaces, { id: wsId, name, description }],
      groups: [...prev.groups, ...defaultGroups],
      activeWorkspaceId: wsId,
      activeView: 'table',
    }));
    showToast(`Created workspace "${name}"`);
  };

  const handleRenameWorkspace = (workspaceId: string, name: string) => {
    setState((prev) => ({
      ...prev,
      workspaces: prev.workspaces.map((w) => (w.id === workspaceId ? { ...w, name } : w)),
    }));
  };

  // Soft-delete workspace into Deleted Items (with all its groups & items intact for full recovery)
  const handleDeleteWorkspace = (workspaceId: string) => {
    const targetWs = state.workspaces.find((w) => w.id === workspaceId);
    if (!targetWs || state.workspaces.length <= 1) return;

    setState((prev) => {
      if (prev.workspaces.length <= 1) return prev;
      const ws = prev.workspaces.find((w) => w.id === workspaceId);
      if (!ws) return prev;

      const wsGroups = prev.groups.filter((g) => g.workspaceId === workspaceId);
      const wsItems = prev.items.filter((i) => i.workspaceId === workspaceId);
      const remaining = prev.workspaces.filter((w) => w.id !== workspaceId);

      const deletedWs: DeletedWorkspace = {
        id: `del-ws-${Date.now()}`,
        workspace: ws,
        groups: wsGroups,
        items: wsItems,
        deletedAt: new Date().toISOString(),
      };

      return {
        ...prev,
        workspaces: remaining,
        activeWorkspaceId:
          prev.activeWorkspaceId === workspaceId ? remaining[0].id : prev.activeWorkspaceId,
        groups: prev.groups.filter((g) => g.workspaceId !== workspaceId),
        items: prev.items.filter((i) => i.workspaceId !== workspaceId),
        deletedWorkspaces: [deletedWs, ...prev.deletedWorkspaces],
      };
    });
    showToast(`Moved workspace "${targetWs.name}" to Deleted Items`);
  };

  const handleRestoreWorkspaces = (ids: string[]) => {
    setState((prev) => {
      const toRestore = prev.deletedWorkspaces.filter((d) => ids.includes(d.id));
      if (toRestore.length === 0) return prev;

      const restoredWorkspaces = toRestore.map((d) => d.workspace);
      const restoredGroups = toRestore.flatMap((d) => d.groups);
      const restoredItems = toRestore.flatMap((d) => d.items);

      return {
        ...prev,
        workspaces: [...prev.workspaces, ...restoredWorkspaces],
        groups: [...prev.groups, ...restoredGroups],
        items: [...prev.items, ...restoredItems],
        deletedWorkspaces: prev.deletedWorkspaces.filter((d) => !ids.includes(d.id)),
      };
    });
    showToast(
      ids.length === 1 ? 'Restored workspace' : `Restored ${ids.length} workspaces`
    );
  };

  const handlePermanentDeleteWorkspaces = (ids: string[]) => {
    setState((prev) => ({
      ...prev,
      deletedWorkspaces: prev.deletedWorkspaces.filter((d) => !ids.includes(d.id)),
    }));
    showToast('Permanently deleted');
  };

  const handleToggleGroupCollapse = (groupId: string) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId ? { ...g, collapsed: !g.collapsed } : g
      ),
    }));
  };

  const handleRenameGroup = (groupId: string, name: string) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => (g.id === groupId ? { ...g, name } : g)),
    }));
  };

  const handleChangeGroupColor = (groupId: string, color: string) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => (g.id === groupId ? { ...g, color } : g)),
    }));
  };

  const handleAddGroup = (name: string) => {
    const color = NEW_GROUP_COLORS[workspaceGroups.length % NEW_GROUP_COLORS.length];
    const newGroup = {
      id: `grp-${Date.now()}`,
      workspaceId: activeWorkspace.id,
      name,
      color,
    };
    setState((prev) => ({ ...prev, groups: [...prev.groups, newGroup] }));
    showToast(`Added group "${name}"`);
  };

  const handleAddItem = (groupId: string, title: string) => {
    const newItem: TaskItem = {
      id: `item-${Date.now()}`,
      workspaceId: activeWorkspace.id,
      groupId,
      title,
      statusId: state.statusLabels[state.statusLabels.length - 1]?.id || 'not-started',
      startDate: getTodayIso(),
      platforms: [],
      copy: '',
      assets: [],
      link: '',
      customValues: {},
    };
    setState((prev) => ({ ...prev, items: [...prev.items, newItem] }));
    showToast(`Added "${title}"`);
  };

  const handleQuickCreateItem = (draft: Omit<TaskItem, 'id'>) => {
    const newItem: TaskItem = {
      ...draft,
      id: `item-${Date.now()}`,
    };
    setState((prev) => ({ ...prev, items: [...prev.items, newItem] }));
    showToast(`Scheduled "${draft.title}"`);
  };

  const handleUpdateItem = (itemId: string, patch: Partial<TaskItem>) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
    }));
  };

  const handleSoftDeleteItems = (itemIds: string[]) => {
    setState((prev) => {
      const toDelete = prev.items.filter((i) => itemIds.includes(i.id));
      const newDeleted: DeletedTaskItem[] = toDelete.map((item) => {
        const ws = prev.workspaces.find((w) => w.id === item.workspaceId);
        const grp = prev.groups.find((g) => g.id === item.groupId);
        return {
          ...item,
          deletedAt: new Date().toISOString(),
          originWorkspaceName: ws?.name || 'Workspace 1',
          originGroupName: grp?.name || 'General',
        };
      });
      return {
        ...prev,
        items: prev.items.filter((i) => !itemIds.includes(i.id)),
        deletedItems: [...newDeleted, ...prev.deletedItems],
      };
    });
    if (selectedTaskId && itemIds.includes(selectedTaskId)) {
      setSelectedTaskId(null);
    }
    showToast(
      itemIds.length === 1
        ? 'Moved item to Deleted Items'
        : `Moved ${itemIds.length} items to Deleted Items`
    );
  };

  const handleRestoreItems = (ids: string[]) => {
    setState((prev) => {
      const toRestore = prev.deletedItems.filter((d) => ids.includes(d.id));
      const restored: TaskItem[] = toRestore.map((d) => {
        const { deletedAt: _d, originWorkspaceName: _w, originGroupName: _g, ...task } = d;
        const wsExists = prev.workspaces.some((w) => w.id === task.workspaceId);
        const grpExists = prev.groups.some((g) => g.id === task.groupId);
        const targetWsId = wsExists ? task.workspaceId : prev.workspaces[0].id;
        const targetGrpId = grpExists
          ? task.groupId
          : prev.groups.find((g) => g.workspaceId === targetWsId)?.id || prev.groups[0]?.id || '';
        return {
          ...task,
          workspaceId: targetWsId,
          groupId: targetGrpId,
        };
      });
      return {
        ...prev,
        items: [...prev.items, ...restored],
        deletedItems: prev.deletedItems.filter((d) => !ids.includes(d.id)),
      };
    });
    showToast(
      ids.length === 1 ? 'Restored item to board' : `Restored ${ids.length} items to board`
    );
  };

  const handlePermanentDelete = (ids: string[]) => {
    setState((prev) => ({
      ...prev,
      deletedItems: prev.deletedItems.filter((d) => !ids.includes(d.id)),
    }));
    showToast('Permanently deleted');
  };

  const handleMoveItemsToGroup = (itemIds: string[], targetGroupId: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        itemIds.includes(item.id) ? { ...item, groupId: targetGroupId } : item
      ),
    }));
    const grp = workspaceGroups.find((g) => g.id === targetGroupId);
    showToast(`Moved to ${grp?.name || 'group'}`);
  };

  const handleAddColumn = (type: ColumnType, name: string) => {
    const newCol = {
      id: `col-${Date.now()}`,
      name,
      type,
      ...(type === 'tags' ? { tagOptions: [] } : {}),
      ...(type === 'status' ? { statusOptions: [] } : {}),
    };
    setState((prev) => ({ ...prev, columns: [...prev.columns, newCol] }));
    setAddColumnOpen(false);
    showToast(`Added "${name}" column`);
  };

  const handleRenameColumn = (colId: string, name: string) => {
    setState((prev) => ({
      ...prev,
      columns: prev.columns.map((c) => (c.id === colId ? { ...c, name } : c)),
    }));
  };

  const handleDeleteColumn = (colId: string) => {
    const col = state.columns.find((c) => c.id === colId);
    if (!col || col.builtInKey === 'status') return;
    setState((prev) => ({
      ...prev,
      columns: prev.columns.filter((c) => c.id !== colId),
    }));
    showToast(`Removed "${col.name}" column`);
  };

  const handleReorderColumns = (fromColId: string, toColId: string) => {
    if (fromColId === toColId) return;
    setState((prev) => {
      const fromIndex = prev.columns.findIndex((c) => c.id === fromColId);
      const toIndex = prev.columns.findIndex((c) => c.id === toColId);
      if (fromIndex === -1 || toIndex === -1) return prev;
      const next = [...prev.columns];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return { ...prev, columns: next };
    });
  };

  const handleApplyStatusForColumn = (colId: string, nextLabels: StatusLabel[]) => {
    const targetCol = state.columns.find((c) => c.id === colId);
    const isBuiltIn = targetCol?.builtInKey === 'status';
    const validIds = new Set(nextLabels.map((l) => l.id));

    if (isBuiltIn) {
      const fallbackId = nextLabels[0]?.id || 'not-started';
      setState((prev) => ({
        ...prev,
        statusLabels: nextLabels,
        items: prev.items.map((item) =>
          validIds.has(item.statusId) ? item : { ...item, statusId: fallbackId }
        ),
      }));
      setCalendarFilters((prev) => ({
        ...prev,
        statusIds: prev.statusIds.filter((id) => validIds.has(id)),
      }));
      setTableFilters((prev) => ({
        ...prev,
        statusIds: prev.statusIds.filter((id) => validIds.has(id)),
      }));
    } else {
      const cleanCustomItem = <T extends TaskItem>(item: T): T => {
        const raw = item.customValues?.[colId];
        if (typeof raw !== 'string' || !raw || validIds.has(raw)) return item;
        return {
          ...item,
          customValues: {
            ...item.customValues,
            [colId]: '',
          },
        };
      };
      setState((prev) => ({
        ...prev,
        columns: prev.columns.map((c) =>
          c.id === colId ? { ...c, statusOptions: nextLabels } : c
        ),
        items: prev.items.map(cleanCustomItem),
        deletedItems: prev.deletedItems.map(cleanCustomItem),
      }));
    }
    setEditingStatusColId(null);
    showToast('Status labels updated');
  };

  const handleQuickAddStatusForColumn = (colId: string, label: string): string => {
    const newId = `status-${Date.now()}`;
    setState((prev) => {
      const targetCol = prev.columns.find((c) => c.id === colId);
      if (!targetCol) return prev;
      const isBuiltIn = targetCol.builtInKey === 'status';
      const existing = isBuiltIn ? prev.statusLabels : targetCol.statusOptions || [];
      const used = new Set(existing.map((s) => s.color.toLowerCase()));
      const color =
        STATUS_COLOR_PALETTE.find((c) => !used.has(c.toLowerCase())) || '#8183FF';
      const newLabel: StatusLabel = { id: newId, label, color };

      if (isBuiltIn) {
        return { ...prev, statusLabels: [...prev.statusLabels, newLabel] };
      }
      return {
        ...prev,
        columns: prev.columns.map((c) =>
          c.id === colId ? { ...c, statusOptions: [...existing, newLabel] } : c
        ),
      };
    });
    return newId;
  };

  const handleApplyTagsForColumn = (colId: string, nextTags: PlatformTag[]) => {
    setState((prev) => {
      const targetCol = prev.columns.find((c) => c.id === colId);
      if (!targetCol) return prev;
      const isBuiltInPlatform = targetCol.builtInKey === 'platform';
      const oldTags = isBuiltInPlatform ? prev.platformTags : targetCol.tagOptions || [];

      const renameMap = new Map<string, string>();
      for (const oldTag of oldTags) {
        const updated = nextTags.find((t) => t.id === oldTag.id);
        if (updated && updated.label !== oldTag.label) {
          renameMap.set(oldTag.label, updated.label);
        }
      }
      const validLabels = new Set(nextTags.map((t) => t.label));
      const syncTagList = (tags: string[]) =>
        Array.from(
          new Set(
            tags
              .map((t) => renameMap.get(t) ?? t)
              .filter((t) => validLabels.has(t))
          )
        );

      if (isBuiltInPlatform) {
        return {
          ...prev,
          platformTags: nextTags,
          items: prev.items.map((item) => ({
            ...item,
            platforms: syncTagList(item.platforms),
          })),
          deletedItems: prev.deletedItems.map((item) => ({
            ...item,
            platforms: syncTagList(item.platforms),
          })),
        };
      }

      const syncCustomItem = <T extends TaskItem>(item: T): T => {
        const raw = item.customValues?.[colId];
        if (!Array.isArray(raw)) return item;
        const synced = syncTagList(raw.filter((v): v is string => typeof v === 'string'));
        return {
          ...item,
          customValues: {
            ...item.customValues,
            [colId]: synced,
          },
        };
      };

      return {
        ...prev,
        columns: prev.columns.map((c) =>
          c.id === colId ? { ...c, tagOptions: nextTags } : c
        ),
        items: prev.items.map(syncCustomItem),
        deletedItems: prev.deletedItems.map(syncCustomItem),
      };
    });
    setEditingTagsColId(null);
    showToast('Tags updated');
  };

  const handleQuickAddTagForColumn = (colId: string, label: string) => {
    setState((prev) => {
      const targetCol = prev.columns.find((c) => c.id === colId);
      if (!targetCol) return prev;
      const isBuiltInPlatform = targetCol.builtInKey === 'platform';
      const existing = isBuiltInPlatform ? prev.platformTags : targetCol.tagOptions || [];

      if (existing.some((t) => t.label.toLowerCase() === label.toLowerCase())) {
        return prev;
      }
      const used = new Set(existing.map((t) => t.color.toLowerCase()));
      const color =
        STATUS_COLOR_PALETTE.find((c) => !used.has(c.toLowerCase())) || '#8183FF';
      const newTag: PlatformTag = { id: `tag-${Date.now()}`, label, color };

      if (isBuiltInPlatform) {
        return {
          ...prev,
          platformTags: [...prev.platformTags, newTag],
        };
      }
      return {
        ...prev,
        columns: prev.columns.map((c) =>
          c.id === colId ? { ...c, tagOptions: [...existing, newTag] } : c
        ),
      };
    });
  };

  const handleChangeCalendarColorMode = (calendarColorMode: CalendarColorMode) => {
    setState((prev) => ({ ...prev, calendarColorMode }));
  };

  const handleMoveItemToDate = (itemId: string, newStartDate: string) => {
    const target = state.items.find((i) => i.id === itemId);
    if (!target || target.startDate === newStartDate) return;

    let nextEndDate: string | undefined = target.endDate;
    if (target.endDate && target.endDate >= target.startDate) {
      const duration = diffDaysIso(target.startDate, target.endDate);
      nextEndDate = duration > 0 ? addDaysIso(newStartDate, duration) : undefined;
    }

    handleUpdateItem(itemId, { startDate: newStartDate, endDate: nextEndDate });
    showToast(
      `Moved "${target.title}" to ${formatDateRangeReadable(newStartDate, nextEndDate)}`
    );
  };

  const handleResetDemo = () => {
    const fresh = createInitialState();
    setState({ ...fresh, darkMode: state.darkMode });
    setBoardSearchQuery('');
    setTrashSearchQuery('');
    setCalendarFilters(EMPTY_FILTERS);
    setTableFilters(EMPTY_FILTERS);
    showToast('Restored default APIWatch demo data');
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#FDFDFF] dark:bg-[#0F111A] text-[#1A1B20] dark:text-[#F1F5F9]">
      {/* Persistent Left Sidebar (Drawer on mobile/tablet) */}
      <Sidebar
        workspaces={state.workspaces}
        activeWorkspaceId={activeWorkspace.id}
        activeView={state.activeView}
        deletedCount={totalDeletedCount}
        darkMode={state.darkMode}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogoClick={() => setActiveView('calendar')}
        onSelectWorkspace={handleSelectWorkspace}
        onOpenNewProject={() => setNewProjectOpen(true)}
        onNavigateView={setActiveView}
        onToggleDarkMode={() =>
          setState((prev) => ({ ...prev, darkMode: !prev.darkMode }))
        }
        onResetDemo={handleResetDemo}
        onRenameWorkspace={handleRenameWorkspace}
        onDeleteWorkspace={handleDeleteWorkspace}
      />

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopHeader
          workspace={activeWorkspace}
          activeView={state.activeView}
          searchQuery={state.activeView === 'trash' ? trashSearchQuery : boardSearchQuery}
          filters={activeViewFilters}
          statusLabels={state.statusLabels}
          groups={workspaceGroups}
          deletedCount={totalDeletedCount}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onChangeView={setActiveView}
          onSearchChange={(q) =>
            state.activeView === 'trash'
              ? setTrashSearchQuery(q)
              : setBoardSearchQuery(q)
          }
          onOpenFilterModal={() => setFilterModalOpen(true)}
          onClearStatusFilter={() =>
            updateActiveViewFilters((f) => ({ ...f, statusIds: [] }))
          }
          onClearDateFilter={() =>
            updateActiveViewFilters((f) => ({ ...f, dateStart: null, dateEnd: null }))
          }
          onClearGroupFilter={() =>
            updateActiveViewFilters((f) => ({ ...f, groupIds: [] }))
          }
          onClearAllFilters={() => updateActiveViewFilters(() => EMPTY_FILTERS)}
          onRenameWorkspace={(name) => handleRenameWorkspace(activeWorkspace.id, name)}
        />

        <main className="flex-1 overflow-y-auto">
          {state.activeView === 'calendar' && (
            <CalendarView
              groups={workspaceGroups}
              items={calendarItems}
              statusLabels={state.statusLabels}
              calendarColorMode={state.calendarColorMode}
              onChangeCalendarColorMode={handleChangeCalendarColorMode}
              onSelectItem={(item) => setSelectedTaskId(item.id)}
              onQuickAddOnDate={(iso) => setQuickAddDate(iso)}
              onMoveItemToDate={handleMoveItemToDate}
            />
          )}

          {state.activeView === 'table' && (
            <MainTableView
              groups={workspaceGroups}
              items={tableItems}
              statusLabels={state.statusLabels}
              platformTags={state.platformTags}
              columns={state.columns}
              onToggleGroupCollapse={handleToggleGroupCollapse}
              onRenameGroup={handleRenameGroup}
              onChangeGroupColor={handleChangeGroupColor}
              onAddGroup={handleAddGroup}
              onAddItem={handleAddItem}
              onUpdateItem={handleUpdateItem}
              onDeleteItems={handleSoftDeleteItems}
              onMoveItemsToGroup={handleMoveItemsToGroup}
              onOpenTaskDetail={(item) => setSelectedTaskId(item.id)}
              onOpenAssetPreview={(asset) => setPreviewAsset(asset)}
              onOpenAddColumnModal={() => setAddColumnOpen(true)}
              onOpenEditStatusModal={(colId) => setEditingStatusColId(colId)}
              onOpenEditTagsModal={(colId) => setEditingTagsColId(colId)}
              onQuickAddStatusForColumn={handleQuickAddStatusForColumn}
              onQuickAddTagForColumn={handleQuickAddTagForColumn}
              onRenameColumn={handleRenameColumn}
              onDeleteColumn={handleDeleteColumn}
              onReorderColumns={handleReorderColumns}
            />
          )}

          {state.activeView === 'trash' && (
            <TrashView
              deletedItems={state.deletedItems}
              deletedWorkspaces={state.deletedWorkspaces}
              searchQuery={trashSearchQuery}
              onRestoreItems={handleRestoreItems}
              onPermanentDeleteItems={handlePermanentDelete}
              onRestoreWorkspaces={handleRestoreWorkspaces}
              onPermanentDeleteWorkspaces={handlePermanentDeleteWorkspaces}
            />
          )}
        </main>
      </div>

      {/* Flow D: Task Detail Popup */}
      {selectedTask && (
        <TaskDetailModal
          item={selectedTask}
          workspaceName={activeWorkspace.name}
          groups={workspaceGroups}
          statusLabels={state.statusLabels}
          platformTags={state.platformTags}
          columns={state.columns}
          onClose={() => setSelectedTaskId(null)}
          onUpdate={(patch) => handleUpdateItem(selectedTask.id, patch)}
          onDelete={() => handleSoftDeleteItems([selectedTask.id])}
          onOpenAssetPreview={(asset) => setPreviewAsset(asset)}
          onOpenEditStatusModal={(colId) => setEditingStatusColId(colId)}
          onOpenEditTagsModal={(colId) => setEditingTagsColId(colId)}
          onQuickAddStatusForColumn={handleQuickAddStatusForColumn}
          onQuickAddTagForColumn={handleQuickAddTagForColumn}
        />
      )}

      {/* Flow C: Asset Preview & Download Modal */}
      {previewAsset && (
        <AssetPreviewModal asset={previewAsset} onClose={() => setPreviewAsset(null)} />
      )}

      {/* Flow A: Add New Column Modal */}
      {addColumnOpen && (
        <AddColumnModal
          onClose={() => setAddColumnOpen(false)}
          onSelectType={handleAddColumn}
        />
      )}

      {/* Flow B: Edit Status Labels & Custom Color Picker Modal (Per-Column!) */}
      {editingStatusColId && (() => {
        const targetCol = state.columns.find((c) => c.id === editingStatusColId);
        if (!targetCol) return null;
        const isBuiltIn = targetCol.builtInKey === 'status';
        return (
          <EditStatusLabelsModal
            key={targetCol.id}
            title={`Edit ${targetCol.name} Labels`}
            allowEmpty={!isBuiltIn}
            statusLabels={
              isBuiltIn ? state.statusLabels : targetCol.statusOptions || []
            }
            onClose={() => setEditingStatusColId(null)}
            onApply={(nextLabels) => handleApplyStatusForColumn(targetCol.id, nextLabels)}
          />
        );
      })()}

      {/* Edit Tags & Custom Color Picker Modal (Per-Column!) */}
      {editingTagsColId && (() => {
        const targetCol = state.columns.find((c) => c.id === editingTagsColId);
        if (!targetCol) return null;
        const isBuiltInPlatform = targetCol.builtInKey === 'platform';
        return (
          <EditPlatformTagsModal
            key={targetCol.id}
            title={`Edit ${targetCol.name} Tags`}
            allowEmpty={!isBuiltInPlatform}
            platformTags={
              isBuiltInPlatform ? state.platformTags : targetCol.tagOptions || []
            }
            onClose={() => setEditingTagsColId(null)}
            onApply={(nextTags) => handleApplyTagsForColumn(targetCol.id, nextTags)}
          />
        );
      })()}

      {/* Filtering Flow (All filters: Status, Group, Date — independent per view) */}
      {filterModalOpen && (
        <FilterModal
          filters={activeViewFilters}
          statusLabels={state.statusLabels}
          groups={workspaceGroups}
          onClose={() => setFilterModalOpen(false)}
          onApplyStatusFilter={(statusIds) =>
            updateActiveViewFilters((prev) => ({ ...prev, statusIds }))
          }
          onApplyGroupFilter={(groupIds) =>
            updateActiveViewFilters((prev) => ({ ...prev, groupIds }))
          }
          onApplyDateFilter={(dateStart, dateEnd) =>
            updateActiveViewFilters((prev) => ({ ...prev, dateStart, dateEnd }))
          }
          onClearAllFilters={() => updateActiveViewFilters(() => EMPTY_FILTERS)}
        />
      )}

      {/* + New Project Modal */}
      {newProjectOpen && (
        <NewProjectModal
          onClose={() => setNewProjectOpen(false)}
          onCreate={handleCreateProject}
        />
      )}

      {/* Quick Add Post Modal (Exact same UI as Task Detail Modal, in create mode) */}
      {quickAddDate && (
        <QuickAddPostModal
          defaultDate={quickAddDate}
          workspaceId={activeWorkspace.id}
          workspaceName={activeWorkspace.name}
          groups={workspaceGroups}
          statusLabels={state.statusLabels}
          platformTags={state.platformTags}
          columns={state.columns}
          onClose={() => setQuickAddDate(null)}
          onCreate={handleQuickCreateItem}
          onOpenAssetPreview={(asset) => setPreviewAsset(asset)}
          onOpenEditStatusModal={(colId) => setEditingStatusColId(colId)}
          onOpenEditTagsModal={(colId) => setEditingTagsColId(colId)}
          onQuickAddStatusForColumn={handleQuickAddStatusForColumn}
          onQuickAddTagForColumn={handleQuickAddTagForColumn}
        />
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[80] px-4 py-2.5 rounded-xl bg-[#1E2235] dark:bg-[#8183FF] text-white text-[13px] font-medium shadow-xl border border-white/10">
          {toast}
        </div>
      )}
    </div>
  );
}
