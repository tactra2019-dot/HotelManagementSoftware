import React from 'react';
import { 
  LayoutDashboard, 
  Bed, 
  CalendarCheck,
  UserRound, 
  ConciergeBell, 
  Sparkles, 
  BarChart3, 
  HelpCircle 
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Page } from '@/App';
import { TranslationKey, useI18n } from '../contexts/I18nContext';
import { useLogoNavigation } from '../hooks/useLogoNavigation';
import { Logo } from './Logo';

const navItems: { icon: any, label: Page, translationKey: TranslationKey }[] = [
  { icon: LayoutDashboard, label: 'Dashboard', translationKey: 'dashboard' },
  { icon: Bed, label: 'Room Inventory', translationKey: 'roomInventory' },
  { icon: CalendarCheck, label: 'Booking Management', translationKey: 'bookingManagement' },
  { icon: UserRound, label: 'Guest Services', translationKey: 'guestServices' },
  { icon: ConciergeBell, label: 'Concierge', translationKey: 'concierge' },
  { icon: Sparkles, label: 'Housekeeping', translationKey: 'housekeeping' },
  { icon: BarChart3, label: 'Analytics', translationKey: 'analytics' },
];

const bottomItems = [
  { icon: HelpCircle, label: 'Support', translationKey: 'support' as TranslationKey },
];

interface SidebarProps {
  activePage: Page;
  onPageChange: (page: Page) => void;
  onSupportClick?: () => void;
}

export function Sidebar({ activePage, onPageChange, onSupportClick }: SidebarProps) {
  const { t } = useI18n();
  const handleLogoClick = useLogoNavigation();

  return (
    <aside className="fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r border-[#1E2F40] bg-[#0B1C2C] p-6">
      <Logo onClick={handleLogoClick} ariaLabel="Go to dashboard" />

      <nav className="flex-grow space-y-2">
        {navItems.map((item) => (
          <button
            key={item.label}
            onClick={() => onPageChange(item.label)}
            className={cn(
              "flex min-h-12 w-full items-center gap-3.5 rounded px-4 py-3.5 text-left transition-all duration-150",
              activePage === item.label 
                ? "text-primary-container font-semibold bg-white/5" 
                : "text-slate-400 hover:text-white hover:bg-white/5"
            )}
          >
            <item.icon size={22} className="shrink-0" />
            <span className="text-[15px] leading-5">{t(item.translationKey)}</span>
          </button>
        ))}
      </nav>

      <div className="pt-6 mt-6 border-t border-slate-700/50 space-y-2">
        {bottomItems.map((item) => (
          <button
            key={item.label}
            onClick={item.label === 'Support' ? onSupportClick : undefined}
            className="flex min-h-12 w-full items-center gap-3.5 rounded px-4 py-3.5 text-left text-slate-400 transition-colors duration-150 hover:text-white"
          >
            <item.icon size={22} className="shrink-0" />
            <span className="text-[15px] leading-5">{t(item.translationKey)}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}
