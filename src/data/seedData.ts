import { AppState, BoardColumn, PlatformTag, StatusLabel } from '../types';
import { clampDayInMonth, pad2, toIsoDate } from '../utils/dateUtils';

export const STATUS_COLOR_PALETTE: string[] = [
  // Row 1 (exact Figma 20-color palette)
  '#1D9E75', '#378ADD', '#7A71E1', '#EBA00B', '#E2445C',
  '#FF5AC4', '#00CFF4', '#FFCB00', '#9D75F9', '#A25DDC',
  // Row 2
  '#00D1D2', '#6161FF', '#784BD1', '#FF158A', '#FF642E',
  '#222534', '#8E8E8E', '#FF9195', '#56F69D', '#9496FF',
];

export const DEFAULT_STATUS_LABELS: StatusLabel[] = [
  { id: 'published', label: 'Published', color: '#1D9E75' },
  { id: 'ready', label: 'Ready', color: '#378ADD' },
  { id: 'in-review', label: 'In Review', color: '#7A71E1' },
  { id: 'in-progress', label: 'In Progress', color: '#EBA00B' },
  { id: 'not-started', label: 'Not Started', color: '#8E8E8E' },
];

export const DEFAULT_PLATFORM_TAGS: PlatformTag[] = [
  { id: 'plat-x', label: '#X', color: '#222534' },
  { id: 'plat-lkd', label: '#LKD', color: '#378ADD' },
  { id: 'plat-ig', label: '#IG', color: '#FF158A' },
  { id: 'plat-rdt', label: '#RDT', color: '#FF642E' },
  { id: 'plat-yt', label: '#YT', color: '#E2445C' },
];

export const DEFAULT_BOARD_COLUMNS: BoardColumn[] = [
  { id: 'col-status', name: 'Status', type: 'status', builtInKey: 'status', width: 144 },
  { id: 'col-date', name: 'Date', type: 'date', builtInKey: 'date', width: 148 },
  { id: 'col-platform', name: 'Platform', type: 'tags', builtInKey: 'platform', width: 170 },
  { id: 'col-copy', name: 'Copy', type: 'text', builtInKey: 'copy' },
  { id: 'col-assets', name: 'Assets', type: 'files', builtInKey: 'assets', width: 112 },
  { id: 'col-link', name: 'Link', type: 'link', builtInKey: 'link', width: 172 },
];

export function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return '#FFFFFF';
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  // Relative luminance heuristic
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72 ? '#1A1B20' : '#FFFFFF';
}

