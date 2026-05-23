import React, { useState } from 'react';
import { ClipboardCheck, CreditCard, Clock, User, CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';

export function GuestCheckIn() {
  const [arrivalTime, setArrivalTime] = useState('');
  const [passportRef, setPassportRef] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkedIn, setCheckedIn] = useState(false);

  const handleCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setCheckedIn(true);
    }, 1200);
  };

  if (checkedIn) {
    return (
      <div className="max-w-3xl mx-auto text-center space-y-6 pt-12">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <ClipboardCheck size={40} />
        </div>
        <h2 className="text-4xl font-serif font-bold text-slate-900">You're Checked In!</h2>
        <p className="text-slate-500 text-lg">Your room key will be ready at the front desk. Enjoy your stay.</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 max-w-4xl mx-auto pb-12">
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="flex items-center gap-4 text-slate-900 drop-shadow-sm">
          <ClipboardCheck className="w-10 h-10 text-yellow-600" />
          <h2 className="text-4xl font-serif font-bold flex items-baseline gap-3">
            <span>Online</span>
            <span className="text-slate-300 font-light">&</span>
            <span>Check-in</span>
          </h2>
        </div>
        <p className="text-slate-500 font-medium text-lg">Confirm your details before your arrival.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-yellow-600 via-yellow-500 to-amber-700"></div>
        
        <form onSubmit={handleCheckIn} className="p-8 sm:p-10 space-y-10">
          
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">Reservation Name</p>
              <p className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <User size={16} className="text-slate-400" />
                John Doe
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">Room Assignment</p>
              <p className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                301 <span className="text-sm font-medium text-slate-500 italic">(Deluxe Suite)</span>
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">Check-in Date</p>
              <p className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <CalendarDays size={16} className="text-slate-400" />
                Nov 10, 2026
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">Optional Details</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                 <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                   Estimated Arrival Time
                 </label>
                 <div className="relative">
                   <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 pointer-events-none" />
                   <input 
                     type="time" 
                     value={arrivalTime}
                     onChange={(e) => setArrivalTime(e.target.value)}
                     className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308] transition-all"
                   />
                 </div>
              </div>
              
              <div>
                 <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                   ID / Passport (Last 4 Digits)
                 </label>
                 <div className="relative">
                   <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 pointer-events-none" />
                   <input 
                     type="text" 
                     maxLength={4}
                     placeholder="e.g. 8492"
                     value={passportRef}
                     onChange={(e) => setPassportRef(e.target.value)}
                     className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308] transition-all placeholder:text-slate-400"
                   />
                 </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-6 border-t border-slate-100">
             <button 
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-sm px-10 py-4 rounded-xl shadow-[0_4px_14px_0_rgba(234,179,8,0.39)] hover:shadow-[0_6px_20px_rgba(234,179,8,0.23)] hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:cursor-not-allowed"
             >
               {isSubmitting ? 'Confirming...' : 'Confirm Check-in'}
             </button>
          </div>
        </form>
      </div>
    </div>
  );
}
