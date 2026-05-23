import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, CreditCard, Clock, User, CalendarDays } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { bookingService, guestPortalService } from '../services/api';

const extractApiData = (payload: any) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const formatDate = (value?: string) => {
  const date = new Date(value || '');
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

export function GuestCheckIn() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [arrivalTime, setArrivalTime] = useState('');
  const [passportRef, setPassportRef] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkedIn, setCheckedIn] = useState(false);
  const [bookings, setBookings] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadBookings = async () => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      const payload = await guestPortalService.getCheckIn() as any;
      const booking = payload?.data ?? payload;
      setBookings(booking ? [booking] : []);
    } catch (error: any) {
      console.error('Could not load bookings', error);
      setErrorMsg(error.message || error.error || 'Could not load bookings from the database.');
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  useEffect(() => {
    if (!checkedIn) return;

    const redirectTimer = window.setTimeout(() => {
      navigate('/guest/portal');
    }, 1400);

    return () => window.clearTimeout(redirectTimer);
  }, [checkedIn, navigate]);

  const activeBooking = useMemo(() => {
    return bookings.find((booking) => String(booking.Status || '').toUpperCase() === 'CONFIRMED');
  }, [bookings]);

  const arrivalError = arrivalTime.trim() ? '' : t('estimatedArrivalTimeRequired');
  const passportError = (() => {
    if (!passportRef.trim()) return t('idPassportLast4Required');
    if (/\D/.test(passportRef)) return t('numbersOnlyAllowed');
    if (!/^\d{4}$/.test(passportRef)) return t('idPassportLast4Exact');
    return '';
  })();
  const isFormValid = !arrivalError && !passportError;

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBooking) {
      setErrorMsg(t('noConfirmedBookingCheckIn'));
      return;
    }
    if (!isFormValid) {
      setErrorMsg(arrivalError || passportError);
      return;
    }
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await bookingService.checkIn(activeBooking.BookingID);
      await loadBookings();
      setCheckedIn(true);
    } catch (error: any) {
      console.error('Check-in failed', error);
      setErrorMsg(error.message || error.error || t('checkInCouldNotSave'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (checkedIn) {
    return (
      <div className="max-w-3xl mx-auto text-center space-y-6 pt-12">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <ClipboardCheck size={40} />
        </div>
        <h2 className="text-4xl font-serif font-bold text-slate-900">{t('onlineCheckIn')}</h2>
        <p className="text-slate-500 text-lg">{t('roomKeyReady')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 max-w-4xl mx-auto pb-12">
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="flex items-center gap-4 text-slate-900 drop-shadow-sm">
          <ClipboardCheck className="w-10 h-10 text-yellow-600" />
          <h2 className="text-4xl font-serif font-bold flex items-baseline gap-3">
            <span>{t('onlineCheckIn')}</span>
          </h2>
        </div>
        <p className="text-slate-500 font-medium text-lg">{t('confirmDetailsArrival')}</p>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-yellow-600 via-yellow-500 to-amber-700"></div>
        
        <form onSubmit={handleCheckIn} className="p-8 sm:p-10 space-y-10">
          
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">{t('reservationName')}</p>
              <p className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <User size={16} className="text-slate-400" />
                {isLoading ? t('loading') : activeBooking?.Guest?.FullName || t('noConfirmedBooking')}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">{t('roomAssignment')}</p>
              <p className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                {activeBooking?.Room?.RoomNumber || 'N/A'} <span className="text-sm font-medium text-slate-500 italic">({activeBooking?.Room?.RoomType?.TypeName || 'Room'})</span>
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">{t('checkInDate')}</p>
              <p className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <CalendarDays size={16} className="text-slate-400" />
                {formatDate(activeBooking?.CheckInDate)}
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">{t('optionalDetails')}</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                 <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                   {t('estimatedArrivalTime')}
                 </label>
                 <div className="relative">
                   <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 pointer-events-none" />
                   <input 
                     type="time" 
                     value={arrivalTime}
                     onChange={(e) => {
                       setArrivalTime(e.target.value);
                       setErrorMsg('');
                     }}
                     aria-invalid={Boolean(arrivalError)}
                     className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308] transition-all"
                   />
                 </div>
                 {arrivalError && (
                   <p className="mt-2 text-xs font-bold text-red-500">{arrivalError}</p>
                 )}
              </div>
              
              <div>
                 <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                   {t('idPassportLast4')}
                 </label>
                 <div className="relative">
                   <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 pointer-events-none" />
                   <input 
                     type="text" 
                     inputMode="numeric"
                     pattern="[0-9]{4}"
                     placeholder="e.g. 8492"
                     value={passportRef}
                     onChange={(e) => {
                       setPassportRef(e.target.value);
                       setErrorMsg('');
                     }}
                     aria-invalid={Boolean(passportError)}
                     className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308] transition-all placeholder:text-slate-400"
                   />
                 </div>
                 {passportError && (
                   <p className="mt-2 text-xs font-bold text-red-500">{passportError}</p>
                 )}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-6 border-t border-slate-100">
             {errorMsg && (
               <p className="mr-auto text-sm font-bold text-red-500">{errorMsg}</p>
             )}
             <button 
                type="submit"
                disabled={isSubmitting || !activeBooking || !isFormValid}
                className="w-full sm:w-auto bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-sm px-10 py-4 rounded-xl shadow-[0_4px_14px_0_rgba(234,179,8,0.39)] hover:shadow-[0_6px_20px_rgba(234,179,8,0.23)] hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:cursor-not-allowed"
             >
               {isSubmitting ? t('confirming') : t('confirmCheckIn')}
             </button>
          </div>
        </form>
      </div>
    </div>
  );
}
