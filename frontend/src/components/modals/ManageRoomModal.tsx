import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Room, RoomStatus } from '../RoomInventory';
import { useI18n } from '../../contexts/I18nContext';
import { useSettings } from '../../contexts/SettingsContext';
import { roomService } from '../../services/api';
import { formatCurrency } from '../../utils/currency';

interface ManageRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room | null;
  onSuccess?: () => void;
}

const DEFAULT_ROOM_IMAGE = 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80';

const handleRoomImageError = (event: React.SyntheticEvent<HTMLImageElement>) => {
  const image = event.currentTarget;
  if (image.src !== DEFAULT_ROOM_IMAGE) {
    image.src = DEFAULT_ROOM_IMAGE;
  }
};

export function ManageRoomModal({ isOpen, onClose, room, onSuccess }: ManageRoomModalProps) {
  const { t } = useI18n();
  const { baseCurrency } = useSettings();
  const [status, setStatus] = useState<RoomStatus>('Available');
  const [price, setPrice] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (room) {
      setStatus(room.status);
      setPrice(room.pricePerNight.toString());
      setErrorMessage('');
      setIsSaving(false);
    }
  }, [room]);

  if (!isOpen || !room) return null;

  const handleSave = async () => {
    const pricePerNight = parseInt(price, 10);

    if (Number.isNaN(pricePerNight) || pricePerNight <= 0) {
      setErrorMessage('Please enter a valid nightly price.');
      return;
    }

    setIsSaving(true);
    setErrorMessage('');

    try {
      await roomService.updateRoom(room.id, { status, pricePerNight });
      await onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Could not update room', error);
      setErrorMessage('Could not save room changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
      <div className="animate-in fade-in rounded-xl bg-white p-6 shadow-2xl duration-200 w-full max-w-md">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-serif font-bold text-xl text-slate-900">{t('manage')} {t('room')} {room.roomNumber}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <div className="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0">
              <img src={room.imageUrl} alt={`Room ${room.roomNumber}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" onError={handleRoomImageError} />
            </div>
            <div>
              <p className="font-bold text-slate-900 text-lg">{room.type}</p>
              <p className="text-sm text-slate-500">{room.capacity}</p>
              <p className="text-primary font-bold mt-1">{formatCurrency(room.pricePerNight, baseCurrency)} / {t('perNight').toLowerCase()}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{t('updateStatus')}</label>
              <select 
                value={status}
                onChange={(e) => setStatus(e.target.value as RoomStatus)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-900"
              >
                <option value="Available">{t('available')}</option>
                <option value="Reserved">{t('reserved')}</option>
                <option value="Occupied">{t('occupied')}</option>
                <option value="Cleaning">{t('cleaning')}</option>
                <option value="Maintenance">{t('maintenance')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{t('updatePriceUsd')}</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-medium">$</span>
                <input 
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full pl-7 pr-14 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-900"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">/ night</span>
              </div>
            </div>
          </div>

          {errorMessage && (
            <p className="text-sm font-medium text-red-600">{errorMessage}</p>
          )}

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-6 py-2.5 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSaving ? t('saving') : t('saveChanges')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
