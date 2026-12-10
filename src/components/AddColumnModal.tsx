import React, { useState } from 'react';
import { X, Calendar, Hash, Paperclip, Link2, Pill } from 'lucide-react';
import { ColumnType } from '../types';

interface AddColumnModalProps {
  onClose: () => void;
  onSelectType: (type: ColumnType, defaultName: string) => void;
}

const COLUMN_OPTIONS: {
  type: ColumnType;
  title: string;
  subtitle: string;
  defaultName: string;
  icon: React.ReactNode;
}[] = [
  {
    type: 'text',
    title: 'Text',
    subtitle: 'Descriptions',
    defaultName: 'Notes',
    icon: <span className="text-[11px] font-extrabold tracking-tight text-[#334155] dark:text-[#CBD5E1]">ABC</span>,
  },
  {
    type: 'status',
    title: 'Status',
    subtitle: 'Colored labels',
    defaultName: 'Priority',
    icon: <Pill className="w-4.5 h-4.5 text-[#8183FF]" />,
  },
  {
    type: 'date',
    title: 'Date',
    subtitle: 'Dates & Timelines',
    defaultName: 'Deadline',
    icon: <Calendar className="w-4.5 h-4.5 text-[#8183FF]" />,
  },
  {
    type: 'tags',
    title: 'Tags',
    subtitle: 'Multiple labels',
    defaultName: 'Campaign',
    icon: <Hash className="w-4.5 h-4.5 text-[#8183FF]" />,
  },
  {
    type: 'files',
    title: 'Files',
    subtitle: 'Upload assets',
    defaultName: 'Attachments',
    icon: <Paperclip className="w-4.5 h-4.5 text-[#8183FF]" />,
  },
  {
    type: 'link',
    title: 'Link',
    subtitle: 'External URL',
    defaultName: 'Reference',
    icon: <Link2 className="w-4.5 h-4.5 text-[#475569] dark:text-[#CBD5E1]" />,
  },
];

export const AddColumnModal: React.FC<AddColumnModalProps> = ({ onClose, onSelectType }) => {
  const [selected, setSelected] = useState<ColumnType | null>(null);
  const [customName, setCustomName] = useState('');

  const handleConfirm = () => {
    if (!selected) return;
    const option = COLUMN_OPTIONS.find((o) => o.type === selected);
    onSelectType(selected, customName.trim() || option?.defaultName || 'Column');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292C49]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] rounded-[20px] bg-white dark:bg-[#171B2B] border border-[#E8E7EE] dark:border-[#272D45] shadow-[0_32px_70px_-12px_rgba(41,44,73,0.28)] overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-[#1A1B20] dark:text-white">
            Add New Column
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
            Column Types
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {COLUMN_OPTIONS.map((opt) => {
              const isChosen = selected === opt.type;
              return (
                <button
                  key={opt.type}
                  onClick={() => {
                    setSelected(opt.type);
                    setCustomName(opt.defaultName);
                  }}
                  className={`flex items-center gap-3 p-3.5 rounded-[16px] border text-left transition-all cursor-pointer ${
                    isChosen
                      ? 'border-[#8183FF] bg-[#F5F5FF] dark:bg-[#232748] ring-2 ring-[#8183FF]/25'
                      : 'border-[#E8E7EE] dark:border-[#272D45] hover:border-[#8183FF]/50 hover:bg-[#FAF9FF] dark:hover:bg-[#1E2235]'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#F4F3F9] dark:bg-[#232840] flex items-center justify-center shrink-0">
                    {opt.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-[#1A1B20] dark:text-white leading-tight">
                      {opt.title}
                    </div>
                    <div className="text-[11.5px] text-[#94A3B8] mt-0.5 truncate">
                      {opt.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="pt-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#94A3B8] mb-1.5">
                Column Name
              </label>
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleConfirm();
                }}
                placeholder="e.g., Campaign Owner"
                className="w-full px-3.5 py-2 rounded-[10px] bg-[#F8FAFC] dark:bg-[#121523] border border-[#E2E8F0] dark:border-[#2E3552] focus:border-[#8183FF] text-[13.5px] text-[#1A1B20] dark:text-white outline-none"
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F8FAFC] dark:bg-[#131624] border-t border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-end gap-4">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-[12px] text-[13.5px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            disabled={!selected}
            onClick={handleConfirm}
            className={`px-7 py-2.5 rounded-full text-[13.5px] font-semibold transition-all ${
              selected
                ? 'bg-[#8183FF] hover:bg-[#6E70F5] text-white shadow-[0_8px_16px_-4px_rgba(129,131,255,0.5)] cursor-pointer'
                : 'bg-[#CBD5E1] dark:bg-[#2A304A] text-white/80 cursor-not-allowed'
            }`}
          >
            Select
          </button>
        </div>
      </div>
    </div>
  );
};
