import React from 'react';
import { getStoredRole } from '../utils/authStorage';

export const Footer: React.FC = () => {
  const isGuest = getStoredRole() === 'GUEST';

  return (
    <footer className="w-full px-8 py-8 border-t border-slate-800/50 bg-slate-950/30 backdrop-blur-sm mt-auto">
      <div className="max-w-4xl mx-auto flex flex-col items-center justify-center gap-2.5 text-[11px] sm:text-xs font-sans text-[#9CA3AF] tracking-wide">
        
        {/* Line 1: Copyright & Badges */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
          <span className="font-semibold text-gray-300 tracking-wider">
            © 2026 Dua Leo Hotel Management System
          </span>
          <span className="hidden sm:inline text-slate-700 opacity-60">&bull;</span>
          <span className="text-slate-500 tracking-[0.2em] uppercase text-[9px] sm:text-[10px]">
            Secure &bull; Private &bull; Enterprise Ready
          </span>
        </div>

        {/* Line 2: Developer & Version */}
        <div className="flex items-center justify-center gap-2.5 text-slate-400">
          <span>
            Developed by <span className="text-amber-500 font-medium tracking-wider">VoTanTai</span>
          </span>
          <span className="text-slate-700 opacity-60">&bull;</span>
          <span>
            Version <span className="text-amber-500 font-medium tracking-wider">1.0</span>
          </span>
        </div>

        {/* Line 3: Contact Info */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-3 text-slate-500 pt-1">
          <span className="opacity-80">Contact:</span>
          <a 
            href="tel:+84369972047" 
            className="hover:text-amber-400 transition-colors duration-300 ease-out"
          >
            +84 369 972 047
          </a>
          <span className="hidden sm:inline text-slate-700 opacity-60">&bull;</span>
          <a 
            href={isGuest ? "mailto:support@dualeoluxury.com" : "mailto:tactra2019@gmail.com"} 
            className="hover:text-amber-400 transition-colors duration-300 ease-out"
          >
            {isGuest ? "support@dualeoluxury.com" : "tactra2019@gmail.com"}
          </a>
        </div>

      </div>
    </footer>
  );
};
