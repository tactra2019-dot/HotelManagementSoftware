import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  Eye,
  Loader2,
  ReceiptText,
  Search,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '../contexts/I18nContext';
import { useSettings } from '../contexts/SettingsContext';
import { guestPortalService } from '../services/api';
import { formatCurrency } from '../utils/currency';
import { GuestBookingModal, GuestBookingRoomData } from './modals/GuestBookingModal';

type RoomData = GuestBookingRoomData;

const DEFAULT_ROOM_IMAGE = 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80';
const DEFAULT_AMENITIES_BY_TYPE: Record<string, string[]> = {
  PENTHOUSE: ['High-speed WiFi', 'Smart TV', 'Air Conditioning', 'Premium Mini Bar', 'Private Lounge', 'Panoramic View'],
  SUITE: ['High-speed WiFi', 'Smart TV', 'Air Conditioning', 'Mini Bar', 'Lounge Area', 'Executive Desk'],
  DEFAULT: ['High-speed WiFi', 'Smart TV', 'Air Conditioning', 'Mini Bar', 'Rain Shower'],
};

const extractApiData = (payload: any): RoomData[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const toTitleCase = (value?: string | null) => {
  const normalized = String(value || '').replace(/_/g, ' ').trim();
  if (!normalized) return 'Unknown';
  return normalized.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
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

const getRoomPrice = (room: RoomData) => Number(room.Price ?? room.RoomType?.Price ?? 0);
const getRoomImage = (room: RoomData) => room.ImageURL || room.RoomType?.ImageURL || DEFAULT_ROOM_IMAGE;
const isRoomAvailable = (room: RoomData) => String(room.Status || '').toUpperCase() === 'AVAILABLE';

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

const handleRoomImageError = (event: React.SyntheticEvent<HTMLImageElement>) => {
  const image = event.currentTarget;
  if (image.src !== DEFAULT_ROOM_IMAGE) {
    image.src = DEFAULT_ROOM_IMAGE;
  }
};

const getStatusStyles = (status?: string) => {
  switch (String(status || '').toUpperCase()) {
    case 'AVAILABLE':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'OCCUPIED':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'CLEANING':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'MAINTENANCE':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-slate-50 text-slate-600 border-slate-200';
  }
};

export function GuestBookRoom() {
  const { t } = useI18n();
  const { baseCurrency } = useSettings();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState<RoomData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState<RoomData | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchRooms = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const payload = await guestPortalService.getAvailableRooms() as any;
      setRooms(extractApiData(payload));
    } catch (err: any) {
      console.error('Could not load rooms from database', err);
      setErrorMsg(err.message || err.error || 'Could not load rooms from the database.');
      setRooms([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const filteredRooms = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return rooms;

    return rooms.filter((room) => {
      const values = [
        room.RoomNumber,
        room.Floor,
        room.Status,
        room.RoomType?.TypeName,
        room.RoomType?.MaxPersons,
        getRoomPrice(room),
      ];
      return values.some((value) => String(value || '').toLowerCase().includes(term));
    });
  }, [rooms, searchTerm]);

  const groupedRooms = useMemo(() => {
    return filteredRooms.reduce((acc, room) => {
      const floor = Number(room.Floor) || 1;
      if (!acc[floor]) acc[floor] = [];
      acc[floor].push(room);
      return acc;
    }, {} as Record<number, RoomData[]>);
  }, [filteredRooms]);

  const sortedFloors = Object.keys(groupedRooms).map(Number).sort((a, b) => a - b);
  const availableCount = rooms.filter(isRoomAvailable).length;

  const handleBookingSuccess = async (booking: any) => {
    setConfirmedBooking(booking);
    await fetchRooms();
  };

  if (loading && rooms.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-yellow-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-12">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="mb-2 block text-xs font-bold uppercase tracking-widest text-yellow-600">{t('liveInventory')}</span>
          <h2 className="text-4xl font-serif font-bold text-slate-900">{t('bookARoom')}</h2>
          <p className="mt-2 max-w-2xl text-slate-500 font-medium">
            {t('chooseRoomsSynced')}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{t('availableNow')}</p>
          <p className="mt-1 text-3xl font-serif font-bold text-slate-900">{availableCount}</p>
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-slate-100 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-yellow-600" />
          <input
            type="text"
            placeholder={t('searchRoomPlaceholder')}
            className="w-full rounded-lg border border-slate-200 bg-white py-3.5 pl-12 pr-4 text-slate-800 shadow-sm outline-none transition-all placeholder:text-slate-400 focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <button
          type="button"
          onClick={fetchRooms}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-5 py-3 text-xs font-bold uppercase tracking-widest text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {t('refresh')}
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-5 py-3 text-sm font-bold text-red-700">
          {errorMsg}
        </div>
      )}

      {sortedFloors.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-14 text-center text-slate-500">
          <p className="text-lg font-medium">{t('noRoomsMatch')}</p>
          <p className="mt-1 text-sm">{t('tryDifferentRoomSearch')}</p>
        </div>
      ) : (
        <div className="space-y-12">
          {sortedFloors.map((floor) => (
            <section key={floor} className="space-y-6">
              <h3 className="flex items-center gap-3 border-b border-slate-200 pb-3 text-2xl font-serif text-slate-900">
                <span className="rounded-md bg-slate-100 px-2.5 py-1 font-sans text-xs uppercase tracking-widest text-slate-500 shadow-inner">
                  {t('level')}
                </span>
                {t('floorLabel')} {floor}
              </h3>

              <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
                {groupedRooms[floor].map((room) => {
                  const available = isRoomAvailable(room);
                  const imageUrl = getRoomImage(room);
                  const price = getRoomPrice(room);
                  const amenities = parseAmenities(room.RoomType?.Amenities, room.RoomType?.TypeName);
                  const description = room.RoomType?.Description ||
                    `Room ${room.RoomNumber} on floor ${room.Floor || floor} is managed from live room inventory.`;

                  return (
                    <article
                      key={room.RoomID}
                      className={cn(
                        "overflow-hidden rounded-xl border bg-white shadow-sm transition-all duration-300",
                        available ? "border-slate-100 hover:-translate-y-1 hover:shadow-xl" : "border-slate-200 opacity-85"
                      )}
                    >
                      <div className="relative h-64 overflow-hidden">
                        <img
                          src={imageUrl}
                          alt={`Room ${room.RoomNumber}`}
                          className={cn(
                            "h-full w-full object-cover"
                          )}
                          referrerPolicy="no-referrer"
                          onError={handleRoomImageError}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

                        <div className="absolute left-4 top-4">
                          <span className={cn(
                            "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-widest shadow-sm backdrop-blur-md",
                            getStatusStyles(room.Status)
                          )}>
                            <span className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              available ? "bg-emerald-500" : "bg-current"
                            )} />
                            {available ? t('available') : toTitleCase(room.Status)}
                          </span>
                        </div>

                        <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                          <div>
                            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-yellow-200">{t('room')}</p>
                            <p className="text-4xl font-serif font-bold tracking-wide text-white">{room.RoomNumber}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-3xl font-bold text-white">{formatCurrency(price, baseCurrency)}</p>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-200">{t('perNight')}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-5 p-6">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="mb-1 text-sm font-bold uppercase tracking-widest text-yellow-600">
                              {toTitleCase(room.RoomType?.TypeName || 'Room')}
                            </p>
                            <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                              <Users size={16} className="text-slate-400" />
                              {t('upTo')} {room.RoomType?.MaxPersons || 2} {t('guests')}
                            </div>
                          </div>
                          <div className="rounded-lg bg-slate-50 px-3 py-2 text-right">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{t('floorLabel')}</p>
                            <p className="text-lg font-bold text-slate-900">{room.Floor || floor}</p>
                          </div>
                        </div>

                        <p className="line-clamp-2 min-h-[48px] text-sm leading-6 text-slate-500">{description}</p>

                        <div className="flex flex-wrap gap-2">
                          {amenities.slice(0, 4).map((amenity) => (
                            <span key={amenity} className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-500">
                              {amenity}
                            </span>
                          ))}
                          {amenities.length > 4 && (
                            <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-500">
                              +{amenities.length - 4} {t('more')}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
                          <button
                            type="button"
                            onClick={() => setSelectedRoom(room)}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-xs font-bold uppercase tracking-widest text-slate-600 transition-colors hover:bg-slate-50"
                          >
                            <Eye size={16} />
                            {t('viewDetails')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedRoom(room)}
                            disabled={!available}
                            className={cn(
                              "inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-bold uppercase tracking-widest transition-all",
                              available
                                ? "bg-yellow-500 text-slate-950 shadow-lg shadow-yellow-500/20 hover:-translate-y-0.5 hover:bg-yellow-400"
                                : "cursor-not-allowed bg-slate-100 text-slate-400"
                            )}
                          >
                            {available ? t('bookNow') : t('notAvailable')}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <GuestBookingModal
        isOpen={!!selectedRoom}
        room={selectedRoom}
        onClose={() => setSelectedRoom(null)}
        onSuccess={handleBookingSuccess}
      />

      {confirmedBooking && (
        <div className="fixed inset-0 z-[230] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 size={30} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-yellow-600">{t('bookingConfirmed')}</p>
                  <h3 className="mt-1 text-2xl font-serif font-bold text-slate-950">
                    Room {confirmedBooking?.Room?.RoomNumber || selectedRoom?.RoomNumber || 'N/A'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmedBooking(null)}
                className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-700"
                aria-label={t('closeSuccess')}
              >
                &times;
              </button>
            </div>

            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-sm font-medium text-slate-500">
                  <CalendarDays size={16} />
                  {t('stayDates')}
                </span>
                <span className="text-right text-sm font-bold text-slate-900">
                  {formatDate(confirmedBooking?.CheckInDate)} - {formatDate(confirmedBooking?.CheckOutDate)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-sm font-medium text-slate-500">
                  <ReceiptText size={16} />
                  {t('invoiceAmount')}
                </span>
                <span className="text-lg font-bold text-yellow-700">
                  {formatCurrency(Number(confirmedBooking?.TotalAmount || 0), baseCurrency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-slate-500">{t('duration')}</span>
                <span className="text-sm font-bold text-slate-900">
                  {getNightCount(confirmedBooking?.CheckInDate, confirmedBooking?.CheckOutDate)} night(s)
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  navigate('/guest/invoices');
                }}
                className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-bold uppercase tracking-widest text-slate-600 transition-colors hover:bg-slate-50"
              >
                {t('myInvoices')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  navigate('/guest/portal');
                }}
                className="rounded-lg bg-yellow-500 px-5 py-3 text-sm font-bold uppercase tracking-widest text-slate-950 shadow-lg shadow-yellow-500/20 transition-all hover:-translate-y-0.5 hover:bg-yellow-400"
              >
                {t('myStay')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
