import React, { useState } from 'react';
import {
  AssetAttachment,
  BoardColumn,
  Group,
  PlatformTag,
  StatusLabel,
  TaskItem,
} from '../types';
import { TaskDetailModal } from './TaskDetailModal';

interface QuickAddPostModalProps {
  defaultDate: string;
  workspaceId: string;
  workspaceName: string;
  groups: Group[];
  statusLabels: StatusLabel[];
  platformTags: PlatformTag[];
  columns: BoardColumn[];
  onClose: () => void;
  onCreate: (item: Omit<TaskItem, 'id'>) => void;
  onOpenAssetPreview: (asset: AssetAttachment) => void;
  onOpenEditStatusModal: (colId: string) => void;
  onOpenEditTagsModal: (colId: string) => void;
  onQuickAddStatusForColumn: (colId: string, label: string) => string;
  onQuickAddTagForColumn: (colId: string, label: string) => void;
}

export const QuickAddPostModal: React.FC<QuickAddPostModalProps> = ({
  defaultDate,
  workspaceId,
  workspaceName,
  groups,
  statusLabels,
  platformTags,
  columns,
  onClose,
  onCreate,
  onOpenAssetPreview,
  onOpenEditStatusModal,
  onOpenEditTagsModal,
  onQuickAddStatusForColumn,
  onQuickAddTagForColumn,
}) => {
  const defaultStatusId =
    statusLabels[statusLabels.length - 1]?.id || statusLabels[0]?.id || 'not-started';

  const [draft, setDraft] = useState<TaskItem>(() => ({
    id: 'draft-new-post',
    workspaceId,
    groupId: groups[0]?.id || '',
    title: '',
    statusId: defaultStatusId,
    startDate: defaultDate,
    endDate: undefined,
    platforms: [],
    copy: '',
    assets: [],
    link: '',
    customValues: {},
  }));

  const handleUpdateDraft = (patch: Partial<TaskItem>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleCreate = () => {
    const { id: _ignore, ...rest } = draft;
    onCreate({
      ...rest,
      title: rest.title.trim() || 'Untitled post',
      groupId: rest.groupId || groups[0]?.id || '',
      statusId: rest.statusId || defaultStatusId,
      startDate: rest.startDate || defaultDate,
      endDate:
        rest.endDate && rest.endDate >= (rest.startDate || defaultDate)
          ? rest.endDate
          : undefined,
      copy: rest.copy.trim(),
      link: rest.link.trim(),
    });
    onClose();
  };

  return (
    <TaskDetailModal
      mode="create"
      item={draft}
      workspaceName={workspaceName}
      groups={groups}
      statusLabels={statusLabels}
      platformTags={platformTags}
      columns={columns}
      onClose={onClose}
      onUpdate={handleUpdateDraft}
      onSubmitCreate={handleCreate}
      onOpenAssetPreview={onOpenAssetPreview}
      onOpenEditStatusModal={onOpenEditStatusModal}
      onOpenEditTagsModal={onOpenEditTagsModal}
      onQuickAddStatusForColumn={onQuickAddStatusForColumn}
      onQuickAddTagForColumn={onQuickAddTagForColumn}
    />
  );
};
