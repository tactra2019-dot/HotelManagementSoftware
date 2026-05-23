import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';

export interface Booking {
  name: string;
  room: string;
  type: string;
  checkIn: string;
  checkOut: string;
  status: string;
}

interface BookingsTableProps {
  bookings: Booking[];
}

export function BookingsTable({ bookings }: BookingsTableProps) {
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <div className="bg-surface-container-lowest p-8 shadow-sm flex flex-col h-full">
      <div className="flex justify-between items-center mb-8">
        <div>
          <span className="text-primary text-[10px] uppercase tracking-widest block mb-1">{t('liveFeed')}</span>
          <h3 className="text-2xl font-serif font-semibold">{t('recentRoomBookings')}</h3>
        </div>
        <button 
          onClick={() => navigate('/booking-management')}
          className="text-primary text-xs uppercase tracking-widest hover:underline decoration-2 underline-offset-4 transition-all"
        >
          {t('viewAllBookings')}
        </button>
      </div>

      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant/30">
              <th className="py-4 text-[10px] uppercase tracking-widest text-outline">{t('guestName')}</th>
              <th className="py-4 text-[10px] uppercase tracking-widest text-outline">{t('room')}</th>
              <th className="py-4 text-[10px] uppercase tracking-widest text-outline">{t('type')}</th>
              <th className="py-4 text-[10px] uppercase tracking-widest text-outline">{t('checkIn')}</th>
              <th className="py-4 text-[10px] uppercase tracking-widest text-outline">{t('checkOut')}</th>
              <th className="py-4 text-[10px] uppercase tracking-widest text-outline text-right">{t('status')}</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {bookings.map((booking, i) => (
              <tr key={i} className="hover:bg-surface-container-low transition-colors group">
                <td className="py-5 font-medium text-on-surface">{booking.name}</td>
                <td className="py-5 text-outline">{booking.room}</td>
                <td className="py-5 text-outline">{booking.type}</td>
                <td className="py-5 text-outline">{booking.checkIn}</td>
                <td className="py-5 text-outline">{booking.checkOut}</td>
                <td className="py-5 text-right">
                  <span className="inline-flex items-center space-x-1">
                    <span className={`w-2 h-2 rounded-full ${booking.status === 'Confirmed' ? 'bg-emerald-500' : 'bg-blue-500'}`}></span>
                    <span className={`text-[10px] font-bold uppercase tracking-tighter ${booking.status === 'Confirmed' ? 'text-emerald-600' : 'text-blue-600'}`}>
                      {booking.status}
                    </span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
