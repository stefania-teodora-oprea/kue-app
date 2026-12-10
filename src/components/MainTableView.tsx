import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  FileText,
  Image as ImageIcon,
  ExternalLink,
  Trash2,
  FolderInput,
  SlidersHorizontal,
  Paperclip,
  Maximize2,
  X,
  Check,
  Pencil,
  GripVertical,
} from 'lucide-react';
import {
  AssetAttachment,
  BoardColumn,
  Group,
  PlatformTag,
  StatusLabel,
  TaskItem,
} from '../types';
import { getContrastTextColor, STATUS_COLOR_PALETTE } from '../data/seedData';
import { formatDateRangePill } from '../utils/dateUtils';
import {
  buildDatePatch,
  buildFilesPatch,
  buildLinkPatch,
  buildStatusPatch,
  buildTagsPatch,
  buildTextPatch,
  getColumnDate,
  getColumnFiles,
  getColumnLink,
  getColumnStatusId,
  getColumnStatusOptions,
  getColumnTagOptions,
  getColumnTags,
  getColumnText,
} from '../utils/columnValues';
import { CellPopoverPortal } from './CellPopoverPortal';

interface MainTableViewProps {
  groups: Group[];
  items: TaskItem[];
  statusLabels: StatusLabel[];
  platformTags: PlatformTag[];
  columns: BoardColumn[];
  onToggleGroupCollapse: (groupId: string) => void;
  onRenameGroup: (groupId: string, name: string) => void;
  onChangeGroupColor: (groupId: string, color: string) => void;
  onAddGroup: (name: string) => void;
  onAddItem: (groupId: string, title: string) => void;
  onUpdateItem: (itemId: string, patch: Partial<TaskItem>) => void;
  onDeleteItems: (itemIds: string[]) => void;
  onMoveItemsToGroup: (itemIds: string[], targetGroupId: string) => void;
  onOpenTaskDetail: (item: TaskItem) => void;
  onOpenAssetPreview: (asset: AssetAttachment) => void;
  onOpenAddColumnModal: () => void;
  onOpenEditStatusModal: (colId: string) => void;
  onOpenEditTagsModal: (colId: string) => void;
  onQuickAddStatusForColumn: (colId: string, label: string) => string;
  onQuickAddTagForColumn: (colId: string, label: string) => void;
  onRenameColumn: (colId: string, name: string) => void;
  onDeleteColumn: (colId: string) => void;
  onReorderColumns: (fromColId: string, toColId: string) => void;
}

type ActivePopover = {
  kind: 'status' | 'date' | 'tags' | 'text';
  itemId: string;
  colId: string;
  anchorEl: HTMLElement;
} | null;

const TableCheckbox: React.FC<{
  checked: boolean;
  onChange: () => void;
  ariaLabel?: string;
}> = ({ checked, onChange, ariaLabel }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={onChange}
    className={`w-4 h-4 rounded-[4px] border inline-flex items-center justify-center transition-colors cursor-pointer align-middle ${
      checked
        ? 'bg-[#8183FF] border-[#8183FF] text-white'
        : 'bg-white dark:bg-[#1E2235] border-[#CBD5E1] dark:border-[#3A4266] hover:border-[#8183FF]'
    }`}
  >
    {checked && <Check className="w-3 h-3 stroke-[3]" />}
  </button>
);

function getDefaultColumnWidth(col: BoardColumn): number {
  if (col.width) return col.width;
  switch (col.type) {
    case 'status':
      return 144;
    case 'date':
      return 148;
    case 'tags':
      return 170;
    case 'files':
      return 112;
    case 'link':
      return 172;
    case 'text':
      return 240;
  }
}

