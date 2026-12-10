import React, { useState } from 'react';
import { X, Layers } from 'lucide-react';

interface NewProjectModalProps {
  onClose: () => void;
  onCreate: (name: string, description: string) => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({ onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed, description.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292C49]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] rounded-[20px] bg-white dark:bg-[#171B2B] border border-[#E8E7EE] dark:border-[#272D45] shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EEF0FF] dark:bg-[#232747] text-[#8183FF] flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <h2 className="text-[17px] font-bold text-[#1A1B20] dark:text-white">
              Create New Workspace
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#94A3B8] hover:text-[#1A1B20] dark:hover:text-white hover:bg-[#F4F3F9] dark:hover:bg-[#232840] cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
              Workspace Name
            </label>
            <input
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Q1 Product Launch"
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F8FAFC] dark:bg-[#121523] border border-[#E2E8F0] dark:border-[#2E3552] focus:border-[#8183FF] text-[14px] text-[#1A1B20] dark:text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Social media channels, campaign goals..."
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F8FAFC] dark:bg-[#121523] border border-[#E2E8F0] dark:border-[#2E3552] focus:border-[#8183FF] text-[13.5px] text-[#1A1B20] dark:text-white outline-none resize-none"
            />
          </div>
        </div>

        <div className="px-6 py-4 bg-[#FAFBFD] dark:bg-[#131624] border-t border-[#F1F5F9] dark:border-[#24293D] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[13.5px] font-medium text-[#64748B] hover:text-[#1A1B20] dark:hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="px-6 py-2.5 rounded-full bg-[#8183FF] hover:bg-[#6E70F5] disabled:opacity-50 text-white text-[13.5px] font-semibold shadow-[0_8px_16px_-4px_rgba(129,131,255,0.5)] cursor-pointer"
          >
            Create Workspace
          </button>
        </div>
      </form>
    </div>
  );
};
