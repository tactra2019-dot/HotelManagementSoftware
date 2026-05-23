import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomNumber: string;
  pricePerNight: number;
  capacity: string;
}

// Utility to extract max guests from capacity string
const extractMaxGuests = (capacityStr: string): number => {
  const match = capacityStr.match(/\d+/);
  if (match) {
    return parseInt(match[0], 10);
  }
  return 2; // Default fallback
};

export function BookingModal({ isOpen, onClose, roomNumber, pricePerNight, capacity }: BookingModalProps) {
  const [arrivalDate, setArrivalDate] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [guestCount, setGuestCount] = useState<number | ''>('');
  const [guestName, setGuestName] = useState('');

  const maxGuests = extractMaxGuests(capacity);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setArrivalDate('');
      setDepartureDate('');
      setGuestCount('');
      setGuestName('');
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
    
    if (departureDate && newArrival >= departureDate) {
      setDepartureDate('');
    }
  };

  const handleGuestCountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName || !arrivalDate || !departureDate || !guestCount) {
      alert("Please fill in all fields.");
      return;
    }
    if (arrivalDate >= departureDate) {
      alert("Departure date must be after arrival date.");
      return;
    }
    if (guestCount > maxGuests || guestCount < 1) {
      alert(`Guest count must be between 1 and ${maxGuests}.`);
      return;
    }
    
    alert(`Successfully booked Room ${roomNumber} for ${guestName}!`);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-serif font-bold text-xl text-slate-900">Book Room {roomNumber}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Guest Name</label>
            <input 
              type="text" 
              required 
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" 
              placeholder="John Doe" 
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Arrival Date</label>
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
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Departure Date</label>
              <input 
                type="date" 
                required 
                min={getMinDepartureDate()}
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" 
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Guest Count (Max: {maxGuests})</label>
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

          <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Price per night</p>
              <p className="text-lg font-bold text-primary">${pricePerNight}</p>
            </div>
            <button type="submit" className="px-6 py-2.5 bg-primary text-on-primary font-bold rounded-lg hover:bg-primary/90 transition-colors">
              Confirm Booking
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
