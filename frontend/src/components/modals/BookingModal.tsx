import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';
import { useSettings } from '../../contexts/SettingsContext';
import { bookingService } from '../../services/api';
import { formatCurrency } from '../../utils/currency';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  roomNumber: string;
  pricePerNight: number;
  capacity: string;
  onSuccess?: () => void;
}

// Utility to extract max guests from capacity string
const extractMaxGuests = (capacityStr: string): number => {
  const match = capacityStr.match(/\d+/);
  if (match) {
    return parseInt(match[0], 10);
  }
  return 2; // Default fallback
};

const getNightCount = (arrivalDate: string, departureDate: string) => {
  const [arrivalYear, arrivalMonth, arrivalDay] = arrivalDate.split('-').map(Number);
  const [departureYear, departureMonth, departureDay] = departureDate.split('-').map(Number);
  const arrival = Date.UTC(arrivalYear, arrivalMonth - 1, arrivalDay);
  const departure = Date.UTC(departureYear, departureMonth - 1, departureDay);
  return Math.ceil((departure - arrival) / (1000 * 60 * 60 * 24));
};

const getApiErrorMessage = (error: unknown) => {
  if (error && typeof error === 'object') {
    const apiError = error as { error?: string; message?: string };
    return apiError.error || apiError.message;
  }
  return undefined;
};

export function BookingModal({ isOpen, onClose, roomId, roomNumber, pricePerNight, capacity, onSuccess }: BookingModalProps) {
  const { t } = useI18n();
  const { baseCurrency } = useSettings();
  const [arrivalDate, setArrivalDate] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [guestCount, setGuestCount] = useState<number | ''>('');
  const [guestName, setGuestName] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const maxGuests = extractMaxGuests(capacity);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setArrivalDate('');
      setDepartureDate('');
      setGuestCount('');
      setGuestName('');
      setFormError('');
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const getTodayString = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const getMinDepartureDate = () => {
    if (!arrivalDate) return getTodayString();
    const arrival = new Date(arrivalDate);
    arrival.setDate(arrival.getDate() + 1);
    const yyyy = arrival.getFullYear();
    const mm = String(arrival.getMonth() + 1).padStart(2, '0');
    const dd = String(arrival.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const handleArrivalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newArrival = e.target.value;
    setArrivalDate(newArrival);
    setFormError('');
    
    if (departureDate && newArrival >= departureDate) {
      setDepartureDate('');
    }
  };

  const handleGuestCountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    setFormError('');

    if (isNaN(val)) {
      setGuestCount('');
    } else if (val > maxGuests) {
      setGuestCount(maxGuests);
    } else if (val < 1) {
      setGuestCount(1);
    } else {
      setGuestCount(val);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!roomId) {
      setFormError('Room details are missing. Please reopen the booking modal.');
      return;
    }

    if (!guestName.trim() || !arrivalDate || !departureDate || !guestCount) {
      setFormError('Please fill in all fields.');
      return;
    }

    if (arrivalDate >= departureDate) {
      setFormError('Departure date must be after arrival date.');
      return;
    }

    if (guestCount > maxGuests || guestCount < 1) {
      setFormError(`Guest count must be between 1 and ${maxGuests}.`);
      return;
    }

    const nights = getNightCount(arrivalDate, departureDate);
    if (nights <= 0) {
      setFormError('Please choose a valid stay length.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      await bookingService.createBooking({
        RoomID: roomId,
        RoomNumber: roomNumber,
        CheckInDate: arrivalDate,
        CheckOutDate: departureDate,
        TotalAmount: nights * pricePerNight,
        GuestName: guestName.trim(),
        GuestCount: guestCount,
      });
      await onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Could not create booking', error);
      setFormError(getApiErrorMessage(error) || 'Could not create booking. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
      <div className="animate-in fade-in rounded-xl bg-white p-6 shadow-2xl duration-200 w-full max-w-md">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-serif font-bold text-xl text-slate-900">{t('bookRoom')} {roomNumber}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{t('guestName')}</label>
            <input 
              type="text" 
              required 
              value={guestName}
              onChange={(e) => {
                setGuestName(e.target.value);
                setFormError('');
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" 
              placeholder="John Doe" 
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{t('arrivalDate')}</label>
              <input 
                type="date" 
                required 
                min={getTodayString()}
                value={arrivalDate}
                onChange={handleArrivalChange}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" 
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{t('departureDate')}</label>
              <input 
                type="date" 
                required 
                min={getMinDepartureDate()}
                value={departureDate}
                onChange={(e) => {
                  setDepartureDate(e.target.value);
                  setFormError('');
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" 
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{t('guestCountMax')} {maxGuests})</label>
            <input 
              type="number" 
              min="1" 
              max={maxGuests}
              required 
              value={guestCount}
              onChange={handleGuestCountChange}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" 
              placeholder={`1 - ${maxGuests}`} 
            />
          </div>

          {formError && (
            <p className="text-sm font-medium text-red-600">{formError}</p>
          )}

          <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-wider">{t('pricePerNight')}</p>
              <p className="text-lg font-bold text-primary">{formatCurrency(pricePerNight, baseCurrency)}</p>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-primary text-on-primary font-bold rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? t('booking') : t('confirmBooking')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
