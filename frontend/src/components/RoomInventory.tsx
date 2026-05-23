import React, { useState, useMemo, useEffect } from 'react';
import { Search, Users, ChevronDown, X, ChevronLeft, ChevronRight, Wifi, Tv, Wind, Wine } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useI18n } from '../contexts/I18nContext';
import { useSettings } from '../contexts/SettingsContext';
import { API_SOCKET_URL, roomService } from '../services/api';
import { formatCurrency } from '../utils/currency';
import { BookingModal } from './modals/BookingModal';
import { ManageRoomModal } from './modals/ManageRoomModal';
import { EditImageModal } from './modals/EditImageModal';
import { RoomDetailsModal } from './modals/RoomDetailsModal';
import { io } from 'socket.io-client';

export type RoomStatus = 'Available' | 'Reserved' | 'Occupied' | 'Cleaning' | 'Maintenance';
export type RoomType = 'Superior' | 'Deluxe' | 'Suite' | 'Penthouse';

export interface Room {
  id: string;
  roomNumber: string;
  floor: number;
  type: RoomType;
  capacity: string;
  pricePerNight: number;
  status: RoomStatus;
  imageUrl: string;
  gallery: string[];
  description: string;
  amenities: string[];
}

const DEFAULT_ROOM_IMAGE = 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?q=80&w=1200&auto=format&fit=crop';
const DEFAULT_AMENITIES = ['Wifi', 'TV', 'Air Conditioning', 'Mini Bar'];

const handleRoomImageError = (event: React.SyntheticEvent<HTMLImageElement>) => {
  const image = event.currentTarget;
  if (image.src !== DEFAULT_ROOM_IMAGE) {
    image.src = DEFAULT_ROOM_IMAGE;
  }
};

const mapBackendStatus = (status?: string): RoomStatus | undefined => {
  switch ((status || '').toUpperCase()) {
    case 'AVAILABLE':
      return 'Available';
    case 'RESERVED':
      return 'Reserved';
    case 'OCCUPIED':
      return 'Occupied';
    case 'CLEANING':
    case 'DIRTY':
      return 'Cleaning';
    case 'MAINTENANCE':
      return 'Maintenance';
    default:
      return undefined;
  }
};

const mapBackendType = (typeName?: string): RoomType | undefined => {
  switch ((typeName || '').toUpperCase()) {
    case 'SUPERIOR':
      return 'Superior';
    case 'DELUXE':
      return 'Deluxe';
    case 'SUITE':
      return 'Suite';
    case 'PENTHOUSE':
      return 'Penthouse';
    default:
      return undefined;
  }
};

const getCapacityLabel = (maxPersons?: number) => {
  if (!maxPersons || maxPersons <= 2) return 'Up to 2 persons';
  if (maxPersons <= 4) return 'Up to 4 persons';
  if (maxPersons <= 6) return 'Up to 6 persons';
  return `Up to ${maxPersons} persons`;
};

const buildGallery = (imageUrl: string, secondaryImageUrl?: string | null) => {
  return [imageUrl, secondaryImageUrl || imageUrl, imageUrl, secondaryImageUrl || imageUrl];
};

const parseAmenities = (value?: string | null) => {
  if (!value) return DEFAULT_AMENITIES;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      const amenities = parsed.map((item) => String(item).trim()).filter(Boolean);
      return amenities.length ? amenities : DEFAULT_AMENITIES;
    }
  } catch {
    const amenities = value.split(',').map((item) => item.trim()).filter(Boolean);
    return amenities.length ? amenities : DEFAULT_AMENITIES;
  }
  return DEFAULT_AMENITIES;
};

const buildDescription = (roomNumber: string, type: RoomType, floor: number, dbDescription?: string | null) => {
  return dbDescription ||
    `Room ${roomNumber} is a ${type} accommodation on floor ${floor} at Dua Leo Luxury Hotel, prepared with premium comforts, city-facing design, and elevated in-stay service.`;
};

