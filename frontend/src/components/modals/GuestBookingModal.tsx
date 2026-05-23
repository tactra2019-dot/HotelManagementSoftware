import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Loader2,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Users,
  Wifi,
  Tv,
  Wind,
  Wine,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '../../contexts/I18nContext';
import { useSettings } from '../../contexts/SettingsContext';
import { guestPortalService } from '../../services/api';
import { useUser } from '../../contexts/UserContext';
import { formatCurrency } from '../../utils/currency';

export interface GuestBookingRoomData {
  RoomID: number;
  RoomNumber: string;
  Floor?: number | null;
  Status: string;
  Price?: number | null;
  ImageURL?: string | null;
  RoomType?: {
    TypeName?: string | null;
    Price?: number | null;
    MaxPersons?: number | null;
    ImageURL?: string | null;
    Description?: string | null;
    Amenities?: string | null;
  } | null;
}

interface GuestBookingModalProps {
  isOpen: boolean;
  room: GuestBookingRoomData | null;
  onClose: () => void;
  onSuccess?: (booking: any) => void | Promise<void>;
}

const DEFAULT_ROOM_IMAGE = 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80';
const TAX_SERVICE_RATE = 0.12;
const DEFAULT_AMENITIES_BY_TYPE: Record<string, string[]> = {
  PENTHOUSE: ['High-speed WiFi', 'Smart TV', 'Air Conditioning', 'Premium Mini Bar', 'Private Lounge', 'Panoramic View'],
  SUITE: ['High-speed WiFi', 'Smart TV', 'Air Conditioning', 'Mini Bar', 'Lounge Area', 'Executive Desk'],
  DEFAULT: ['High-speed WiFi', 'Smart TV', 'Air Conditioning', 'Mini Bar', 'Rain Shower'],
};

const PAYMENT_OPTIONS = [
  { id: 'CARD', label: 'Card', detail: 'Credit or debit card', icon: CreditCard },
  { id: 'CASH', label: 'Cash', detail: 'Pay at reception', icon: Banknote },
  { id: 'ONLINE_TRANSFER', label: 'Online', detail: 'Bank or wallet transfer', icon: ShieldCheck },
];

const formatDateInput = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getTodayString = () => formatDateInput(new Date());

const getOffsetDateString = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatDateInput(date);
};

const getMinCheckoutDate = (checkInDate: string) => {
  if (!checkInDate) return getOffsetDateString(1);
  const [year, month, day] = checkInDate.split('-').map(Number);
  const value = new Date(year, month - 1, day);
  value.setDate(value.getDate() + 1);
  return formatDateInput(value);
};

const getNightCount = (checkInDate: string, checkOutDate: string) => {
  if (!checkInDate || !checkOutDate) return 0;
  const [inYear, inMonth, inDay] = checkInDate.split('-').map(Number);
  const [outYear, outMonth, outDay] = checkOutDate.split('-').map(Number);
  const checkIn = Date.UTC(inYear, inMonth - 1, inDay);
  const checkOut = Date.UTC(outYear, outMonth - 1, outDay);
  return Math.max(0, Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24)));
};

const roundMoney = (value: number) => Math.round(value * 100) / 100;

const getDefaultAmenities = (typeName?: string | null) => {
  const key = String(typeName || '').toUpperCase();
  return DEFAULT_AMENITIES_BY_TYPE[key] || DEFAULT_AMENITIES_BY_TYPE.DEFAULT;
};

const parseAmenities = (value?: string | null, typeName?: string | null) => {
  if (!value) return getDefaultAmenities(typeName);
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      const amenities = parsed.map((item) => String(item).trim()).filter(Boolean);
      return amenities.length ? amenities : getDefaultAmenities(typeName);
    }
  } catch {
    const amenities = value.split(',').map((item) => item.trim()).filter(Boolean);
    return amenities.length ? amenities : getDefaultAmenities(typeName);
  }
  return getDefaultAmenities(typeName);
};

const getAmenityIcon = (amenity: string) => {
  const value = amenity.toLowerCase();
  if (value.includes('wifi')) return Wifi;
  if (value.includes('tv')) return Tv;
  if (value.includes('air')) return Wind;
  if (value.includes('bar')) return Wine;
  return Sparkles;
};

const getApiErrorMessage = (error: unknown) => {
  if (error && typeof error === 'object') {
    const apiError = error as { error?: string; message?: string };
    return apiError.message || apiError.error;
  }
  return undefined;
};

