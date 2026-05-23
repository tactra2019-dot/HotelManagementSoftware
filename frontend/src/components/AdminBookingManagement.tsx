import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  DoorClosed,
  DoorOpen,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '../contexts/I18nContext';
import { useSettings } from '../contexts/SettingsContext';
import { adminBookingService, API_SOCKET_URL } from '../services/api';
import { formatCurrency } from '../utils/currency';
import { io } from 'socket.io-client';

type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'COMPLETED' | 'CANCELLED';
type PaymentStatus = 'PAID' | 'UNPAID';

type AdminBooking = {
  bookingId: number;
  guestId: number;
  guestName: string;
  guestEmail: string;
  roomId: number;
  roomNumber: string;
  roomType: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  totalAmount: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  roomStatus: string;
  createdAt: string;
  guest?: {
    fullName?: string;
    email?: string;
    phoneNumber?: string;
    identityNumber?: string;
    nationality?: string;
    address?: string;
  };
  room?: {
    roomNumber?: string;
    roomType?: string;
    floor?: number;
    status?: string;
    price?: number;
  };
  invoices?: Array<{
    invoiceId: number;
    amount: number;
    status: string;
    paymentMethod?: string;
    description?: string;
    date?: string;
    paidAt?: string;
  }>;
  serviceRequests?: Array<{
    requestId: number;
    type: string;
    message?: string;
    status: string;
    assignedTo?: string;
    amount?: number;
    createdAt?: string;
  }>;
};

const BOOKING_STATUS_OPTIONS: BookingStatus[] = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'COMPLETED', 'CANCELLED'];
const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = ['PAID', 'UNPAID'];