export const MainTableView: React.FC<MainTableViewProps> = ({
  groups,
  items,
  statusLabels,
  platformTags,
  columns,
  onToggleGroupCollapse,
  onRenameGroup,
  onChangeGroupColor,
  onAddGroup,
  onAddItem,
  onUpdateItem,
  onDeleteItems,
  onMoveItemsToGroup,
  onOpenTaskDetail,
  onOpenAssetPreview,
  onOpenAddColumnModal,
  onOpenEditStatusModal,
  onOpenEditTagsModal,
  onQuickAddStatusForColumn,
  onQuickAddTagForColumn,
  onRenameColumn,
  onDeleteColumn,
  onReorderColumns,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [addingInGroup, setAddingInGroup] = useState<string | null>(null);
  const [newItemTitle, setNewItemTitle] = useState('');
  const [addingGroup, setAddingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  // Portal-backed popovers (never clipped by table container)
  const [activePopover, setActivePopover] = useState<ActivePopover>(null);
  const [groupColorPopover, setGroupColorPopover] = useState<{
    groupId: string;
    anchorEl: HTMLElement;
  } | null>(null);
  const [quickTagInput, setQuickTagInput] = useState('');
  const [quickStatusInput, setQuickStatusInput] = useState('');

  // Inline single-line editors
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingGroupName, setEditingGroupName] = useState('');
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [editingLinkKey, setEditingLinkKey] = useState<string | null>(null); // `${itemId}:${colId}`
  const [editingColId, setEditingColId] = useState<string | null>(null);
  const [draggedColId, setDraggedColId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);
  const [moveMenuOpen, setMoveMenuOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingTarget, setUploadingTarget] = useState<{
    itemId: string;
    colId: string;
  } | null>(null);

  const getTagColorForCol = (col: BoardColumn, label: string) => {
    const options = getColumnTagOptions(col, platformTags);
    return (
      options.find((t) => t.label.toLowerCase() === label.toLowerCase())?.color || '#64748B'
    );
  };

  const openPopover = (
    kind: 'status' | 'date' | 'tags' | 'text',
    itemId: string,
    colId: string,
    anchorEl: HTMLElement
  ) => {
    setActivePopover((prev) => {
      if (prev && prev.kind === kind && prev.itemId === itemId && prev.colId === colId) {
        return null;
      }
      return { kind, itemId, colId, anchorEl };
    });
    setQuickTagInput('');
    setQuickStatusInput('');
  };

  const activePopoverItem = useMemo(
    () => (activePopover ? items.find((i) => i.id === activePopover.itemId) || null : null),
    [activePopover, items]
  );

  const activePopoverCol = useMemo(
    () => (activePopover ? columns.find((c) => c.id === activePopover.colId) || null : null),
    [activePopover, columns]
  );

  // Prune stale bulk selections when switching workspaces, deleting, or filtering items
  useEffect(() => {
    const validIds = new Set(items.map((i) => i.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [items]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectGroup = (groupItems: TaskItem[]) => {
    const ids = groupItems.map((i) => i.id);
    const allSelected = ids.length > 0 && ids.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  };

  const handleCreateItem = (groupId: string) => {
    const trimmed = newItemTitle.trim();
    if (trimmed) {
      onAddItem(groupId, trimmed);
    }
    setNewItemTitle('');
    setAddingInGroup(null);
  };

  const handleCreateGroup = () => {
    const trimmed = newGroupName.trim();
    if (trimmed) {
      onAddGroup(trimmed);
    }
    setNewGroupName('');
    setAddingGroup(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadingTarget) return;
    const item = items.find((i) => i.id === uploadingTarget.itemId);
    const col = columns.find((c) => c.id === uploadingTarget.colId);
    if (!item || !col) return;

    const reader = new FileReader();
    reader.onload = () => {
      const isImg = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const newAsset: AssetAttachment = {
        id: `ast-${Date.now()}`,
        name: file.name,
        type: isImg ? 'image' : isPdf ? 'pdf' : 'other',
        url: String(reader.result),
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      };
      const existing = getColumnFiles(item, col);
      onUpdateItem(item.id, buildFilesPatch(item, col, [...existing, newAsset]));
      setUploadingTarget(null);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleTagOnColumn = (item: TaskItem, col: BoardColumn, tagLabel: string) => {
    const current = getColumnTags(item, col);
    const exists = current.includes(tagLabel);
    const next = exists ? current.filter((p) => p !== tagLabel) : [...current, tagLabel];
    onUpdateItem(item.id, buildTagsPatch(item, col, next));
  };

  const handleQuickCreateTag = (item: TaskItem, col: BoardColumn) => {
    const raw = quickTagInput.trim();
    if (!raw) return;
    const normalized = raw.startsWith('#') ? raw : `#${raw}`;
    onQuickAddTagForColumn(col.id, normalized);
    const current = getColumnTags(item, col);
    if (!current.includes(normalized)) {
      onUpdateItem(item.id, buildTagsPatch(item, col, [...current, normalized]));
    }
    setQuickTagInput('');
  };

  const handleQuickCreateStatus = (item: TaskItem, col: BoardColumn) => {
    const raw = quickStatusInput.trim();
    if (!raw) return;
    const newId = onQuickAddStatusForColumn(col.id, raw);
    onUpdateItem(item.id, buildStatusPatch(item, col, newId));
    setQuickStatusInput('');
    setActivePopover(null);
  };

  // Let the first text column flex so wide screens fill nicely without leaving awkward gaps
  const flexColumnId = useMemo(
    () => columns.find((c) => c.type === 'text')?.id || null,
    [columns]
  );

  const tableMinWidth = useMemo(() => {
    const base = 44 + 250 + 44; // checkbox + title + action
    const colsWidth = columns.reduce((sum, col) => sum + getDefaultColumnWidth(col), 0);
    return Math.max(640, base + colsWidth);
  }, [columns]);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 pb-28 space-y-8 max-w-[1600px] mx-auto">
      {/* Hidden shared file input for attaching assets to any Files column */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf,.doc,.docx"
        className="hidden"
        onChange={handleFileUpload}
      />

      {groups.map((group) => {
        const groupItems = items.filter((i) => i.groupId === group.id);
        const allSelected =
          groupItems.length > 0 && groupItems.every((i) => selectedIds.includes(i.id));

        return (
          <section key={group.id} className="space-y-3">
            {/* Group Header (Clickable Color Bar + Collapse toggle + Inline Rename) */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0 group/grp">
                <button
                  type="button"
                  onClick={(e) => {
                    const anchorEl = e.currentTarget;
                    setGroupColorPopover((prev) =>
                      prev?.groupId === group.id ? null : { groupId: group.id, anchorEl }
                    );
                  }}
                  title="Change group color"
                  aria-label={`Change color for ${group.name}`}
                  className="p-1 -ml-1 rounded-md hover:bg-[#F1F5F9] dark:hover:bg-[#1E2235] transition-colors shrink-0 cursor-pointer group/clr"
                >
                  <span
                    className="block w-2 h-6 rounded-full transition-transform group-hover/clr:scale-110 ring-1 ring-black/5 dark:ring-white/15"
                    style={{ backgroundColor: group.color }}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleGroupCollapse(group.id)}
                  title={group.collapsed ? 'Expand group' : 'Collapse group'}
                  className="p-1 rounded-md text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-[#1E2235] transition-colors shrink-0 cursor-pointer"
                >
                  {group.collapsed ? (
                    <ChevronRight className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>

                {editingGroupId === group.id ? (
                  <input
                    autoFocus
                    value={editingGroupName}
                    onChange={(e) => setEditingGroupName(e.target.value)}
                    onBlur={() => {
                      const trimmed = editingGroupName.trim();
                      if (trimmed && trimmed !== group.name) {
                        onRenameGroup(group.id, trimmed);
                      }
                      setEditingGroupId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const trimmed = editingGroupName.trim();
                        if (trimmed && trimmed !== group.name) {
                          onRenameGroup(group.id, trimmed);
                        }
                        setEditingGroupId(null);
                      }
                      if (e.key === 'Escape') {
                        setEditingGroupId(null);
                      }
                    }}
                    className="text-[17px] sm:text-[18px] font-bold text-[#1A1B20] dark:text-white bg-white dark:bg-[#171B2B] border border-[#8183FF] rounded-lg px-2 py-0.5 outline-none min-w-[140px] max-w-[300px]"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGroupId(group.id);
                      setEditingGroupName(group.name);
                    }}
                    title="Click to rename group"
                    className="flex items-center gap-1.5 min-w-0 text-left hover:text-[#6161FF] dark:hover:text-[#A5A7FF] transition-colors cursor-text"
                  >
                    <h2 className="text-[17px] sm:text-[18px] font-bold text-[#1A1B20] dark:text-white group-hover/grp:text-[#6161FF] dark:group-hover/grp:text-[#A5A7FF] truncate">
                      {group.name}
                    </h2>
                    <Pencil className="w-3.5 h-3.5 text-[#94A3B8] opacity-0 group-hover/grp:opacity-100 transition-opacity shrink-0" />
                  </button>
                )}

                <span className="text-[13px] font-medium text-[#94A3B8] shrink-0 ml-1">
                  {groupItems.length} {groupItems.length === 1 ? 'Item' : 'Items'}
                </span>
              </div>
            </div>

            {!group.collapsed && (
              <>
                {/* Mobile Card Stack (< md) — Reflects active board columns */}
                <div className="md:hidden space-y-2.5">
                  {groupItems.map((item) => {
                    const isSelected = selectedIds.includes(item.id);
                    const statusCol =
                      columns.find((c) => c.builtInKey === 'status') ||
                      columns.find((c) => c.type === 'status');
                    const dateCol = columns.find((c) => c.type === 'date');
                    const tagsCol = columns.find((c) => c.type === 'tags');
                    const textCol = columns.find((c) => c.type === 'text');
                    const filesCol = columns.find((c) => c.type === 'files');

                    const statusOpts = statusCol
                      ? getColumnStatusOptions(statusCol, statusLabels)
                      : [];
                    const status = statusCol
                      ? statusOpts.find(
                          (s) =>
                            s.id ===
                            getColumnStatusId(
                              item,
                              statusCol,
                              statusCol.builtInKey === 'status' ? statusOpts[0]?.id || '' : ''
                            )
                        ) || (statusCol.builtInKey === 'status' ? statusOpts[0] : null)
                      : null;
                    const dateVal = dateCol ? getColumnDate(item, dateCol) : null;
                    const tagsVal = tagsCol ? getColumnTags(item, tagsCol) : [];
                    const textVal = textCol ? getColumnText(item, textCol) : '';
                    const filesVal = filesCol ? getColumnFiles(item, filesCol) : [];

                    return (
                      <div
                        key={item.id}
                        className={`rounded-[14px] border bg-white dark:bg-[#171B2B] p-3.5 shadow-xs transition-all ${
                          isSelected
                            ? 'border-[#8183FF] ring-2 ring-[#8183FF]/20'
                            : 'border-[#E6E9EF] dark:border-[#252A40]'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="mt-0.5">
                            <TableCheckbox
                              checked={isSelected}
                              onChange={() => toggleSelect(item.id)}
                              ariaLabel={`Select ${item.title}`}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <button
                              onClick={() => onOpenTaskDetail(item)}
                              className="text-left text-[14.5px] font-semibold text-[#1A1B20] dark:text-white hover:text-[#6161FF] leading-snug line-clamp-2"
                            >
                              {item.title}
                            </button>

                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                              {status && (
                                <button
                                  onClick={() => onOpenTaskDetail(item)}
                                  className="px-2.5 py-1 rounded-md text-[11.5px] font-semibold"
                                  style={{
                                    backgroundColor: status.color,
                                    color: getContrastTextColor(status.color),
                                  }}
                                >
                                  {status.label}
                                </button>
                              )}
                              {dateVal && dateVal.startDate && (
                                <span className="px-2.5 py-1 rounded-full bg-[#F1F5F9] dark:bg-[#232840] text-[#475569] dark:text-[#CBD5E1] text-[11px] font-semibold">
                                  {formatDateRangePill(dateVal.startDate, dateVal.endDate)}
                                </span>
                              )}
                              {tagsCol &&
                                tagsVal.map((tag) => {
                                  const color = getTagColorForCol(tagsCol, tag);
                                  return (
                                    <span
                                      key={tag}
                                      className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                                      style={{
                                        backgroundColor: color,
                                        color: getContrastTextColor(color),
                                      }}
                                    >
                                      {tag}
                                    </span>
                                  );
                                })}
                            </div>

                            {textVal && (
                              <p className="mt-2 text-[12.5px] text-[#64748B] dark:text-[#94A3B8] line-clamp-2">
                                {textVal}
                              </p>
                            )}

                            <div className="mt-2.5 pt-2 border-t border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-between text-[12px]">
                              <div className="flex items-center gap-2 min-w-0">
                                {filesVal.map((asset) => (
                                  <button
                                    key={asset.id}
                                    onClick={() => onOpenAssetPreview(asset)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F4F3F9] dark:bg-[#232840] text-[#6161FF] dark:text-[#A5A7FF] font-medium"
                                  >
                                    {asset.type === 'pdf' ? (
                                      <FileText className="w-3.5 h-3.5 text-rose-500" />
                                    ) : (
                                      <ImageIcon className="w-3.5 h-3.5" />
                                    )}
                                    <span className="max-w-[110px] truncate">{asset.name}</span>
                                  </button>
                                ))}
                              </div>
                              <button
                                onClick={() => onOpenTaskDetail(item)}
                                className="text-[#8183FF] font-semibold shrink-0"
                              >
                                Details →
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {addingInGroup === group.id ? (
                    <div className="flex items-center gap-2 p-2.5 rounded-[12px] bg-white dark:bg-[#171B2B] border border-[#8183FF]">
                      <input
                        autoFocus
                        value={newItemTitle}
                        onChange={(e) => setNewItemTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCreateItem(group.id);
                          if (e.key === 'Escape') {
                            setAddingInGroup(null);
                            setNewItemTitle('');
                          }
                        }}
                        placeholder="New social post title..."
                        className="flex-1 text-[13.5px] bg-transparent outline-none text-[#1A1B20] dark:text-white"
                      />
                      <button
                        onClick={() => handleCreateItem(group.id)}
                        className="px-3 py-1 rounded-lg bg-[#8183FF] text-white text-[12px] font-semibold"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setAddingInGroup(group.id);
                        setNewItemTitle('');
                      }}
                      className="w-full py-2.5 px-3.5 rounded-[12px] border border-dashed border-[#CBD5E1] dark:border-[#2E3552] text-[#64748B] dark:text-[#94A3B8] text-[13px] font-medium flex items-center gap-1.5 hover:border-[#8183FF] hover:text-[#6161FF]"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add New Item</span>
                    </button>
                  )}
                </div>

                {/* Desktop / Tablet Full Board Table (>= md) — Unified, editable, deletable columns! */}
                <div className="hidden md:block rounded-[12px] border border-[#E6E9EF] dark:border-[#252A40] bg-white dark:bg-[#151826] shadow-[0_1px_4px_rgba(41,44,73,0.04)] overflow-x-auto">
                  <table
                    className="w-full table-fixed border-collapse text-left"
                    style={{ minWidth: `${tableMinWidth}px` }}
                  >
                    <colgroup>
                      <col style={{ width: '44px' }} />
                      <col style={{ width: '250px' }} />
                      {columns.map((col) =>
                        col.id === flexColumnId ? (
                          <col key={col.id} />
                        ) : (
                          <col key={col.id} style={{ width: `${getDefaultColumnWidth(col)}px` }} />
                        )
                      )}
                      <col style={{ width: '44px' }} />
                    </colgroup>

                    <thead>
                      <tr className="h-[42px] border-b border-[#E6E9EF] dark:border-[#252A40] text-[11.5px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] bg-[#FAFBFD] dark:bg-[#191D2E]">
                        <th className="px-2 text-center border-r border-[#EEF0F5] dark:border-[#23283D]">
                          <TableCheckbox
                            checked={allSelected}
                            onChange={() => toggleSelectGroup(groupItems)}
                            ariaLabel={`Select all in ${group.name}`}
                          />
                        </th>
                        <th className="px-4 text-center border-r border-[#EEF0F5] dark:border-[#23283D]">
                          Title
                        </th>

                        {/* All Board Columns — Drag to Reorder, Click to Rename, Hover X to Delete (Status protected) */}
                        {columns.map((col) => {
                          const isProtectedStatus = col.builtInKey === 'status';
                          const isDragged = draggedColId === col.id;
                          const isDropTarget =
                            dragOverColId === col.id &&
                            draggedColId !== null &&
                            draggedColId !== col.id;

                          return (
                            <th
                              key={col.id}
                              draggable={editingColId !== col.id}
                              onDragStart={(e) => {
                                setDraggedColId(col.id);
                                e.dataTransfer.effectAllowed = 'move';
                                e.dataTransfer.setData('text/plain', col.id);
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = 'move';
                                if (dragOverColId !== col.id) setDragOverColId(col.id);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                const fromId =
                                  e.dataTransfer.getData('text/plain') || draggedColId;
                                if (fromId && fromId !== col.id) {
                                  onReorderColumns(fromId, col.id);
                                }
                                setDraggedColId(null);
                                setDragOverColId(null);
                              }}
                              onDragEnd={() => {
                                setDraggedColId(null);
                                setDragOverColId(null);
                              }}
                              className={`px-2 text-center border-r border-[#EEF0F5] dark:border-[#23283D] group/col select-none transition-colors ${
                                editingColId !== col.id
                                  ? 'cursor-grab active:cursor-grabbing'
                                  : ''
                              } ${
                                isDragged
                                  ? 'opacity-45 bg-[#EEF0FF]/60 dark:bg-[#232747]/60'
                                  : isDropTarget
                                  ? 'bg-[#EEF0FF] dark:bg-[#252B52] ring-2 ring-inset ring-[#8183FF]'
                                  : ''
                              }`}
                            >
                              <div className="flex items-center justify-center gap-1 min-w-0">
                                <GripVertical
                                  className="w-3 h-3 text-[#CBD5E1] dark:text-[#475569] opacity-0 group-hover/col:opacity-100 transition-opacity shrink-0"
                                  aria-hidden="true"
                                />
                                {editingColId === col.id ? (
                                  <input
                                    autoFocus
                                    defaultValue={col.name}
                                    onBlur={(e) => {
                                      onRenameColumn(col.id, e.target.value.trim() || col.name);
                                      setEditingColId(null);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        onRenameColumn(
                                          col.id,
                                          e.currentTarget.value.trim() || col.name
                                        );
                                        setEditingColId(null);
                                      }
                                      if (e.key === 'Escape') setEditingColId(null);
                                    }}
                                    className="w-24 text-center bg-white dark:bg-[#0F111A] border border-[#8183FF] rounded px-1 py-0.5 text-[11px] uppercase outline-none"
                                  />
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setEditingColId(col.id)}
                                    className="hover:text-[#6161FF] truncate cursor-text"
                                    title="Click to rename • Drag header to reorder"
                                  >
                                    {col.name}
                                  </button>
                                )}

                                {col.type === 'status' && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenEditStatusModal(col.id)}
                                    title={`Edit ${col.name} Labels`}
                                    className="p-0.5 rounded hover:bg-[#E8E7EE] dark:hover:bg-[#2A304A] text-[#94A3B8] hover:text-[#6161FF] transition-colors cursor-pointer shrink-0"
                                  >
                                    <SlidersHorizontal className="w-3 h-3" />
                                  </button>
                                )}

                                {col.type === 'tags' && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenEditTagsModal(col.id)}
                                    title={`Edit ${col.name} Tags`}
                                    className="p-0.5 rounded hover:bg-[#E8E7EE] dark:hover:bg-[#2A304A] text-[#94A3B8] hover:text-[#6161FF] transition-colors cursor-pointer shrink-0"
                                  >
                                    <SlidersHorizontal className="w-3 h-3" />
                                  </button>
                                )}

                                {!isProtectedStatus && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteColumn(col.id)}
                                    className="opacity-0 group-hover/col:opacity-100 p-0.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/50 text-[#94A3B8] hover:text-rose-500 transition-opacity cursor-pointer shrink-0"
                                    title={`Delete "${col.name}" column`}
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </th>
                          );
                        })}

                        {/* Add New Column (+) Trigger */}
                        <th className="px-1 text-center">
                          <button
                            onClick={onOpenAddColumnModal}
                            title="Add New Column"
                            className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[#64748B] hover:text-[#6161FF] hover:bg-[#EEF0FF] dark:hover:bg-[#232747] transition-colors cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#EEF0F5] dark:divide-[#23283D] text-[13.5px]">
                      {groupItems.map((item) => {
                        const isSelected = selectedIds.includes(item.id);

                        return (
                          <tr
                            key={item.id}
                            className={`h-[46px] group/row transition-colors ${
                              isSelected
                                ? 'bg-[#F5F6FF] dark:bg-[#1E2240]'
                                : 'hover:bg-[#FAFBFD] dark:hover:bg-[#1A1E30]'
                            }`}
                          >
                            {/* Checkbox */}
                            <td className="h-[46px] px-2 text-center border-r border-[#EEF0F5] dark:border-[#23283D] align-middle">
                              <TableCheckbox
                                checked={isSelected}
                                onChange={() => toggleSelect(item.id)}
                                ariaLabel={`Select ${item.title}`}
                              />
                            </td>

                            {/* Title */}
                            <td className="h-[46px] px-3.5 border-r border-[#EEF0F5] dark:border-[#23283D] align-middle overflow-hidden">
                              {editingTitleId === item.id ? (
                                <input
                                  autoFocus
                                  defaultValue={item.title}
                                  onBlur={(e) => {
                                    const val = e.target.value.trim();
                                    if (val) onUpdateItem(item.id, { title: val });
                                    setEditingTitleId(null);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      const val = e.currentTarget.value.trim();
                                      if (val) onUpdateItem(item.id, { title: val });
                                      setEditingTitleId(null);
                                    }
                                    if (e.key === 'Escape') setEditingTitleId(null);
                                  }}
                                  className="w-full h-[30px] px-2 rounded border border-[#8183FF] bg-white dark:bg-[#0F111A] text-[#1A1B20] dark:text-white outline-none text-[13.5px]"
                                />
                              ) : (
                                <div className="flex items-center justify-between gap-1.5 min-w-0">
                                  <span
                                    onClick={() => setEditingTitleId(item.id)}
                                    title={item.title}
                                    className="truncate font-medium text-[#1A1B20] dark:text-[#F1F5F9] cursor-text flex-1 min-w-0"
                                  >
                                    {item.title}
                                  </span>
                                  <button
                                    onClick={() => onOpenTaskDetail(item)}
                                    title="Open task details"
                                    className="opacity-0 group-hover/row:opacity-100 p-1 rounded-md text-[#94A3B8] hover:text-[#6161FF] hover:bg-[#EEF0FF] dark:hover:bg-[#252A48] transition-all shrink-0 cursor-pointer"
                                  >
                                    <Maximize2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>

                            {/* Dynamic Unified Column Cells (All 6 rich types!) */}
                            {columns.map((col) => {
                              if (col.type === 'status') {
                                const colOptions = getColumnStatusOptions(col, statusLabels);
                                const isBuiltIn = col.builtInKey === 'status';
                                const sid = getColumnStatusId(
                                  item,
                                  col,
                                  isBuiltIn
                                    ? colOptions[colOptions.length - 1]?.id || colOptions[0]?.id || ''
                                    : ''
                                );
                                const status =
                                  colOptions.find((s) => s.id === sid) ||
                                  (isBuiltIn ? colOptions[0] : undefined);

                                if (!status) {
                                  return (
                                    <td
                                      key={col.id}
                                      className="p-0 h-[46px] border-r border-[#EEF0F5] dark:border-[#23283D] align-middle"
                                    >
                                      <button
                                        type="button"
                                        onClick={(e) =>
                                          openPopover('status', item.id, col.id, e.currentTarget)
                                        }
                                        className="w-full h-[46px] px-3 text-[12.5px] italic text-[#CBD5E1] dark:text-[#475569] hover:bg-[#F4F3F9] dark:hover:bg-[#21263B] flex items-center justify-center transition-colors cursor-pointer"
                                      >
                                        <span className="truncate">Add status...</span>
                                      </button>
                                    </td>
                                  );
                                }

                                const statusTextColor = getContrastTextColor(status.color);
                                return (
                                  <td
                                    key={col.id}
                                    className="p-0 h-[46px] border-r border-[#EEF0F5] dark:border-[#23283D] align-middle"
                                  >
                                    <button
                                      type="button"
                                      onClick={(e) =>
                                        openPopover('status', item.id, col.id, e.currentTarget)
                                      }
                                      style={{
                                        backgroundColor: status.color,
                                        color: statusTextColor,
                                      }}
                                      className="w-full h-[46px] px-3 text-[13px] font-semibold flex items-center justify-center hover:brightness-95 transition-all cursor-pointer"
                                    >
                                      <span className="truncate">{status.label}</span>
                                    </button>
                                  </td>
                                );
                              }

                              if (col.type === 'date') {
                                const { startDate, endDate } = getColumnDate(item, col);
                                return (
                                  <td
                                    key={col.id}
                                    className="h-[46px] px-2.5 text-center border-r border-[#EEF0F5] dark:border-[#23283D] align-middle overflow-hidden"
                                  >
                                    <button
                                      type="button"
                                      onClick={(e) =>
                                        openPopover('date', item.id, col.id, e.currentTarget)
                                      }
                                      title={
                                        startDate
                                          ? formatDateRangePill(startDate, endDate)
                                          : 'Set date'
                                      }
                                      className={`inline-flex items-center justify-center max-w-full px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide transition-colors cursor-pointer ${
                                        startDate
                                          ? 'bg-[#F1F5F9] dark:bg-[#232840] hover:bg-[#E8E7F5] dark:hover:bg-[#2E3454] text-[#475569] dark:text-[#CBD5E1]'
                                          : 'text-[#CBD5E1] dark:text-[#475569] italic hover:bg-[#F4F3F9] dark:hover:bg-[#232840]'
                                      }`}
                                    >
                                      <span className="truncate whitespace-nowrap">
                                        {startDate
                                          ? formatDateRangePill(startDate, endDate)
                                          : 'Set date'}
                                      </span>
                                    </button>
                                  </td>
                                );
                              }

                              if (col.type === 'tags') {
                                const tags = getColumnTags(item, col);
                                const visibleTags = tags.slice(0, 2);
                                const extraCount = Math.max(0, tags.length - 2);
                                return (
                                  <td
                                    key={col.id}
                                    className="h-[46px] px-2 text-center border-r border-[#EEF0F5] dark:border-[#23283D] align-middle overflow-hidden"
                                  >
                                    <button
                                      type="button"
                                      onClick={(e) =>
                                        openPopover('tags', item.id, col.id, e.currentTarget)
                                      }
                                      title={
                                        tags.length > 0 ? tags.join(', ') : 'Click to assign tags'
                                      }
                                      className="w-full h-[34px] px-1 rounded-lg hover:bg-[#F4F3F9] dark:hover:bg-[#21263B] inline-flex flex-nowrap items-center justify-center gap-1 overflow-hidden transition-colors cursor-pointer"
                                    >
                                      {tags.length > 0 ? (
                                        <>
                                          {visibleTags.map((tag) => {
                                            const color = getTagColorForCol(col, tag);
                                            return (
                                              <span
                                                key={tag}
                                                style={{
                                                  backgroundColor: color,
                                                  color: getContrastTextColor(color),
                                                }}
                                                className="text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap max-w-[68px] truncate shrink-0"
                                              >
                                                {tag}
                                              </span>
                                            );
                                          })}
                                          {extraCount > 0 && (
                                            <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded-full bg-[#E8E7EE] dark:bg-[#2A304A] text-[#475569] dark:text-[#CBD5E1] shrink-0">
                                              +{extraCount}
                                            </span>
                                          )}
                                        </>
                                      ) : (
                                        <span className="text-[12.5px] text-[#CBD5E1] dark:text-[#475569] italic whitespace-nowrap">
                                          Add tag...
                                        </span>
                                      )}
                                    </button>
                                  </td>
                                );
                              }

                              if (col.type === 'text') {
                                const text = getColumnText(item, col);
                                return (
                                  <td
                                    key={col.id}
                                    className="h-[46px] px-3.5 border-r border-[#EEF0F5] dark:border-[#23283D] align-middle overflow-hidden"
                                  >
                                    <button
                                      type="button"
                                      onClick={(e) =>
                                        openPopover('text', item.id, col.id, e.currentTarget)
                                      }
                                      title={text || `Click to edit ${col.name}`}
                                      className="w-full text-left truncate text-[#475569] dark:text-[#CBD5E1] hover:text-[#1A1B20] dark:hover:text-white cursor-text block"
                                    >
                                      {text || (
                                        <span className="text-[#CBD5E1] dark:text-[#475569] italic">
                                          {col.builtInKey === 'copy' ? 'Add copy...' : 'Add text...'}
                                        </span>
                                      )}
                                    </button>
                                  </td>
                                );
                              }

                              if (col.type === 'files') {
                                const files = getColumnFiles(item, col);
                                return (
                                  <td
                                    key={col.id}
                                    className="h-[46px] px-2 text-center border-r border-[#EEF0F5] dark:border-[#23283D] align-middle overflow-hidden"
                                  >
                                    <div className="flex flex-nowrap items-center justify-center gap-1">
                                      {files.slice(0, 2).map((asset) => (
                                        <button
                                          key={asset.id}
                                          onClick={() => onOpenAssetPreview(asset)}
                                          title={`Preview ${asset.name}`}
                                          className="w-7 h-7 rounded-lg bg-[#F4F3F9] dark:bg-[#232840] hover:bg-[#E7E6FF] dark:hover:bg-[#2D3356] flex items-center justify-center transition-colors cursor-pointer overflow-hidden shrink-0"
                                        >
                                          {asset.type === 'image' ? (
                                            <img
                                              src={asset.url}
                                              alt={asset.name}
                                              className="w-full h-full object-cover"
                                            />
                                          ) : (
                                            <FileText className="w-4 h-4 text-rose-500" />
                                          )}
                                        </button>
                                      ))}
                                      {files.length > 2 && (
                                        <span className="text-[10.5px] font-bold px-1 py-0.5 rounded bg-[#E8E7EE] dark:bg-[#2A304A] text-[#475569] dark:text-[#CBD5E1] shrink-0">
                                          +{files.length - 2}
                                        </span>
                                      )}
                                      <button
                                        onClick={() => {
                                          setUploadingTarget({ itemId: item.id, colId: col.id });
                                          fileInputRef.current?.click();
                                        }}
                                        title="Attach file"
                                        className="w-6 h-6 rounded-md text-[#94A3B8] hover:text-[#6161FF] hover:bg-[#EEF0FF] dark:hover:bg-[#252A46] inline-flex items-center justify-center opacity-60 group-hover/row:opacity-100 transition-all cursor-pointer shrink-0"
                                      >
                                        <Paperclip className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                );
                              }

                              // col.type === 'link'
                              const linkVal = getColumnLink(item, col);
                              const cellKey = `${item.id}:${col.id}`;
                              return (
                                <td
                                  key={col.id}
                                  className="h-[46px] px-3 border-r border-[#EEF0F5] dark:border-[#23283D] align-middle overflow-hidden"
                                >
                                  {editingLinkKey === cellKey ? (
                                    <input
                                      autoFocus
                                      type="url"
                                      defaultValue={linkVal}
                                      placeholder="https://..."
                                      onBlur={(e) => {
                                        onUpdateItem(
                                          item.id,
                                          buildLinkPatch(item, col, e.target.value.trim())
                                        );
                                        setEditingLinkKey(null);
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          onUpdateItem(
                                            item.id,
                                            buildLinkPatch(item, col, e.currentTarget.value.trim())
                                          );
                                          setEditingLinkKey(null);
                                        }
                                        if (e.key === 'Escape') setEditingLinkKey(null);
                                      }}
                                      className="w-full h-[30px] px-2 rounded border border-[#8183FF] bg-white dark:bg-[#0F111A] text-[12px] text-[#1A1B20] dark:text-white outline-none"
                                    />
                                  ) : (
                                    <div className="flex items-center justify-between gap-1 min-w-0">
                                      {linkVal ? (
                                        <a
                                          href={
                                            linkVal.startsWith('http')
                                              ? linkVal
                                              : `https://${linkVal}`
                                          }
                                          target="_blank"
                                          rel="noreferrer"
                                          className="truncate text-[12.5px] text-[#6161FF] dark:text-[#989AFF] hover:underline flex items-center gap-1 min-w-0"
                                        >
                                          <span className="truncate">
                                            {linkVal.replace(/^https?:\/\//, '')}
                                          </span>
                                          <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
                                        </a>
                                      ) : (
                                        <span
                                          onClick={() => setEditingLinkKey(cellKey)}
                                          className="text-[12.5px] text-[#CBD5E1] dark:text-[#475569] italic cursor-text truncate"
                                        >
                                          Add URL...
                                        </span>
                                      )}
                                      <button
                                        onClick={() => setEditingLinkKey(cellKey)}
                                        className="opacity-0 group-hover/row:opacity-100 p-1 rounded text-[#94A3B8] hover:text-[#6161FF] cursor-pointer shrink-0"
                                        title="Edit URL"
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </button>
                                    </div>
                                  )}
                                </td>
                              );
                            })}

                            {/* Quick Row Soft Delete */}
                            <td className="h-[46px] px-1 text-center align-middle">
                              <button
                                onClick={() => onDeleteItems([item.id])}
                                title="Move to Deleted Items"
                                className="opacity-0 group-hover/row:opacity-100 p-1.5 rounded-lg text-[#94A3B8] hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}

                      {/* + Add New Item Row */}
                      <tr className="h-[44px]">
                        <td
                          colSpan={3 + columns.length}
                          className="px-4 bg-white dark:bg-[#151826] align-middle"
                        >
                          {addingInGroup === group.id ? (
                            <div className="flex items-center gap-2 max-w-md">
                              <input
                                autoFocus
                                value={newItemTitle}
                                onChange={(e) => setNewItemTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleCreateItem(group.id);
                                  if (e.key === 'Escape') {
                                    setAddingInGroup(null);
                                    setNewItemTitle('');
                                  }
                                }}
                                onBlur={() => {
                                  if (newItemTitle.trim()) {
                                    handleCreateItem(group.id);
                                  } else {
                                    setAddingInGroup(null);
                                  }
                                }}
                                placeholder={`Add a new ${group.name.toLowerCase()} post...`}
                                className="flex-1 h-[32px] px-3 rounded-lg border border-[#8183FF] bg-[#FAF9FF] dark:bg-[#1C2034] text-[13px] text-[#1A1B20] dark:text-white outline-none"
                              />
                              <button
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => handleCreateItem(group.id)}
                                className="h-[32px] px-3.5 rounded-lg bg-[#8183FF] hover:bg-[#6E70F5] text-white text-[12.5px] font-semibold cursor-pointer"
                              >
                                Add
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setAddingInGroup(group.id);
                                setNewItemTitle('');
                              }}
                              className="inline-flex items-center gap-2 text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#6161FF] dark:hover:text-[#A5A7FF] transition-colors cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Add New Item</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        );
      })}

      {/* Add New Group */}
      <div>
        {addingGroup ? (
          <div className="inline-flex items-center gap-2 p-2 rounded-[12px] bg-white dark:bg-[#171B2B] border border-[#8183FF] shadow-sm">
            <input
              autoFocus
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateGroup();
                if (e.key === 'Escape') {
                  setAddingGroup(false);
                  setNewGroupName('');
                }
              }}
              placeholder="New group name (e.g. Newsletter)..."
              className="px-2.5 py-1 text-[13.5px] bg-transparent outline-none text-[#1A1B20] dark:text-white w-60"
            />
            <button
              onClick={handleCreateGroup}
              className="px-3.5 py-1.5 rounded-lg bg-[#8183FF] text-white text-[12.5px] font-semibold cursor-pointer"
            >
              Create
            </button>
            <button
              onClick={() => setAddingGroup(false)}
              className="p-1.5 text-[#94A3B8] hover:text-[#475569] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setAddingGroup(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] border border-dashed border-[#CBD5E1] dark:border-[#2E3552] text-[13.5px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:border-[#8183FF] hover:text-[#6161FF] hover:bg-[#FAF9FF] dark:hover:bg-[#1A1E32] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Group</span>
          </button>
        )}
      </div>

      {/* Portal-Rendered Cell Popovers (Status, Date, Tags, Text) — Works for ALL columns! */}
      {activePopover && activePopoverItem && activePopoverCol && (
        <CellPopoverPortal
          anchorEl={activePopover.anchorEl}
          onClose={() => setActivePopover(null)}
          width={
            activePopover.kind === 'date'
              ? 248
              : activePopover.kind === 'text'
              ? 310
              : activePopover.kind === 'tags'
              ? 224
              : 200
          }
        >
          {activePopover.kind === 'status' && (() => {
            const colOptions = getColumnStatusOptions(activePopoverCol, statusLabels);
            const isBuiltIn = activePopoverCol.builtInKey === 'status';
            const currentSid = getColumnStatusId(
              activePopoverItem,
              activePopoverCol,
              isBuiltIn ? colOptions[0]?.id || '' : ''
            );
            return (
              <div className="p-2.5 space-y-2">
                {colOptions.length === 0 ? (
                  <div className="px-2 py-2 text-center text-[11.5px] text-[#94A3B8] italic">
                    No labels yet — add one below
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-0.5">
                    {colOptions.map((lbl) => (
                      <button
                        key={lbl.id}
                        onClick={() => {
                          onUpdateItem(
                            activePopoverItem.id,
                            buildStatusPatch(activePopoverItem, activePopoverCol, lbl.id)
                          );
                          setActivePopover(null);
                        }}
                        style={{
                          backgroundColor: lbl.color,
                          color: getContrastTextColor(lbl.color),
                        }}
                        className="w-full py-1.5 px-3 rounded-[8px] text-[12.5px] font-semibold flex items-center justify-between hover:brightness-95 transition-all cursor-pointer"
                      >
                        <span className="truncate">{lbl.label}</span>
                        {lbl.id === currentSid && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    ))}
                  </div>
                )}

                {!isBuiltIn && (
                  <div className="flex items-center gap-1.5 pt-1 border-t border-[#EEF0F5] dark:border-[#2B314D]">
                    <input
                      value={quickStatusInput}
                      onChange={(e) => setQuickStatusInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickCreateStatus(activePopoverItem, activePopoverCol);
                        }
                      }}
                      placeholder="+ New label..."
                      className="flex-1 min-w-0 px-2 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#121523] border border-[#E2E8F0] dark:border-[#2F3654] text-[12px] text-[#1A1B20] dark:text-white outline-none focus:border-[#8183FF]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickCreateStatus(activePopoverItem, activePopoverCol)
                      }
                      disabled={!quickStatusInput.trim()}
                      className="px-2 py-1 rounded-md bg-[#8183FF] disabled:opacity-40 text-white text-[11.5px] font-semibold cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                )}

                <div className="pt-1 border-t border-[#EEF0F5] dark:border-[#2B314D]">
                  <button
                    onClick={() => {
                      const colId = activePopoverCol.id;
                      setActivePopover(null);
                      onOpenEditStatusModal(colId);
                    }}
                    className="w-full py-1.5 px-2 rounded-lg text-[12px] font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#6161FF] hover:bg-[#F4F3F9] dark:hover:bg-[#252A44] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit {activePopoverCol.name} Labels</span>
                  </button>
                </div>
              </div>
            );
          })()}

          {activePopover.kind === 'date' && (() => {
            const { startDate, endDate } = getColumnDate(activePopoverItem, activePopoverCol);
            return (
              <div className="p-3.5 text-left space-y-2.5">
                <div>
                  <label className="block text-[10.5px] font-bold uppercase text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      const nextEnd =
                        endDate && nextStart && endDate < nextStart ? nextStart : endDate;
                      onUpdateItem(
                        activePopoverItem.id,
                        buildDatePatch(activePopoverItem, activePopoverCol, nextStart, nextEnd)
                      );
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#2F3654] bg-[#F8FAFC] dark:bg-[#121523] text-[12.5px] text-[#1A1B20] dark:text-white dark:[color-scheme:dark] outline-none focus:border-[#8183FF]"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold uppercase text-[#64748B] dark:text-[#94A3B8] mb-1">
                    End Date (Optional Range)
                  </label>
                  <input
                    type="date"
                    value={endDate || ''}
                    min={startDate || undefined}
                    onChange={(e) =>
                      onUpdateItem(
                        activePopoverItem.id,
                        buildDatePatch(
                          activePopoverItem,
                          activePopoverCol,
                          startDate,
                          e.target.value || undefined
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#2F3654] bg-[#F8FAFC] dark:bg-[#121523] text-[12.5px] text-[#1A1B20] dark:text-white dark:[color-scheme:dark] outline-none focus:border-[#8183FF]"
                  />
                </div>
                <div className="flex justify-between items-center pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateItem(
                        activePopoverItem.id,
                        buildDatePatch(activePopoverItem, activePopoverCol, startDate, undefined)
                      )
                    }
                    className="text-[11.5px] text-[#94A3B8] hover:text-[#475569] dark:hover:text-[#E2E8F0] cursor-pointer"
                  >
                    Single day
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePopover(null)}
                    className="px-3 py-1 rounded-lg bg-[#8183FF] hover:bg-[#6E70F5] text-white text-[11.5px] font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            );
          })()}

          {activePopover.kind === 'tags' && (() => {
            const currentTags = getColumnTags(activePopoverItem, activePopoverCol);
            const colOptions = getColumnTagOptions(activePopoverCol, platformTags);
            return (
              <div className="p-2.5 space-y-2">
                {colOptions.length === 0 ? (
                  <div className="px-2 py-2 text-center text-[11.5px] text-[#94A3B8] italic">
                    No tags yet — add one below
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-0.5">
                    {colOptions.map((tag) => {
                      const active = currentTags.includes(tag.label);
                      return (
                        <button
                          type="button"
                          key={tag.id}
                          onClick={() =>
                            toggleTagOnColumn(activePopoverItem, activePopoverCol, tag.label)
                          }
                          style={{
                            backgroundColor: tag.color,
                            color: getContrastTextColor(tag.color),
                          }}
                          className={`w-full py-1.5 px-3 rounded-[8px] text-[12.5px] font-semibold flex items-center justify-between transition-all cursor-pointer ${
                            active
                              ? 'ring-2 ring-offset-1 ring-[#8183FF] dark:ring-offset-[#1C2034]'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                        >
                          <span className="truncate">{tag.label}</span>
                          {active && <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center gap-1.5 pt-1 border-t border-[#EEF0F5] dark:border-[#2B314D]">
                  <input
                    value={quickTagInput}
                    onChange={(e) => setQuickTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleQuickCreateTag(activePopoverItem, activePopoverCol);
                      }
                    }}
                    placeholder="+ New tag..."
                    className="flex-1 min-w-0 px-2 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#121523] border border-[#E2E8F0] dark:border-[#2F3654] text-[12px] text-[#1A1B20] dark:text-white outline-none focus:border-[#8183FF]"
                  />
                  <button
                    type="button"
                    onClick={() => handleQuickCreateTag(activePopoverItem, activePopoverCol)}
                    disabled={!quickTagInput.trim()}
                    className="px-2 py-1 rounded-md bg-[#8183FF] disabled:opacity-40 text-white text-[11.5px] font-semibold cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const colId = activePopoverCol.id;
                    setActivePopover(null);
                    onOpenEditTagsModal(colId);
                  }}
                  className="w-full py-1.5 px-2 rounded-lg text-[12px] font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#6161FF] hover:bg-[#F4F3F9] dark:hover:bg-[#252A44] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit {activePopoverCol.name} Tags</span>
                </button>
              </div>
            );
          })()}

          {activePopover.kind === 'text' && (
            <div className="p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                  {activePopoverCol.name}
                </span>
                <button
                  type="button"
                  onClick={() => setActivePopover(null)}
                  className="text-[11.5px] font-semibold text-[#8183FF] hover:text-[#6161FF] cursor-pointer"
                >
                  Done
                </button>
              </div>
              <textarea
                autoFocus
                rows={4}
                value={getColumnText(activePopoverItem, activePopoverCol)}
                onChange={(e) =>
                  onUpdateItem(
                    activePopoverItem.id,
                    buildTextPatch(activePopoverItem, activePopoverCol, e.target.value)
                  )
                }
                placeholder={`Write ${activePopoverCol.name.toLowerCase()}...`}
                className="w-full p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#2F3654] focus:border-[#8183FF] bg-[#F8FAFC] dark:bg-[#121523] text-[12.5px] text-[#1A1B20] dark:text-white outline-none resize-none leading-relaxed"
              />
            </div>
          )}
        </CellPopoverPortal>
      )}

      {/* Group Color Picker Popover */}
      {groupColorPopover && (() => {
        const targetGroup = groups.find((g) => g.id === groupColorPopover.groupId);
        if (!targetGroup) return null;
        return (
          <CellPopoverPortal
            anchorEl={groupColorPopover.anchorEl}
            onClose={() => setGroupColorPopover(null)}
            width={240}
          >
            <div className="p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                  Group Color
                </span>
                <span className="text-[11px] font-medium text-[#94A3B8] truncate max-w-[120px]">
                  {targetGroup.name}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {STATUS_COLOR_PALETTE.map((hex) => {
                  const isSelected =
                    targetGroup.color.toLowerCase() === hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        onChangeGroupColor(targetGroup.id, hex);
                        setGroupColorPopover(null);
                      }}
                      style={{ backgroundColor: hex }}
                      className={`h-7 rounded-[7px] transition-transform hover:scale-110 cursor-pointer flex items-center justify-center ${
                        isSelected
                          ? 'ring-2 ring-offset-2 ring-[#8183FF] dark:ring-offset-[#1C2034] scale-105'
                          : ''
                      }`}
                      title={hex}
                    >
                      {isSelected && (
                        <Check
                          className="w-3.5 h-3.5 stroke-[3]"
                          style={{ color: getContrastTextColor(hex) }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#EEF0F5] dark:border-[#2B314D] flex items-center gap-2">
                <input
                  type="color"
                  value={/^#[0-9A-Fa-f]{6}$/.test(targetGroup.color) ? targetGroup.color : '#8183FF'}
                  onChange={(e) => onChangeGroupColor(targetGroup.id, e.target.value.toUpperCase())}
                  className="w-7 h-7 rounded-md border border-[#E2E8F0] dark:border-[#2F3654] bg-transparent cursor-pointer shrink-0 p-0"
                  title="Pick custom color"
                />
                <input
                  value={targetGroup.color}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) {
                      onChangeGroupColor(targetGroup.id, val.toUpperCase());
                    }
                  }}
                  className="flex-1 min-w-0 px-2 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#121523] border border-[#E2E8F0] dark:border-[#2F3654] text-[12px] font-mono uppercase text-[#475569] dark:text-[#E2E8F0] outline-none focus:border-[#8183FF]"
                />
                <button
                  type="button"
                  onClick={() => setGroupColorPopover(null)}
                  className="px-2.5 py-1 rounded-md bg-[#8183FF] hover:bg-[#6E70F5] text-white text-[11.5px] font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </CellPopoverPortal>
        );
      })()}

      {/* Monday.com-style Floating Bulk Actions Bar (Elevated & high-visibility) */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-10 sm:bottom-12 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 sm:gap-4 px-5 sm:px-6 py-3.5 rounded-2xl bg-[#1A1E33] dark:bg-[#232846] text-white shadow-[0_24px_54px_-10px_rgba(15,23,42,0.7)] border border-[#8183FF]/45 ring-2 ring-[#8183FF]/20 backdrop-blur-md">
          <div className="flex items-center gap-2.5 pr-3 border-r border-white/15">
            <span className="w-7 h-7 rounded-full bg-[#8183FF] text-[13px] font-bold flex items-center justify-center shadow-sm">
              {selectedIds.length}
            </span>
            <span className="text-[14px] font-semibold whitespace-nowrap">
              {selectedIds.length === 1 ? 'item selected' : 'items selected'}
            </span>
          </div>

          <div className="relative">
            <button
              onClick={() => setMoveMenuOpen(!moveMenuOpen)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/12 hover:bg-white/22 text-[13.5px] font-semibold transition-colors cursor-pointer"
            >
              <FolderInput className="w-4 h-4" />
              <span>Move</span>
            </button>
            {moveMenuOpen && (
              <div className="absolute bottom-14 left-0 w-56 rounded-xl bg-white dark:bg-[#1C2034] border border-[#E8E7EE] dark:border-[#2E3552] shadow-2xl py-1.5 text-[#1A1B20] dark:text-white">
                <div className="px-3 py-1 text-[10.5px] font-bold uppercase text-[#94A3B8]">
                  Move to group
                </div>
                {groups.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => {
                      onMoveItemsToGroup(selectedIds, g.id);
                      setSelectedIds([]);
                      setMoveMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-[13px] hover:bg-[#F4F3F9] dark:hover:bg-[#252A44] text-left cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: g.color }}
                    />
                    <span className="truncate">{g.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => {
              onDeleteItems(selectedIds);
              setSelectedIds([]);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-[13.5px] font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete</span>
          </button>

          <button
            onClick={() => setSelectedIds([])}
            className="p-2 rounded-xl hover:bg-white/12 text-white/75 hover:text-white transition-colors cursor-pointer"
            aria-label="Clear selection"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
      )}
    </div>
  );
};
