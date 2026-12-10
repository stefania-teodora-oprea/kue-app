import React from 'react';
import { X, FileText, Download } from 'lucide-react';
import { AssetAttachment } from '../types';

interface AssetPreviewModalProps {
  asset: AssetAttachment;
  onClose: () => void;
}

export const AssetPreviewModal: React.FC<AssetPreviewModalProps> = ({ asset, onClose }) => {
  const [imgFailed, setImgFailed] = React.useState(false);

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = asset.url;
    a.download = asset.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#292C49]/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[820px] rounded-[14px] bg-white dark:bg-[#171B2B] shadow-[0_40px_80px_rgba(41,44,73,0.22)] overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#A8AACE]/15 dark:border-[#262B42] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="w-5 h-5 text-[#6161FF] shrink-0" />
            <h2 className="text-[16px] sm:text-[18px] font-bold text-[#292C49] dark:text-white truncate">
              {asset.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-[#64748B] hover:text-[#292C49] dark:hover:text-white hover:bg-[#F4F3F9] dark:hover:bg-[#232840] transition-colors cursor-pointer"
            aria-label="Close preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview Area (#F1EFFF per Figma!) */}
        <div className="bg-[#F1EFFF] dark:bg-[#121524] flex-1 min-h-[340px] sm:min-h-[420px] p-6 sm:p-10 flex items-center justify-center overflow-auto">
          {asset.type === 'image' && !imgFailed ? (
            <div className="relative flex items-center justify-center">
              <div className="absolute -inset-4 bg-[#4441E2]/20 blur-2xl rounded-2xl pointer-events-none" />
              <img
                src={asset.url}
                alt={asset.name}
                onError={() => setImgFailed(true)}
                className="relative max-h-[420px] max-w-full rounded-[10px] shadow-[0_25px_50px_rgba(0,0,0,0.25)] object-contain"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-6 text-center">
              <div className="relative">
                <div className="absolute -inset-3 bg-[#4441E2]/20 blur-2xl rounded-full pointer-events-none" />
                <div className="relative w-[128px] h-[160px] rounded-[10px] bg-white dark:bg-[#1E2238] shadow-[0_20px_25px_-5px_rgba(0,0,0,0.12)] flex items-center justify-center">
                  <div className="px-3 py-2 rounded-lg border-2 border-[#6161FF] text-[#6161FF] font-bold text-[15px] tracking-wider">
                    {asset.type === 'pdf' ? 'PDF' : 'FILE'}
                  </div>
                </div>
              </div>
              <div>
                <p className="text-[16px] font-semibold text-[#292C49] dark:text-white">
                  Document Preview Unavailable
                </p>
                <p className="text-[14px] text-[#565979] dark:text-[#94A3B8] mt-1">
                  Please download to view content.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 sm:px-8 py-5 bg-white dark:bg-[#171B2B] flex items-center justify-end gap-4">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-[12px] text-[14px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F4F3F9] dark:hover:bg-[#232840] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-7 py-2.5 rounded-[12px] bg-[#8183FF] hover:bg-[#6E70F5] text-white text-[14px] font-semibold shadow-[0_10px_18px_-3px_rgba(129,131,255,0.45)] transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download</span>
          </button>
        </div>
      </div>
    </div>
  );
};
