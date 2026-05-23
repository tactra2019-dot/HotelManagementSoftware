import React, { useEffect, useMemo, useState } from 'react';
import { DoorOpen, ArrowRight, Receipt } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { useSettings } from '../contexts/SettingsContext';
import { bookingService, guestPortalService } from '../services/api';
import { formatCurrency } from '../utils/currency';

const extractApiData = (payload: any) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const getNightCount = (checkIn?: string, checkOut?: string) => {
  const start = new Date(checkIn || '');
  const end = new Date(checkOut || '');
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
};

export function GuestCheckOut() {
  const { t } = useI18n();
  const { baseCurrency } = useSettings();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkedOut, setCheckedOut] = useState(false);
  const [bookings, setBookings] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadBookings = async () => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      const payload = await guestPortalService.getMyStay() as any;
      setBookings(extractApiData(payload));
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
    if (!checkedOut) return;

    const redirectTimer = window.setTimeout(() => {
      navigate('/guest/invoices');
    }, 1400);

    return () => window.clearTimeout(redirectTimer);
  }, [checkedOut, navigate]);

  const activeBooking = useMemo(() => {
    return bookings.find((booking) => String(booking.Status || '').toUpperCase() === 'CHECKED_IN');
  }, [bookings]);

  const handleCheckOut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBooking) {
      setErrorMsg(t('noActiveBookingCheckOut'));
      return;
    }
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await bookingService.checkout(activeBooking.BookingID);
      setCheckedOut(true);
    } catch (error: any) {
      console.error('Check-out failed', error);
      setErrorMsg(error.message || error.error || t('checkOutCouldNotSave'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (checkedOut) {
    return (
      <div className="max-w-3xl mx-auto text-center space-y-6 pt-12">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <DoorOpen size={40} />
        </div>
        <h2 className="text-4xl font-serif font-bold text-slate-900">{t('checkOut')}</h2>
        <div className="space-y-2">
          <p className="text-lg font-semibold text-emerald-600">{t('checkOutCompletedSuccessfully')}</p>
          <p className="text-slate-500 text-lg">{t('invoiceReadyPayment')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12 max-w-4xl mx-auto pb-12">
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="flex items-center gap-4 text-slate-900 drop-shadow-sm">
          <DoorOpen className="w-10 h-10 text-yellow-600" />
          <h2 className="text-4xl font-serif font-bold flex items-baseline gap-3">
            <span>{t('checkOut')}</span>
          </h2>
        </div>
        <p className="text-slate-500 font-medium text-lg">{t('reviewStayDeparture')}</p>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-yellow-600 via-yellow-500 to-amber-700"></div>
        
        <form onSubmit={handleCheckOut} className="p-8 sm:p-10 space-y-10">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">{t('staySummary')}</h3>
              
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100 border-dashed">
                  <span className="text-slate-500 font-medium">{t('roomNumber')}</span>
                  <span className="text-slate-900 font-bold">{isLoading ? t('loading') : activeBooking?.Room?.RoomNumber || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-slate-100 border-dashed">
                  <span className="text-slate-500 font-medium">{t('duration')}</span>
                  <span className="text-slate-900 font-bold">{getNightCount(activeBooking?.CheckInDate, activeBooking?.CheckOutDate)} {t('nights')}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-slate-100 border-dashed">
                  <span className="text-slate-500 font-medium">{t('totalCharges')}</span>
                  <span className="text-yellow-600 font-bold text-lg">{formatCurrency(Number(activeBooking?.TotalAmount || 0), baseCurrency)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">{t('feedbackOptional')}</h3>
              
              <div>
                 <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                   {t('howWasStay')}
                 </label>
                 <textarea 
                   rows={4}
                   value={feedback}
                   onChange={(e) => setFeedback(e.target.value)}
                   placeholder={t('shareExperience')}
                   className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308] transition-all resize-none placeholder:text-slate-400"
                 ></textarea>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-slate-600">
               <Receipt className="w-5 h-5 text-slate-400" />
               <span className="text-sm font-medium">{t('needFolio')} <a href="/guest/invoices" className="text-blue-500 hover:underline">{t('invoicesTab')}</a>.</span>
            </div>
            
            <button 
               type="submit"
               disabled={isSubmitting || !activeBooking}
               className="w-full sm:w-auto bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-sm px-10 py-4 rounded-xl shadow-[0_4px_14px_0_rgba(234,179,8,0.39)] hover:shadow-[0_6px_20px_rgba(234,179,8,0.23)] hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? t('processing') : t('confirmCheckOut')}
              {!isSubmitting && <ArrowRight size={16} />}
            </button>
          </div>
          {errorMsg && (
            <p className="text-sm font-bold text-red-500">{errorMsg}</p>
          )}
        </form>
      </div>
    </div>
  );
}
