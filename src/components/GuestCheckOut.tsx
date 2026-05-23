import React, { useState } from 'react';
import { DoorOpen, ArrowRight, Receipt } from 'lucide-react';

export function GuestCheckOut() {
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkedOut, setCheckedOut] = useState(false);

  const handleCheckOut = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setCheckedOut(true);
    }, 1500);
  };

  if (checkedOut) {
    return (
      <div className="max-w-3xl mx-auto text-center space-y-6 pt-12">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <DoorOpen size={40} />
        </div>
        <h2 className="text-4xl font-serif font-bold text-slate-900">Check-out Complete</h2>
        <p className="text-slate-500 text-lg">Thank you for staying with us. We hope to see you again soon.</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 max-w-4xl mx-auto pb-12">
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="flex items-center gap-4 text-slate-900 drop-shadow-sm">
          <DoorOpen className="w-10 h-10 text-yellow-600" />
          <h2 className="text-4xl font-serif font-bold flex items-baseline gap-3">
            <span>Express</span>
            <span className="text-slate-300 font-light">&</span>
            <span>Check-out</span>
          </h2>
        </div>
        <p className="text-slate-500 font-medium text-lg">Review your stay and confirm your departure.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-yellow-600 via-yellow-500 to-amber-700"></div>
        
        <form onSubmit={handleCheckOut} className="p-8 sm:p-10 space-y-10">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">Stay Summary</h3>
              
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100 border-dashed">
                  <span className="text-slate-500 font-medium">Room Number</span>
                  <span className="text-slate-900 font-bold">301</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-slate-100 border-dashed">
                  <span className="text-slate-500 font-medium">Duration</span>
                  <span className="text-slate-900 font-bold">5 Nights</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-slate-100 border-dashed">
                  <span className="text-slate-500 font-medium">Total Charges</span>
                  <span className="text-yellow-600 font-bold text-lg">$1,250.00</span>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">Feedback (Optional)</h3>
              
              <div>
                 <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                   How was your stay?
                 </label>
                 <textarea 
                   rows={4}
                   value={feedback}
                   onChange={(e) => setFeedback(e.target.value)}
                   placeholder="Share your experience..."
                   className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308] transition-all resize-none placeholder:text-slate-400"
                 ></textarea>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-slate-600">
               <Receipt className="w-5 h-5 text-slate-400" />
               <span className="text-sm font-medium">Need a copy of your folio? Check the <a href="/guest/invoices" className="text-blue-500 hover:underline">Invoices tab</a>.</span>
            </div>
            
            <button 
               type="submit"
               disabled={isSubmitting}
               className="w-full sm:w-auto bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-sm px-10 py-4 rounded-xl shadow-[0_4px_14px_0_rgba(234,179,8,0.39)] hover:shadow-[0_6px_20px_rgba(234,179,8,0.23)] hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? 'Processing...' : 'Confirm Check-out'}
              {!isSubmitting && <ArrowRight size={16} />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
