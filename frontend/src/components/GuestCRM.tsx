import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  UserPlus, 
  MoreVertical, 
  Mail, 
  Phone, 
  CreditCard,
  Star,
  History,
  Edit2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { RegisterGuestModal, NewGuestData } from './modals/RegisterGuestModal';
import { useI18n } from '../contexts/I18nContext';
import { guestService } from '../services/api';

interface Guest {
  id: string;
  fullName: string;
  identityNumber: string;
  phone: string;
  email: string;
  loyaltyPoints: number;
}

const extractApiData = (payload: any) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const mapGuest = (guest: any): Guest => ({
  id: `G-${guest.GuestID}`,
  fullName: guest.FullName || 'Guest',
  identityNumber: guest.IdentityNumber || (guest.UserID ? `USER-${guest.UserID}` : `GUEST-${guest.GuestID}`),
  phone: guest.PhoneNumber || 'N/A',
  email: guest.Email || 'N/A',
  loyaltyPoints: Number(guest.LoyaltyPoints || 0),
});

export function GuestCRM() {
  const { t } = useI18n();
  const [guests, setGuests] = useState<Guest[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadGuests = async () => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      const payload = await guestService.getGuests() as any;
      setGuests(extractApiData(payload).map(mapGuest));
    } catch (error: any) {
      console.error('Could not load guests', error);
      setErrorMsg(error.message || error.error || 'Could not load guests from the database.');
      setGuests([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadGuests();
  }, []);

  // Debounce logic
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm]);

  const filteredGuests = useMemo(() => {
    return guests.filter(guest => 
      guest.fullName.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
      guest.phone.includes(debouncedSearchTerm)
    );
  }, [debouncedSearchTerm, guests]);

  const handleAddGuest = async (newGuestData: NewGuestData) => {
    try {
      await guestService.createGuest({
        fullName: newGuestData.fullName,
        phone: newGuestData.phone,
        email: newGuestData.email || undefined,
        identityNumber: newGuestData.identityNumber,
        nationality: newGuestData.nationality,
      });
      await loadGuests();
      setIsRegisterModalOpen(false);
    } catch (error: any) {
      console.error('Could not save guest', error);
      setErrorMsg(error.message || error.error || 'Could not save guest to the database.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <span className="text-primary text-xs uppercase tracking-widest block mb-2">{t('guestRelations')}</span>
          <h2 className="text-4xl font-serif font-bold text-on-surface">{t('concierge')}</h2>
        </div>
        <button 
          onClick={() => setIsRegisterModalOpen(true)}
          className="bg-gold-gradient px-6 py-3 rounded-sm text-on-primary text-xs uppercase tracking-widest font-bold hover:opacity-90 transition-opacity flex items-center gap-2 shadow-md"
        >
          <UserPlus size={16} />
          {t('registerNewGuest')}
        </button>
      </div>

      {/* Search Bar */}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-3 rounded-xl text-sm font-bold">
          {errorMsg}
        </div>
      )}

      <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10">
        <div className="relative max-w-2xl">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-outline w-5 h-5" />
          <input
            type="text"
            placeholder={t('searchGuestsPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-surface-container-low border-none focus:ring-1 focus:ring-primary/20 rounded-sm text-sm font-medium"
          />
        </div>
      </div>

      {/* Guest Table */}
      <div className="bg-surface-container-lowest shadow-sm border border-outline-variant/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low/50 border-b border-outline-variant/30">
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">{t('guestId')}</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">{t('fullName')}</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">{t('identityPassport')}</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">{t('contactInfo')}</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">{t('loyaltyPoints')}</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold text-right">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-outline font-serif italic">{t('loadingGuests')}</td>
                </tr>
              ) : filteredGuests.map((guest) => (
                <tr key={guest.id} className="hover:bg-surface-container-low/30 transition-colors group">
                  <td className="px-6 py-5 text-xs font-mono text-outline">{guest.id}</td>
                  <td className="px-6 py-5">
                    <p className="text-sm font-bold text-on-surface">{guest.fullName}</p>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-2 text-xs text-outline">
                      <CreditCard size={14} />
                      {guest.identityNumber}
                    </div>
                  </td>
                  <td className="px-6 py-5 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                      <Phone size={12} className="text-primary" />
                      {guest.phone}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-outline">
                      <Mail size={12} />
                      {guest.email}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-1.5 text-primary font-bold">
                      <Star size={14} fill="currentColor" />
                      <span className="text-sm">{guest.loyaltyPoints.toLocaleString()}</span>
                    </div>
                  </td>
                  <td className="px-6 py-5 text-right relative">
                    <button 
                      onClick={() => setActiveMenu(activeMenu === guest.id ? null : guest.id)}
                      className="p-2 hover:bg-surface-container-high rounded-full transition-colors text-outline"
                    >
                      <MoreVertical size={18} />
                    </button>

                    {activeMenu === guest.id && (
                      <div className="absolute right-6 top-14 w-48 bg-white shadow-xl border border-outline-variant/20 rounded-sm z-20 py-2 text-left">
                        <button className="w-full px-4 py-2 text-xs flex items-center gap-3 hover:bg-surface-container-low text-on-surface transition-colors">
                          <Edit2 size={14} className="text-primary" />
                          {t('editGuestDetails')}
                        </button>
                        <button className="w-full px-4 py-2 text-xs flex items-center gap-3 hover:bg-surface-container-low text-on-surface transition-colors">
                          <History size={14} className="text-primary" />
                          {t('viewBookingHistory')}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!isLoading && filteredGuests.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-outline font-serif italic">{t('noGuestsSearch')}</p>
          </div>
        )}
      </div>

      <RegisterGuestModal 
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSave={handleAddGuest}
      />
    </div>
  );
}
