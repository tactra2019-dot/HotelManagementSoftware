import React from 'react';
import { LayoutDashboard, CalendarDays, ConciergeBell, FileText, LifeBuoy, LogOut, ClipboardCheck, DoorOpen, CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from './Logo';
import { clearAuthStorage } from '../utils/authStorage';
import { TranslationKey, useI18n } from '../contexts/I18nContext';
import { useLogoNavigation } from '../hooks/useLogoNavigation';

export type GuestPage = 'My Stay' | 'Book a Room' | 'Service Requests' | 'My Invoices' | 'Check-in' | 'Check-out' | 'Payments';

interface GuestSidebarProps {
  activePage: GuestPage;
  onPageChange: (page: GuestPage) => void;
  onSupportClick: () => void;
}

export function GuestSidebar({ activePage, onPageChange, onSupportClick }: GuestSidebarProps) {
  const { t } = useI18n();
  const handleLogoClick = useLogoNavigation();

  const menuItems = [
    { id: 'My Stay', icon: LayoutDashboard, translationKey: 'myStay' },
    { id: 'Book a Room', icon: CalendarDays, translationKey: 'bookARoom' },
    { id: 'Service Requests', icon: ConciergeBell, translationKey: 'roomServiceAndRequest' },
    { id: 'My Invoices', icon: FileText, translationKey: 'myInvoices' },
    { id: 'Check-in', icon: ClipboardCheck, translationKey: 'onlineCheckIn' },
    { id: 'Check-out', icon: DoorOpen, translationKey: 'checkOut' },
    { id: 'Payments', icon: CreditCard, translationKey: 'payments' },
  ] as Array<{ id: GuestPage; icon: any; translationKey: TranslationKey }>;

  const handleLogout = () => {
    clearAuthStorage();
    window.location.href = '/login';
  };

  return (
    <aside className="fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r border-slate-900 bg-slate-950 text-slate-300 shadow-2xl">
      <Logo onClick={handleLogoClick} ariaLabel="Go to my stay" />
      
      <div className="px-6 mb-4 mt-8">
        <p className="font-sans text-[13px] font-bold uppercase tracking-widest text-slate-500">{t('guestPortal')}</p>
      </div>

      <nav className="flex-1 px-4 space-y-2 overflow-y-auto no-scrollbar pb-6 relative z-10">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onPageChange(item.id)}
            className={cn(
              "group relative flex min-h-12 w-full items-center gap-3.5 overflow-hidden rounded-xl px-4 py-3.5 text-left font-sans text-[15px] font-semibold transition-all duration-300",
              activePage === item.id 
                ? "bg-slate-900 text-yellow-600 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)] border border-slate-800/50" 
                : "hover:bg-slate-900/50 hover:text-slate-100 text-slate-400 border border-transparent"
            )}
          >
            {activePage === item.id && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-yellow-600 rounded-r-full shadow-[0_0_10px_rgba(212,175,55,0.5)]"></span>
            )}
            <item.icon size={22} className={cn("shrink-0 transition-colors duration-300", activePage === item.id ? "text-yellow-600 drop-shadow-sm" : "text-slate-500 group-hover:text-slate-300")} strokeWidth={activePage === item.id ? 2.5 : 2} />
            <span className="tracking-wide truncate leading-tight">{t(item.translationKey)}</span>
          </button>
        ))}
      </nav>

      <div className="p-6 border-t border-slate-900/50 bg-slate-950/80 backdrop-blur-md relative z-10 space-y-3">
        <button 
          onClick={onSupportClick}
          className="group flex min-h-12 w-full items-center justify-between rounded-lg border border-transparent px-4 py-3 transition-colors hover:border-slate-800/50 hover:bg-slate-900"
        >
          <div className="flex items-center gap-3">
            <LifeBuoy size={20} className="text-slate-500 transition-colors group-hover:text-yellow-600" />
            <span className="text-[15px] font-medium tracking-wide">{t('support')}</span>
          </div>
        </button>
        <button 
          onClick={handleLogout}
          className="mx-auto flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-[15px] font-bold uppercase tracking-widest text-slate-400 transition-all hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-500"
        >
          <LogOut size={18} />
          {t('logout')}
        </button>
      </div>
    </aside>
  );
}
