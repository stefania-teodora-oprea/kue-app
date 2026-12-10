import React, { useMemo, useState } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  Calendar as CalendarIcon,
  Pill,
  Layers,
  Check,
  ArrowLeft,
} from 'lucide-react';
import { ActiveFilters, Group, StatusLabel } from '../types';
import {
  buildSundayFirstMiniGrid,
  formatLongDate,
  MONTH_NAMES,
  parseIsoDate,
} from '../utils/dateUtils';

interface FilterModalProps {
  filters: ActiveFilters;
  statusLabels: StatusLabel[];
  groups: Group[];
  onClose: () => void;
  onApplyStatusFilter: (statusIds: string[]) => void;
  onApplyGroupFilter: (groupIds: string[]) => void;
  onApplyDateFilter: (start: string | null, end: string | null) => void;
  onClearAllFilters: () => void;
}

type Step = 'choose' | 'status' | 'group' | 'date';
type FilterKind = 'status' | 'group' | 'date';
const MINI_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const FilterModal: React.FC<FilterModalProps> = ({
  filters,
  statusLabels,
  groups,
  onClose,
  onApplyStatusFilter,
  onApplyGroupFilter,
  onApplyDateFilter,
  onClearAllFilters,
}) => {
  const [step, setStep] = useState<Step>('choose');
  const [chosenType, setChosenType] = useState<FilterKind>('status');

  // Step 2A: Status filter draft
  const [selectedStatusIds, setSelectedStatusIds] = useState<string[]>(filters.statusIds);

  // Step 2B: Group filter draft
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>(filters.groupIds);

  // Step 2C: Date range filter draft
  const initialDate = filters.dateStart ? parseIsoDate(filters.dateStart) : new Date();
  const [miniYear, setMiniYear] = useState(initialDate.getFullYear());
  const [miniMonth, setMiniMonth] = useState(initialDate.getMonth());
  const [startIso, setStartIso] = useState<string | null>(filters.dateStart);
  const [endIso, setEndIso] = useState<string | null>(filters.dateEnd || filters.dateStart);
  const [pickingEnd, setPickingEnd] = useState(false);

  const hasAnyActiveFilter =
    filters.statusIds.length > 0 ||
    filters.groupIds.length > 0 ||
    !!filters.dateStart;

  const miniWeeks = useMemo(
    () => buildSundayFirstMiniGrid(miniYear, miniMonth),
    [miniYear, miniMonth]
  );

  const toggleStatus = (id: string) => {
    setSelectedStatusIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleGroup = (id: string) => {
    setSelectedGroupIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleMiniDayClick = (iso: string) => {
    if (!startIso || !pickingEnd) {
      setStartIso(iso);
      setEndIso(iso);
      setPickingEnd(true);
    } else {
      if (iso < startIso) {
        setEndIso(startIso);
        setStartIso(iso);
      } else {
        setEndIso(iso);
      }
      setPickingEnd(false);
    }
  };

  const prevMiniMonth = () => {
    if (miniMonth === 0) {
      setMiniYear((y) => y - 1);
      setMiniMonth(11);
    } else {
      setMiniMonth((m) => m - 1);
    }
  };

  const nextMiniMonth = () => {
    if (miniMonth === 11) {
      setMiniYear((y) => y + 1);
      setMiniMonth(0);
    } else {
      setMiniMonth((m) => m + 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292C49]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full rounded-[22px] bg-white dark:bg-[#171B2B] border border-[#E8E7EE] dark:border-[#272D45] shadow-[0_32px_70px_-12px_rgba(41,44,73,0.28)] overflow-hidden transition-all ${
          step === 'date' ? 'max-w-[500px]' : 'max-w-[400px]'
        }`}
      >
        {/* STEP 1: Filter By (Status / Group / Date) */}
        {step === 'choose' && (
          <>
            <div className="px-6 py-5 border-b border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-[#1A1B20] dark:text-white">Filter By</h2>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer"
                aria-label="Close filter modal"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="p-6 space-y-3">
              {/* Status */}
              <button
                onClick={() => {
                  setChosenType('status');
                  setStep('status');
                }}
                onMouseEnter={() => setChosenType('status')}
                className={`w-full flex items-center justify-between p-4 rounded-[16px] border transition-all cursor-pointer ${
                  chosenType === 'status'
                    ? 'border-[#8183FF] bg-[#FAF9FF] dark:bg-[#222645]'
                    : 'border-[#E8E7EE] dark:border-[#272D45] hover:border-[#8183FF]/60'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-[#F4F3F9] dark:bg-[#232840] flex items-center justify-center">
                    <Pill className="w-4.5 h-4.5 text-[#8183FF]" />
                  </div>
                  <div className="text-left">
                    <div className="text-[14.5px] font-semibold text-[#1A1B20] dark:text-white">
                      Status
                    </div>
                    {filters.statusIds.length > 0 && (
                      <div className="text-[11.5px] text-[#8183FF] font-medium">
                        {filters.statusIds.length} active
                      </div>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4.5 h-4.5 text-[#94A3B8]" />
              </button>

              {/* Group */}
              <button
                onClick={() => {
                  setChosenType('group');
                  setStep('group');
                }}
                onMouseEnter={() => setChosenType('group')}
                className={`w-full flex items-center justify-between p-4 rounded-[16px] border transition-all cursor-pointer ${
                  chosenType === 'group'
                    ? 'border-[#8183FF] bg-[#FAF9FF] dark:bg-[#222645]'
                    : 'border-[#E8E7EE] dark:border-[#272D45] hover:border-[#8183FF]/60'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-[#F4F3F9] dark:bg-[#232840] flex items-center justify-center">
                    <Layers className="w-4.5 h-4.5 text-[#8183FF]" />
                  </div>
                  <div className="text-left">
                    <div className="text-[14.5px] font-semibold text-[#1A1B20] dark:text-white">
                      Group
                    </div>
                    {filters.groupIds.length > 0 && (
                      <div className="text-[11.5px] text-[#8183FF] font-medium">
                        {filters.groupIds.length} active
                      </div>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4.5 h-4.5 text-[#94A3B8]" />
              </button>

              {/* Date */}
              <button
                onClick={() => {
                  setChosenType('date');
                  setStep('date');
                }}
                onMouseEnter={() => setChosenType('date')}
                className={`w-full flex items-center justify-between p-4 rounded-[16px] border transition-all cursor-pointer ${
                  chosenType === 'date'
                    ? 'border-[#8183FF] bg-[#FAF9FF] dark:bg-[#222645]'
                    : 'border-[#E8E7EE] dark:border-[#272D45] hover:border-[#8183FF]/60'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-[#F4F3F9] dark:bg-[#232840] flex items-center justify-center">
                    <CalendarIcon className="w-4.5 h-4.5 text-[#8183FF]" />
                  </div>
                  <div className="text-left">
                    <div className="text-[14.5px] font-semibold text-[#1A1B20] dark:text-white">
                      Date
                    </div>
                    {filters.dateStart && (
                      <div className="text-[11.5px] text-[#8183FF] font-medium">Range active</div>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4.5 h-4.5 text-[#94A3B8]" />
              </button>
            </div>

            <div className="px-6 py-4 bg-[#FAFBFD] dark:bg-[#131624] border-t border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-between gap-4">
              {hasAnyActiveFilter ? (
                <button
                  type="button"
                  onClick={() => {
                    onClearAllFilters();
                    onClose();
                  }}
                  className="text-[12.5px] font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-3">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-[13.5px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setStep(chosenType)}
                  className="px-7 py-2.5 rounded-full bg-[#8183FF] hover:bg-[#6E70F5] text-white text-[13.5px] font-semibold shadow-[0_8px_16px_-4px_rgba(129,131,255,0.5)] cursor-pointer"
                >
                  Select
                </button>
              </div>
            </div>
          </>
        )}

        {/* STEP 2A: Filter by Status */}
        {step === 'status' && (
          <>
            <div className="px-6 py-5 border-b border-[#F1F5F9] dark:border-[#24293D] flex items-start justify-between">
              <div className="flex items-start gap-2.5">
                <button
                  onClick={() => setStep('choose')}
                  className="mt-0.5 p-1 -ml-1 rounded-lg text-[#64748B] hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h2 className="text-[18px] font-bold text-[#1A1B20] dark:text-white leading-tight">
                    Filter by Status
                  </h2>
                  <p className="text-[12.5px] text-[#94A3B8] mt-0.5">Select multiple labels</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                  Select Labels
                </span>
                {selectedStatusIds.length > 0 && (
                  <button
                    onClick={() => setSelectedStatusIds([])}
                    className="text-[12px] font-semibold text-[#8183FF] hover:underline cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                {statusLabels.map((lbl) => {
                  const checked = selectedStatusIds.includes(lbl.id);
                  return (
                    <button
                      key={lbl.id}
                      onClick={() => toggleStatus(lbl.id)}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-[12px] hover:bg-[#F8FAFC] dark:hover:bg-[#1E2235] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-5 h-5 rounded-[6px] flex items-center justify-center border transition-all ${
                            checked
                              ? 'bg-[#8183FF] border-[#8183FF] text-white'
                              : 'border-[#CBD5E1] dark:border-[#3A4260] bg-white dark:bg-[#121523]'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>
                        <span className="text-[14px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                          {lbl.label}
                        </span>
                      </div>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: lbl.color }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-6 py-4 bg-[#FAFBFD] dark:bg-[#131624] border-t border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-end gap-4">
              <button
                onClick={onClose}
                className="px-4 py-2 text-[13.5px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onApplyStatusFilter(selectedStatusIds);
                  onClose();
                }}
                className="px-6 py-2.5 rounded-full bg-[#8183FF] hover:bg-[#6E70F5] text-white text-[13.5px] font-semibold shadow-[0_8px_16px_-4px_rgba(129,131,255,0.5)] cursor-pointer"
              >
                Apply Filter
              </button>
            </div>
          </>
        )}

        {/* STEP 2B: Filter by Group */}
        {step === 'group' && (
          <>
            <div className="px-6 py-5 border-b border-[#F1F5F9] dark:border-[#24293D] flex items-start justify-between">
              <div className="flex items-start gap-2.5">
                <button
                  onClick={() => setStep('choose')}
                  className="mt-0.5 p-1 -ml-1 rounded-lg text-[#64748B] hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h2 className="text-[18px] font-bold text-[#1A1B20] dark:text-white leading-tight">
                    Filter by Group
                  </h2>
                  <p className="text-[12.5px] text-[#94A3B8] mt-0.5">Select multiple groups</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                  Select Groups
                </span>
                {selectedGroupIds.length > 0 && (
                  <button
                    onClick={() => setSelectedGroupIds([])}
                    className="text-[12px] font-semibold text-[#8183FF] hover:underline cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                {groups.map((grp) => {
                  const checked = selectedGroupIds.includes(grp.id);
                  return (
                    <button
                      key={grp.id}
                      onClick={() => toggleGroup(grp.id)}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-[12px] hover:bg-[#F8FAFC] dark:hover:bg-[#1E2235] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-[6px] flex items-center justify-center border transition-all shrink-0 ${
                            checked
                              ? 'bg-[#8183FF] border-[#8183FF] text-white'
                              : 'border-[#CBD5E1] dark:border-[#3A4260] bg-white dark:bg-[#121523]'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>
                        <span className="text-[14px] font-medium text-[#334155] dark:text-[#E2E8F0] truncate">
                          {grp.name}
                        </span>
                      </div>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: grp.color }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-6 py-4 bg-[#FAFBFD] dark:bg-[#131624] border-t border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-end gap-4">
              <button
                onClick={onClose}
                className="px-4 py-2 text-[13.5px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onApplyGroupFilter(selectedGroupIds);
                  onClose();
                }}
                className="px-6 py-2.5 rounded-full bg-[#8183FF] hover:bg-[#6E70F5] text-white text-[13.5px] font-semibold shadow-[0_8px_16px_-4px_rgba(129,131,255,0.5)] cursor-pointer"
              >
                Apply Filter
              </button>
            </div>
          </>
        )}

        {/* STEP 2C: Filter by Date */}
        {step === 'date' && (
          <>
            <div className="px-6 py-5 border-b border-[#F1F5F9] dark:border-[#24293D] flex items-start justify-between">
              <div className="flex items-start gap-2.5">
                <button
                  onClick={() => setStep('choose')}
                  className="mt-0.5 p-1 -ml-1 rounded-lg text-[#64748B] hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h2 className="text-[18px] font-bold text-[#1A1B20] dark:text-white leading-tight">
                    Filter by Date
                  </h2>
                  <p className="text-[12.5px] text-[#94A3B8] mt-0.5">Select a range or a date.</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* START DATE / END DATE Fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#94A3B8] mb-1.5">
                    Start Date
                  </label>
                  <div className="relative flex items-center px-3 py-2 rounded-[12px] border border-[#E2E8F0] dark:border-[#2E3552] bg-white dark:bg-[#121523]">
                    <CalendarIcon className="w-3.5 h-3.5 text-[#94A3B8] mr-2 shrink-0" />
                    <input
                      type="date"
                      value={startIso || ''}
                      onChange={(e) => {
                        const val = e.target.value || null;
                        setStartIso(val);
                        if (val && (!endIso || endIso < val)) setEndIso(val);
                      }}
                      className="w-full bg-transparent text-[12.5px] font-medium text-[#1A1B20] dark:text-white dark:[color-scheme:dark] outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#94A3B8] mb-1.5">
                    End Date
                  </label>
                  <div className="relative flex items-center px-3 py-2 rounded-[12px] border border-[#E2E8F0] dark:border-[#2E3552] bg-white dark:bg-[#121523]">
                    <CalendarIcon className="w-3.5 h-3.5 text-[#94A3B8] mr-2 shrink-0" />
                    <input
                      type="date"
                      value={endIso || ''}
                      min={startIso || undefined}
                      onChange={(e) => {
                        const val = e.target.value || null;
                        if (val && startIso && val < startIso) {
                          setEndIso(startIso);
                          setStartIso(val);
                        } else {
                          setEndIso(val);
                        }
                      }}
                      className="w-full bg-transparent text-[12.5px] font-medium text-[#1A1B20] dark:text-white dark:[color-scheme:dark] outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Interactive Mini Calendar Card */}
              <div className="p-4 rounded-[18px] bg-[#FAF9FF] dark:bg-[#121523] border border-[#F1F5F9] dark:border-[#252A40]">
                <div className="flex items-center justify-between mb-4 px-1">
                  <button
                    onClick={prevMiniMonth}
                    className="p-1.5 rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#1F2438] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-[14.5px] font-bold text-[#1A1B20] dark:text-white">
                    {MONTH_NAMES[miniMonth]} {miniYear}
                  </span>
                  <button
                    onClick={nextMiniMonth}
                    className="p-1.5 rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#1F2438] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* S M T W T F S */}
                <div className="grid grid-cols-7 mb-2">
                  {MINI_WEEKDAYS.map((d, idx) => (
                    <div
                      key={idx}
                      className="text-center text-[11px] font-semibold text-[#94A3B8] py-1"
                    >
                      {d}
                    </div>
                  ))}
                </div>

                {/* Days */}
                <div className="space-y-1">
                  {miniWeeks.map((week, wIdx) => (
                    <div key={wIdx} className="grid grid-cols-7">
                      {week.map((cell) => {
                        const effEnd = endIso || startIso;
                        const isStart = startIso === cell.iso;
                        const isEnd = effEnd === cell.iso;
                        const isSingle = isStart && isEnd;
                        const isInRange =
                          !!startIso &&
                          !!effEnd &&
                          cell.iso > startIso &&
                          cell.iso < effEnd;

                        return (
                          <button
                            key={cell.iso}
                            onClick={() => handleMiniDayClick(cell.iso)}
                            className={`h-9 text-[12.5px] font-medium flex items-center justify-center transition-all cursor-pointer ${
                              isSingle
                                ? 'rounded-full bg-[#8183FF] text-white font-bold shadow-xs'
                                : isStart
                                ? 'rounded-l-full bg-[#8183FF] text-white font-bold'
                                : isEnd
                                ? 'rounded-r-full bg-[#8183FF] text-white font-bold'
                                : isInRange
                                ? 'bg-[#8183FF]/20 text-[#6161FF] dark:text-[#C4C6FF] font-semibold'
                                : !cell.inCurrentMonth
                                ? 'text-[#CBD5E1] dark:text-[#334155] hover:bg-white/60 dark:hover:bg-[#1D2133] rounded-full'
                                : 'text-[#334155] dark:text-[#E2E8F0] hover:bg-white dark:hover:bg-[#1F2438] rounded-full'
                            }`}
                          >
                            {cell.dayNumber}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {startIso && (
                  <div className="mt-3 pt-3 border-t border-[#ECEBF5] dark:border-[#23283D] flex items-center justify-between text-[12px]">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">
                      Selected:{' '}
                      <strong className="text-[#1A1B20] dark:text-white">
                        {formatLongDate(startIso)}
                        {endIso && endIso !== startIso ? ` – ${formatLongDate(endIso)}` : ''}
                      </strong>
                    </span>
                    <button
                      onClick={() => {
                        setStartIso(null);
                        setEndIso(null);
                        setPickingEnd(false);
                      }}
                      className="text-[#8183FF] font-semibold hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 bg-[#FAFBFD] dark:bg-[#131624] border-t border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-end gap-4">
              <button
                onClick={onClose}
                className="px-4 py-2 text-[13.5px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onApplyDateFilter(startIso, endIso || startIso);
                  onClose();
                }}
                className="px-6 py-2.5 rounded-full bg-[#8183FF] hover:bg-[#6E70F5] text-white text-[13.5px] font-semibold shadow-[0_8px_16px_-4px_rgba(129,131,255,0.5)] cursor-pointer"
              >
                Apply Filter
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
