import React from 'react';
import { ConciergeBell } from 'lucide-react';

export function ConciergeCard() {
  return (
    <div className="bg-inverse-surface text-inverse-on-surface p-12 relative overflow-hidden">
      <div className="relative z-10">
        <span className="text-primary-container text-[10px] uppercase tracking-[0.3em] block mb-4">Concierge Priority</span>
        <h4 className="text-3xl font-serif font-bold mb-6 max-w-xs leading-tight">
          Airport limousine transfer requested for Suite 501.
        </h4>
        <div className="flex items-center space-x-4">
          <button className="bg-gold-gradient px-6 py-2 text-on-primary uppercase tracking-widest text-xs font-bold hover:opacity-90 transition-opacity">
            Assign Now
          </button>
          <button className="text-white text-xs uppercase tracking-widest border-b border-white/20 hover:border-white transition-all">
            Dismiss
          </button>
        </div>
      </div>
      <div className="absolute -right-12 -bottom-12 opacity-10">
        <ConciergeBell size={200} />
      </div>
    </div>
  );
}
