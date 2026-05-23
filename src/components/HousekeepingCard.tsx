import React from 'react';

export function HousekeepingCard() {
  return (
    <div className="bg-surface-container-highest p-12 border border-outline-variant/10">
      <div className="flex justify-between items-start mb-8">
        <div>
          <span className="text-primary text-[10px] uppercase tracking-widest block mb-1">Service Status</span>
          <h4 className="text-3xl font-serif font-bold text-on-surface">Housekeeping</h4>
        </div>
        <div className="text-right">
          <p className="text-3xl font-serif font-bold text-primary">82%</p>
          <p className="text-[10px] uppercase tracking-widest text-outline">Ready for Check-in</p>
        </div>
      </div>
      <div className="w-full h-1 bg-white/50 relative overflow-hidden">
        <div className="absolute inset-y-0 left-0 bg-primary w-[82%]"></div>
      </div>
      <p className="mt-6 text-xs text-outline leading-relaxed">
        12 rooms currently under deep cleaning. Projected completion for all suites: 02:30 PM.
      </p>
    </div>
  );
}
