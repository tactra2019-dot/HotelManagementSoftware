import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Image as ImageIcon, CheckCircle, Tag, Activity } from 'lucide-react';
import { Room, RoomStatus } from '../RoomInventory';
import { useI18n } from '../../contexts/I18nContext';
import { roomService } from '../../services/api';

interface EditImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room | null;
  onSave: (roomId: string, updatedFields: Partial<Room>) => void;
}

export function EditImageModal({ isOpen, onClose, room, onSave }: EditImageModalProps) {
  const { t } = useI18n();
  const [price, setPrice] = useState<number | ''>('');
  const [status, setStatus] = useState<RoomStatus>('Available');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successText, setSuccessText] = useState('');
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    if (room && isOpen) {
      setPrice(room.pricePerNight);
      setStatus(room.status);
      setPreviewUrl(room.imageUrl || '');
      setImageFile(null);
      setSuccessText('');
      setErrorText('');
      setIsLoading(false);
    }
  }, [room, isOpen]);

  if (!isOpen || !room) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    if (!price || Number(price) <= 0) return;
    setIsLoading(true);
    setErrorText('');

    try {
      const formData = new FormData();
      formData.append('status', status.toUpperCase()); // DB expects enum uppercase format
      formData.append('price', price.toString());
      if (imageFile) {
        formData.append('image', imageFile);
      }

      let updatedImageUrl = previewUrl;

      const payload = await roomService.updateRoom(room.id, formData) as any;
      if (payload?.success && payload.data?.ImageURL) {
        updatedImageUrl = payload.data.ImageURL;
      }

      let updatedData: Partial<Room> = {
        status,
        pricePerNight: Number(price),
      };

      if (imageFile) {
        updatedData.imageUrl = updatedImageUrl;
      }

      setSuccessText('Changes saved successfully!');
      onSave(room.id, updatedData);
      
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (e) {
      console.error(e);
      setErrorText('Could not save room changes to the database.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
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
            className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h3 className="text-xl font-serif font-bold text-slate-900">
                Edit Room {room.roomNumber}
              </h3>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                disabled={isLoading}
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Status Update */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  <div className="flex items-center gap-1.5"><Activity size={14} /> {t('roomStatus')}</div>
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as RoomStatus)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 rounded-xl text-sm transition-all outline-none"
                >
                  <option value="Available">{t('available')}</option>
                  <option value="Reserved">{t('reserved')}</option>
                  <option value="Occupied">{t('occupied')}</option>
                  <option value="Cleaning">{t('cleaning')}</option>
                  <option value="Maintenance">{t('maintenance')}</option>
                </select>
              </div>

              {/* Price Update */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  <div className="flex items-center gap-1.5"><Tag size={14} /> {t('pricePerNightDollar')}</div>
                </label>
                <input
                  type="number"
                  min="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value ? Number(e.target.value) : '')}
                  placeholder="e.g., 250"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 rounded-xl text-sm transition-all outline-none"
                />
              </div>

              {/* Image Upload */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  <div className="flex items-center gap-1.5"><ImageIcon size={14} /> {t('roomImage')}</div>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-slate-500
                    file:mr-4 file:py-2.5 file:px-4
                    file:rounded-xl file:border-0
                    file:text-sm file:font-semibold
                    file:bg-slate-100 file:text-slate-700
                    hover:file:bg-slate-200 file:transition-colors file:cursor-pointer"
                />
              </div>
              
              {/* Preview */}
              {previewUrl && (
                <div className="mt-4 rounded-xl overflow-hidden h-40 border border-slate-200 bg-slate-50 relative group">
                  <img 
                    src={previewUrl} 
                    alt="Preview" 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?q=80&w=800&auto=format&fit=crop';
                    }}
                  />
                  <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded-md mb-2">{t('preview')}</div>
                </div>
              )}

              {/* Success Message */}
              {successText && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-emerald-600 bg-emerald-50 px-4 py-3 rounded-lg text-sm font-medium"
                >
                  <CheckCircle size={16} />
                  {successText}
                </motion.div>
              )}
              {errorText && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-red-600 bg-red-50 px-4 py-3 rounded-lg text-sm font-medium"
                >
                  {errorText}
                </motion.div>
              )}
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 flex gap-3 justify-end items-center">
               {isLoading && !successText && <div className="text-sm text-slate-500 font-medium mr-auto pl-2 animate-pulse">{t('savingChanges')}</div>}
              <button
                onClick={onClose}
                disabled={isLoading}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors disabled:opacity-50"
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleSave}
                disabled={isLoading || !price || Number(price) <= 0}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-950 bg-yellow-500 hover:bg-yellow-400 shadow-md shadow-yellow-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? t('saving') : t('saveChanges')}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
