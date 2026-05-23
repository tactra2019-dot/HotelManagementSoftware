import React, { useState } from 'react';
import { CreditCard, Banknote, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function GuestPayments() {
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cash' | 'online' | ''>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaid, setIsPaid] = useState(false);

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentMethod) {
      alert("Please select a payment method.");
      return;
    }
    setIsSubmitting(true);
    
    // Simulate backend payment logic
    const mockPaymentRecord = {
      amount: 1250.00,
      method: paymentMethod,
      status: "PAID",
      timestamp: new Date().toISOString()
    };
    
    setTimeout(() => {
      console.log('Payment processed:', mockPaymentRecord);
      setIsSubmitting(false);
      setIsPaid(true);
    }, 1500);
  };

  if (isPaid) {
    return (
      <div className="max-w-3xl mx-auto text-center space-y-6 pt-12">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 size={40} />
        </div>
        <h2 className="text-4xl font-serif font-bold text-slate-900">Payment Successful</h2>
        <p className="text-slate-500 text-lg">Thank you. Your balance has been settled.</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 max-w-4xl mx-auto pb-12">
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="flex items-center gap-4 text-slate-900 drop-shadow-sm">
          <CreditCard className="w-10 h-10 text-yellow-600" />
          <h2 className="text-4xl font-serif font-bold flex items-baseline gap-3">
            <span>Billing</span>
            <span className="text-slate-300 font-light">&</span>
            <span>Payments</span>
          </h2>
        </div>
        <p className="text-slate-500 font-medium text-lg">Settle your outstanding balance safely and securely.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-yellow-600 via-yellow-500 to-amber-700"></div>
        
        <form onSubmit={handlePayment} className="p-8 sm:p-10 space-y-10">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* Bill Summary */}
            <div className="space-y-6 bg-slate-50 p-6 sm:p-8 rounded-xl border border-slate-200">
              <h3 className="text-xl font-serif font-bold text-slate-900 pb-2 border-b border-slate-200">Current Balance</h3>
              
              <div className="space-y-4">
                <div className="flex justify-between items-center text-slate-600 font-medium">
                  <span>Room Charges (5 Nights)</span>
                  <span>$1,000.00</span>
                </div>
                <div className="flex justify-between items-center text-slate-600 font-medium">
                  <span>Room Service</span>
                  <span>$150.00</span>
                </div>
                <div className="flex justify-between items-center text-slate-600 font-medium">
                  <span>Taxes & Fees</span>
                  <span>$100.00</span>
                </div>
                
                <div className="pt-4 mt-2 border-t border-slate-200 flex justify-between items-center">
                  <span className="text-sm font-bold uppercase tracking-widest text-[#0F172A]">Total Due</span>
                  <span className="text-3xl font-bold text-yellow-600">$1,250.00</span>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div className="space-y-6">
              <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">Select Payment Method</h3>
              
              <div className="space-y-3">
                {/* Online */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod('online')}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-300",
                    paymentMethod === 'online' 
                      ? "bg-amber-50 border-amber-400 shadow-sm" 
                      : "bg-white border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <ShieldCheck className={cn("w-6 h-6", paymentMethod === 'online' ? "text-yellow-600" : "text-slate-400")} />
                    <div className="text-left">
                      <span className={cn("block font-bold text-sm", paymentMethod === 'online' ? "text-yellow-800" : "text-slate-700")}>Online Payment</span>
                      <span className="block text-xs text-slate-500 font-medium">Fast checkout</span>
                    </div>
                  </div>
                  <div className={cn("w-4 h-4 rounded-full border-2", paymentMethod === 'online' ? "border-yellow-500 bg-yellow-500" : "border-slate-300")}></div>
                </button>

                {/* Card */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-300",
                    paymentMethod === 'card' 
                      ? "bg-amber-50 border-amber-400 shadow-sm" 
                      : "bg-white border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <CreditCard className={cn("w-6 h-6", paymentMethod === 'card' ? "text-yellow-600" : "text-slate-400")} />
                    <div className="text-left">
                      <span className={cn("block font-bold text-sm", paymentMethod === 'card' ? "text-yellow-800" : "text-slate-700")}>Credit / Debit Card</span>
                      <span className="block text-xs text-slate-500 font-medium">Secure online payment</span>
                    </div>
                  </div>
                  <div className={cn("w-4 h-4 rounded-full border-2", paymentMethod === 'card' ? "border-yellow-500 bg-yellow-500" : "border-slate-300")}></div>
                </button>

                {/* Cash */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-300",
                    paymentMethod === 'cash' 
                      ? "bg-amber-50 border-amber-400 shadow-sm" 
                      : "bg-white border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <Banknote className={cn("w-6 h-6", paymentMethod === 'cash' ? "text-yellow-600" : "text-slate-400")} />
                    <div className="text-left">
                      <span className={cn("block font-bold text-sm", paymentMethod === 'cash' ? "text-yellow-800" : "text-slate-700")}>Cash Payment</span>
                      <span className="block text-xs text-slate-500 font-medium">Pay digitally or at hotel</span>
                    </div>
                  </div>
                  <div className={cn("w-4 h-4 rounded-full border-2", paymentMethod === 'cash' ? "border-yellow-500 bg-yellow-500" : "border-slate-300")}></div>
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-6 border-t border-slate-100">
             <button 
                type="submit"
                disabled={isSubmitting || !paymentMethod}
                className="w-full sm:w-auto bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-sm px-10 py-4 rounded-xl shadow-[0_4px_14px_0_rgba(234,179,8,0.39)] hover:shadow-[0_6px_20px_rgba(234,179,8,0.23)] hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:cursor-not-allowed flex items-center justify-center gap-2"
             >
               {isSubmitting ? 'Processing...' : 'Pay Now'}
             </button>
          </div>
        </form>
      </div>
    </div>
  );
}
