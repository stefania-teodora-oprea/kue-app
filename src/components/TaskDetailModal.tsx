import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  X,
  Circle,
  AlignLeft,
  Calendar as CalendarIcon,
  Hash,
  FileText,
  Paperclip,
  Link2,
  ExternalLink,
  Trash2,
  Plus,
  Pencil,
  Image as ImageIcon,
  Check,
  ChevronDown,
} from 'lucide-react';
import {
  AssetAttachment,
  BoardColumn,
  ColumnType,
  Group,
  PlatformTag,
  StatusLabel,
  TaskItem,
} from '../types';
import { getContrastTextColor } from '../data/seedData';
import { formatDateRangeReadable } from '../utils/dateUtils';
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

interface TaskDetailModalProps {
  mode?: 'edit' | 'create';
  item: TaskItem;
  workspaceName: string;
  groups: Group[];
  statusLabels: StatusLabel[];
  platformTags: PlatformTag[];
  columns: BoardColumn[];
  onClose: () => void;
  onUpdate: (patch: Partial<TaskItem>) => void;
  onDelete?: () => void;
  onSubmitCreate?: () => void;
  onOpenAssetPreview: (asset: AssetAttachment) => void;
  onOpenEditStatusModal: (colId: string) => void;
  onOpenEditTagsModal: (colId: string) => void;
  onQuickAddStatusForColumn: (colId: string, label: string) => string;
  onQuickAddTagForColumn: (colId: string, label: string) => void;
}

