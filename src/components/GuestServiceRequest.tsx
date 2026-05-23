import React, { useState } from 'react';
import { 
  Sparkles, 
  Wrench,
  Utensils,
  PlusCircle,
  Clock,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Shared Mock Data
const PAST_REQUESTS = [
  { id: 1, type: 'Cleaning', note: 'Extra towels', time: '10 mins ago', status: 'In Progress' },
  { id: 2, type: 'Room Service', note: '1x Club Sandwich', time: 'Yesterday', status: 'Completed' },
  { id: 3, type: 'Maintenance', note: 'TV remote not working', time: '2 mins ago', status: 'Pending' }
];

const SERVICE_CATEGORIES = [
  { id: 'Room Service', icon: Utensils, label: 'Room Service' },
  { id: 'Cleaning', icon: Sparkles, label: 'Cleaning' },
  { id: 'Laundry', icon: PlusCircle, label: 'Laundry' },
  { id: 'Maintenance', icon: Wrench, label: 'Maintenance' },
];

export function GuestServiceRequest() {
  const [selectedServiceType, setSelectedServiceType] = useState<string>('');
  const [details, setDetails] = useState('');
  const [roomId, setRoomId] = useState<number | ''>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [requests, setRequests] = useState(PAST_REQUESTS);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (roomId === '' || typeof roomId !== 'number' || isNaN(roomId) || roomId <= 0) {
      newErrors.roomId = 'Room ID must be a positive number';
    } 

    if (!selectedServiceType) {
      newErrors.serviceType = 'Please select a service type';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    
    // Simulate API submission
    setTimeout(() => {
      setIsSubmitting(false);
      setRequests([{
        id: Date.now(),
        type: selectedServiceType,
        note: details || 'No additional details',
        time: 'Just now',
        status: 'Pending'
      }, ...requests]);
      setSelectedServiceType('');
      setDetails('');
    }, 1000);
  };

  return (
    <div className="space-y-12 max-w-5xl mx-auto pb-12">
      
      {/* Header section with perfect visual alignment */}
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="flex items-center gap-4 text-slate-900 drop-shadow-sm">
          <Utensils className="w-10 h-10 text-yellow-600" />
          <h2 className="text-4xl font-serif font-bold flex items-baseline gap-3">
            <span>Room Service</span>
            <span className="text-slate-300 font-light">&</span>
            <span>Request</span>
          </h2>
          <Sparkles className="w-10 h-10 text-yellow-600" />
        </div>
        <p className="text-slate-500 font-medium text-lg">How can we make your stay more comfortable?</p>
      </div>

      {/* Grid: Quick Service Category Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {SERVICE_CATEGORIES.map(category => {
          const isSelected = selectedServiceType === category.id;
          const Icon = category.icon;
          
          return (
            <button
              type="button"
              key={category.id}
              onClick={() => {
                setSelectedServiceType(category.id);
                setErrors(prev => ({ ...prev, serviceType: '' }));
              }}
              className={cn(
                "flex flex-col items-center justify-center gap-4 p-8 rounded-2xl shadow-sm border transition-all duration-300",
                isSelected 
                  ? "bg-amber-50 border-amber-400 shadow-amber-500/10 scale-105" 
                  : "bg-white border-slate-100 hover:border-slate-300 hover:bg-slate-50 opacity-80 hover:opacity-100"
              )}
            >
              <div className={cn(
                "p-4 rounded-full transition-colors duration-300",
                isSelected ? "bg-amber-100/50 text-yellow-600" : "bg-slate-100 text-slate-400"
              )}>
                <Icon size={32} strokeWidth={1.5} />
              </div>
              <span className={cn(
                "text-sm font-bold tracking-wide uppercase",
                isSelected ? "text-yellow-700" : "text-slate-500"
              )}>
                {category.label}
              </span>
            </button>
          )
        })}
      </div>

      {/* The Request Form */}
      <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-yellow-600 via-yellow-500 to-amber-700"></div>
        
        <form onSubmit={handleSubmit} className="p-8 sm:p-10 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Room ID Field */}
            <div>
               <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                 Your Room ID
               </label>
               <input 
                 type="number" 
                 min="1"
                 value={roomId} 
                 onChange={(e) => {
                   setRoomId(e.target.value === '' ? '' : parseInt(e.target.value, 10));
                   setErrors(prev => ({ ...prev, roomId: '' }));
                 }}
                 onKeyDown={(e) => {
                   if (e.key === '-' || e.key === 'e' || e.key === '+') e.preventDefault();
                 }}
                 placeholder="e.g. 102"
                 className={cn(
                   "w-full px-4 py-3 bg-white border rounded-xl text-sm focus:outline-none focus:ring-2 transition-all placeholder:text-slate-400 appearance-none",
                   errors.roomId 
                     ? "border-red-500 text-red-900 focus:ring-red-500/50" 
                     : "border-slate-200 text-slate-900 focus:ring-[#EAB308]/50 focus:border-[#EAB308]"
                 )}
               />
               {errors.roomId && (
                 <p className="mt-2 text-xs font-bold text-red-500 uppercase tracking-wide">{errors.roomId}</p>
               )}
            </div>
            
            {/* Select Dropdown for Service Type */}
            <div>
               <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                 Service Type
               </label>
               <select
                 value={selectedServiceType}
                 onChange={(e) => {
                   setSelectedServiceType(e.target.value);
                   setErrors(prev => ({ ...prev, serviceType: '' }));
                 }}
                 className={cn(
                   "w-full px-4 py-3 bg-white border rounded-xl text-sm transition-all focus:outline-none focus:ring-2",
                   !selectedServiceType ? "text-slate-400" : "text-slate-900 font-semibold",
                   errors.serviceType 
                     ? "border-red-500 focus:ring-red-500/50" 
                     : "border-slate-200 focus:ring-[#EAB308]/50 focus:border-[#EAB308]"
                 )}
               >
                 <option value="" disabled>Select a service type...</option>
                 <option value="Room Service">Room Service</option>
                 <option value="Cleaning">Cleaning</option>
                 <option value="Laundry">Laundry</option>
                 <option value="Maintenance">Maintenance</option>
               </select>
               {errors.serviceType && (
                 <p className="mt-2 text-xs font-bold text-red-500 uppercase tracking-wide">{errors.serviceType}</p>
               )}
            </div>
          </div>

          <div>
             <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
               Additional Details
             </label>
             <textarea 
               rows={4}
               value={details}
               onChange={(e) => setDetails(e.target.value)}
               placeholder="Optional: Provide specific instructions (e.g. 'Extra towels' or 'Burger without onions')"
               className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308] transition-all resize-y placeholder:text-slate-400"
             ></textarea>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
             <button 
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-sm px-10 py-4 rounded-xl shadow-[0_4px_14px_0_rgba(234,179,8,0.39)] hover:shadow-[0_6px_20px_rgba(234,179,8,0.23)] hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:cursor-not-allowed flex items-center justify-center gap-2"
             >
               {isSubmitting ? <><Loader2 className="animate-spin w-4 h-4"/> Sending Request...</> : 'Submit Request'}
             </button>
          </div>
        </form>
      </div>

      {/* History section */}
      <div className="pt-8">
        <h3 className="text-2xl font-serif font-bold text-slate-900 mb-6 flex items-center gap-3">
          Your Recent Requests
        </h3>
        
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
           <div className="divide-y divide-slate-100/80">
              {requests.map(req => {
                const isPending = req.status === 'Pending';
                const isInProgress = req.status === 'In Progress';
                
                return (
                  <div key={req.id} className="p-6 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                         <h4 className="font-bold text-slate-900">{req.type}</h4>
                         <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1">
                           <Clock size={12} /> {req.time}
                         </span>
                      </div>
                      <p className="text-slate-500 text-sm">"{req.note}"</p>
                    </div>

                    <div className="flex items-center">
                       {/* Admin-Style Status Badge */}
                       <div className={cn(
                          "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest border shadow-sm",
                          isPending 
                            ? "bg-white border-slate-200 text-slate-600" 
                            : isInProgress
                              ? "bg-white border-yellow-200 text-yellow-600"
                              : "bg-white border-emerald-200 text-emerald-600"
                       )}>
                         {isPending ? (
                           <Clock size={12} className="text-slate-500" />
                         ) : isInProgress ? (
                           <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse"></span>
                         ) : (
                           <CheckCircle2 size={12} className="text-emerald-500" />
                         )}
                         {req.status}
                       </div>
                    </div>
                  </div>
                );
              })}
           </div>
        </div>
      </div>
    
    </div>
  );
}
