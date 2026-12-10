export type ColumnType = 'text' | 'status' | 'date' | 'tags' | 'files' | 'link';

export type BuiltInColumnKey = 'status' | 'date' | 'platform' | 'copy' | 'assets' | 'link';

export interface StatusLabel {
  id: string;
  label: string;
  color: string;
}

export interface PlatformTag {
  id: string;
  label: string;
  color: string;
}

export type CalendarColorMode = 'status' | 'group';

export interface BoardColumn {
  id: string;
  name: string;
  type: ColumnType;
  builtInKey?: BuiltInColumnKey;
  width?: number;
  tagOptions?: PlatformTag[]; // Per-column custom tags (empty by default for new Tags columns)
  statusOptions?: StatusLabel[]; // Per-column custom status labels (empty by default for new Status columns)
}

export type CustomColumn = BoardColumn;

export interface AssetAttachment {
  id: string;
  name: string;
  type: 'image' | 'pdf' | 'other';
  url: string;
  sizeLabel?: string;
}

export interface TaskItem {
  id: string;
  workspaceId: string;
  groupId: string;
  title: string;
  statusId: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string;  // YYYY-MM-DD (optional for multi-day spanning bars)
  platforms: string[]; // e.g. ['#X', '#LKD']
  copy: string;
  assets: AssetAttachment[];
  link: string;
  customValues: Record<string, string | string[] | AssetAttachment[]>;
}

export interface DeletedTaskItem extends TaskItem {
  deletedAt: string;
  originWorkspaceName: string;
  originGroupName: string;
}

export interface DeletedWorkspace {
  id: string;
  workspace: Workspace;
  groups: Group[];
  items: TaskItem[];
  deletedAt: string;
}

export interface Group {
  id: string;
  workspaceId: string;
  name: string;
  color: string;
  collapsed?: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  description?: string;
}

export type ActiveView = 'table' | 'calendar' | 'trash';

export interface ActiveFilters {
  statusIds: string[];
  dateStart: string | null; // YYYY-MM-DD
  dateEnd: string | null;   // YYYY-MM-DD
  groupIds: string[];       // Optional legend toggle filtering on calendar/table
}

export interface AppState {
  workspaces: Workspace[];
  activeWorkspaceId: string;
  activeView: ActiveView;
  groups: Group[];
  items: TaskItem[];
  deletedItems: DeletedTaskItem[];
  deletedWorkspaces: DeletedWorkspace[];
  statusLabels: StatusLabel[];
  platformTags: PlatformTag[];
  columns: BoardColumn[];
  customColumns?: CustomColumn[];
  calendarColorMode: CalendarColorMode;
  darkMode: boolean;
  seededYearMonth?: string; // e.g. '2026-12' so demo posts stay fresh when months roll over
}