function getColumnIcon(type: ColumnType) {
  switch (type) {
    case 'status':
      return <AlignLeft className="w-4 h-4 shrink-0" />;
    case 'date':
      return <CalendarIcon className="w-4 h-4 shrink-0" />;
    case 'tags':
      return <Hash className="w-4 h-4 shrink-0" />;
    case 'text':
      return <FileText className="w-4 h-4 shrink-0" />;
    case 'files':
      return <Paperclip className="w-4 h-4 shrink-0" />;
    case 'link':
      return <Link2 className="w-4 h-4 shrink-0" />;
  }
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  mode = 'edit',
  item,
  workspaceName,
  groups,
  statusLabels,
  platformTags,
  columns,
  onClose,
  onUpdate,
  onDelete,
  onSubmitCreate,
  onOpenAssetPreview,
  onOpenEditStatusModal,
  onOpenEditTagsModal,
  onQuickAddStatusForColumn,
  onQuickAddTagForColumn,
}) => {
  const isCreate = mode === 'create';
  const [activePopover, setActivePopover] = useState<{
    kind: 'status' | 'tags';
    colId: string;
    anchorEl: HTMLElement;
  } | null>(null);
  const [quickTagInput, setQuickTagInput] = useState('');
  const [quickStatusInput, setQuickStatusInput] = useState('');
  const [editingDateColId, setEditingDateColId] = useState<string | null>(null);
  const [editingLinkColId, setEditingLinkColId] = useState<string | null>(null);
  const [uploadingColId, setUploadingColId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const titleTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Auto-grow the title textarea so long titles wrap cleanly and NEVER clip horizontally
  useLayoutEffect(() => {
    const el = titleTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [item.title]);

  const currentGroup = groups.find((g) => g.id === item.groupId);
  const activePopoverCol = activePopover
    ? columns.find((c) => c.id === activePopover.colId) || null
    : null;

  const getTagColorForCol = (col: BoardColumn, label: string) => {
    const options = getColumnTagOptions(col, platformTags);
    return (
      options.find((t) => t.label.toLowerCase() === label.toLowerCase())?.color || '#64748B'
    );
  };

  const handleQuickCreateTag = (col: BoardColumn) => {
    const raw = quickTagInput.trim();
    if (!raw) return;
    const normalized = raw.startsWith('#') ? raw : `#${raw}`;
    onQuickAddTagForColumn(col.id, normalized);
    const current = getColumnTags(item, col);
    if (!current.includes(normalized)) {
      onUpdate(buildTagsPatch(item, col, [...current, normalized]));
    }
    setQuickTagInput('');
  };

  const handleQuickCreateStatus = (col: BoardColumn) => {
    const raw = quickStatusInput.trim();
    if (!raw) return;
    const newId = onQuickAddStatusForColumn(col.id, raw);
    onUpdate(buildStatusPatch(item, col, newId));
    setQuickStatusInput('');
    setActivePopover(null);
  };

  const toggleTag = (col: BoardColumn, tagLabel: string) => {
    const current = getColumnTags(item, col);
    const next = current.includes(tagLabel)
      ? current.filter((p) => p !== tagLabel)
      : [...current, tagLabel];
    onUpdate(buildTagsPatch(item, col, next));
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadingColId) return;
    const col = columns.find((c) => c.id === uploadingColId);
    if (!col) return;

    const reader = new FileReader();
    reader.onload = () => {
      const isImg = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const asset: AssetAttachment = {
        id: `ast-${Date.now()}`,
        name: file.name,
        type: isImg ? 'image' : isPdf ? 'pdf' : 'other',
        url: String(reader.result),
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      };
      const existing = getColumnFiles(item, col);
      onUpdate(buildFilesPatch(item, col, [...existing, asset]));
      setUploadingColId(null);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const removeAsset = (col: BoardColumn, assetId: string) => {
    const existing = getColumnFiles(item, col);
    onUpdate(
      buildFilesPatch(
        item,
        col,
        existing.filter((a) => a.id !== assetId)
      )
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292C49]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[580px] max-h-[90vh] flex flex-col rounded-[18px] bg-white dark:bg-[#171B2B] border border-[#E8E7EE] dark:border-[#272D45] shadow-[0_32px_70px_-12px_rgba(41,44,73,0.28)] overflow-hidden"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf,.doc,.docx"
          className="hidden"
          onChange={handleFileAttach}
        />

        {/* Header with wrapping auto-growing Title (no horizontal clipping!) */}
        <div className="px-6 sm:px-8 pt-6 pb-4 flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <textarea
              ref={titleTextareaRef}
              autoFocus={isCreate}
              rows={1}
              value={item.title}
              onChange={(e) => onUpdate({ title: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.currentTarget.blur();
                }
              }}
              className="w-full text-[20px] sm:text-[22px] font-bold text-[#1A1B20] dark:text-white placeholder:text-[#CBD5E1] dark:placeholder:text-[#475569] bg-transparent outline-none focus:bg-[#F8FAFC] dark:focus:bg-[#1F2438] rounded-lg px-1 -mx-1 transition-colors resize-none overflow-hidden leading-snug break-words"
              placeholder="Social Post"
            />
            <p className="mt-1 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
              in → <span className="text-[#8183FF] font-medium">{workspaceName}</span> Board
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 rounded-full text-[#64748B] hover:text-[#1A1B20] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-[#232840] transition-colors cursor-pointer shrink-0"
            aria-label="Close popup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Key-Value Rows — 100% synced with Main Table columns! */}
        <div className="px-6 sm:px-8 py-3 space-y-3.5 overflow-y-auto overflow-x-hidden flex-1">
          {/* Group (Always available to organize posts) */}
          <div className="grid grid-cols-1 sm:grid-cols-[124px_1fr] items-center gap-1.5 sm:gap-4">
            <div className="flex items-center gap-2 text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] min-w-0">
              <Circle className="w-4 h-4 shrink-0" />
              <span className="truncate">Group</span>
            </div>
            <div className="relative min-w-0 flex items-center bg-[#F4F3F9] dark:bg-[#1E2235] rounded-[8px] px-3 py-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 mr-2.5"
                style={{ backgroundColor: currentGroup?.color || '#10B981' }}
              />
              <select
                value={item.groupId}
                onChange={(e) => onUpdate({ groupId: e.target.value })}
                className="w-full min-w-0 bg-transparent text-[13.5px] font-medium text-[#1A1B20] dark:text-white outline-none cursor-pointer"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id} className="dark:bg-[#171B2B]">
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dynamic Board Columns */}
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
              const currentStatus =
                colOptions.find((s) => s.id === sid) ||
                (isBuiltIn ? colOptions[0] : undefined);
              return (
                <div
                  key={col.id}
                  className="grid grid-cols-1 sm:grid-cols-[124px_1fr] items-center gap-1.5 sm:gap-4"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] min-w-0">
                    {getColumnIcon(col.type)}
                    <span className="truncate" title={col.name}>
                      {col.name}
                    </span>
                  </div>
                  <div className="min-w-0">
                    {currentStatus ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          const anchorEl = e.currentTarget;
                          setQuickStatusInput('');
                          setActivePopover((prev) =>
                            prev?.kind === 'status' && prev.colId === col.id
                              ? null
                              : { kind: 'status', colId: col.id, anchorEl }
                          );
                        }}
                        style={{
                          backgroundColor: currentStatus.color,
                          color: getContrastTextColor(currentStatus.color),
                        }}
                        className="w-full py-2.5 px-4 rounded-[8px] text-[13.5px] font-semibold text-center hover:brightness-95 transition-all cursor-pointer truncate"
                      >
                        {currentStatus.label}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          const anchorEl = e.currentTarget;
                          setQuickStatusInput('');
                          setActivePopover((prev) =>
                            prev?.kind === 'status' && prev.colId === col.id
                              ? null
                              : { kind: 'status', colId: col.id, anchorEl }
                          );
                        }}
                        className="w-full py-2 px-3 rounded-[8px] bg-[#F4F3F9] dark:bg-[#1E2235] hover:bg-[#ECEAF6] dark:hover:bg-[#262B44] text-[13px] text-[#94A3B8] italic text-center transition-colors cursor-pointer"
                      >
                        Add status...
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            if (col.type === 'date') {
              const { startDate, endDate } = getColumnDate(item, col);
              const isEditing = editingDateColId === col.id;
              return (
                <div
                  key={col.id}
                  className="grid grid-cols-1 sm:grid-cols-[124px_1fr] items-center gap-1.5 sm:gap-4"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] min-w-0">
                    {getColumnIcon(col.type)}
                    <span className="truncate" title={col.name}>
                      {col.name}
                    </span>
                  </div>
                  <div className="min-w-0">
                    {isEditing ? (
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => {
                            const nextStart = e.target.value;
                            const nextEnd =
                              endDate && nextStart && endDate < nextStart
                                ? nextStart
                                : endDate;
                            onUpdate(buildDatePatch(item, col, nextStart, nextEnd));
                          }}
                          className="w-full min-w-0 px-2.5 py-2 rounded-[8px] bg-[#F4F3F9] dark:bg-[#1E2235] border border-[#8183FF]/50 text-[12.5px] text-[#1A1B20] dark:text-white dark:[color-scheme:dark] outline-none"
                        />
                        <div className="flex items-center gap-1.5 min-w-0">
                          <input
                            type="date"
                            value={endDate || ''}
                            min={startDate || undefined}
                            onChange={(e) =>
                              onUpdate(
                                buildDatePatch(item, col, startDate, e.target.value || undefined)
                              )
                            }
                            className="w-full min-w-0 px-2.5 py-2 rounded-[8px] bg-[#F4F3F9] dark:bg-[#1E2235] border border-[#E2E8F0] dark:border-[#2E3552] text-[12.5px] text-[#1A1B20] dark:text-white dark:[color-scheme:dark] outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setEditingDateColId(null)}
                            className="px-2.5 py-2 rounded-[8px] bg-[#8183FF] text-white text-[12px] font-semibold cursor-pointer shrink-0"
                          >
                            OK
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingDateColId(col.id)}
                        className="w-full py-2 px-3 rounded-[8px] bg-[#F4F3F9] dark:bg-[#1E2235] hover:bg-[#ECEAF6] dark:hover:bg-[#262B44] text-[13.5px] font-medium text-[#1A1B20] dark:text-white text-center transition-colors cursor-pointer"
                      >
                        {startDate ? (
                          formatDateRangeReadable(startDate, endDate)
                        ) : (
                          <span className="text-[#94A3B8] italic">Set date...</span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            if (col.type === 'tags') {
              const tags = getColumnTags(item, col);
              return (
                <div
                  key={col.id}
                  className="grid grid-cols-1 sm:grid-cols-[124px_1fr] items-center gap-1.5 sm:gap-4"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] min-w-0">
                    {getColumnIcon(col.type)}
                    <span className="truncate" title={col.name}>
                      {col.name}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        const anchorEl = e.currentTarget;
                        setActivePopover((prev) =>
                          prev?.kind === 'tags' && prev.colId === col.id
                            ? null
                            : { kind: 'tags', colId: col.id, anchorEl }
                        );
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          const anchorEl = e.currentTarget;
                          setActivePopover((prev) =>
                            prev?.kind === 'tags' && prev.colId === col.id
                              ? null
                              : { kind: 'tags', colId: col.id, anchorEl }
                          );
                        }
                      }}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-[8px] bg-[#F4F3F9] dark:bg-[#1E2235] hover:bg-[#ECEAF6] dark:hover:bg-[#262B44] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
                        {tags.length > 0 ? (
                          tags.map((tagLabel) => {
                            const color = getTagColorForCol(col, tagLabel);
                            const textColor = getContrastTextColor(color);
                            return (
                              <span
                                key={tagLabel}
                                style={{ backgroundColor: color, color: textColor }}
                                className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-0.5 rounded-full text-[12px] font-semibold"
                              >
                                <span>{tagLabel}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleTag(col, tagLabel);
                                  }}
                                  aria-label={`Remove ${tagLabel}`}
                                  className="p-0.5 rounded-full hover:bg-black/15 transition-colors cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-[13px] text-[#94A3B8] italic">
                            Select tags...
                          </span>
                        )}
                      </div>
                      <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
                    </div>
                  </div>
                </div>
              );
            }

            if (col.type === 'text') {
              const textVal = getColumnText(item, col);
              return (
                <div
                  key={col.id}
                  className="grid grid-cols-1 sm:grid-cols-[124px_1fr] items-start gap-1.5 sm:gap-4"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] pt-2.5 min-w-0">
                    {getColumnIcon(col.type)}
                    <span className="truncate" title={col.name}>
                      {col.name}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <textarea
                      rows={3}
                      value={textVal}
                      onChange={(e) =>
                        onUpdate(buildTextPatch(item, col, e.target.value))
                      }
                      className="w-full h-[96px] p-2.5 px-3.5 rounded-[8px] bg-[#F4F3F9] dark:bg-[#1E2235] hover:bg-[#ECEAF6] dark:hover:bg-[#262B44] focus:bg-[#F4F3F9] dark:focus:bg-[#1E2235] border border-transparent focus:border-[#8183FF] text-[13.5px] text-[#334155] dark:text-[#E2E8F0] placeholder:text-[#94A3B8] placeholder:italic outline-none resize-none leading-relaxed transition-colors"
                      placeholder={`Add ${col.name.toLowerCase()}...`}
                    />
                  </div>
                </div>
              );
            }

            if (col.type === 'files') {
              const files = getColumnFiles(item, col);
              return (
                <div
                  key={col.id}
                  className="grid grid-cols-1 sm:grid-cols-[124px_1fr] items-center gap-1.5 sm:gap-4"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] min-w-0">
                    {getColumnIcon(col.type)}
                    <span className="truncate" title={col.name}>
                      {col.name}
                    </span>
                  </div>
                  <div className="min-w-0 flex flex-wrap items-center gap-2 p-2 rounded-[8px] bg-[#F4F3F9] dark:bg-[#1E2235] min-h-[42px]">
                    {files.map((asset) => (
                      <div
                        key={asset.id}
                        className="inline-flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-lg bg-white dark:bg-[#151826] border border-[#E6E9EF] dark:border-[#2C334E] text-[12px] font-medium text-[#292C49] dark:text-white max-w-full"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenAssetPreview(asset)}
                          className="inline-flex items-center gap-1.5 hover:text-[#6161FF] cursor-pointer min-w-0"
                        >
                          {asset.type === 'image' ? (
                            <ImageIcon className="w-3.5 h-3.5 text-[#8183FF] shrink-0" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          )}
                          <span className="max-w-[160px] truncate">{asset.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeAsset(col, asset.id)}
                          className="p-0.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[#94A3B8] hover:text-rose-500 cursor-pointer shrink-0"
                          title="Remove asset"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setUploadingColId(col.id);
                        fileInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-semibold text-[#6161FF] dark:text-[#A5A7FF] hover:bg-[#E7E6FF]/70 dark:hover:bg-[#2A3052] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Attach file</span>
                    </button>
                  </div>
                </div>
              );
            }

            // col.type === 'link'
            const linkVal = getColumnLink(item, col);
            const isEditing = editingLinkColId === col.id;
            return (
              <div
                key={col.id}
                className="grid grid-cols-1 sm:grid-cols-[124px_1fr] items-center gap-1.5 sm:gap-4"
              >
                <div className="flex items-center gap-2 text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] min-w-0">
                  {getColumnIcon(col.type)}
                  <span className="truncate" title={col.name}>
                    {col.name}
                  </span>
                </div>
                <div className="min-w-0">
                  {isEditing ? (
                    <input
                      autoFocus
                      type="text"
                      value={linkVal}
                      onChange={(e) =>
                        onUpdate(buildLinkPatch(item, col, e.target.value))
                      }
                      onBlur={() => setEditingLinkColId(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === 'Escape') {
                          setEditingLinkColId(null);
                        }
                      }}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-[8px] bg-[#F4F3F9] dark:bg-[#1E2235] border border-[#8183FF] text-[13px] text-[#1A1B20] dark:text-white outline-none"
                    />
                  ) : (
                    <div className="min-w-0 flex items-center justify-between gap-2 px-1">
                      {linkVal ? (
                        <a
                          href={linkVal.startsWith('http') ? linkVal : `https://${linkVal}`}
                          target="_blank"
                          rel="noreferrer"
                          title={linkVal}
                          className="min-w-0 flex-1 text-[13.5px] font-medium text-[#8183FF] hover:text-[#6161FF] hover:underline inline-flex items-center gap-1.5"
                        >
                          <span className="truncate">{linkVal}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingLinkColId(col.id)}
                          className="text-[13px] text-[#94A3B8] italic hover:text-[#6161FF] cursor-pointer"
                        >
                          Add URL...
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingLinkColId(col.id)}
                        className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#6161FF] hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer shrink-0"
                        title="Edit link"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 sm:px-8 py-4 border-t border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-between bg-[#FDFDFF] dark:bg-[#141724]">
          {isCreate ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-[10px] text-[13.5px] font-medium text-[#64748B] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#232840] transition-colors cursor-pointer select-none"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onSubmitCreate?.()}
                className="px-6 py-2.5 rounded-full bg-[#8183FF] hover:bg-[#6E70F5] text-white text-[13.5px] font-semibold shadow-[0_8px_16px_-4px_rgba(129,131,255,0.5)] transition-all cursor-pointer select-none"
              >
                Add Post
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[13px] font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Move to Trash</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-[10px] text-[13.5px] font-semibold text-[#64748B] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#232840] transition-colors cursor-pointer select-none"
              >
                Close
              </button>
            </>
          )}
        </div>

        {/* Floating Portal Dropdowns for Status & Tags inside Modal */}
        {activePopover && activePopoverCol && (
          <CellPopoverPortal
            anchorEl={activePopover.anchorEl}
            onClose={() => setActivePopover(null)}
            width={230}
          >
            {activePopover.kind === 'status' && (() => {
              const colOptions = getColumnStatusOptions(activePopoverCol, statusLabels);
              const isBuiltIn = activePopoverCol.builtInKey === 'status';
              const currentSid = getColumnStatusId(
                item,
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
                    <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-0.5">
                      {colOptions.map((lbl) => (
                        <button
                          type="button"
                          key={lbl.id}
                          onClick={() => {
                            onUpdate(buildStatusPatch(item, activePopoverCol, lbl.id));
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
                            handleQuickCreateStatus(activePopoverCol);
                          }
                        }}
                        placeholder="+ New label..."
                        className="flex-1 min-w-0 px-2 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#121523] border border-[#E2E8F0] dark:border-[#2F3654] text-[12px] text-[#1A1B20] dark:text-white outline-none focus:border-[#8183FF]"
                      />
                      <button
                        type="button"
                        onClick={() => handleQuickCreateStatus(activePopoverCol)}
                        disabled={!quickStatusInput.trim()}
                        className="px-2 py-1 rounded-md bg-[#8183FF] disabled:opacity-40 text-white text-[11.5px] font-semibold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  <div className="pt-1 border-t border-[#EEF0F5] dark:border-[#2B314D]">
                    <button
                      type="button"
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

            {activePopover.kind === 'tags' && (() => {
              const currentTags = getColumnTags(item, activePopoverCol);
              const colOptions = getColumnTagOptions(activePopoverCol, platformTags);
              return (
                <div className="p-2.5 space-y-2">
                  {colOptions.length === 0 ? (
                    <div className="px-2 py-2 text-center text-[11.5px] text-[#94A3B8] italic">
                      No tags yet — add one below
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-0.5">
                      {colOptions.map((tag) => {
                        const active = currentTags.includes(tag.label);
                        return (
                          <button
                            type="button"
                            key={tag.id}
                            onClick={() => toggleTag(activePopoverCol, tag.label)}
                            style={{
                              backgroundColor: tag.color,
                              color: getContrastTextColor(tag.color),
                            }}
                            className={`w-full py-1.5 px-3 rounded-[8px] text-[12.5px] font-semibold flex items-center justify-between transition-all cursor-pointer ${active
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
                          handleQuickCreateTag(activePopoverCol);
                        }
                      }}
                      placeholder="+ New tag..."
                      className="flex-1 min-w-0 px-2 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#121523] border border-[#E2E8F0] dark:border-[#2F3654] text-[12px] text-[#1A1B20] dark:text-white outline-none focus:border-[#8183FF]"
                    />
                    <button
                      type="button"
                      onClick={() => handleQuickCreateTag(activePopoverCol)}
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
          </CellPopoverPortal>
        )}
      </div>
    </div>
  );
};
