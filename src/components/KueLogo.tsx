import React from 'react';

interface KueLogoProps {
  size?: number;
  className?: string;
}

export const KueLogo: React.FC<KueLogoProps> = ({ size = 36, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Kue App Logo"
    >
      <defs>
        <linearGradient id="kueLogoGrad" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B8DFF" />
          <stop offset="100%" stopColor="#5657E4" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#kueLogoGrad)" />
      {/* 3-card diagonal queue cascade */}
      <rect x="13" y="13" width="24" height="24" rx="7" fill="white" fillOpacity="0.3" />
      <rect x="20" y="20" width="24" height="24" rx="7" fill="white" fillOpacity="0.62" />
      <rect x="27" y="27" width="24" height="24" rx="7" fill="white" />
    </svg>
  );
};
