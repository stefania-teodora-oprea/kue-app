import React, { useRef, useState } from 'react';
import { X, PlusCircle, GripVertical, Pipette, Trash2 } from 'lucide-react';
import { PlatformTag } from '../types';
import { STATUS_COLOR_PALETTE } from '../data/seedData';

interface EditPlatformTagsModalProps {
  title?: string;
  allowEmpty?: boolean;
  platformTags: PlatformTag[];
  onClose: () => void;
  onApply: (nextTags: PlatformTag[]) => void;
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export const EditPlatformTagsModal: React.FC<EditPlatformTagsModalProps> = ({
  title = 'Edit Platform Tags',
  allowEmpty = false,
  platformTags,
  onClose,
  onApply,
}) => {
  const [drafts, setDrafts] = useState<PlatformTag[]>(() =>
    platformTags.map((t) => ({ ...t }))
  );
  const [activeId, setActiveId] = useState<string>(platformTags[0]?.id || '');
  const [focusedInputId, setFocusedInputId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [hue, setHue] = useState(215);
  const [sat, setSat] = useState(0.85);
  const [val, setVal] = useState(0.82);
  const gradientRef = useRef<HTMLDivElement | null>(null);

  const activeTag = drafts.find((d) => d.id === activeId) || drafts[0];

  const updateColor = (hex: string) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === activeId ? { ...d, color: hex } : d))
    );
  };

  const updateName = (id: string, label: string) => {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, label } : d)));
  };

  const handleAddTag = () => {
    const used = new Set(drafts.map((d) => d.color.toLowerCase()));
    const nextColor =
      STATUS_COLOR_PALETTE.find((c) => !used.has(c.toLowerCase())) || '#8183FF';
    const existingLabels = new Set(drafts.map((d) => d.label.trim().toLowerCase()));
    let suffix = 1;
    let candidate = '#NEW';
    while (existingLabels.has(candidate.toLowerCase())) {
      suffix += 1;
      candidate = `#NEW${suffix}`;
    }
    const newId = `plat-${Date.now()}-${suffix}`;
    setDrafts((prev) => [...prev, { id: newId, label: candidate, color: nextColor }]);
    setActiveId(newId);
  };

  const handleRemoveTag = (id: string) => {
    if (!allowEmpty && drafts.length <= 1) return;
    const remaining = drafts.filter((d) => d.id !== id);
    setDrafts(remaining);
    if (activeId === id) {
      setActiveId(remaining[0]?.id || '');
    }
  };

  const reorderLive = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    setDrafts((prev) => {
      const fromIndex = prev.findIndex((d) => d.id === draggedId);
      const toIndex = prev.findIndex((d) => d.id === targetId);
      if (fromIndex === -1 || toIndex === -1) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleGradientPointer = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = gradientRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const nextSat = x;
    const nextVal = 1 - y;
    setSat(nextSat);
    setVal(nextVal);
    updateColor(hsvToHex(hue, nextSat, nextVal));
  };

  const hueColor = hsvToHex(hue, 1, 1);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#292C49]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] rounded-[20px] bg-white dark:bg-[#171B2B] border border-[#E8E7EE] dark:border-[#272D45] shadow-[0_32px_70px_-12px_rgba(41,44,73,0.28)] overflow-visible relative"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[#1A1B20] dark:text-white">
              {title}
            </h2>
            <p className="text-[12px] text-[#94A3B8] mt-0.5">
              Drag tags to reorder, rename, recolor, or remove
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* 2-Column Tactile Draggable & Editable Tags Grid */}
          {drafts.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#CBD5E1] dark:border-[#2E3552] py-6 px-4 text-center text-[13px] text-[#94A3B8]">
              No tags defined for this column yet. Click <strong>Add new tag</strong> below to create one.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {drafts.map((item) => {
                const isSelected = item.id === activeId;
                const isDragged = draggedId === item.id;

                return (
                  <div
                    key={item.id}
                    draggable={focusedInputId !== item.id}
                    onDragStart={(e) => {
                      setDraggedId(item.id);
                      setActiveId(item.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', item.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      reorderLive(item.id);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDraggedId(null);
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                    }}
                    onClick={() => setActiveId(item.id)}
                    className={`group/tag flex items-center gap-2 px-2 py-2 rounded-[12px] border transition-all duration-150 select-none ${
                      isDragged
                        ? 'border-2 border-dashed border-[#8183FF] bg-[#EEF0FF]/70 dark:bg-[#242952] opacity-75 scale-[0.98] shadow-inner'
                        : isSelected
                        ? 'border-[#8183FF] bg-[#FAF9FF] dark:bg-[#222645] shadow-xs cursor-grab active:cursor-grabbing'
                        : 'border-[#E8EBF2] dark:border-[#262B42] bg-[#FAFBFD] dark:bg-[#1B1F32] hover:border-[#8183FF]/60 hover:bg-white dark:hover:bg-[#20253C] hover:shadow-xs cursor-grab active:cursor-grabbing'
                    }`}
                  >
                    <div
                      onMouseDown={() => setFocusedInputId(null)}
                      title="Drag to reorder"
                      className="p-1 -ml-0.5 rounded-md text-[#94A3B8] group-hover/tag:text-[#8183FF] group-hover/tag:bg-[#EEF0FF] dark:group-hover/tag:bg-[#2A3054] transition-colors cursor-grab active:cursor-grabbing shrink-0"
                    >
                      <GripVertical className="w-4 h-4" />
                    </div>
                    <button
                      type="button"
                      onMouseDown={() => setFocusedInputId(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveId(item.id);
                      }}
                      style={{ backgroundColor: item.color }}
                      className="w-7 h-7 rounded-[7px] shrink-0 flex items-center justify-center shadow-xs cursor-pointer"
                      title="Select to change color"
                    >
                      <span className="w-2.5 h-2.5 rounded-full border-2 border-white/85" />
                    </button>
                    <input
                      value={item.label}
                      onChange={(e) => updateName(item.id, e.target.value)}
                      onFocus={() => {
                        setActiveId(item.id);
                        setFocusedInputId(item.id);
                      }}
                      onBlur={() => setFocusedInputId(null)}
                      placeholder="#TAG"
                      className="min-w-0 flex-1 bg-transparent text-[13.5px] font-semibold text-[#334155] dark:text-[#E2E8F0] outline-none cursor-text"
                    />
                    {(allowEmpty || drafts.length > 1) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveTag(item.id);
                        }}
                        title="Delete tag"
                        className={`p-1 rounded text-[#94A3B8] hover:text-rose-500 transition-opacity cursor-pointer shrink-0 ${
                          isSelected ? 'opacity-100' : 'opacity-0 group-hover/tag:opacity-100'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* + Add new tag */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleAddTag}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[13.5px] font-semibold text-[#8183FF] hover:bg-[#EEF0FF] dark:hover:bg-[#232747] transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4.5 h-4.5" />
              <span>Add new tag</span>
            </button>
          </div>

          {/* Color Palette */}
          <div className="space-y-3 relative">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                Tag Color Palette
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(!pickerOpen)}
                className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#8183FF] hover:text-[#6161FF] cursor-pointer"
              >
                <Pipette className="w-3.5 h-3.5" />
                <span>Custom Hex</span>
              </button>
            </div>

            <div className="grid grid-cols-10 gap-2">
              {STATUS_COLOR_PALETTE.map((hex) => {
                const isSelected =
                  activeTag?.color.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    type="button"
                    key={hex}
                    onClick={() => updateColor(hex)}
                    style={{ backgroundColor: hex }}
                    className={`aspect-square rounded-[6px] transition-transform hover:scale-110 cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-offset-2 ring-[#8183FF] dark:ring-offset-[#171B2B] scale-105'
                        : ''
                    }`}
                    title={hex}
                  />
                );
              })}
            </div>

            {pickerOpen && activeTag && (
              <div className="mt-3 p-3.5 rounded-[16px] bg-white dark:bg-[#1E2338] border border-[#E8E7EE] dark:border-[#2E3552] shadow-[0_20px_30px_-8px_rgba(0,0,0,0.18)] space-y-3 max-w-[230px]">
                <div
                  ref={gradientRef}
                  onClick={handleGradientPointer}
                  onMouseMove={(e) => {
                    if (e.buttons === 1) handleGradientPointer(e);
                  }}
                  style={{
                    backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 0%, #000 100%), linear-gradient(90deg, #fff 0%, ${hueColor} 100%)`,
                  }}
                  className="relative h-[96px] w-full rounded-[10px] cursor-crosshair overflow-hidden"
                >
                  <div
                    style={{
                      left: `calc(${sat * 100}% - 6px)`,
                      top: `calc(${(1 - val) * 100}% - 6px)`,
                    }}
                    className="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-md pointer-events-none"
                  />
                </div>

                <input
                  type="range"
                  min={0}
                  max={360}
                  value={hue}
                  onChange={(e) => {
                    const nextHue = Number(e.target.value);
                    setHue(nextHue);
                    updateColor(hsvToHex(nextHue, sat, val));
                  }}
                  style={{
                    background:
                      'linear-gradient(90deg, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
                  }}
                  className="w-full h-2.5 rounded-full appearance-none cursor-pointer"
                />

                <div className="flex items-center gap-2">
                  <div
                    style={{ backgroundColor: activeTag.color }}
                    className="w-7 h-7 rounded-[8px] border border-[#E8E7EE] dark:border-[#2E3552] shrink-0"
                  />
                  <input
                    value={activeTag.color}
                    onChange={(e) => updateColor(e.target.value)}
                    className="w-full px-2.5 py-1 rounded-[8px] bg-[#F8FAFC] dark:bg-[#121523] text-[12px] font-mono uppercase text-[#475569] dark:text-[#E2E8F0] outline-none border border-[#E2E8F0] dark:border-[#2E3552] focus:border-[#8183FF]"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F8FAFC] dark:bg-[#131624] border-t border-[#F1F5F9] dark:border-[#24293D] rounded-b-[20px] flex items-center justify-end gap-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-[12px] text-[13.5px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const seen = new Set<string>();
              const cleaned = drafts
                .map((d) => {
                  const raw = d.label.trim();
                  const label = raw ? (raw.startsWith('#') ? raw : `#${raw}`) : '#TAG';
                  return {
                    ...d,
                    label,
                    color: /^#[0-9A-Fa-f]{3,6}$/.test(d.color) ? d.color : '#8183FF',
                  };
                })
                .filter((d) => {
                  const key = d.label.toLowerCase();
                  if (seen.has(key)) return false;
                  seen.add(key);
                  return true;
                });
              onApply(cleaned);
            }}
            className="px-6 py-2.5 rounded-full bg-[#8183FF] hover:bg-[#6E70F5] text-white text-[13.5px] font-semibold shadow-[0_8px_16px_-4px_rgba(129,131,255,0.5)] transition-all cursor-pointer"
          >
            Apply Changes
          </button>
        </div>
      </div>
    </div>
  );
};