const extractApiData = (payload: any): AdminBooking[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const toDisplayLabel = (value?: string) => {
  const normalized = String(value || '').replace(/_/g, ' ').trim();
  if (!normalized) return 'N/A';
  return normalized.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const formatDate = (value?: string) => {
  const date = new Date(value || '');
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const toInputDate = (value?: string) => {
  const date = new Date(value || '');
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getBookingStatusClasses = (status?: string) => {
  switch (String(status || '').toUpperCase()) {
    case 'PENDING':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'CONFIRMED':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'CHECKED_IN':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'CHECKED_OUT':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'COMPLETED':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'CANCELLED':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-slate-50 text-slate-600 border-slate-200';
  }
};

const getPaymentStatusClasses = (status?: string) => {
  return String(status || '').toUpperCase() === 'PAID'
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : 'bg-red-50 text-red-700 border-red-200';
};

const getActionDisabled = (booking: AdminBooking, status: BookingStatus) => {
  const current = String(booking.bookingStatus || '').toUpperCase();
  if (status === 'CONFIRMED') return current !== 'PENDING';
  if (status === 'CHECKED_IN') return current !== 'CONFIRMED';
  if (status === 'CHECKED_OUT') return current !== 'CHECKED_IN';
  if (status === 'CANCELLED') return ['CANCELLED', 'COMPLETED', 'CHECKED_OUT'].includes(current);
  return false;
};

const StatusBadge = ({
  value,
  variant,
}: {
  value?: string;
  variant: 'booking' | 'payment';
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-widest',
      variant === 'booking' ? getBookingStatusClasses(value) : getPaymentStatusClasses(value)
    )}
  >
    <span className="h-1.5 w-1.5 rounded-full bg-current" />
    {toDisplayLabel(value)}
  </span>
);

export function AdminBookingManagement() {
  const { t } = useI18n();
  const { baseCurrency } = useSettings();
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<AdminBooking | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<BookingStatus | 'ALL'>('ALL');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<PaymentStatus | 'ALL'>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [actionKey, setActionKey] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadBookings = async () => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      const payload = await adminBookingService.getBookings() as any;
      setBookings(extractApiData(payload));
    } catch (error: any) {
      console.error('Could not load admin bookings', error);
      setErrorMsg(error.message || error.error || 'Could not load bookings from the Prisma database.');
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();

    const socket = io(API_SOCKET_URL);
    socket.on('bookingChanged', loadBookings);

    return () => {
      socket.disconnect();
    };
  }, []);

  const filteredBookings = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return bookings.filter((booking) => {
      const matchesSearch = !term || [
        booking.guestName,
        booking.guestEmail,
        booking.roomNumber,
      ].some((value) => String(value || '').toLowerCase().includes(term));
      const matchesBookingStatus = bookingStatusFilter === 'ALL' || booking.bookingStatus === bookingStatusFilter;
      const matchesPaymentStatus = paymentStatusFilter === 'ALL' || booking.paymentStatus === paymentStatusFilter;
      const checkInDate = toInputDate(booking.checkInDate);
      const matchesStartDate = !startDate || checkInDate >= startDate;
      const matchesEndDate = !endDate || checkInDate <= endDate;

      return matchesSearch && matchesBookingStatus && matchesPaymentStatus && matchesStartDate && matchesEndDate;
    });
  }, [bookings, bookingStatusFilter, endDate, paymentStatusFilter, searchTerm, startDate]);

  const loadBookingDetails = async (bookingId: number) => {
    try {
      setIsDetailsLoading(true);
      setErrorMsg('');
      const payload = await adminBookingService.getBookingById(bookingId) as any;
      setSelectedBooking(payload?.data || payload);
    } catch (error: any) {
      console.error('Could not load booking details', error);
      setErrorMsg(error.message || error.error || 'Could not load booking details.');
    } finally {
      setIsDetailsLoading(false);
    }
  };

  const updateStatus = async (booking: AdminBooking, status: BookingStatus) => {
    const key = `${booking.bookingId}-${status}`;
    try {
      setActionKey(key);
      setErrorMsg('');
      await adminBookingService.updateStatus(booking.bookingId, status);
      await loadBookings();
      if (selectedBooking?.bookingId === booking.bookingId) {
        await loadBookingDetails(booking.bookingId);
      }
    } catch (error: any) {
      console.error('Could not update booking status', error);
      setErrorMsg(error.message || error.error || 'Could not update booking status.');
    } finally {
      setActionKey('');
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setBookingStatusFilter('ALL');
    setPaymentStatusFilter('ALL');
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="min-w-0 space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="mb-2 block text-xs font-bold uppercase tracking-widest text-primary">{t('management')}</span>
          <h2 className="text-4xl font-serif font-bold text-on-surface">{t('bookingManagement')}</h2>
          <p className="mt-2 max-w-3xl text-sm font-medium text-outline">
            {t('managementSubtitleBookings')}
          </p>
        </div>

        <button
          type="button"
          onClick={loadBookings}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-outline-variant bg-white px-5 py-3 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-60"
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {t('refresh')}
        </button>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="relative xl:col-span-4">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-yellow-600" />
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={t('searchGuestRoom')}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-3 pl-12 pr-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
            />
          </div>

          <select
            value={bookingStatusFilter}
            onChange={(event) => setBookingStatusFilter(event.target.value as BookingStatus | 'ALL')}
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 xl:col-span-2"
          >
            <option value="ALL">{t('allBookingStatuses')}</option>
            {BOOKING_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>{toDisplayLabel(status)}</option>
            ))}
          </select>

          <select
            value={paymentStatusFilter}
            onChange={(event) => setPaymentStatusFilter(event.target.value as PaymentStatus | 'ALL')}
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 xl:col-span-2"
          >
            <option value="ALL">{t('allPaymentStatuses')}</option>
            {PAYMENT_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>{toDisplayLabel(status)}</option>
            ))}
          </select>

          <div className="relative xl:col-span-1">
            <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm font-medium text-slate-700 outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
            />
          </div>

          <div className="relative xl:col-span-1">
            <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm font-medium text-slate-700 outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
            />
          </div>

          <button
            type="button"
            onClick={clearFilters}
            className="rounded-lg border border-slate-200 px-4 py-3 text-xs font-bold uppercase tracking-widest text-slate-600 transition-colors hover:bg-slate-50 xl:col-span-2"
          >
            {t('clearFilters')}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-bold text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="min-w-0 overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-outline">{t('liveReservations')}</p>
            <h3 className="text-xl font-serif font-bold text-on-surface">{filteredBookings.length} {t('bookings')}</h3>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[1500px] border-collapse text-left">
            <thead>
              <tr className="bg-surface-container-low/30">
                {[
                  t('bookingId'),
                  t('guestName'),
                  t('guestEmail'),
                  t('roomNumber'),
                  t('roomType'),
                  t('checkInLower'),
                  t('checkOutLower'),
                  t('nights'),
                  t('total'),
                  t('bookingStatus'),
                  t('paymentStatus'),
                  t('actions'),
                ].map((header) => (
                  <th key={header} className="px-5 py-4 text-[10px] font-bold uppercase tracking-widest text-outline">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={12} className="px-5 py-14 text-center text-slate-500">
                    <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-yellow-600" />
                    {t('loadingBookings')}
                  </td>
                </tr>
              ) : filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-5 py-14 text-center text-slate-500">
                    {t('noBookingsMatch')}
                  </td>
                </tr>
              ) : filteredBookings.map((booking) => (
                <tr key={booking.bookingId} className="transition-colors hover:bg-surface-container-low/30">
                  <td className="px-5 py-5 font-mono text-xs font-bold text-slate-600">#{booking.bookingId}</td>
                  <td className="px-5 py-5 font-semibold text-on-surface">{booking.guestName}</td>
                  <td className="px-5 py-5 text-slate-500">{booking.guestEmail || 'N/A'}</td>
                  <td className="px-5 py-5 font-semibold text-slate-700">{t('room')} {booking.roomNumber}</td>
                  <td className="px-5 py-5 text-slate-500">{toDisplayLabel(booking.roomType)}</td>
                  <td className="px-5 py-5 text-slate-500">{formatDate(booking.checkInDate)}</td>
                  <td className="px-5 py-5 text-slate-500">{formatDate(booking.checkOutDate)}</td>
                  <td className="px-5 py-5 text-slate-700">{booking.nights}</td>
                  <td className="px-5 py-5 font-bold text-slate-900">{formatCurrency(booking.totalAmount, baseCurrency)}</td>
                  <td className="px-5 py-5"><StatusBadge value={booking.bookingStatus} variant="booking" /></td>
                  <td className="px-5 py-5"><StatusBadge value={booking.paymentStatus} variant="payment" /></td>
                  <td className="px-5 py-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => loadBookingDetails(booking.bookingId)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-600 transition-colors hover:bg-slate-50"
                      >
                        <Eye size={14} />
                        {t('viewDetails')}
                      </button>

                      {[
                        { status: 'CONFIRMED' as BookingStatus, label: t('confirm'), icon: Check },
                        { status: 'CHECKED_IN' as BookingStatus, label: t('checkInLower'), icon: DoorClosed },
                        { status: 'CHECKED_OUT' as BookingStatus, label: t('checkOutLower'), icon: DoorOpen },
                        { status: 'CANCELLED' as BookingStatus, label: t('cancel'), icon: XCircle },
                      ].map((action) => {
                        const Icon = action.icon;
                        const key = `${booking.bookingId}-${action.status}`;
                        const disabled = getActionDisabled(booking, action.status) || Boolean(actionKey);

                        return (
                          <button
                            key={action.status}
                            type="button"
                            onClick={() => updateStatus(booking, action.status)}
                            disabled={disabled}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-widest transition-all',
                              action.status === 'CANCELLED'
                                ? 'border border-red-200 text-red-600 hover:bg-red-50'
                                : 'border border-yellow-200 text-yellow-700 hover:bg-yellow-50',
                              disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent'
                            )}
                          >
                            {actionKey === key ? <Loader2 size={14} className="animate-spin" /> : <Icon size={14} />}
                            {action.label}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedBooking && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" onClick={() => setSelectedBooking(null)}>
          <div
            className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-6 py-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-yellow-600">Booking #{selectedBooking.bookingId}</p>
                <h3 className="mt-1 text-2xl font-serif font-bold text-slate-950">{t('reservationDetails')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-700"
                aria-label={t('close')}
              >
                <X size={20} />
              </button>
            </div>

            {isDetailsLoading ? (
              <div className="flex min-h-80 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-yellow-600" />
              </div>
            ) : (
              <div className="space-y-8 p-6">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                  <section className="rounded-xl border border-slate-100 bg-slate-50 p-5">
                    <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">{t('guestInfo')}</p>
                    <div className="space-y-3 text-sm">
                      <p><span className="font-bold text-slate-900">{t('name')}:</span> {selectedBooking.guest?.fullName || selectedBooking.guestName}</p>
                      <p><span className="font-bold text-slate-900">{t('email')}:</span> {selectedBooking.guest?.email || selectedBooking.guestEmail || 'N/A'}</p>
                      <p><span className="font-bold text-slate-900">{t('phone')}:</span> {selectedBooking.guest?.phoneNumber || 'N/A'}</p>
                      <p><span className="font-bold text-slate-900">{t('identity')}:</span> {selectedBooking.guest?.identityNumber || 'N/A'}</p>
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-100 bg-slate-50 p-5">
                    <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">{t('roomInfo')}</p>
                    <div className="space-y-3 text-sm">
                      <p><span className="font-bold text-slate-900">{t('room')}:</span> {selectedBooking.room?.roomNumber || selectedBooking.roomNumber}</p>
                      <p><span className="font-bold text-slate-900">{t('type')}:</span> {toDisplayLabel(selectedBooking.room?.roomType || selectedBooking.roomType)}</p>
                      <p><span className="font-bold text-slate-900">{t('floorLabel')}:</span> {selectedBooking.room?.floor || 'N/A'}</p>
                      <p><span className="font-bold text-slate-900">{t('roomStatus')}:</span> {toDisplayLabel(selectedBooking.room?.status || selectedBooking.roomStatus)}</p>
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-100 bg-slate-50 p-5">
                    <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">{t('bookingDates')}</p>
                    <div className="space-y-3 text-sm">
                      <p><span className="font-bold text-slate-900">{t('checkInLower')}:</span> {formatDate(selectedBooking.checkInDate)}</p>
                      <p><span className="font-bold text-slate-900">{t('checkOutLower')}:</span> {formatDate(selectedBooking.checkOutDate)}</p>
                      <p><span className="font-bold text-slate-900">{t('nights')}:</span> {selectedBooking.nights}</p>
                      <p><span className="font-bold text-slate-900">{t('total')}:</span> {formatCurrency(selectedBooking.totalAmount, baseCurrency)}</p>
                    </div>
                  </section>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <section className="rounded-xl border border-slate-100 bg-white p-5">
                    <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">{t('status')}</p>
                    <div className="flex flex-wrap gap-3">
                      <StatusBadge value={selectedBooking.bookingStatus} variant="booking" />
                      <StatusBadge value={selectedBooking.paymentStatus} variant="payment" />
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-100 bg-white p-5">
                    <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">{t('paymentInvoiceStatus')}</p>
                    {selectedBooking.invoices?.length ? (
                      <div className="space-y-3">
                        {selectedBooking.invoices.map((invoice) => (
                          <div key={invoice.invoiceId} className="flex items-center justify-between gap-4 rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 text-sm">
                            <div>
                              <p className="font-bold text-slate-900">INV-{invoice.invoiceId}</p>
                              <p className="text-xs text-slate-500">{invoice.paymentMethod || t('noPaymentMethod')}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-slate-900">{formatCurrency(invoice.amount, baseCurrency)}</p>
                              <StatusBadge value={invoice.status} variant="payment" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm font-medium text-slate-500">{t('noInvoiceRecords')}</p>
                    )}
                  </section>
                </div>

                <section className="rounded-xl border border-slate-100 bg-white p-5">
                  <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">{t('relatedServiceRequests')}</p>
                  {selectedBooking.serviceRequests?.length ? (
                    <div className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                      {selectedBooking.serviceRequests.map((request) => (
                        <div key={request.requestId} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-bold text-slate-900">{toDisplayLabel(request.type)}</p>
                            <p className="text-sm text-slate-500">{request.message || t('noAdditionalDetails')}</p>
                          </div>
                          <div className="text-left sm:text-right">
                            <p className="text-xs font-medium text-slate-400">{formatDate(request.createdAt)}</p>
                            <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-600">
                              {toDisplayLabel(request.status)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm font-medium text-slate-500">{t('noRelatedServiceRequests')}</p>
                  )}
                </section>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
