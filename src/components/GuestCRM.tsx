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

interface Guest {
  id: string;
  fullName: string;
  identityNumber: string;
  phone: string;
  email: string;
  loyaltyPoints: number;
}

const INITIAL_GUESTS: Guest[] = [
  { id: 'G-1001', fullName: 'Nguyen Van An', identityNumber: '079123456789', phone: '+84 901 234 567', email: 'an.nguyen@example.com', loyaltyPoints: 1250 },
  { id: 'G-1002', fullName: 'Sarah Jenkins', identityNumber: 'P-987654321', phone: '+1 202 555 0123', email: 's.jenkins@example.com', loyaltyPoints: 3400 },
  { id: 'G-1003', fullName: 'Marco Rossi', identityNumber: 'ID-554433221', phone: '+39 02 1234 5678', email: 'm.rossi@example.com', loyaltyPoints: 850 },
  { id: 'G-1004', fullName: 'Li Wei', identityNumber: 'C-112233445', phone: '+86 10 8765 4321', email: 'li.wei@example.com', loyaltyPoints: 5200 },
  { id: 'G-1005', fullName: 'Elena Rodriguez', identityNumber: 'ES-998877665', phone: '+34 91 234 56 78', email: 'e.rodriguez@example.com', loyaltyPoints: 2100 },
  { id: 'G-1006', fullName: 'James Wilson', identityNumber: 'UK-776655443', phone: '+44 20 7946 0000', email: 'j.wilson@example.com', loyaltyPoints: 450 },
  { id: 'G-1007', fullName: 'Yuki Tanaka', identityNumber: 'JP-334455667', phone: '+81 3 1234 5678', email: 'y.tanaka@example.com', loyaltyPoints: 7800 },
];

export function GuestCRM() {
  const [guests, setGuests] = useState<Guest[]>(INITIAL_GUESTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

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

  const handleAddGuest = (newGuestData: NewGuestData) => {
    // Generate a new ID based on the current length + 1001
    const newId = `G-${1000 + guests.length + 1}`;
    
    const newGuest: Guest = {
      id: newId,
      fullName: newGuestData.fullName,
      identityNumber: newGuestData.identityNumber,
      phone: newGuestData.phone,
      email: newGuestData.email || 'N/A',
      loyaltyPoints: 0, // Default loyalty points for new guests
    };

    // Add to the beginning of the list so it appears at the top
    setGuests(prev => [newGuest, ...prev]);
    setIsRegisterModalOpen(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <span className="text-primary text-xs uppercase tracking-widest block mb-2">Guest Relations</span>
          <h2 className="text-4xl font-serif font-bold text-on-surface">Concierge & Guests</h2>
        </div>
        <button 
          onClick={() => setIsRegisterModalOpen(true)}
          className="bg-gold-gradient px-6 py-3 rounded-sm text-on-primary text-xs uppercase tracking-widest font-bold hover:opacity-90 transition-opacity flex items-center gap-2 shadow-md"
        >
          <UserPlus size={16} />
          Register New Guest
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10">
        <div className="relative max-w-2xl">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-outline w-5 h-5" />
          <input
            type="text"
            placeholder="Search guests by Full Name or Phone number..."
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
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">Guest ID</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">Full Name</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">Identity / Passport</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">Contact Info</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">Loyalty Points</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-outline font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {filteredGuests.map((guest) => (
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
                          Edit Guest Details
                        </button>
                        <button className="w-full px-4 py-2 text-xs flex items-center gap-3 hover:bg-surface-container-low text-on-surface transition-colors">
                          <History size={14} className="text-primary" />
                          View Booking History
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredGuests.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-outline font-serif italic">No guests found matching your search.</p>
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
