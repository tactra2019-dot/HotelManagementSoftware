import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  icon: LucideIcon;
  value: string;
  label: string;
  subValue?: string;
  isAlert?: boolean;
  onClick?: () => void;
}

export function StatCard({ icon: Icon, value, label, subValue, isAlert, onClick }: StatCardProps) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "bg-surface-container-lowest p-8 shadow-sm transition-all group",
        onClick ? "cursor-pointer hover:shadow-lg hover:-translate-y-1" : "hover:shadow-md"
      )}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className="flex justify-between items-start mb-4">
        <Icon className="text-primary w-8 h-8" />
        {subValue && (
          <span className={cn(
            "text-[10px] font-medium uppercase tracking-tighter",
            isAlert ? "text-error font-bold" : "text-outline group-hover:text-primary transition-colors"
          )}>
            {subValue}
          </span>
        )}
      </div>
      <p className="text-5xl font-serif font-bold text-on-surface mb-1">{value}</p>
      <p className="text-xs uppercase tracking-widest text-primary">{label}</p>
    </div>
  );
}
