import React from 'react';

interface KikoLogoProps {
  className?: string;
  size?: number;
}

export const KikoLogo: React.FC<KikoLogoProps> = ({ className = '', size = 32 }) => {
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      {/* Outer ambient glow ring */}
      <div 
        className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-violet-600/40 via-purple-500/20 to-indigo-500/30 blur-md transition-all duration-700" 
      />
      
      {/* Container Card */}
      <div 
        className="relative flex items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-violet-500/25 shadow-lg shadow-purple-950/20"
        style={{ width: size, height: size }}
      >
        <svg
          width={size * 0.55}
          height={size * 0.55}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Stylized K icon with glowing central diamond */}
          <path
            d="M5 4V20M5 12L16 4M5 12L16 20"
            stroke="url(#kiko_grad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="12" r="2.5" fill="#C084FC" className="animate-pulse" />
          <defs>
            <linearGradient id="kiko_grad" x1="5" y1="4" x2="16" y2="20" gradientUnits="userSpaceOnUse">
              <stop stopColor="#A855F7" />
              <stop offset="0.5" stopColor="#C084FC" />
              <stop offset="1" stopColor="#818CF8" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
};
