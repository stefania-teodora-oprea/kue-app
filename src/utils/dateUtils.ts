export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function clampDayInMonth(year: number, monthIndex: number, desiredDay: number): number {
  const maxDay = new Date(year, monthIndex + 1, 0).getDate();
  return Math.max(1, Math.min(desiredDay, maxDay));
}

export function formatShortDate(iso: string): string {
  if (!iso) return 'Set date';
  const d = parseIsoDate(iso);
  return `${MONTH_SHORT[d.getMonth()]} ${pad2(d.getDate())}`;
}

export function formatLongDate(iso: string): string {
  if (!iso) return '';
  const d = parseIsoDate(iso);
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatDateRangePill(startIso: string, endIso?: string): string {
  if (!startIso) return 'Set date';
  if (!endIso || endIso === startIso) {
    return formatShortDate(startIso).toUpperCase();
  }
  return `${formatShortDate(startIso).toUpperCase()} - ${formatShortDate(endIso).toUpperCase()}`;
}

export function formatDateRangeReadable(startIso: string, endIso?: string): string {
  if (!startIso) return 'No date';
  if (!endIso || endIso === startIso) {
    const d = parseIsoDate(startIso);
    return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
  }
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (s.getMonth() === e.getMonth()) {
    return `${MONTH_SHORT[s.getMonth()]} ${s.getDate()} – ${e.getDate()}`;
  }
  return `${MONTH_SHORT[s.getMonth()]} ${s.getDate()} – ${MONTH_SHORT[e.getMonth()]} ${e.getDate()}`;
}

export function compareIso(a: string, b: string): number {
  return a.localeCompare(b);
}

export function diffDaysIso(startIso: string, endIso: string): number {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  const utcS = Date.UTC(s.getFullYear(), s.getMonth(), s.getDate());
  const utcE = Date.UTC(e.getFullYear(), e.getMonth(), e.getDate());
  return Math.round((utcE - utcS) / (1000 * 60 * 60 * 24));
}

export function addDaysIso(iso: string, deltaDays: number): string {
  const d = parseIsoDate(iso);
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + deltaDays);
  return toIsoDate(next.getFullYear(), next.getMonth(), next.getDate());
}

export function isDateOverlap(
  itemStart: string,
  itemEnd: string | undefined,
  filterStart: string,
  filterEnd: string
): boolean {
  const end = itemEnd && itemEnd >= itemStart ? itemEnd : itemStart;
  return itemStart <= filterEnd && end >= filterStart;
}

export interface CalendarCell {
  iso: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isWeekend: boolean;
  isToday: boolean;
}

/**
 * Generates a Monday-first (MON..SUN) calendar grid for the given year & month (0-indexed).
 * Returns 5 or 6 complete weeks by default, or always 6 weeks (42 cells) when fixedSixWeeks is true.
 */
export function buildMondayFirstCalendarGrid(
  year: number,
  monthIndex: number,
  fixedSixWeeks = false
): CalendarCell[][] {
  const todayIso = getTodayIso();
  const firstOfMonth = new Date(year, monthIndex, 1);
  // JS getDay(): 0=Sun..6=Sat -> convert to Monday=0..Sunday=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = fixedSixWeeks
    ? 42
    : Math.max(35, Math.ceil((startOffset + daysInMonth) / 7) * 7);
  const gridStart = new Date(year, monthIndex, 1 - startOffset);

  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < totalCells; i += 7) {
    const week: CalendarCell[] = [];
    for (let col = 0; col < 7; col++) {
      const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i + col);
      const iso = toIsoDate(cellDate.getFullYear(), cellDate.getMonth(), cellDate.getDate());
      week.push({
        iso,
        dayNumber: cellDate.getDate(),
        inCurrentMonth: cellDate.getMonth() === monthIndex,
        isWeekend: col >= 5,
        isToday: iso === todayIso,
      });
    }
    weeks.push(week);
  }
  return weeks;
}

/**
 * Generates a Sunday-first (S M T W T F S) mini-calendar grid for the Filter by Date modal,
 * matching the Figma design exactly.
 */
export function buildSundayFirstMiniGrid(year: number, monthIndex: number): CalendarCell[][] {
  const todayIso = getTodayIso();
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const totalCells = 42;
  const gridStart = new Date(year, monthIndex, 1 - startOffset);

  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < totalCells; i += 7) {
    const week: CalendarCell[] = [];
    for (let col = 0; col < 7; col++) {
      const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i + col);
      const iso = toIsoDate(cellDate.getFullYear(), cellDate.getMonth(), cellDate.getDate());
      week.push({
        iso,
        dayNumber: cellDate.getDate(),
        inCurrentMonth: cellDate.getMonth() === monthIndex,
        isWeekend: col === 0 || col === 6,
        isToday: iso === todayIso,
      });
    }
    weeks.push(week);
  }
  return weeks;
}
