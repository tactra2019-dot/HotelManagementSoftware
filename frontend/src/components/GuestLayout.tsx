import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BedDouble } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { GuestSidebar, GuestPage } from './GuestSidebar';
import { TopBar } from './TopBar';
import { Footer } from './Footer';
import { SupportModal } from './modals/SupportModal';
import { useI18n } from '../contexts/I18nContext';
import { useSettings } from '../contexts/SettingsContext';
import { API_SOCKET_URL, guestPortalService } from '../services/api';
import { formatCurrency } from '../utils/currency';
import { io } from 'socket.io-client';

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

const getNightCount = (checkIn?: string, checkOut?: string) => {
  const start = new Date(checkIn || '');
  const end = new Date(checkOut || '');
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
};

const ACTIVE_STAY_STATUSES = ['PENDING', 'CONFIRMED', 'CHECKED_IN'];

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

      <main className="ml-64 flex min-h-screen min-w-0 flex-1 flex-col">
        <TopBar />
        <div className="min-w-0 flex-1 space-y-12 p-12">
          <Outlet />
        </div>
        <Footer />
      </main>

      <SupportModal isOpen={isSupportOpen} onClose={() => setIsSupportOpen(false)} />
    </div>
  );
}

export function GuestPortal() {
  const { t } = useI18n();
  const { baseCurrency } = useSettings();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadBookings = async () => {
      try {
        setIsLoading(true);
        setErrorMsg('');
        const payload = await guestPortalService.getMyStay() as any;
        if (isMounted) {
          setBookings(extractApiData(payload));
        }
      } catch (error: any) {
        console.error('Could not load guest bookings', error);
        if (isMounted) {
          setErrorMsg(error.message || error.error || 'Could not load your stay from the database.');
          setBookings([]);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadBookings();

    const socket = io(API_SOCKET_URL);
    socket.on('bookingChanged', loadBookings);

    return () => {
      isMounted = false;
      socket.disconnect();
    };
  }, []);

  const activeBookings = useMemo(() => {
    return bookings.filter((booking) => ACTIVE_STAY_STATUSES.includes(String(booking.Status || '').toUpperCase()));
  }, [bookings]);

  const confirmedBooking = activeBookings.find((booking) => String(booking.Status || '').toUpperCase() === 'CONFIRMED');
  const checkedInBooking = activeBookings.find((booking) => String(booking.Status || '').toUpperCase() === 'CHECKED_IN');

  const getStayStatus = (booking: any) => {
    const status = String(booking?.Status || '').toUpperCase();
    if (status === 'CHECKED_IN') return t('checkedInStatus');
    if (status === 'CONFIRMED') return t('confirmed');
    return t('pendingStatus');
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-12">
      <h2 className="text-4xl font-serif font-bold text-slate-900 drop-shadow-sm mb-2">{t('welcomeToYourStay')}</h2>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden relative group">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-yellow-600 via-yellow-500 to-amber-700"></div>

        <div className="p-8 sm:p-10">
          <div className="flex justify-between items-start mb-8">
            <h3 className="text-2xl font-serif font-bold text-slate-900 flex items-center gap-3">
              {t('yourStayOverview')}
            </h3>
            {confirmedBooking && !checkedInBooking && (
              <button onClick={() => navigate('/guest/check-in')} className="rounded-lg bg-[#EAB308] px-6 py-3 text-[15px] font-bold uppercase tracking-widest text-slate-950 shadow-sm transition-all hover:bg-[#CA8A04]">
                {t('checkInNow')}
              </button>
            )}
            {checkedInBooking && (
              <button onClick={() => navigate('/guest/check-out')} className="rounded-lg bg-[#EAB308] px-6 py-3 text-[15px] font-bold uppercase tracking-widest text-slate-950 shadow-sm transition-all hover:bg-[#CA8A04]">
                {t('checkOutNow')}
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="text-slate-500 font-medium">{t('loadingStay')}</div>
          ) : activeBookings.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-14 text-center sm:py-16">
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-yellow-200 bg-yellow-50 text-yellow-700 shadow-inner">
                <BedDouble className="h-10 w-10" strokeWidth={1.8} />
              </div>
              <h4 className="text-3xl font-serif font-bold text-slate-900">{t('noActiveStay')}</h4>
              <p className="mt-3 max-w-xl text-base font-medium leading-7 text-slate-500">
                {t('bookRoomStartStay')}
              </p>
              <button
                type="button"
                onClick={() => navigate('/guest/book')}
                className="mt-8 inline-flex w-full items-center justify-center gap-3 rounded-xl bg-[#EAB308] px-8 py-4 text-sm font-bold uppercase tracking-widest text-slate-950 shadow-[0_4px_14px_0_rgba(234,179,8,0.39)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#CA8A04] hover:shadow-[0_8px_24px_rgba(234,179,8,0.28)] focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 sm:w-auto"
              >
                {t('bookARoom')}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {activeBookings.map((booking) => (
                <div key={booking.BookingID} className="rounded-xl border border-slate-100 bg-slate-50/60 p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-8">
                    <div>
                      <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">{t('roomNumber')}</p>
                      <p className="text-xl font-semibold text-slate-800">{booking.Room?.RoomNumber || 'No booking'}</p>
                    </div>

                    <div>
                      <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">{t('roomType')}</p>
                      <p className="text-xl font-semibold text-slate-800">{booking.Room?.RoomType?.TypeName || 'N/A'}</p>
                    </div>

                    <div>
                      <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">{t('stayStatus')}</p>
                      <p className="text-xl font-semibold text-emerald-600 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        {getStayStatus(booking)}
                      </p>
                    </div>

                    <div>
                      <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">{t('checkInDate')}</p>
                      <p className="text-lg font-medium text-slate-700">{formatDate(booking.CheckInDate)}</p>
                    </div>

                    <div>
                      <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">{t('checkOutDate')}</p>
                      <p className="text-lg font-medium text-slate-700">{formatDate(booking.CheckOutDate)}</p>
                    </div>

                    <div>
                      <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">{t('durationCost')}</p>
                      <p className="text-lg font-medium text-slate-700">
                        {getNightCount(booking.CheckInDate, booking.CheckOutDate)} {t('nights')} - {formatCurrency(Number(booking.TotalAmount || 0), baseCurrency)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-[15px] font-bold text-red-700">
          {errorMsg}
        </div>
      )}

      <p className="py-2 text-[15px] italic text-slate-500">
        {t('useSidebarGuest')}
      </p>
    </div>
  );
}

export function GuestInvoices() {
  const { t } = useI18n();
  const { baseCurrency } = useSettings();
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadInvoices = async () => {
      try {
        setIsLoading(true);
        setErrorMsg('');
        const payload = await guestPortalService.getInvoices() as any;
        if (isMounted) {
          setInvoices(extractApiData(payload));
        }
      } catch (error: any) {
        console.error('Could not load guest invoices', error);
        if (isMounted) {
          setErrorMsg(error.message || error.error || 'Could not load invoices from the database.');
          setInvoices([]);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadInvoices();

    const socket = io(API_SOCKET_URL);
    socket.on('bookingChanged', loadInvoices);

    return () => {
      isMounted = false;
      socket.disconnect();
    };
  }, []);

  const latestInvoice = invoices[0];
  const payableInvoices = invoices.filter((invoice) =>
    String(invoice.Status || '').toUpperCase() !== 'PAID' &&
    String(invoice.Booking?.Status || '').toUpperCase() === 'CHECKED_OUT'
  );
  const totalDue = invoices
    .filter((invoice) => String(invoice.Status || '').toUpperCase() !== 'PAID')
    .reduce((total, invoice) => total + Number(invoice.Amount || 0), 0);
  const payableDue = payableInvoices.reduce((total, invoice) => total + Number(invoice.Amount || 0), 0);
  const latestStatus = String(latestInvoice?.Status || 'UNPAID').toUpperCase();

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      <div className="mb-4">
        <h2 className="text-4xl font-serif font-bold text-slate-900 drop-shadow-sm mb-2">{t('myInvoices')}</h2>
        <p className="text-slate-500 font-medium">{t('reviewBilling')}</p>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-[15px] font-bold text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-8 sm:p-10">
          <div className="flex justify-between items-center mb-8 border-b border-slate-100 pb-6">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">{t('invoiceId')}</p>
              <h3 className="text-xl font-serif font-bold text-slate-900">{isLoading ? t('loading') : latestInvoice ? `#INV-${latestInvoice.LogID}` : t('noInvoices')}</h3>
            </div>
            <div className="text-right">
              <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">{t('status')}</p>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${latestStatus === 'PAID' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${latestStatus === 'PAID' ? 'bg-emerald-600' : 'bg-red-600'}`}></span>
                {latestInvoice ? latestStatus : 'N/A'}
              </span>
            </div>
          </div>

          <div className="space-y-4 mb-8">
            {isLoading ? (
              <div className="text-slate-500 font-medium">{t('loadingInvoices')}</div>
            ) : invoices.length === 0 ? (
              <div className="text-slate-500 font-medium">{t('noInvoicesFound')}</div>
            ) : invoices.map((invoice) => (
              <div key={invoice.LogID} className="flex justify-between items-center text-slate-700 pb-2 border-b border-slate-100 border-dashed">
                <span className="font-medium">
                  Invoice #{invoice.LogID} - Room {invoice.Booking?.Room?.RoomNumber || 'N/A'} ({getNightCount(invoice.Booking?.CheckInDate, invoice.Booking?.CheckOutDate)} nights)
                </span>
                <span className="font-medium">{formatCurrency(Number(invoice.Amount || 0), baseCurrency)}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">{t('totalDue')}</p>
              <p className="text-3xl font-bold text-yellow-600">{formatCurrency(totalDue, baseCurrency)}</p>
            </div>
            <button
              onClick={() => navigate('/guest/payments')}
              disabled={payableDue <= 0}
              className="mt-4 rounded-xl bg-[#EAB308] px-8 py-3.5 text-[15px] font-bold uppercase tracking-widest text-slate-950 shadow-[0_4px_14px_0_rgba(234,179,8,0.39)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#CA8A04] hover:shadow-[0_6px_20px_rgba(234,179,8,0.23)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:mt-0"
            >
              {t('payNow')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