export function createInitialState(): AppState {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayDay = now.getDate();

  const d = (day: number) => toIsoDate(year, month, clampDayInMonth(year, month, day));

  // Ensure a featured post lands directly on today's date so recruiters immediately see live tasks on today
  const todaySlot = clampDayInMonth(year, month, todayDay);

  return {
    workspaces: [
      { id: 'ws-1', name: 'Workspace 1', description: 'APIWatch Developer Marketing & Social Calendar' },
    ],
    activeWorkspaceId: 'ws-1',
    activeView: 'calendar',
    darkMode: false,
    seededYearMonth: `${year}-${pad2(month + 1)}`,
    statusLabels: DEFAULT_STATUS_LABELS,
    platformTags: DEFAULT_PLATFORM_TAGS,
    columns: DEFAULT_BOARD_COLUMNS.map((c) => ({ ...c })),
    calendarColorMode: 'status',
    groups: [
      { id: 'grp-case-study', workspaceId: 'ws-1', name: 'Case Study', color: '#10B981' },
      { id: 'grp-video', workspaceId: 'ws-1', name: 'Video', color: '#0073EA' },
      { id: 'grp-blog', workspaceId: 'ws-1', name: 'Blog', color: '#784BD1' },
      { id: 'grp-webinar', workspaceId: 'ws-1', name: 'Webinar', color: '#FFCB00' },
      { id: 'grp-x-thread', workspaceId: 'ws-1', name: 'X Thread', color: '#FDAB3D' },
      { id: 'grp-linkedin', workspaceId: 'ws-1', name: 'LinkedIn Thought Leadership', color: '#FF5AC4' },
    ],
    items: [
      // Case Study (3)
      {
        id: 'item-1',
        workspaceId: 'ws-1',
        groupId: 'grp-case-study',
        title: 'Moving from Monolith to Microservices',
        statusId: 'published',
        startDate: d(1),
        platforms: ['#X', '#LKD'],
        copy: 'Monolith to microservices looks clean on the architecture diagram—until latency spikes hide across 14 hops. See how Veloq cut p99 debugging time by 82% with APIWatch.',
        assets: [
          {
            id: 'ast-1',
            name: 'Monolith_to_Microservices_Case_Study.pdf',
            type: 'pdf',
            url: './assets/Monolith_to_Microservices_Case_Study.pdf',
            sizeLabel: '1.4 MB',
          },
        ],
        link: 'https://apiwatch.io/clients/veloq',
        customValues: {},
      },
      {
        id: 'item-2',
        workspaceId: 'ws-1',
        groupId: 'grp-case-study',
        title: 'From 400 Weekly PagerDuty Alerts to 20',
        statusId: 'published',
        startDate: d(10),
        platforms: ['#X', '#LKD'],
        copy: 'Loomis went from 400 noisy PagerDuty alerts a week down to 20 actionable SLO triggers by correlating upstream API schema drift inside APIWatch.',
        assets: [
          {
            id: 'ast-2',
            name: 'Incident_Report_Visual.jpg',
            type: 'image',
            url: './assets/incident-report-ama.jpg',
            sizeLabel: '840 KB',
          },
        ],
        link: 'https://apiwatch.io/clients/loomis',
        customValues: {},
      },
      {
        id: 'item-3',
        workspaceId: 'ws-1',
        groupId: 'grp-case-study',
        title: 'Zero Downtime Database Migration',
        statusId: 'in-progress',
        startDate: d(todaySlot === 22 ? 22 : 22),
        platforms: ['#X', '#LKD'],
        copy: '4 microservices. 10 million daily API calls. Zero dropped requests. How Koda used shadow-traffic replay in APIWatch to validate their Postgres cutover.',
        assets: [
          {
            id: 'ast-3',
            name: 'Zero_Downtime_Migration_Card.jpg',
            type: 'image',
            url: './assets/zero-downtime-migration.jpg',
            sizeLabel: '920 KB',
          },
        ],
        link: 'https://apiwatch.io/clients/koda',
        customValues: {},
      },

      // Video (2)
      {
        id: 'item-4',
        workspaceId: 'ws-1',
        groupId: 'grp-video',
        title: 'Config Walkthrough — Setting Up Alerting SLOs',
        statusId: 'ready',
        startDate: d(11),
        platforms: ['#X', '#IG', '#YT'],
        copy: 'If your on-call rotation dreads the pager at 3 AM, your alert thresholds are probably symptom-based. Here is a 90-second APIWatch SLO setup.',
        assets: [
          {
            id: 'ast-4',
            name: 'Distributed_Tracing_Thumbnail.jpg',
            type: 'image',
            url: './assets/distributed-tracing.jpg',
            sizeLabel: '780 KB',
          },
        ],
        link: 'https://youtube.com/@apiwatch',
        customValues: {},
      },
      {
        id: 'item-5',
        workspaceId: 'ws-1',
        groupId: 'grp-video',
        title: 'Dependency Mapping in APIWatch (2-Min Demo)',
        statusId: 'in-review',
        startDate: d(16),
        platforms: ['#LKD', '#YT'],
        copy: 'APIWatch maps your entire API ecosystem automatically from live OpenTelemetry spans—spot hidden third-party bottlenecks before your users do.',
        assets: [],
        link: 'https://youtube.com/@apiwatch/dependency-map',
        customValues: {},
      },

      // Blog (3)
      {
        id: 'item-6',
        workspaceId: 'ws-1',
        groupId: 'grp-blog',
        title: "The Developer's Guide to API Error Budgets",
        statusId: 'published',
        startDate: d(9),
        platforms: ['#X', '#LKD', '#RDT'],
        copy: "Error budgets in one line: you're allowed a measured amount of failure so teams can ship fast without breaking SLAs. Full playbook + calculator inside.",
        assets: [
          {
            id: 'ast-6',
            name: "The Developer's Guide to API.jpg",
            type: 'image',
            url: './assets/developers-guide-api.jpg',
            sizeLabel: '1.1 MB',
          },
        ],
        link: 'https://blog.apiwatch.io/developers-guide-api-error-budgets',
        customValues: {},
      },
      {
        id: 'item-7',
        workspaceId: 'ws-1',
        groupId: 'grp-blog',
        title: 'Why Distributed Tracing Feels Hard (And How to Fix It)',
        statusId: 'ready',
        startDate: d(12),
        platforms: ['#X', '#RDT'],
        copy: "Distributed tracing isn't hard—missing context propagation is. Here are the 3 header mistakes breaking 70% of microservice traces.",
        assets: [
          {
            id: 'ast-7',
            name: 'Distributed_Tracing_Cover.jpg',
            type: 'image',
            url: './assets/distributed-tracing.jpg',
            sizeLabel: '780 KB',
          },
        ],
        link: 'https://blog.apiwatch.io/why-distributed-tracing-feels-hard',
        customValues: {},
      },
      {
        id: 'item-8',
        workspaceId: 'ws-1',
        groupId: 'grp-blog',
        title: 'OpenTelemetry in Production: What the Docs Skip',
        statusId: 'in-review',
        startDate: d(16),
        platforms: ['#LKD', '#RDT'],
        copy: 'The OTel docs will get you 80% of the way. The final 20%—tail sampling, cardinality explosions, and collector sizing—is where teams get burned.',
        assets: [],
        link: 'https://blog.apiwatch.io/opentelemetry-in-production',
        customValues: {},
      },

      // Webinar (2)
      {
        id: 'item-9',
        workspaceId: 'ws-1',
        groupId: 'grp-webinar',
        title: 'Building APIs You Can Actually Debug at Scale',
        statusId: 'ready',
        startDate: d(9),
        platforms: ['#LKD', '#X'],
        copy: 'Join our Staff Infrastructure Engineer live to walk through structured error envelopes, idempotency keys, and instant trace correlation.',
        assets: [
          {
            id: 'ast-9',
            name: "The Developer's Guide to API.jpg",
            type: 'image',
            url: './assets/developers-guide-api.jpg',
            sizeLabel: '1.1 MB',
          },
        ],
        link: 'https://apiwatch.io/webinar/building-debuggable-apis',
        customValues: {},
      },
      {
        id: 'item-10',
        workspaceId: 'ws-1',
        groupId: 'grp-webinar',
        title: 'Live Debug: Tracking Down a Node.js Memory Leak',
        statusId: 'in-progress',
        startDate: d(18),
        platforms: ['#X', '#LKD', '#YT'],
        copy: 'Watch our Engineering Lead hunt a real production Node.js heap leak in under 20 minutes using live flamegraphs and APIWatch endpoint telemetry.',
        assets: [],
        link: 'https://apiwatch.io/webinar/live-debug-nodejs',
        customValues: {},
      },

      // X Thread (3) — includes multi-day spanning campaign bars!
      {
        id: 'item-11',
        workspaceId: 'ws-1',
        groupId: 'grp-x-thread',
        title: 'We Analyzed 10,000 API Incidents — Live X Thread AMA',
        statusId: 'published',
        startDate: d(2),
        endDate: d(5),
        platforms: ['#X'],
        copy: 'We analyzed 10,000 #API incidents across 300+ engineering teams. 73% started as silent retry storms or unannounced payload changes. Thread 🧵👇',
        assets: [
          {
            id: 'ast-11',
            name: '10000_API_Incidents_Card.jpg',
            type: 'image',
            url: './assets/incident-report-ama.jpg',
            sizeLabel: '840 KB',
          },
        ],
        link: 'https://x.com/apiwatch/status/184920193',
        customValues: {},
      },
      {
        id: 'item-12',
        workspaceId: 'ws-1',
        groupId: 'grp-x-thread',
        title: 'Your Staging Environment Is Lying to You',
        statusId: 'in-progress',
        startDate: d(todaySlot),
        platforms: ['#X', '#LKD'],
        copy: 'Here are 6 failure patterns that only show up under real production traffic—and why synthetic staging tests miss every single one.',
        assets: [],
        link: 'https://apiwatch.io/blog/staging-environment-myths',
        customValues: {},
      },
      {
        id: 'item-13',
        workspaceId: 'ws-1',
        groupId: 'grp-x-thread',
        title: '“The Incident Report” — Live X Thread Series',
        statusId: 'in-review',
        startDate: d(15),
        endDate: d(18),
        platforms: ['#X'],
        copy: 'Welcome to The Incident Report: a 4-day live teardown series dissecting famous API outages with blameless architecture lessons.',
        assets: [
          {
            id: 'ast-13',
            name: 'Monolith_to_Microservices_Case_Study.pdf',
            type: 'pdf',
            url: './assets/Monolith_to_Microservices_Case_Study.pdf',
            sizeLabel: '1.4 MB',
          },
        ],
        link: 'https://x.com/apiwatch/incident-report',
        customValues: {},
      },

      // LinkedIn Thought Leadership (2)
      {
        id: 'item-14',
        workspaceId: 'ws-1',
        groupId: 'grp-linkedin',
        title: 'LinkedIn Thought Leadership — Principal Eng POV on Uptime',
        statusId: 'ready',
        startDate: d(8),
        platforms: ['#LKD'],
        copy: 'Your uptime is only as good as your visibility. 99.99% availability means nothing if your checkout endpoint silently returns 200 OK with empty payloads.',
        assets: [
          {
            id: 'ast-14',
            name: 'Zero_Downtime_Migration_Card.jpg',
            type: 'image',
            url: './assets/zero-downtime-migration.jpg',
            sizeLabel: '920 KB',
          },
        ],
        link: 'https://linkedin.com/company/apiwatch',
        customValues: {},
      },
      {
        id: 'item-15',
        workspaceId: 'ws-1',
        groupId: 'grp-linkedin',
        title: 'LinkedIn Thought Leadership — CTO Post on Observability ROI',
        statusId: 'not-started',
        startDate: d(19),
        platforms: ['#LKD'],
        copy: 'Drafting Q4 CTO perspective on cutting observability spend by 40% while improving MTTR across multi-region API gateways.',
        assets: [],
        link: '',
        customValues: {},
      },
    ],
    // Pre-seed 2 realistic deleted items so the Trash View is immediately demonstrable
    deletedItems: [
      {
        id: 'del-1',
        workspaceId: 'ws-1',
        groupId: 'grp-case-study',
        title: 'Q3 Legacy Webhook Migration Teaser (Old Draft)',
        statusId: 'not-started',
        startDate: d(6),
        platforms: ['#X'],
        copy: 'Superseded by the Zero Downtime Database Migration case study campaign.',
        assets: [],
        link: 'https://apiwatch.io/clients/archive',
        customValues: {},
        deletedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
        originWorkspaceName: 'Workspace 1',
        originGroupName: 'Case Study',
      },
      {
        id: 'del-2',
        workspaceId: 'ws-1',
        groupId: 'grp-blog',
        title: 'GraphQL vs REST Latency Benchmarks (2025 Version)',
        statusId: 'in-review',
        startDate: d(14),
        platforms: ['#LKD', '#RDT'],
        copy: 'Outdated benchmark figures—moved to trash before refreshing for current release.',
        assets: [],
        link: 'https://blog.apiwatch.io/graphql-vs-rest',
        customValues: {},
        deletedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
        originWorkspaceName: 'Workspace 1',
        originGroupName: 'Blog',
      },
    ],
    deletedWorkspaces: [],
  };
}