const toTitleCase = (value?: string | null) => {
  const normalized = String(value || '').replace(/_/g, ' ').trim();
  if (!normalized) return 'Unknown';
  return normalized.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const handleRoomImageError = (event: React.SyntheticEvent<HTMLImageElement>) => {
  const image = event.currentTarget;
  if (image.src !== DEFAULT_ROOM_IMAGE) {
    image.src = DEFAULT_ROOM_IMAGE;
  }
};

export function GuestBookingModal({ isOpen, room, onClose, onSuccess }: GuestBookingModalProps) {
  const { t } = useI18n();
  const { profile } = useUser();
  const { baseCurrency } = useSettings();
  const [checkInDate, setCheckInDate] = useState(getTodayString());
  const [checkOutDate, setCheckOutDate] = useState(getOffsetDateString(1));
  const [guestCount, setGuestCount] = useState(1);
  const [specialRequests, setSpecialRequests] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CARD');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCheckInDate(getTodayString());
      setCheckOutDate(getOffsetDateString(1));
      setGuestCount(1);
      setSpecialRequests('');
      setPaymentMethod('CARD');
      setFormError('');
      setIsSubmitting(false);
    }
  }, [isOpen, room?.RoomID]);

  const nightlyPrice = Number(room?.Price ?? room?.RoomType?.Price ?? 0);
  const maxGuests = Math.max(1, Number(room?.RoomType?.MaxPersons || 2));
  const roomStatus = String(room?.Status || '').toUpperCase();
  const isAvailable = roomStatus === 'AVAILABLE';
  const roomImage = room?.ImageURL || room?.RoomType?.ImageURL || DEFAULT_ROOM_IMAGE;
  const roomType = room?.RoomType?.TypeName || 'Room';
  const amenities = useMemo(() => parseAmenities(room?.RoomType?.Amenities, roomType), [room?.RoomType?.Amenities, roomType]);
  const description = room?.RoomType?.Description ||
    `Room ${room?.RoomNumber || ''} is a ${toTitleCase(roomType)} accommodation on floor ${room?.Floor || 'N/A'} with live availability from the hotel inventory.`;

  const nights = getNightCount(checkInDate, checkOutDate);
  const subtotal = roundMoney(nightlyPrice * nights);
  const taxAndService = roundMoney(subtotal * TAX_SERVICE_RATE);
  const grandTotal = roundMoney(subtotal + taxAndService);

  const handleCheckInChange = (value: string) => {
    setCheckInDate(value);
    setFormError('');
    if (checkOutDate <= value) {
      setCheckOutDate(getMinCheckoutDate(value));
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!room?.RoomID) {
      setFormError('Room details are missing. Please reopen this booking.');
      return;
    }

    if (!isAvailable) {
      setFormError(`Room ${room.RoomNumber} is currently ${toTitleCase(room.Status)} and cannot be booked.`);
      return;
    }

    if (nights <= 0 || checkOutDate <= checkInDate) {
      setFormError('Check-out date must be after check-in date.');
      return;
    }

    if (guestCount < 1 || guestCount > maxGuests) {
      setFormError(`Guest count must be between 1 and ${maxGuests}.`);
      return;
    }

    if (!paymentMethod) {
      setFormError('Please choose a payment method.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      const payload = await guestPortalService.createBooking({
        RoomID: room.RoomID,
        CheckInDate: checkInDate,
        CheckOutDate: checkOutDate,
        GuestCount: guestCount,
        GuestName: profile.name || profile.username,
        PaymentMethod: paymentMethod,
        SpecialRequests: specialRequests.trim() || undefined,
        TotalAmount: grandTotal,
      }) as any;

      await onSuccess?.(payload?.data || payload);
      onClose();
    } catch (error) {
      console.error('Could not create guest booking', error);
      setFormError(getApiErrorMessage(error) || 'Could not complete this booking.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !room) return null;

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-20 rounded-full bg-white/90 p-2 text-slate-700 shadow-sm transition-colors hover:bg-white hover:text-slate-950"
          aria-label={t('closeBooking')}
        >
          <X size={20} />
        </button>

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[0.95fr_1.05fr]">
          <section className="bg-slate-950 text-white">
            <div className="relative h-72 overflow-hidden lg:h-full lg:min-h-[760px]">
              <img
                src={roomImage}
                alt={`Room ${room.RoomNumber}`}
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
                onError={handleRoomImageError}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-slate-950/10" />
              <div className="absolute bottom-0 left-0 right-0 space-y-6 p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn(
                    "inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-widest",
                    isAvailable ? "bg-emerald-400/15 text-emerald-200" : "bg-amber-400/15 text-amber-100"
                  )}>
                    <span className={cn("h-2 w-2 rounded-full", isAvailable ? "bg-emerald-400" : "bg-amber-300")} />
                    {isAvailable ? t('available') : toTitleCase(room.Status)}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-yellow-100">
                    {t('floorLabel')} {room.Floor || 'N/A'}
                  </span>
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-widest text-yellow-300">{t('room')} {room.RoomNumber}</p>
                  <h3 className="text-4xl font-serif font-bold">{toTitleCase(roomType)}</h3>
                </div>

                <p className="max-w-xl text-sm leading-6 text-slate-200">{description}</p>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg border border-white/10 bg-white/10 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{t('nightlyRate')}</p>
                    <p className="mt-1 text-2xl font-bold text-yellow-300">{formatCurrency(nightlyPrice, baseCurrency)}</p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/10 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{t('capacity')}</p>
                    <p className="mt-1 flex items-center gap-2 text-lg font-bold">
                      <Users size={18} className="text-yellow-300" />
                      {maxGuests} {t('guests')}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-slate-300">{t('amenities')}</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {amenities.map((amenity) => {
                      const Icon = getAmenityIcon(amenity);
                      return (
                        <div key={amenity} className="flex items-center gap-2 text-sm text-slate-100">
                          <Icon size={16} className="text-yellow-300" />
                          <span>{amenity}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <form onSubmit={handleSubmit} className="space-y-7 p-6 sm:p-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-yellow-600">{t('secureReservation')}</p>
              <h3 className="mt-2 text-3xl font-serif font-bold text-slate-950">{t('completeYourBooking')}</h3>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-slate-500">{t('checkInDate')}</label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-yellow-600" />
                  <input
                    type="date"
                    required
                    min={getTodayString()}
                    value={checkInDate}
                    onChange={(event) => handleCheckInChange(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white py-3 pl-11 pr-3 text-sm font-semibold text-slate-900 outline-none transition-all focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-slate-500">{t('checkOutDate')}</label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-yellow-600" />
                  <input
                    type="date"
                    required
                    min={getMinCheckoutDate(checkInDate)}
                    value={checkOutDate}
                    onChange={(event) => {
                      setCheckOutDate(event.target.value);
                      setFormError('');
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white py-3 pl-11 pr-3 text-sm font-semibold text-slate-900 outline-none transition-all focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-slate-500">{t('numberOfGuests')}</label>
                <div className="relative">
                  <Users className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-yellow-600" />
                  <input
                    type="number"
                    min={1}
                    max={maxGuests}
                    value={guestCount}
                    onChange={(event) => {
                      setGuestCount(Number(event.target.value));
                      setFormError('');
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white py-3 pl-11 pr-3 text-sm font-semibold text-slate-900 outline-none transition-all focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-slate-500">{t('availabilityStatus')}</label>
                <div className="flex min-h-[46px] items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-800">
                  <CheckCircle2 className={cn("h-5 w-5", isAvailable ? "text-emerald-600" : "text-amber-600")} />
                  {isAvailable ? t('readyToBook') : `${t('currently')} ${toTitleCase(room.Status)}`}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-slate-500">{t('guestSpecialRequests')}</label>
              <textarea
                rows={4}
                value={specialRequests}
                onChange={(event) => setSpecialRequests(event.target.value)}
                placeholder={t('specialRequestsPlaceholder')}
                className="w-full resize-y rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
              />
            </div>

            <div>
              <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-slate-500">{t('paymentMethod')}</label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {PAYMENT_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const selected = paymentMethod === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(option.id);
                        setFormError('');
                      }}
                      className={cn(
                        "flex items-center gap-3 rounded-lg border p-4 text-left transition-all",
                        selected ? "border-yellow-500 bg-yellow-50 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <Icon className={cn("h-5 w-5", selected ? "text-yellow-700" : "text-slate-400")} />
                      <span>
                        <span className="block text-sm font-bold text-slate-900">{option.id === 'CARD' ? t('card') : option.id === 'CASH' ? t('cash') : t('online')}</span>
                        <span className="block text-xs text-slate-500">{option.id === 'CARD' ? t('creditOrDebitCard') : option.id === 'CASH' ? t('payAtReception') : t('bankWalletTransfer')}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
              <div className="mb-4 flex items-center gap-2 text-slate-900">
                <ReceiptText className="h-5 w-5 text-yellow-600" />
                <h4 className="font-serif text-xl font-bold">{t('estimatedTotalPrice')}</h4>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-600">{nights || 0} {t('nights')} x {formatCurrency(nightlyPrice, baseCurrency)}</span>
                  <span className="font-semibold text-slate-900">{formatCurrency(subtotal, baseCurrency)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-600">{t('taxesServiceFee')}</span>
                  <span className="font-semibold text-slate-900">{formatCurrency(taxAndService, baseCurrency)}</span>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-slate-500">{t('grandTotal')}</span>
                  <span className="text-2xl font-bold text-yellow-700">{formatCurrency(grandTotal, baseCurrency)}</span>
                </div>
              </div>
            </div>

            {formError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                {formError}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-bold uppercase tracking-widest text-slate-600 transition-colors hover:bg-slate-50"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !isAvailable}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-yellow-500 px-6 py-3 text-sm font-bold uppercase tracking-widest text-slate-950 shadow-lg shadow-yellow-500/20 transition-all hover:-translate-y-0.5 hover:bg-yellow-400 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <BedDouble className="h-5 w-5" />}
                {t('confirmBooking')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
