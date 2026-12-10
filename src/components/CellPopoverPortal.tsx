import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface CellPopoverPortalProps {
  anchorEl: HTMLElement | null;
  onClose: () => void;
  width?: number;
  children: React.ReactNode;
}

export const CellPopoverPortal: React.FC<CellPopoverPortalProps> = ({
  anchorEl,
  onClose,
  width = 216,
  children,
}) => {
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; ready: boolean }>({
    top: -9999,
    left: -9999,
    ready: false,
  });

  useLayoutEffect(() => {
    if (!anchorEl) return;

    const updatePosition = () => {
      const rect = anchorEl.getBoundingClientRect();
      const pop = popoverRef.current;
      const popWidth = pop ? pop.offsetWidth || width : width;
      const popHeight = pop ? pop.offsetHeight || 220 : 220;

      const margin = 12;
      const gap = 6;

      // Center horizontally relative to anchor, clamped to viewport
      let left = rect.left + rect.width / 2 - popWidth / 2;
      left = Math.max(margin, Math.min(left, window.innerWidth - popWidth - margin));

      // Place below by default; flip above if not enough space below and more room above
      const spaceBelow = window.innerHeight - rect.bottom - margin;
      const spaceAbove = rect.top - margin;
      let top: number;
      if (spaceBelow >= popHeight + gap || spaceBelow >= spaceAbove) {
        top = Math.min(rect.bottom + gap, window.innerHeight - popHeight - margin);
      } else {
        top = Math.max(margin, rect.top - popHeight - gap);
      }

      setCoords({ top, left, ready: true });
    };

    updatePosition();
    // Recalculate once after paint in case inner content resizes
    const raf = requestAnimationFrame(updatePosition);

    const handleScroll = (e: Event) => {
      if (popoverRef.current && e.target instanceof Node && popoverRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [anchorEl, width]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  if (!anchorEl) return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[60]"
        onClick={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
      />
      <div
        ref={popoverRef}
        style={{
          position: 'fixed',
          top: `${coords.top}px`,
          left: `${coords.left}px`,
          width: `${width}px`,
          opacity: coords.ready ? 1 : 0,
        }}
        onClick={(e) => e.stopPropagation()}
        className="z-[65] rounded-[14px] bg-white dark:bg-[#1C2034] border border-[#E8E7EE] dark:border-[#2E3552] shadow-[0_20px_44px_-10px_rgba(15,23,42,0.32)] transition-opacity duration-75"
      >
        {children}
      </div>
    </>,
    document.body
  );
};
