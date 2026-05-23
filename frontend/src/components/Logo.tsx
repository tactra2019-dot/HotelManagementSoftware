import React from 'react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
}

export const Logo = ({ className, onClick, ariaLabel = 'Go to home' }: LogoProps) => {
  const isClickable = Boolean(onClick);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return;
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      onClick();
    }
  };

  return (
    <div
      className={cn("flex flex-col items-center mb-10 w-full px-2", isClickable && "cursor-pointer", className)}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      aria-label={isClickable ? ariaLabel : undefined}
    >
      {/* Modern Minimalist D-Crown Emblem */}
      <div className="relative mb-4 h-[72px] w-[72px]">
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <defs>
            <linearGradient id="elegant-gold" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#DFBF71" />
              <stop offset="100%" stopColor="#C49F4E" />
            </linearGradient>
          </defs>

          {/* Clean, thick-thin contrasting D base */}
          <path
            d="M 18 15 H 55 C 82 15 94 30 94 50 C 94 70 82 85 55 85 H 18 V 15 Z M 28 19 V 81 H 55 C 78 81 89 68 89 50 C 89 32 78 19 55 19 H 28 Z"
            fill="url(#elegant-gold)"
            fillRule="evenodd"
          />

          {/* Hidden internal architecture / subtle geometric crown */}
          <rect x="45" y="47" width="2" height="18" fill="url(#elegant-gold)" />
          <rect x="57" y="37" width="2" height="28" fill="url(#elegant-gold)" />
          <rect x="69" y="47" width="2" height="18" fill="url(#elegant-gold)" />
        </svg>
      </div>

      {/* Brand Text */}
      <div className="flex flex-col items-center w-full">
        <h1 className="mb-1 pl-[0.2em] font-serif text-2xl font-medium tracking-[0.2em] text-[#D4AF37]">
          DUA LEO
        </h1>
        <div className="w-6 h-[1px] bg-[#D4AF37]/30 mb-2"></div>
        <p className="pl-[0.35em] font-sans text-xs font-medium uppercase tracking-[0.35em] text-[#D4AF37]/60">
          LUXURY HOTEL
        </p>
      </div>
    </div>
  );
};
