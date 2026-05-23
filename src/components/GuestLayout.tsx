import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { GuestSidebar, GuestPage } from './GuestSidebar';
import { TopBar } from './TopBar';
import { Footer } from './Footer';
import { SupportModal } from './modals/SupportModal';

export function GuestLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isSupportOpen, setIsSupportOpen] = useState(false);

  let activePage: GuestPage = 'My Stay';
  if (location.pathname.includes('/book')) activePage = 'Book a Room';
  else if (location.pathname.includes('/services')) activePage = 'Service Requests';
  else if (location.pathname.includes('/invoices')) activePage = 'My Invoices';
  else if (location.pathname.includes('/check-in')) activePage = 'Check-in';
  else if (location.pathname.includes('/check-out')) activePage = 'Check-out';
  else if (location.pathname.includes('/payments')) activePage = 'Payments';

  const handlePageChange = (page: GuestPage) => {
    switch (page) {
      case 'My Stay': navigate('/guest/portal'); break;
      case 'Book a Room': navigate('/guest/book'); break;
      case 'Service Requests': navigate('/guest/services'); break;
      case 'My Invoices': navigate('/guest/invoices'); break;
      case 'Check-in': navigate('/guest/check-in'); break;
      case 'Check-out': navigate('/guest/check-out'); break;
      case 'Payments': navigate('/guest/payments'); break;
    }
  };

  return (
    <div className="flex min-h-screen bg-surface">
      <GuestSidebar 
        activePage={activePage} 
        onPageChange={handlePageChange} 
        onSupportClick={() => setIsSupportOpen(true)}
      />
      
      <main className="flex-1 ml-64 min-h-screen flex flex-col">
        <TopBar />
        <div className="p-12 space-y-12 flex-1">
          <Outlet />
        </div>
        <Footer />
      </main>

      <SupportModal isOpen={isSupportOpen} onClose={() => setIsSupportOpen(false)} />
    </div>
  );
}

export function GuestPortal() {
  const navigate = useNavigate();
  const [stayStatus] = useState<"Upcoming" | "Checked-in" | "Completed">("Upcoming");

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-12">
      <h2 className="text-4xl font-serif font-bold text-slate-900 drop-shadow-sm mb-2">Welcome to Your Stay</h2>
      
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden relative group">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-yellow-600 via-yellow-500 to-amber-700"></div>
        
        <div className="p-8 sm:p-10">
          <div className="flex justify-between items-start mb-8">
            <h3 className="text-2xl font-serif font-bold text-slate-900 flex items-center gap-3">
              Your Stay Overview
            </h3>
            {stayStatus === "Upcoming" && (
              <button onClick={() => navigate('/guest/check-in')} className="bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-xs px-6 py-2.5 rounded-lg shadow-sm transition-all">
                Check-In Now
              </button>
            )}
            {stayStatus === "Checked-in" && (
              <button onClick={() => navigate('/guest/check-out')} className="bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-xs px-6 py-2.5 rounded-lg shadow-sm transition-all">
                Check-Out
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-8">
            <div>
              <p className="text-[10px] sm:text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Room Number</p>
              <p className="text-xl font-semibold text-slate-800">301</p>
            </div>

            <div>
              <p className="text-[10px] sm:text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Room Type</p>
              <p className="text-xl font-semibold text-slate-800">Deluxe Suite</p>
            </div>
            
            <div>
              <p className="text-[10px] sm:text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Stay Status</p>
              <p className="text-xl font-semibold text-emerald-600 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                {stayStatus}
              </p>
            </div>

            <div>
              <p className="text-[10px] sm:text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Check-in Date</p>
              <p className="text-lg font-medium text-slate-700">Nov 10, 2026</p>
            </div>

            <div>
              <p className="text-[10px] sm:text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Check-out Date</p>
              <p className="text-lg font-medium text-slate-700">Nov 15, 2026</p>
            </div>

            <div>
              <p className="text-[10px] sm:text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Duration & Cost</p>
              <p className="text-lg font-medium text-slate-700">5 Nights • $1,250</p>
            </div>
          </div>
        </div>
      </div>
      
      <p className="text-slate-500 text-sm italic py-2">
        Use the sidebar to book rooms, request services, and view your invoices.
      </p>
    </div>
  );
}

export function GuestInvoices() {
  const navigate = useNavigate();
  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      <div className="mb-4">
        <h2 className="text-4xl font-serif font-bold text-slate-900 drop-shadow-sm mb-2">My Invoices</h2>
        <p className="text-slate-500 font-medium">Review your billing and settle outstanding charges.</p>
      </div>
      
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-8 sm:p-10">
          <div className="flex justify-between items-center mb-8 border-b border-slate-100 pb-6">
            <div>
              <p className="text-[10px] sm:text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Invoice ID</p>
              <h3 className="text-xl font-serif font-bold text-slate-900">#INV-10023</h3>
            </div>
            <div className="text-right">
              <p className="text-[10px] sm:text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Status</p>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-red-50 text-red-600">
                <span className="w-1.5 h-1.5 rounded-full bg-red-600"></span> Unpaid
              </span>
            </div>
          </div>

          <div className="space-y-4 mb-8">
            <div className="flex justify-between items-center text-slate-700 pb-2 border-b border-slate-100 border-dashed">
              <span className="font-medium">Room Charges (5 Nights @ $250)</span>
              <span className="font-medium">$1,250.00</span>
            </div>
            <div className="flex justify-between items-center text-slate-700 pb-2 border-b border-slate-100 border-dashed">
              <span className="font-medium">Room Service (Club Sandwichx2)</span>
              <span className="font-medium">$45.00</span>
            </div>
            <div className="flex justify-between items-center text-slate-700 pb-2 border-b border-slate-100 border-dashed">
              <span className="font-medium">Taxes & Fees (8.5%)</span>
              <span className="font-medium">$110.07</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">Total Due</p>
              <p className="text-3xl font-bold text-yellow-600">$1,405.07</p>
            </div>
            <button 
              onClick={() => navigate('/guest/payments')}
              className="mt-4 sm:mt-0 bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-sm px-8 py-3.5 rounded-xl shadow-[0_4px_14px_0_rgba(234,179,8,0.39)] hover:shadow-[0_6px_20px_rgba(234,179,8,0.23)] hover:-translate-y-0.5 transition-all duration-200"
            >
              Pay Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
