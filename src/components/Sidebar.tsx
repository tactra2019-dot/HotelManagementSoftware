import React from 'react';
import { 
  LayoutDashboard, 
  Bed, 
  UserRound, 
  ConciergeBell, 
  Sparkles, 
  BarChart3, 
  HelpCircle 
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Page } from '@/App';

const navItems: { icon: any, label: Page }[] = [
  { icon: LayoutDashboard, label: 'Dashboard' },
  { icon: Bed, label: 'Room Inventory' },
  { icon: UserRound, label: 'Guest Services' },
  { icon: ConciergeBell, label: 'Concierge' },
  { icon: Sparkles, label: 'Housekeeping' },
  { icon: BarChart3, label: 'Analytics' },
];

const bottomItems = [
  { icon: HelpCircle, label: 'Support' },
];

interface SidebarProps {
  activePage: Page;
  onPageChange: (page: Page) => void;
  onSupportClick?: () => void;
}

export const Logo = () => (
  <div className="flex flex-col items-center mb-10 w-full px-2">
    {/* Modern Minimalist D-Crown Emblem */}
    <div className="relative w-16 h-16 mb-4">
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
      <h1 className="text-xl font-serif font-medium tracking-[0.2em] text-[#D4AF37] mb-1 pl-[0.2em]">
        DUA LEO
      </h1>
      <div className="w-6 h-[1px] bg-[#D4AF37]/30 mb-2"></div>
      <p className="text-[8px] font-sans font-medium uppercase tracking-[0.4em] text-[#D4AF37]/60 pl-[0.4em]">
        LUXURY HOTEL
      </p>
    </div>
  </div>
);

export function Sidebar({ activePage, onPageChange, onSupportClick }: SidebarProps) {
  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-[#0B1C2C] flex flex-col p-6 z-50 border-r border-[#1E2F40]">
      <Logo />

      <nav className="flex-grow space-y-2">
        {navItems.map((item) => (
          <button
            key={item.label}
            onClick={() => onPageChange(item.label)}
            className={cn(
              "w-full flex items-center space-x-3 px-4 py-3 rounded transition-all duration-150 text-left",
              activePage === item.label 
                ? "text-primary-container font-semibold bg-white/5" 
                : "text-slate-400 hover:text-white hover:bg-white/5"
            )}
          >
            <item.icon size={20} />
            <span className="text-sm">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="pt-6 mt-6 border-t border-slate-700/50 space-y-2">
        {bottomItems.map((item) => (
          <button
            key={item.label}
            onClick={item.label === 'Support' ? onSupportClick : undefined}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded text-slate-400 hover:text-white transition-colors duration-150 text-left"
          >
            <item.icon size={20} />
            <span className="text-sm">{item.label}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}
