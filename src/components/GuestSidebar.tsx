import React from 'react';
import { LayoutDashboard, CalendarDays, ConciergeBell, FileText, LifeBuoy, LogOut, ClipboardCheck, DoorOpen, CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from './Sidebar';
import { clearAuthStorage } from '../utils/authStorage';

export type GuestPage = 'My Stay' | 'Book a Room' | 'Service Requests' | 'My Invoices' | 'Check-in' | 'Check-out' | 'Payments';

interface GuestSidebarProps {
  activePage: GuestPage;
  onPageChange: (page: GuestPage) => void;
  onSupportClick: () => void;
}

export function GuestSidebar({ activePage, onPageChange, onSupportClick }: GuestSidebarProps) {
  const menuItems = [
    { id: 'My Stay', icon: LayoutDashboard, label: 'My Stay' },
    { id: 'Book a Room', icon: CalendarDays, label: 'Book a Room' },
    { id: 'Service Requests', icon: ConciergeBell, label: 'Room Service & Requests' },
    { id: 'My Invoices', icon: FileText, label: 'My Invoices' },
    { id: 'Check-in', icon: ClipboardCheck, label: 'Online Check-in' },
    { id: 'Check-out', icon: DoorOpen, label: 'Check-out' },
    { id: 'Payments', icon: CreditCard, label: 'Payments' },
  ] as const;

  const handleLogout = () => {
    clearAuthStorage();
    window.location.href = '/';
  };

  return (
    <aside className="w-64 bg-slate-950 text-slate-300 flex flex-col h-screen fixed left-0 top-0 border-r border-slate-900 shadow-2xl z-50">
      <Logo />
      
      <div className="px-6 mb-4 mt-8">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest font-sans">Guest Portal</p>
      </div>

      <nav className="flex-1 px-4 space-y-2 overflow-y-auto no-scrollbar pb-6 relative z-10">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onPageChange(item.id)}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 font-sans text-sm font-semibold group relative overflow-hidden text-left",
              activePage === item.id 
                ? "bg-slate-900 text-yellow-600 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)] border border-slate-800/50" 
                : "hover:bg-slate-900/50 hover:text-slate-100 text-slate-400 border border-transparent"
            )}
          >
            {activePage === item.id && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-yellow-600 rounded-r-full shadow-[0_0_10px_rgba(212,175,55,0.5)]"></span>
            )}
            <item.icon size={20} className={cn("shrink-0 transition-colors duration-300", activePage === item.id ? "text-yellow-600 drop-shadow-sm" : "text-slate-500 group-hover:text-slate-300")} strokeWidth={activePage === item.id ? 2.5 : 2} />
            <span className="tracking-wide truncate leading-tight">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-6 border-t border-slate-900/50 bg-slate-950/80 backdrop-blur-md relative z-10 space-y-3">
        <button 
          onClick={onSupportClick}
          className="w-full flex items-center justify-between px-4 py-3 rounded-lg hover:bg-slate-900 transition-colors group border border-transparent hover:border-slate-800/50"
        >
          <div className="flex items-center gap-3">
            <LifeBuoy size={18} className="text-slate-500 group-hover:text-yellow-600 transition-colors" />
            <span className="text-sm font-medium tracking-wide">Support</span>
          </div>
        </button>
        <button 
          onClick={handleLogout}
          className="w-full mx-auto flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-red-500/10 text-slate-400 hover:text-red-500 transition-all font-bold text-sm tracking-widest uppercase border border-slate-800 hover:border-red-500/20"
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </aside>
  );
}
