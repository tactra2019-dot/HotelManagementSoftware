import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Room, RoomStatus } from '../RoomInventory';

interface ManageRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room | null;
  onSave: (roomId: string, updatedFields: { status?: RoomStatus, pricePerNight?: number }) => void;
}

export function ManageRoomModal({ isOpen, onClose, room, onSave }: ManageRoomModalProps) {
  const [status, setStatus] = useState<RoomStatus>('Available');
  const [price, setPrice] = useState<string>('');

  useEffect(() => {
    if (room) {
      setStatus(room.status);
      setPrice(room.pricePerNight.toString());
    }
  }, [room]);

  if (!isOpen || !room) return null;

  const handleSave = () => {
    const numPrice = parseInt(price, 10);
    if (!isNaN(numPrice)) {
      onSave(room.id, { status, pricePerNight: numPrice });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-serif font-bold text-xl text-slate-900">Manage Room {room.roomNumber}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <div className="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0">
              <img src={room.imageUrl} alt={`Room ${room.roomNumber}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <div>
              <p className="font-bold text-slate-900 text-lg">{room.type}</p>
              <p className="text-sm text-slate-500">{room.capacity}</p>
              <p className="text-primary font-bold mt-1">${room.pricePerNight} / night</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Update Status</label>
              <select 
                value={status}
                onChange={(e) => setStatus(e.target.value as RoomStatus)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-900"
              >
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Cleaning">Cleaning</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Update Price</label>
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

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button onClick={handleSave} className="px-6 py-2.5 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition-colors">
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
