import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Palette, Plus } from 'lucide-react';
import { CalendarColorMode, Group, StatusLabel, TaskItem } from '../types';
import { getContrastTextColor } from '../data/seedData';
import {
  buildMondayFirstCalendarGrid,
  formatDateRangeReadable,
  getTodayIso,
  MONTH_NAMES,
} from '../utils/dateUtils';

interface CalendarViewProps {
  groups: Group[];
  items: TaskItem[];
  statusLabels: StatusLabel[];
  calendarColorMode: CalendarColorMode;
  onChangeCalendarColorMode: (mode: CalendarColorMode) => void;
  onSelectItem: (item: TaskItem) => void;
  onQuickAddOnDate: (isoDate: string) => void;
  onMoveItemToDate: (itemId: string, newStartDate: string) => void;
}

interface PositionedSegment {
  item: TaskItem;
  startCol: number; // 0..6
  spanCols: number; // 1..7
  lane: number;
  continuesLeft: boolean;
  continuesRight: boolean;
}

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export const CalendarView: React.FC<CalendarViewProps> = ({
  groups,
  items,
  statusLabels,
  calendarColorMode,
  onChangeCalendarColorMode,
  onSelectItem,
  onQuickAddOnDate,
  onMoveItemToDate,
}) => {
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => getTodayIso(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedMobileIso, setSelectedMobileIso] = useState<string>(todayIso);

  // Drag-and-drop state across calendar days
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dragOverlayPassThrough, setDragOverlayPassThrough] = useState(false);
  const [dragOverIso, setDragOverIso] = useState<string | null>(null);
  const suppressClickRef = useRef(false);

  const statusMap = useMemo(
    () => new Map(statusLabels.map((s) => [s.id, s])),
    [statusLabels]
  );
  const groupMap = useMemo(
    () => new Map(groups.map((g) => [g.id, g])),
    [groups]
  );

  const weeks = useMemo(
    () => buildMondayFirstCalendarGrid(viewYear, viewMonth, false),
    [viewYear, viewMonth]
  );

  const mobileWeeks = useMemo(
    () => buildMondayFirstCalendarGrid(viewYear, viewMonth, true),
    [viewYear, viewMonth]
  );

  const getPillColors = (item: TaskItem) => {
    const status = statusMap.get(item.statusId);
    const group = groupMap.get(item.groupId);
    if (calendarColorMode === 'group') {
      const bg = group?.color || '#8183FF';
      return {
        bg,
        text: getContrastTextColor(bg),
        dot: status?.color || '#FFFFFF',
        dotTitle: status?.label || 'Status',
      };
    }
    const bg = status?.color || '#8183FF';
    return {
      bg,
      text: getContrastTextColor(bg),
      dot: group?.color || '#FFFFFF',
      dotTitle: group?.name || 'Group',
    };
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedMobileIso(getTodayIso());
  };

  const weekSegments = useMemo(() => {
    return weeks.map((week) => {
      const weekStart = week[0].iso;
      const weekEnd = week[6].iso;

      const overlapping = items
        .filter((item) => {
          if (!item.startDate) return false;
          const end = item.endDate && item.endDate >= item.startDate ? item.endDate : item.startDate;
          return item.startDate <= weekEnd && end >= weekStart;
        })
        .sort((a, b) => {
          const aDur = a.endDate && a.endDate > a.startDate ? 1 : 0;
          const bDur = b.endDate && b.endDate > b.startDate ? 1 : 0;
          if (aDur !== bDur) return bDur - aDur;
          if (a.startDate !== b.startDate) return a.startDate.localeCompare(b.startDate);
          return a.title.localeCompare(b.title);
        });

      const laneOccupancy: boolean[][] = [];
      const segments: PositionedSegment[] = [];

      for (const item of overlapping) {
        const end = item.endDate && item.endDate >= item.startDate ? item.endDate : item.startDate;
        const clampedStart = item.startDate < weekStart ? weekStart : item.startDate;
        const clampedEnd = end > weekEnd ? weekEnd : end;

        const startCol = week.findIndex((c) => c.iso === clampedStart);
        const endCol = week.findIndex((c) => c.iso === clampedEnd);
        if (startCol === -1 || endCol === -1) continue;

        const spanCols = endCol - startCol + 1;

        let lane = 0;
        while (true) {
          if (!laneOccupancy[lane]) {
            laneOccupancy[lane] = Array(7).fill(false);
          }
          let conflict = false;
          for (let c = startCol; c <= endCol; c++) {
            if (laneOccupancy[lane][c]) {
              conflict = true;
              break;
            }
          }
          if (!conflict) {
            for (let c = startCol; c <= endCol; c++) {
              laneOccupancy[lane][c] = true;
            }
            break;
          }
          lane++;
        }

        segments.push({
          item,
          startCol,
          spanCols,
          lane,
          continuesLeft: item.startDate < weekStart,
          continuesRight: end > weekEnd,
        });
      }

      return { segments, laneCount: laneOccupancy.length };
    });
  }, [weeks, items]);

  const mobileDayItems = useMemo(() => {
    return items.filter((item) => {
      if (!item.startDate) return false;
      const end = item.endDate && item.endDate >= item.startDate ? item.endDate : item.startDate;
      return selectedMobileIso >= item.startDate && selectedMobileIso <= end;
    });
  }, [items, selectedMobileIso]);

  const itemsOnIso = (iso: string) =>
    items.filter((item) => {
      if (!item.startDate) return false;
      const end = item.endDate && item.endDate >= item.startDate ? item.endDate : item.startDate;
      return iso >= item.startDate && iso <= end;
    });

  const handleDragStart = (e: React.DragEvent, item: TaskItem) => {
    e.stopPropagation();
    suppressClickRef.current = true;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', item.id);
    setDraggingItemId(item.id);
    requestAnimationFrame(() => {
      setDragOverlayPassThrough(true);
    });
  };

  const handleDragEnd = () => {
    setDraggingItemId(null);
    setDragOverlayPassThrough(false);
    setDragOverIso(null);
    setTimeout(() => {
      suppressClickRef.current = false;
    }, 80);
  };

  const handleCellDragOver = (e: React.DragEvent, iso: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIso !== iso) {
      setDragOverIso(iso);
    }
  };

  const handleCellDrop = (e: React.DragEvent, targetIso: string) => {
    e.preventDefault();
    const droppedId = e.dataTransfer.getData('text/plain') || draggingItemId;
    setDraggingItemId(null);
    setDragOverlayPassThrough(false);
    setDragOverIso(null);
    if (droppedId) {
      onMoveItemToDate(droppedId, targetIso);
    }
    setTimeout(() => {
      suppressClickRef.current = false;
    }, 80);
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 pb-16 max-w-[1440px] mx-auto space-y-5">
      {/* Clean Single-Row Header: Month + Navigation on left, Standalone Color-By + Add Post on right */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <h1 className="w-[196px] sm:w-[255px] shrink-0 whitespace-nowrap text-[23px] sm:text-[30px] font-bold tracking-tight text-[#1A1B20] dark:text-white leading-none tabular-nums">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h1>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="w-8 h-8 rounded-full bg-[#F1F5F9] dark:bg-[#1E2235] hover:bg-[#E2E8F0] dark:hover:bg-[#2A304A] text-[#475569] dark:text-[#CBD5E1] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleToday}
              className="px-3.5 py-1.5 rounded-full bg-[#E8E7EE]/85 dark:bg-[#1E2235] hover:bg-[#DDDCE8] dark:hover:bg-[#2A304A] text-[12.5px] font-semibold text-[#1A1B20] dark:text-white transition-colors cursor-pointer"
            >
              Today
            </button>
            <button
              onClick={handleNextMonth}
              aria-label="Next month"
              className="w-8 h-8 rounded-full bg-[#F1F5F9] dark:bg-[#1E2235] hover:bg-[#E2E8F0] dark:hover:bg-[#2A304A] text-[#475569] dark:text-[#CBD5E1] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Standalone Color-By Display Toggle (completely independent from filtering) */}
          <div
            className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F1F5F9] dark:bg-[#1A1E30] border border-[#E6E9EF] dark:border-[#262B42]"
            role="group"
            aria-label="Color calendar pills by"
          >
            <span className="hidden sm:inline-flex items-center gap-1 pl-2 pr-1 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
              <Palette className="w-3.5 h-3.5" />
              <span>Color by</span>
            </span>
            <button
              type="button"
              onClick={() => onChangeCalendarColorMode('status')}
              className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                calendarColorMode === 'status'
                  ? 'bg-white dark:bg-[#8183FF] text-[#1A1B20] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white'
              }`}
            >
              Status
            </button>
            <button
              type="button"
              onClick={() => onChangeCalendarColorMode('group')}
              className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                calendarColorMode === 'group'
                  ? 'bg-white dark:bg-[#8183FF] text-[#1A1B20] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white'
              }`}
            >
              Group
            </button>
          </div>

          <button
            onClick={() => onQuickAddOnDate(todayIso)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8183FF] hover:bg-[#6E70F5] text-white text-[13px] font-semibold shadow-[0_6px_16px_-4px_rgba(129,131,255,0.5)] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Post</span>
          </button>
        </div>
      </div>

      {/* DESKTOP / TABLET MONTHLY GRID (>= md) */}
      <div className="hidden md:block rounded-[16px] border border-[#E6E9EF] dark:border-[#252A40] bg-white dark:bg-[#151826] shadow-[0_2px_12px_rgba(41,44,73,0.04)] overflow-hidden">
        {/* Weekday Header Row */}
        <div className="grid grid-cols-7 bg-[#F4F3F9] dark:bg-[#1A1E30] border-b border-[#E6E9EF] dark:border-[#252A40]">
          {WEEKDAYS.map((day, idx) => (
            <div
              key={day}
              className={`py-3 text-center text-[11.5px] font-bold tracking-wider ${
                idx >= 5
                  ? 'text-[#B9003D] dark:text-[#FB7185]'
                  : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Week Rows with Multi-Day Spanning Event Overlay + Drag-and-Drop */}
        <div className="divide-y divide-[#E6E9EF] dark:divide-[#252A40]">
          {weeks.map((week, wIdx) => {
            const { segments, laneCount } = weekSegments[wIdx];
            const minRowHeight = Math.max(134, 42 + laneCount * 34);

            return (
              <div
                key={week[0].iso}
                className="relative"
                style={{ minHeight: `${minRowHeight}px` }}
              >
                {/* Background Day Cells (Drop Targets) */}
                <div className="grid grid-cols-7 h-full divide-x divide-[#E6E9EF] dark:divide-[#252A40]">
                  {week.map((cell) => {
                    const isDropTarget = dragOverIso === cell.iso;
                    return (
                      <div
                        key={cell.iso}
                        onClick={() => onQuickAddOnDate(cell.iso)}
                        onDragOver={(e) => handleCellDragOver(e, cell.iso)}
                        onDrop={(e) => handleCellDrop(e, cell.iso)}
                        style={{ minHeight: `${minRowHeight}px` }}
                        className={`group relative p-2 transition-colors cursor-pointer ${
                          isDropTarget
                            ? 'bg-[#EEF0FF] dark:bg-[#232852] ring-2 ring-inset ring-[#8183FF]'
                            : !cell.inCurrentMonth
                            ? 'bg-[#F4F3F9]/65 dark:bg-[#111420]'
                            : 'bg-white dark:bg-[#151826] hover:bg-[#FAF9FF] dark:hover:bg-[#1A1E32]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`inline-flex items-center justify-center text-[12.5px] font-semibold w-6 h-6 rounded-full ${
                              cell.isToday
                                ? 'bg-[#E5E6FF] dark:bg-[#8183FF] text-[#6161FF] dark:text-white font-bold'
                                : !cell.inCurrentMonth
                                ? 'text-[#94A3B8] dark:text-[#475569]'
                                : cell.isWeekend
                                ? 'text-[#B9003D] dark:text-[#FB7185]'
                                : 'text-[#1E293B] dark:text-[#E2E8F0]'
                            }`}
                          >
                            {cell.dayNumber}
                          </span>
                          {isDropTarget ? (
                            <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#8183FF] text-white">
                              Drop
                            </span>
                          ) : (
                            <span
                              className="opacity-0 group-hover:opacity-100 w-5 h-5 rounded-md bg-[#EEF0FF] dark:bg-[#252B4A] text-[#6161FF] dark:text-[#A5A7FF] flex items-center justify-center transition-opacity"
                              title={`Add post on ${cell.iso}`}
                            >
                              <Plus className="w-3 h-3 stroke-[2.5]" />
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Spanning Task Pills Overlay Layer */}
                <div className="absolute inset-x-0 top-[36px] bottom-2 pointer-events-none">
                  {segments.map((seg) => {
                    const status = statusMap.get(seg.item.statusId);
                    const group = groupMap.get(seg.item.groupId);
                    const pillColors = getPillColors(seg.item);
                    const isBeingDragged = draggingItemId === seg.item.id;

                    const leftPct = (seg.startCol / 7) * 100;
                    const widthPct = (seg.spanCols / 7) * 100;

                    return (
                      <button
                        key={`${seg.item.id}-${wIdx}`}
                        draggable
                        onDragStart={(e) => handleDragStart(e, seg.item)}
                        onDragEnd={handleDragEnd}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (suppressClickRef.current) return;
                          onSelectItem(seg.item);
                        }}
                        title={`${seg.item.title} • ${status?.label || ''} • ${group?.name || ''} (Drag to reschedule)`}
                        style={{
                          left: `calc(${leftPct}% + 6px)`,
                          width: `calc(${widthPct}% - 12px)`,
                          top: `${seg.lane * 33}px`,
                          backgroundColor: pillColors.bg,
                          color: pillColors.text,
                        }}
                        className={`${
                          dragOverlayPassThrough ? 'pointer-events-none' : 'pointer-events-auto'
                        } absolute h-[28px] px-2.5 flex items-center gap-1.5 text-[12px] font-semibold shadow-xs hover:brightness-95 hover:scale-[1.005] active:scale-[0.995] transition-all cursor-grab active:cursor-grabbing overflow-hidden select-none ${
                          isBeingDragged ? 'opacity-45 scale-[0.98]' : ''
                        } ${seg.continuesLeft ? 'rounded-l-md' : 'rounded-l-full'} ${
                          seg.continuesRight ? 'rounded-r-md' : 'rounded-r-full'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0 ring-1 ring-white/85"
                          style={{ backgroundColor: pillColors.dot }}
                          title={pillColors.dotTitle}
                        />
                        <span className="truncate leading-none">{seg.item.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MOBILE CALENDAR + AGENDA VIEW (< md) */}
      <div className="md:hidden space-y-4">
        <div className="rounded-[16px] border border-[#E6E9EF] dark:border-[#252A40] bg-white dark:bg-[#151826] p-3 shadow-xs">
          <div className="grid grid-cols-7 mb-2">
            {WEEKDAYS.map((d, idx) => (
              <div
                key={d}
                className={`text-center text-[10.5px] font-bold py-1 ${
                  idx >= 5 ? 'text-[#B9003D] dark:text-[#FB7185]' : 'text-[#64748B]'
                }`}
              >
                {d.slice(0, 1)}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1">
            {mobileWeeks.flat().map((cell) => {
              const dayTasks = itemsOnIso(cell.iso);
              const isSelected = cell.iso === selectedMobileIso;
              return (
                <button
                  key={cell.iso}
                  onClick={() => setSelectedMobileIso(cell.iso)}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-all ${
                    isSelected
                      ? 'bg-[#8183FF] text-white font-bold shadow-sm'
                      : cell.isToday
                      ? 'bg-[#EEF0FF] dark:bg-[#252A4A] text-[#6161FF] dark:text-[#A5A7FF] font-bold'
                      : !cell.inCurrentMonth
                      ? 'text-[#CBD5E1] dark:text-[#334155]'
                      : cell.isWeekend
                      ? 'text-[#B9003D] dark:text-[#FB7185]'
                      : 'text-[#1E293B] dark:text-[#E2E8F0]'
                  }`}
                >
                  <span className="text-[13px] leading-none">{cell.dayNumber}</span>
                  <div className="flex items-center gap-0.5 mt-1 h-1.5">
                    {dayTasks.slice(0, 3).map((t) => {
                      const dotColor = getPillColors(t).bg;
                      return (
                        <span
                          key={t.id}
                          className="w-1.5 h-1.5 rounded-full"
                          style={{
                            backgroundColor: isSelected ? '#FFFFFF' : dotColor,
                          }}
                        />
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-bold text-[#1A1B20] dark:text-white">
              Scheduled for {formatDateRangeReadable(selectedMobileIso)}
            </h2>
            <button
              onClick={() => onQuickAddOnDate(selectedMobileIso)}
              className="text-[12.5px] font-semibold text-[#8183FF] flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add here</span>
            </button>
          </div>

          {mobileDayItems.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[#CBD5E1] dark:border-[#2C334E] p-6 text-center text-[13px] text-[#94A3B8]">
              No posts scheduled on this day. Tap <strong>Add here</strong> to create one.
            </div>
          ) : (
            mobileDayItems.map((item) => {
              const status = statusMap.get(item.statusId);
              const group = groupMap.get(item.groupId);
              const accentColor = getPillColors(item).bg;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectItem(item)}
                  className="w-full text-left rounded-[14px] border border-[#E6E9EF] dark:border-[#252A40] bg-white dark:bg-[#171B2B] p-3.5 shadow-xs flex items-start gap-3"
                >
                  <span
                    className="w-1.5 self-stretch rounded-full shrink-0"
                    style={{ backgroundColor: accentColor }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-semibold text-[#1A1B20] dark:text-white truncate">
                      {item.title}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px]">
                      <span
                        className="px-2 py-0.5 rounded-md font-semibold"
                        style={{
                          backgroundColor: status?.color || '#8E8E8E',
                          color: getContrastTextColor(status?.color || '#8E8E8E'),
                        }}
                      >
                        {status?.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#64748B] dark:text-[#94A3B8]">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: group?.color }}
                        />
                        {group?.name}
                      </span>
                      <span className="text-[#94A3B8]">
                        {formatDateRangeReadable(item.startDate, item.endDate)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
