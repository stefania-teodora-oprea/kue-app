import { AssetAttachment, BoardColumn, PlatformTag, StatusLabel, TaskItem } from '../types';

export function getColumnTagOptions(
  col: BoardColumn,
  platformTags: PlatformTag[]
): PlatformTag[] {
  return col.builtInKey === 'platform' ? platformTags : col.tagOptions || [];
}

export function getColumnStatusOptions(
  col: BoardColumn,
  statusLabels: StatusLabel[]
): StatusLabel[] {
  return col.builtInKey === 'status' ? statusLabels : col.statusOptions || [];
}

export function getColumnStatusId(
  item: TaskItem,
  col: BoardColumn,
  fallbackStatusId: string
): string {
  if (col.builtInKey === 'status') {
    return item.statusId || fallbackStatusId;
  }
  const raw = item.customValues?.[col.id];
  return typeof raw === 'string' ? raw : '';
}

export function getColumnDate(
  item: TaskItem,
  col: BoardColumn
): { startDate: string; endDate?: string } {
  if (col.builtInKey === 'date') {
    return { startDate: item.startDate || '', endDate: item.endDate };
  }
  const raw = item.customValues?.[col.id];
  if (typeof raw !== 'string' || !raw) {
    return { startDate: '', endDate: undefined };
  }
  const [start, end] = raw.split('|');
  return { startDate: start || '', endDate: end || undefined };
}

export function getColumnTags(item: TaskItem, col: BoardColumn): string[] {
  if (col.builtInKey === 'platform') {
    return item.platforms || [];
  }
  const raw = item.customValues?.[col.id];
  if (Array.isArray(raw)) {
    return raw.filter((v): v is string => typeof v === 'string');
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export function getColumnText(item: TaskItem, col: BoardColumn): string {
  if (col.builtInKey === 'copy') {
    return item.copy || '';
  }
  const raw = item.customValues?.[col.id];
  return typeof raw === 'string' ? raw : '';
}

export function getColumnFiles(item: TaskItem, col: BoardColumn): AssetAttachment[] {
  if (col.builtInKey === 'assets') {
    return item.assets || [];
  }
  const raw = item.customValues?.[col.id];
  if (Array.isArray(raw)) {
    return raw.filter(
      (v): v is AssetAttachment =>
        typeof v === 'object' && v !== null && 'url' in v && 'name' in v
    );
  }
  return [];
}

export function getColumnLink(item: TaskItem, col: BoardColumn): string {
  if (col.builtInKey === 'link') {
    return item.link || '';
  }
  const raw = item.customValues?.[col.id];
  return typeof raw === 'string' ? raw : '';
}

export function buildStatusPatch(
  item: TaskItem,
  col: BoardColumn,
  statusId: string
): Partial<TaskItem> {
  if (col.builtInKey === 'status') {
    return { statusId };
  }
  return {
    customValues: {
      ...item.customValues,
      [col.id]: statusId,
    },
  };
}

export function buildDatePatch(
  item: TaskItem,
  col: BoardColumn,
  startDate: string,
  endDate?: string
): Partial<TaskItem> {
  if (col.builtInKey === 'date') {
    return { startDate, endDate };
  }
  const encoded = startDate ? (endDate ? `${startDate}|${endDate}` : startDate) : '';
  return {
    customValues: {
      ...item.customValues,
      [col.id]: encoded,
    },
  };
}

export function buildTagsPatch(
  item: TaskItem,
  col: BoardColumn,
  tags: string[]
): Partial<TaskItem> {
  if (col.builtInKey === 'platform') {
    return { platforms: tags };
  }
  return {
    customValues: {
      ...item.customValues,
      [col.id]: tags,
    },
  };
}

export function buildTextPatch(
  item: TaskItem,
  col: BoardColumn,
  text: string
): Partial<TaskItem> {
  if (col.builtInKey === 'copy') {
    return { copy: text };
  }
  return {
    customValues: {
      ...item.customValues,
      [col.id]: text,
    },
  };
}

export function buildFilesPatch(
  item: TaskItem,
  col: BoardColumn,
  files: AssetAttachment[]
): Partial<TaskItem> {
  if (col.builtInKey === 'assets') {
    return { assets: files };
  }
  return {
    customValues: {
      ...item.customValues,
      [col.id]: files,
    },
  };
}

export function buildLinkPatch(
  item: TaskItem,
  col: BoardColumn,
  link: string
): Partial<TaskItem> {
  if (col.builtInKey === 'link') {
    return { link };
  }
  return {
    customValues: {
      ...item.customValues,
      [col.id]: link,
    },
  };
}
