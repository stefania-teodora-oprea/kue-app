import React, { useMemo, useState } from 'react';
import { RotateCcw, Trash2, AlertTriangle, Layers, Check } from 'lucide-react';
import { DeletedTaskItem, DeletedWorkspace } from '../types';

interface TrashViewProps {
  deletedItems: DeletedTaskItem[];
  deletedWorkspaces: DeletedWorkspace[];
  searchQuery: string;
  onRestoreItems: (ids: string[]) => void;
  onPermanentDeleteItems: (ids: string[]) => void;
  onRestoreWorkspaces: (ids: string[]) => void;
  onPermanentDeleteWorkspaces: (ids: string[]) => void;
}

type UnifiedTrashEntry =
  | {
      key: string;
      kind: 'workspace';
      id: string;
      title: string;
      deletedAt: string;
      data: DeletedWorkspace;
    }
  | {
      key: string;
      kind: 'item';
      id: string;
      title: string;
      deletedAt: string;
      data: DeletedTaskItem;
    };

const TrashCheckbox: React.FC<{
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

export const TrashView: React.FC<TrashViewProps> = ({
  deletedItems,
  deletedWorkspaces,
  searchQuery,
  onRestoreItems,
  onPermanentDeleteItems,
  onRestoreWorkspaces,
  onPermanentDeleteWorkspaces,
}) => {
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [confirmModal, setConfirmModal] = useState<{
    entries: UnifiedTrashEntry[];
    title: string;
    message: string;
  } | null>(null);

  const allEntries = useMemo<UnifiedTrashEntry[]>(() => {
    const wsEntries: UnifiedTrashEntry[] = deletedWorkspaces.map((w) => ({
      key: `ws:${w.id}`,
      kind: 'workspace',
      id: w.id,
      title: w.workspace.name,
      deletedAt: w.deletedAt,
      data: w,
    }));
    const itemEntries: UnifiedTrashEntry[] = deletedItems.map((i) => ({
      key: `item:${i.id}`,
      kind: 'item',
      id: i.id,
      title: i.title,
      deletedAt: i.deletedAt,
      data: i,
    }));
    return [...wsEntries, ...itemEntries].sort((a, b) =>
      b.deletedAt.localeCompare(a.deletedAt)
    );
  }, [deletedItems, deletedWorkspaces]);

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allEntries;
    return allEntries.filter((entry) => {
      if (entry.title.toLowerCase().includes(q)) return true;
      if (entry.kind === 'item') {
        return (
          entry.data.originWorkspaceName.toLowerCase().includes(q) ||
          entry.data.originGroupName.toLowerCase().includes(q)
        );
      }
      return 'workspace'.includes(q);
    });
  }, [allEntries, searchQuery]);

  const allSelected =
    visibleEntries.length > 0 &&
    visibleEntries.every((entry) => selectedKeys.includes(entry.key));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedKeys([]);
    } else {
      setSelectedKeys(visibleEntries.map((e) => e.key));
    }
  };

  const toggleSelect = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
    );
  };

  const visibleSelectedEntries = useMemo(
    () => visibleEntries.filter((e) => selectedKeys.includes(e.key)),
    [visibleEntries, selectedKeys]
  );

  const targetEntries =
    visibleSelectedEntries.length > 0 ? visibleSelectedEntries : visibleEntries;

  const restoreEntries = (entries: UnifiedTrashEntry[]) => {
    const itemIds = entries.filter((e) => e.kind === 'item').map((e) => e.id);
    const wsIds = entries.filter((e) => e.kind === 'workspace').map((e) => e.id);
    if (wsIds.length > 0) onRestoreWorkspaces(wsIds);
    if (itemIds.length > 0) onRestoreItems(itemIds);
    const removedKeys = new Set(entries.map((e) => e.key));
    setSelectedKeys((prev) => prev.filter((k) => !removedKeys.has(k)));
  };

  const permanentlyDeleteEntries = (entries: UnifiedTrashEntry[]) => {
    const itemIds = entries.filter((e) => e.kind === 'item').map((e) => e.id);
    const wsIds = entries.filter((e) => e.kind === 'workspace').map((e) => e.id);
    if (wsIds.length > 0) onPermanentDeleteWorkspaces(wsIds);
    if (itemIds.length > 0) onPermanentDeleteItems(itemIds);
    const removedKeys = new Set(entries.map((e) => e.key));
    setSelectedKeys((prev) => prev.filter((k) => !removedKeys.has(k)));
  };

  const handleRestoreBulk = () => {
    if (targetEntries.length === 0) return;
    restoreEntries(targetEntries);
  };

  const handleRequestDeleteBulk = () => {
    if (targetEntries.length === 0) return;
    setConfirmModal({
      entries: targetEntries,
      title:
        visibleSelectedEntries.length > 0
          ? `Permanently delete ${visibleSelectedEntries.length} selected item(s)?`
          : 'Permanently delete all items in Trash?',
      message: 'This action cannot be undone. These items and workspaces will be removed forever.',
    });
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-7 max-w-[1280px] mx-auto space-y-6">
      {/* Page Subheader + Bulk Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-[#1A1B20] dark:text-white leading-tight">
            Recently Deleted
          </h1>
          <p className="mt-1 text-[14px] text-[#565979] dark:text-[#94A3B8]">
            Manage and recover your recently deleted posts and workspaces.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            disabled={visibleEntries.length === 0}
            onClick={handleRestoreBulk}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13.5px] font-semibold transition-all ${
              visibleEntries.length === 0
                ? 'bg-[#CBD5E1] dark:bg-[#2A304A] text-white/75 cursor-not-allowed'
                : 'bg-[#8183FF] hover:bg-[#6E70F5] text-white shadow-[0_10px_20px_-6px_rgba(129,131,255,0.65)] cursor-pointer'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>
              {visibleSelectedEntries.length > 0
                ? `Restore (${visibleSelectedEntries.length})`
                : 'Restore All'}
            </span>
          </button>

          <button
            disabled={visibleEntries.length === 0}
            onClick={handleRequestDeleteBulk}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13.5px] font-semibold transition-all ${
              visibleEntries.length === 0
                ? 'bg-[#CBD5E1] dark:bg-[#2A304A] text-white/75 cursor-not-allowed'
                : 'bg-[#8183FF] hover:bg-rose-500 text-white shadow-[0_10px_20px_-6px_rgba(129,131,255,0.65)] cursor-pointer'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            <span>
              {visibleSelectedEntries.length > 0
                ? `Delete (${visibleSelectedEntries.length})`
                : 'Delete All'}
            </span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {visibleEntries.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-[#CBD5E1] dark:border-[#2C334E] bg-white dark:bg-[#151826] p-14 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F4F3F9] dark:bg-[#1F2438] text-[#8183FF] flex items-center justify-center mb-3">
            <Trash2 className="w-6 h-6" />
          </div>
          <h3 className="text-[16px] font-bold text-[#1A1B20] dark:text-white">
            {searchQuery.trim() ? 'No matching deleted items' : 'Trash is completely empty'}
          </h3>
          <p className="text-[13.5px] text-[#64748B] dark:text-[#94A3B8] mt-1">
            {searchQuery.trim()
              ? 'Try clearing your search to see all deleted items.'
              : 'Deleted posts and workspaces will appear here for safe recovery.'}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card Layout (< sm) */}
          <div className="sm:hidden space-y-3">
            {visibleEntries.map((entry) => (
              <div
                key={entry.key}
                className="rounded-[14px] border border-[#E6E9EF] dark:border-[#252A40] bg-white dark:bg-[#171B2B] p-4 space-y-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5">
                    <TrashCheckbox
                      checked={selectedKeys.includes(entry.key)}
                      onChange={() => toggleSelect(entry.key)}
                      ariaLabel={`Select ${entry.title}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {entry.kind === 'workspace' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EEF0FF] dark:bg-[#232747] text-[#6161FF] dark:text-[#A5A7FF] text-[10.5px] font-bold uppercase shrink-0">
                          <Layers className="w-3 h-3" />
                          Workspace
                        </span>
                      )}
                      <div className="text-[14px] font-semibold text-[#1A1B20] dark:text-white truncate">
                        {entry.title}
                      </div>
                    </div>
                    <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8] mt-1">
                      {entry.kind === 'workspace' ? (
                        <span>
                          Full workspace • {entry.data.groups.length}{' '}
                          {entry.data.groups.length === 1 ? 'group' : 'groups'},{' '}
                          {entry.data.items.length}{' '}
                          {entry.data.items.length === 1 ? 'post' : 'posts'}
                        </span>
                      ) : (
                        <>
                          <span className="text-[#8183FF] font-medium">
                            {entry.data.originWorkspaceName}
                          </span>{' '}
                          → {entry.data.originGroupName}
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1F5F9] dark:border-[#24293D]">
                  <button
                    onClick={() => restoreEntries([entry])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF0FF] dark:bg-[#232747] text-[#6161FF] dark:text-[#A5A7FF] text-[12px] font-semibold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>
                  <button
                    onClick={() =>
                      setConfirmModal({
                        entries: [entry],
                        title:
                          entry.kind === 'workspace'
                            ? 'Permanently delete this workspace?'
                            : 'Permanently delete this item?',
                        message: `"${entry.title}" will be permanently removed and cannot be recovered.`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-[12px] font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop / Tablet Table (>= sm) */}
          <div className="hidden sm:block rounded-[14px] border border-[#E6E9EF] dark:border-[#252A40] bg-white dark:bg-[#151826] shadow-[0_2px_10px_rgba(41,44,73,0.04)] overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#FAFBFD] dark:bg-[#191D2E] border-b border-[#E6E9EF] dark:border-[#252A40] text-[11.5px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                  <th className="w-12 px-4 py-3.5 text-center border-r border-[#EEF0F5] dark:border-[#23283D]">
                    <TrashCheckbox
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      ariaLabel="Select all deleted items"
                    />
                  </th>
                  <th className="px-5 py-3.5 text-center border-r border-[#EEF0F5] dark:border-[#23283D]">
                    Title
                  </th>
                  <th className="w-[34%] px-5 py-3.5 text-center border-r border-[#EEF0F5] dark:border-[#23283D]">
                    Deleted From
                  </th>
                  <th className="w-[160px] px-4 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F5] dark:divide-[#23283D] text-[13.5px]">
                {visibleEntries.map((entry) => (
                  <tr
                    key={entry.key}
                    className="hover:bg-[#FAFBFD] dark:hover:bg-[#1A1E30] transition-colors"
                  >
                    <td className="px-4 py-3.5 text-center border-r border-[#EEF0F5] dark:border-[#23283D]">
                      <TrashCheckbox
                        checked={selectedKeys.includes(entry.key)}
                        onChange={() => toggleSelect(entry.key)}
                        ariaLabel={`Select ${entry.title}`}
                      />
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#1A1B20] dark:text-[#F1F5F9] border-r border-[#EEF0F5] dark:border-[#23283D] max-w-[360px]">
                      <div className="flex items-center gap-2 min-w-0">
                        {entry.kind === 'workspace' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EEF0FF] dark:bg-[#232747] text-[#6161FF] dark:text-[#A5A7FF] text-[10.5px] font-bold uppercase shrink-0">
                            <Layers className="w-3 h-3" />
                            Workspace
                          </span>
                        )}
                        <span className="truncate">{entry.title}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-[#64748B] dark:text-[#94A3B8] border-r border-[#EEF0F5] dark:border-[#23283D]">
                      {entry.kind === 'workspace' ? (
                        <span>
                          <span className="text-[#8183FF] font-medium">Workspaces</span> •{' '}
                          {entry.data.groups.length}{' '}
                          {entry.data.groups.length === 1 ? 'group' : 'groups'},{' '}
                          {entry.data.items.length}{' '}
                          {entry.data.items.length === 1 ? 'post' : 'posts'}
                        </span>
                      ) : (
                        <>
                          <span className="text-[#8183FF] font-medium">
                            {entry.data.originWorkspaceName}
                          </span>{' '}
                          -&gt; {entry.data.originGroupName}
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <div className="inline-flex items-center gap-3">
                        <button
                          onClick={() => restoreEntries([entry])}
                          title={
                            entry.kind === 'workspace' ? 'Restore workspace' : 'Restore item'
                          }
                          className="p-2 rounded-lg text-[#6161FF] hover:bg-[#EEF0FF] dark:hover:bg-[#232747] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-4.5 h-4.5" />
                        </button>
                        <button
                          onClick={() =>
                            setConfirmModal({
                              entries: [entry],
                              title:
                                entry.kind === 'workspace'
                                  ? 'Permanently delete this workspace?'
                                  : 'Permanently delete this item?',
                              message: `"${entry.title}" will be permanently removed and cannot be recovered.`,
                            })
                          }
                          title="Delete permanently"
                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Destructive Confirmation Modal */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292C49]/45 backdrop-blur-[2px]"
          onClick={() => setConfirmModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-[18px] bg-white dark:bg-[#171B2B] border border-[#E8E7EE] dark:border-[#272D45] shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[16px] font-bold text-[#1A1B20] dark:text-white">
                  {confirmModal.title}
                </h3>
                <p className="text-[13.5px] text-[#64748B] dark:text-[#94A3B8] mt-1 leading-relaxed">
                  {confirmModal.message}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 rounded-[10px] text-[13.5px] font-medium text-[#64748B] hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  permanentlyDeleteEntries(confirmModal.entries);
                  setConfirmModal(null);
                }}
                className="px-5 py-2 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-[13.5px] font-semibold shadow-sm cursor-pointer"
              >
                Delete Forever
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
