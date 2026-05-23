import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronLeft, ChevronRight, Users, Wifi, Tv, Wind, Wine } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '../../contexts/I18nContext';
import { useSettings } from '../../contexts/SettingsContext';
import { formatCurrency } from '../../utils/currency';
import { Room, RoomStatus } from '../RoomInventory';

interface RoomDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room | null;
  onBookNow: (room: Room) => void;
}

const DEFAULT_ROOM_IMAGE = 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80';

const handleRoomImageError = (event: React.SyntheticEvent<HTMLImageElement>) => {
  const image = event.currentTarget;
  if (image.src !== DEFAULT_ROOM_IMAGE) {
    image.src = DEFAULT_ROOM_IMAGE;
  }
};

export function RoomDetailsModal({ isOpen, onClose, room, onBookNow }: RoomDetailsModalProps) {
  const { t } = useI18n();
  const { baseCurrency } = useSettings();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [localRoom, setLocalRoom] = useState<Room | null>(null);

  useEffect(() => {
    if (room) {
      setLocalRoom({ ...room });
      setCurrentImageIndex(0);
    } else {
      setLocalRoom(null);
    }
  }, [room, isOpen]);

  if (!isOpen || !localRoom) return null;

  const translateStatus = (status: RoomStatus) => {
    const lookup: Record<RoomStatus, string> = {
      Available: t('available'),
      Reserved: t('reserved'),
      Occupied: t('occupied'),
      Cleaning: t('cleaning'),
      Maintenance: t('maintenance'),
    };
    return lookup[status] || status;
  };

  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev === localRoom.gallery.length - 1 ? 0 : prev + 1));
  };

  const prevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev === 0 ? localRoom.gallery.length - 1 : prev - 1));
  };

  const getStatusColor = (status: RoomStatus) => {
    switch (status) {
      case 'Available': return 'bg-emerald-500';
      case 'Reserved': return 'bg-blue-500';
      case 'Occupied': return 'bg-orange-500';
      case 'Cleaning': return 'bg-amber-500';
      case 'Maintenance': return 'bg-red-500';
      default: return 'bg-slate-400';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Close button */}
            <button 
              onClick={onClose} 
              className="absolute top-4 right-4 z-10 p-2 bg-white/50 hover:bg-white/90 backdrop-blur-md rounded-full text-slate-900 transition-colors"
            >
              <X size={20} />
            </button>

            {/* Top: Image Gallery */}
            <div className="relative h-64 sm:h-80 shrink-0 bg-slate-100 group">
              <img 
                src={localRoom.gallery[currentImageIndex]} 
                className="w-full h-full object-cover transition-opacity duration-300" 
                alt={`Room ${localRoom.roomNumber} Gallery`} 
                referrerPolicy="no-referrer"
                onError={handleRoomImageError}
              />
              
              <button 
                onClick={prevImage} 
                className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-white/50 hover:bg-white/90 backdrop-blur-md rounded-full text-slate-900 transition-colors opacity-0 group-hover:opacity-100"
              >
                <ChevronLeft size={24} />
              </button>
              <button 
                onClick={nextImage} 
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white/50 hover:bg-white/90 backdrop-blur-md rounded-full text-slate-900 transition-colors opacity-0 group-hover:opacity-100"
              >
                <ChevronRight size={24} />
              </button>
              
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                {localRoom.gallery.map((_, idx) => (
                  <button 
                    key={idx} 
                    onClick={(e) => { e.stopPropagation(); setCurrentImageIndex(idx); }} 
                    className={cn(
                      "h-2 rounded-full transition-all", 
                      idx === currentImageIndex ? "bg-white w-6" : "bg-white/50 w-2 hover:bg-white/80"
                    )} 
                  />
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Left Side */}
                <div className="md:col-span-2 space-y-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 mb-4">
                      <h3 className="text-3xl font-serif font-bold text-slate-900">{t('room')} {localRoom.roomNumber}</h3>
                      <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-yellow-100 text-yellow-800">
                        {localRoom.type}
                      </span>
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5",
                        localRoom.status === 'Available' ? 'bg-emerald-50 text-emerald-700' : 
                        localRoom.status === 'Reserved' ? 'bg-blue-50 text-blue-700' :
                        localRoom.status === 'Occupied' ? 'bg-orange-100 text-orange-800' : 
                        localRoom.status === 'Cleaning' ? 'bg-amber-50 text-amber-700' : 'bg-red-100 text-red-800'
                      )}>
                        <span className={cn("w-1.5 h-1.5 rounded-full", getStatusColor(localRoom.status))}></span>
                        {translateStatus(localRoom.status)}
                      </span>
                    </div>
                    <p className="text-slate-500 leading-relaxed text-lg">{localRoom.description}</p>
                  </div>
                </div>

                {/* Right Side */}
                <div className="space-y-8 md:border-l md:border-slate-100 md:pl-8">
                  <div>
                    <p className="text-slate-400 text-xs uppercase tracking-widest font-bold mb-1">{t('pricePerNight')}</p>
                    <p className="text-4xl font-serif font-bold text-yellow-600">{formatCurrency(localRoom.pricePerNight, baseCurrency)}</p>
                  </div>
                  
                  <div>
                    <p className="text-slate-400 text-xs uppercase tracking-widest font-bold mb-3">{t('capacity')}</p>
                    <div className="flex items-center gap-3 text-slate-700 font-medium bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <Users size={20} className="text-yellow-600" />
                      <span>{localRoom.capacity}</span>
                    </div>
                  </div>

                  <div>
                    <p className="text-slate-400 text-xs uppercase tracking-widest font-bold mb-3">{t('amenities')}</p>
                    <div className="grid grid-cols-2 gap-4">
                      {localRoom.amenities.map(amenity => (
                        <div key={amenity} className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                          {amenity === 'Wifi' && <Wifi size={18} className="text-yellow-600" />}
                          {amenity === 'TV' && <Tv size={18} className="text-yellow-600" />}
                          {amenity === 'Air Conditioning' && <Wind size={18} className="text-yellow-600" />}
                          {amenity === 'Mini Bar' && <Wine size={18} className="text-yellow-600" />}
                          <span>{amenity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 sm:p-8 border-t border-slate-100 bg-slate-50 shrink-0">
              <button 
                disabled={localRoom.status !== 'Available'}
                onClick={() => {
                  onClose();
                  onBookNow(localRoom);
                }}
                className={cn(
                  "w-full py-4 rounded-xl text-sm font-bold uppercase tracking-widest transition-all transform",
                  localRoom.status === 'Available'
                    ? "bg-yellow-600 text-slate-950 hover:bg-yellow-500 hover:-translate-y-0.5 shadow-lg shadow-yellow-600/20"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                )}
              >
                {localRoom.status === 'Available' ? t('bookNow') : `${t('currently')} ${translateStatus(localRoom.status)}`}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