const mapBackendRoom = (dbRoom: any): Room | null => {
  if (!dbRoom?.RoomID || !dbRoom?.RoomNumber) {
    return null;
  }

  const type = mapBackendType(dbRoom?.RoomType?.TypeName) || 'Deluxe';
  const status = mapBackendStatus(dbRoom?.Status) || 'Available';
  const imageUrl = dbRoom?.ImageURL || dbRoom?.RoomType?.ImageURL || DEFAULT_ROOM_IMAGE;
  const pricePerNight = dbRoom?.Price || dbRoom?.RoomType?.Price || 0;
  const floor = Number(dbRoom?.Floor) || 0;

  return {
    id: String(dbRoom.RoomID),
    roomNumber: String(dbRoom.RoomNumber),
    floor,
    type,
    capacity: getCapacityLabel(dbRoom?.RoomType?.MaxPersons),
    pricePerNight,
    status,
    imageUrl,
    gallery: buildGallery(imageUrl, dbRoom?.RoomType?.ImageURL),
    description: buildDescription(String(dbRoom.RoomNumber), type, floor, dbRoom?.RoomType?.Description),
    amenities: parseAmenities(dbRoom?.RoomType?.Amenities),
  };
};

export function RoomInventory() {
  const { t } = useI18n();
  const { baseCurrency } = useSettings();
  const [backendRooms, setBackendRooms] = useState<Room[]>([]);
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);
  const [roomsError, setRoomsError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadRooms = async () => {
      try {
        setIsLoadingRooms(true);
        setRoomsError(null);

        const payload = await roomService.getRooms({ limit: 100 }) as any;
        const dbRooms = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.data)
            ? payload.data
            : [];

        if (!isMounted) {
          return;
        }

        const mappedRooms = dbRooms
          .map(mapBackendRoom)
          .filter((room: Room | null): room is Room => room !== null);

        setBackendRooms(mappedRooms);
      } catch (error: any) {
        console.error('Could not sync with backend', error);

        if (!isMounted) {
          return;
        }

        const message = typeof error?.error === 'string' && error.error.includes('Not authorized')
          ? 'Your session expired or room access is unauthorized. Please sign in again.'
          : error?.message || error?.error || 'Could not load room inventory from the database.';

        setRoomsError(message);
        setBackendRooms([]);
      } finally {
        if (isMounted) {
          setIsLoadingRooms(false);
        }
      }
    };

    loadRooms();

    const socket = io(API_SOCKET_URL);
    socket.on('bookingChanged', loadRooms);

    return () => {
      isMounted = false;
      socket.disconnect();
    };
  }, []);


  const [searchQuery, setSearchQuery] = useState('');
  const [floorFilter, setFloorFilter] = useState<number | 'All'>('All');
  const [typeFilter, setTypeFilter] = useState<RoomType | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<RoomStatus | 'All'>('All');
  
  // Modal State
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [actionRoom, setActionRoom] = useState<Room | null>(null);

  const [isEditImageModalOpen, setIsEditImageModalOpen] = useState(false);
  const [editImageRoom, setEditImageRoom] = useState<Room | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const refetchRooms = async () => {
    try {
      setIsLoadingRooms(true);
      setRoomsError(null);

      const payload = await roomService.getRooms({ limit: 100 }) as any;
      const dbRooms = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : [];

      const mappedRooms = dbRooms
        .map(mapBackendRoom)
        .filter((room: Room | null): room is Room => room !== null);

      setBackendRooms(mappedRooms);
    } catch (error: any) {
      console.error('Could not refetch rooms', error);
      const message = typeof error?.error === 'string' && error.error.includes('Not authorized')
        ? 'Your session expired. Please sign in again.'
        : error?.message || error?.error || 'Could not refresh room inventory.';

      setRoomsError(message);
      setBackendRooms([]);
    } finally {
      setIsLoadingRooms(false);
    }
  };

  const filteredRooms = useMemo(() => {
    return backendRooms.filter((room: Room) => {
      const matchesSearch = room.roomNumber.includes(searchQuery);
      const matchesFloor = floorFilter === 'All' || room.floor === floorFilter;
      const matchesType = typeFilter === 'All' || room.type === typeFilter;
      const matchesStatus = statusFilter === 'All' || room.status === statusFilter;
      return matchesSearch && matchesFloor && matchesType && matchesStatus;
    });
  }, [searchQuery, floorFilter, typeFilter, statusFilter, backendRooms]);

  const availableFloors = useMemo<number[]>(() => {
    return Array.from(new Set<number>(backendRooms.map((room: Room) => room.floor)))
      .filter((floor: number) => floor > 0)
      .sort((a: number, b: number) => a - b);
  }, [backendRooms]);

  const groupedRooms = useMemo(() => {
    const groups: Record<number, Room[]> = {};
    availableFloors.forEach((floor: number) => {
      groups[floor] = filteredRooms.filter((r: Room) => r.floor === floor);
    });
    return groups;
  }, [availableFloors, filteredRooms]);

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

  const getStatusText = (status: RoomStatus) => {
    switch (status) {
      case 'Available': return 'text-emerald-700';
      case 'Reserved': return 'text-blue-700';
      case 'Occupied': return 'text-orange-700';
      case 'Cleaning': return 'text-amber-700';
      case 'Maintenance': return 'text-red-700';
      default: return 'text-slate-700';
    }
  };

  const translateRoomStatus = (status: RoomStatus) => {
    const lookup: Record<RoomStatus, string> = {
      Available: t('available'),
      Reserved: t('reserved'),
      Occupied: t('occupied'),
      Cleaning: t('cleaning'),
      Maintenance: t('maintenance'),
    };
    return lookup[status] || status;
  };

  const handleAction = (action: string, room: Room) => {
    if (action === 'View Details') {
      setSelectedRoom(room);
      setCurrentImageIndex(0);
    } else if (action === 'Book Now') {
      setActionRoom(room);
      setIsBookingModalOpen(true);
    } else if (action === 'Manage') {
      setActionRoom(room);
      setIsManageModalOpen(true);
    }
  };

  const nextImage = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!selectedRoom) return;
    setCurrentImageIndex((prev: number) => (prev === selectedRoom.gallery.length - 1 ? 0 : prev + 1));
  };

  const prevImage = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!selectedRoom) return;
    setCurrentImageIndex((prev: number) => (prev === 0 ? selectedRoom.gallery.length - 1 : prev - 1));
  };

  return (
    <div className="space-y-8 h-full flex flex-col">
      {/* Header */}
      <div className="shrink-0">
        <span className="text-yellow-600 text-xs uppercase tracking-widest font-bold block mb-2">{t('management')}</span>
        <h2 className="text-4xl font-serif font-bold text-slate-900">{t('roomInventory')}</h2>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-wrap items-center gap-6 shrink-0">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder={t('searchRoomNumber')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 rounded-lg text-sm transition-all outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Floor Filter */}
          <div className="relative min-w-[140px]">
            <select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value === 'All' ? 'All' : Number(e.target.value))}
              className="w-full appearance-none pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 rounded-lg text-sm font-medium cursor-pointer text-slate-700 outline-none transition-all"
            >
              <option value="All">{t('allFloors')}</option>
              {availableFloors.map((floor) => (
                <option key={floor} value={floor}>{t('floorLabel')} {floor}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
          </div>

          {/* Type Filter */}
          <div className="relative min-w-[160px]">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="w-full appearance-none pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 rounded-lg text-sm font-medium cursor-pointer text-slate-700 outline-none transition-all"
            >
              <option value="All">{t('allRoomTypes')}</option>
              <option value="Superior">Superior</option>
              <option value="Deluxe">Deluxe</option>
              <option value="Suite">Suite</option>
              <option value="Penthouse">Penthouse</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
          </div>

          {/* Status Filter */}
          <div className="relative min-w-[150px]">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full appearance-none pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 rounded-lg text-sm font-medium cursor-pointer text-slate-700 outline-none transition-all"
            >
              <option value="All">{t('allStatuses')}</option>
              <option value="Available">{t('available')}</option>
              <option value="Reserved">{t('reserved')}</option>
              <option value="Occupied">{t('occupied')}</option>
              <option value="Cleaning">{t('cleaning')}</option>
              <option value="Maintenance">{t('maintenance')}</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
          </div>
        </div>
      </div>

      {(isLoadingRooms || roomsError) && (
        <div className={cn(
          "rounded-xl border px-4 py-3 text-sm shrink-0",
          roomsError
            ? "bg-amber-50 border-amber-200 text-amber-800"
            : "bg-slate-50 border-slate-200 text-slate-600"
        )}>
          {roomsError || t('loadingRoomInventoryDb')}
        </div>
      )}

      {/* Room Grid - Scrollable Container */}
      <div className="flex-1 overflow-y-auto pr-2 -mr-2 pb-8 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full">
        {isLoadingRooms ? (
          <div className="text-center py-24 bg-white rounded-2xl border border-slate-200">
            <p className="text-slate-500 font-serif text-xl italic">{t('loadingRooms')}</p>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-2xl border-2 border-dashed border-slate-200">
            <p className="text-slate-500 font-serif text-xl italic">
              {roomsError ? t('roomInventoryUnavailable') : t('noRoomsFound')}
            </p>
            <button 
              onClick={() => { setSearchQuery(''); setFloorFilter('All'); setTypeFilter('All'); setStatusFilter('All'); }}
              className="mt-4 text-yellow-600 text-xs uppercase tracking-widest font-bold hover:text-yellow-700 transition-colors"
            >
              {t('clearAllFilters')}
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {availableFloors.map((floor: number) => {
              const floorRooms = groupedRooms[floor];
              if (!floorRooms || floorRooms.length === 0) return null;
              
              return (
                <div key={`floor-${floor}`}>
                  <h3 className="text-2xl font-serif text-slate-900 mb-6 mt-2 border-b border-slate-200 pb-2">{t('floorLabel')} {floor}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                    {floorRooms.map((room: Room) => (
                      <div key={room.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-all group flex flex-col">
                        <div className="relative h-56 overflow-hidden shrink-0">
                          <img 
                            src={room.imageUrl} 
                            alt={`Room ${room.roomNumber}`} 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                            onError={handleRoomImageError}
                          />
                          <button 
                            onClick={(e: React.MouseEvent) => {
                              e.stopPropagation();
                              setEditImageRoom(room);
                              setIsEditImageModalOpen(true);
                            }}
                            className="absolute top-4 left-4 bg-white/80 backdrop-blur-sm text-slate-700 px-2 py-1 rounded-md text-xs font-semibold hover:bg-white transition-colors z-10"
                          >
                            {t('edit')}
                          </button>
                          <div className="absolute top-4 right-4">
                            <span className={cn(
                              "px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center gap-2 bg-white/95 backdrop-blur-md shadow-sm",
                              getStatusText(room.status)
                            )}>
                              <span className={cn("w-2 h-2 rounded-full shadow-sm", getStatusColor(room.status))}></span>
                              {translateRoomStatus(room.status)}
                            </span>
                          </div>
                          <div className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-slate-900/80 via-slate-900/40 to-transparent">
                            <p className="text-white font-serif text-2xl font-bold tracking-wide">{t('room')} {room.roomNumber}</p>
                          </div>
                        </div>

                        <div className="p-6 flex flex-col flex-1">
                          <div className="flex justify-between items-start mb-6">
                            <div>
                              <p className="text-yellow-600 text-[11px] uppercase tracking-widest font-bold mb-1.5">{room.type}</p>
                              <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                                <Users size={16} className="text-slate-400" />
                                <span>{room.capacity}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-slate-900 font-serif text-2xl font-bold">{formatCurrency(room.pricePerNight, baseCurrency)}</p>
                              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">{t('perNight')}</p>
                            </div>
                          </div>

                          <div className="mt-auto pt-5 border-t border-slate-100 flex justify-between items-center">
                            <button 
                              onClick={() => handleAction('View Details', room)}
                              className="text-slate-500 text-[11px] uppercase tracking-widest font-bold hover:text-yellow-600 transition-colors"
                            >
                              {t('viewDetails')}
                            </button>
                            <button 
                              onClick={() => handleAction(room.status === 'Available' ? 'Book Now' : 'Manage', room)}
                              className={cn(
                              "px-5 py-2.5 rounded-lg text-[11px] uppercase tracking-widest font-bold transition-all transform hover:-translate-y-0.5",
                              room.status === 'Available' 
                                ? "bg-yellow-600 text-slate-950 hover:bg-yellow-500 shadow-md shadow-yellow-600/20" 
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            )}>
                              {room.status === 'Available' ? t('bookNow') : t('manage')}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Room Details Modal */}
      <RoomDetailsModal
        isOpen={!!selectedRoom}
        onClose={() => setSelectedRoom(null)}
        room={selectedRoom}
        onBookNow={(room: Room) => {
          setActionRoom(room);
          setIsBookingModalOpen(true);
        }}
      />

      <BookingModal 
        isOpen={isBookingModalOpen} 
        onClose={() => setIsBookingModalOpen(false)} 
        roomId={actionRoom?.id || ''}
        roomNumber={actionRoom?.roomNumber || ''} 
        pricePerNight={actionRoom?.pricePerNight || 0} 
        capacity={actionRoom?.capacity || ''}
        onSuccess={refetchRooms}
      />
      
      <ManageRoomModal 
        isOpen={isManageModalOpen} 
        onClose={() => setIsManageModalOpen(false)} 
        room={actionRoom} 
        onSuccess={refetchRooms}
      />

      <EditImageModal
        isOpen={isEditImageModalOpen}
        onClose={() => setIsEditImageModalOpen(false)}
        room={editImageRoom}
        onSave={refetchRooms}
      />
    </div>
  );
}
