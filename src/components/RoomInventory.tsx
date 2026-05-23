import React, { useState, useMemo, useEffect } from 'react';
import { Search, Users, ChevronDown, X, ChevronLeft, ChevronRight, Wifi, Tv, Wind, Wine } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { BookingModal } from './modals/BookingModal';
import { ManageRoomModal } from './modals/ManageRoomModal';
import { EditImageModal } from './modals/EditImageModal';
import { RoomDetailsModal } from './modals/RoomDetailsModal';

export type RoomStatus = 'Available' | 'Occupied' | 'Cleaning' | 'Maintenance';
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

const INTERIOR_IMAGE_IDS = [
  "1611892440504-42a792e24d32", "1582719478250-c89cae4dc85b", "1590490360182-c33d57733427", "1566665797739-1674de7a421a", "1578683010236-d716f9a3f461",
  "1598928506311-c55d474c952f", "1542314831-c6a4d1409362", "1574643156929-51fa098b0394", "1512918728675-ed5a9ec8fa62", "1522708323590-d24dbb6b0267",
  "1505691938895-1758d7feb511", "1564013799919-ab600027ffc6", "1535827841776-24afc1e255ac", "1554995207-c18f1236c729", "1505692794401-ca44404366ce",
  "1595526114035-0d45ed16cfbf", "1584622650111-993a426fbf0a", "1560448204-e02f11c3d0e2", "1551882547-ff40c0d1398c", "1522771739844-6a9f6d5f14af",
  "1497362948120-8fb3618d94f2", "1513694203232-719a280e022f", "1503174971373-b1f69850bded", "1540518614846-1536a2450c0b", "1560185016-33b5874204b3",
  "1583847268964-b28ce8da5271", "1572987669554-0ba2ba9aee1f", "1587985159671-61494e8e00b1", "1592229505726-2e192651151b", "1568495248636-6432b97bd949",
  "1550581190-9c1c48d21d6c", "1596394511913-c7a42b00b259", "1580828369019-cea98aff8ce5", "1519974719765-e6539f4e1bfc", "1501876725168-00c15125b469",
  "1551133988-208101f35835", "1560185893-a55cbc8c57e7", "1582582621959-48d27397dc69", "1571508601891-ca5e7a713859", "1560067174391-3b5b075e1104",
  "1594568284297-7c64464062b1", "1586105251261-72a756497a11", "1590454027256-4c3611d55b8e", "1558211583028-1118151f786d", "1560184897-ae75f418493e",
  "1560185127-6ed189bf02f4", "1560185059-057d6b4e4d1e", "1528913775512-f04770087196", "1552566626-52f8b828add9", "1533759413974-9e15f3b745ac"
];

const generateRooms = (): Room[] => {
  const rooms: Room[] = [];
  const statuses: RoomStatus[] = ['Available', 'Occupied', 'Cleaning', 'Maintenance'];
  let imageIndex = 0;

  for (let floor = 1; floor <= 5; floor++) {
    for (let i = 1; i <= 10; i++) {
      const roomNumber = `${floor}${i.toString().padStart(2, '0')}`;
      
      let type: RoomType = 'Superior';
      let capacity = 'Up to 2 persons';
      let pricePerNight = 200;

      if (floor === 1) {
        type = i <= 8 ? 'Superior' : 'Deluxe';
      } else if (floor === 2) {
        type = i <= 6 ? 'Superior' : 'Deluxe';
      } else if (floor === 3) {
        type = i <= 4 ? 'Superior' : (i <= 8 ? 'Deluxe' : 'Suite');
      } else if (floor === 4) {
        type = i <= 5 ? 'Deluxe' : 'Suite';
      } else if (floor === 5) {
        type = i <= 6 ? 'Suite' : 'Penthouse';
      }

      if (type === 'Superior') { capacity = 'Up to 2 persons'; pricePerNight = 150 + (floor * 10) + (i * 5); }
      if (type === 'Deluxe') { capacity = 'Up to 4 persons'; pricePerNight = 300 + (floor * 15) + (i * 5); }
      if (type === 'Suite') { capacity = 'Family size'; pricePerNight = 600 + (floor * 20) + (i * 10); }
      if (type === 'Penthouse') { capacity = 'Up to 6 persons'; pricePerNight = 1200 + (i * 50); }

      const statusIndex = (floor * 7 + i * 3) % 4; // Mix it up for variety
      const status = statuses[statusIndex];

      const imageId = INTERIOR_IMAGE_IDS[imageIndex % 50];
      const imageUrl = `https://images.unsplash.com/photo-${imageId}?q=80&w=800&auto=format&fit=crop`;
      
      // Generate a unique gallery for each room
      const gallery = [
        `https://images.unsplash.com/photo-${INTERIOR_IMAGE_IDS[(imageIndex) % 50]}?q=80&w=800&auto=format&fit=crop`,
        `https://images.unsplash.com/photo-${INTERIOR_IMAGE_IDS[(imageIndex + 1) % 50]}?q=80&w=800&auto=format&fit=crop`,
        `https://images.unsplash.com/photo-${INTERIOR_IMAGE_IDS[(imageIndex + 2) % 50]}?q=80&w=800&auto=format&fit=crop`,
        `https://images.unsplash.com/photo-${INTERIOR_IMAGE_IDS[(imageIndex + 3) % 50]}?q=80&w=800&auto=format&fit=crop`,
      ];

      rooms.push({
        id: `room-${roomNumber}`,
        roomNumber,
        floor,
        type,
        capacity,
        pricePerNight,
        status,
        imageUrl,
        gallery,
        description: `Experience unparalleled luxury in our ${type} room on floor ${floor}. Featuring bespoke furnishings, panoramic views, and world-class amenities, your stay promises to be unforgettable. Designed with elegance and comfort in mind, this space offers the perfect retreat.`,
        amenities: ['Wifi', 'TV', 'Air Conditioning', 'Mini Bar']
      });

      imageIndex++;
    }
  }
  return rooms;
};

const INITIAL_ROOMS = generateRooms();

export function RoomInventory() {
  const [overrides, setOverrides] = useState<Record<string, Partial<Room>>>(() => {
    const saved = localStorage.getItem('dua_leo_room_overrides');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return {};
  });

  useEffect(() => {
    fetch('/api/rooms')
      .then(res => res.json())
      .then((dbRooms: any[]) => {
        setOverrides(prev => {
          const newOverrides = { ...prev };
          dbRooms.forEach(dbRoom => {
            const mappedId = `room-${dbRoom.RoomNumber}`;
            newOverrides[mappedId] = {
              ...(newOverrides[mappedId] || {}),
              status: dbRoom.Status === 'AVAILABLE' ? 'Available' : 'Occupied',
              pricePerNight: dbRoom.RoomType?.Price || dbRoom.Price || 200,
            };
          });
          return newOverrides;
        });
      })
      .catch(err => console.error("Could not sync with backend", err));
  }, []);

  const rooms = useMemo(() => {
    return INITIAL_ROOMS.map(room => {
      const roomOverrides = overrides[room.id];
      if (roomOverrides) {
        return { ...room, ...roomOverrides };
      }
      return room;
    });
  }, [overrides]);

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

  const handlePersistRoomUpdate = (roomId: string, updatedFields: Partial<Room>) => {
    setOverrides(prev => {
      const newOverrides = {
        ...prev,
        [roomId]: {
          ...(prev[roomId] || {}),
          ...updatedFields
        }
      };
      localStorage.setItem('dua_leo_room_overrides', JSON.stringify(newOverrides));
      return newOverrides;
    });

    if (actionRoom && actionRoom.id === roomId) {
      setActionRoom(prev => prev ? { ...prev, ...updatedFields } : null);
    }
    if (selectedRoom && selectedRoom.id === roomId) {
      setSelectedRoom(prev => prev ? { ...prev, ...updatedFields } : null);
    }
    if (editImageRoom && editImageRoom.id === roomId) {
      setEditImageRoom(prev => prev ? { ...prev, ...updatedFields } : null);
    }
  };

  const filteredRooms = useMemo(() => {
    return rooms.filter(room => {
      const matchesSearch = room.roomNumber.includes(searchQuery);
      const matchesFloor = floorFilter === 'All' || room.floor === floorFilter;
      const matchesType = typeFilter === 'All' || room.type === typeFilter;
      const matchesStatus = statusFilter === 'All' || room.status === statusFilter;
      return matchesSearch && matchesFloor && matchesType && matchesStatus;
    });
  }, [searchQuery, floorFilter, typeFilter, statusFilter, rooms]);

  const groupedRooms = useMemo(() => {
    const groups: Record<number, Room[]> = {};
    [1, 2, 3, 4, 5].forEach(floor => {
      groups[floor] = filteredRooms.filter(r => r.floor === floor);
    });
    return groups;
  }, [filteredRooms]);

  const getStatusColor = (status: RoomStatus) => {
    switch (status) {
      case 'Available': return 'bg-emerald-500';
      case 'Occupied': return 'bg-orange-500';
      case 'Cleaning': return 'bg-amber-500';
      case 'Maintenance': return 'bg-red-500';
      default: return 'bg-slate-400';
    }
  };

  const getStatusText = (status: RoomStatus) => {
    switch (status) {
      case 'Available': return 'text-emerald-700';
      case 'Occupied': return 'text-orange-700';
      case 'Cleaning': return 'text-amber-700';
      case 'Maintenance': return 'text-red-700';
      default: return 'text-slate-700';
    }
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

  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedRoom) return;
    setCurrentImageIndex((prev) => (prev === selectedRoom.gallery.length - 1 ? 0 : prev + 1));
  };

  const prevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedRoom) return;
    setCurrentImageIndex((prev) => (prev === 0 ? selectedRoom.gallery.length - 1 : prev - 1));
  };

  return (
    <div className="space-y-8 h-full flex flex-col">
      {/* Header */}
      <div className="shrink-0">
        <span className="text-yellow-600 text-xs uppercase tracking-widest font-bold block mb-2">Management</span>
        <h2 className="text-4xl font-serif font-bold text-slate-900">Room Inventory</h2>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-wrap items-center gap-6 shrink-0">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search Room Number..."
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
              <option value="All">All Floors</option>
              <option value={1}>Floor 1</option>
              <option value={2}>Floor 2</option>
              <option value={3}>Floor 3</option>
              <option value={4}>Floor 4</option>
              <option value={5}>Floor 5</option>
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
              <option value="All">All Room Types</option>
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
              <option value="All">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Occupied">Occupied</option>
              <option value="Cleaning">Cleaning</option>
              <option value="Maintenance">Maintenance</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Room Grid - Scrollable Container */}
      <div className="flex-1 overflow-y-auto pr-2 -mr-2 pb-8 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full">
        {filteredRooms.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-2xl border-2 border-dashed border-slate-200">
            <p className="text-slate-500 font-serif text-xl italic">No rooms found matching your criteria.</p>
            <button 
              onClick={() => { setSearchQuery(''); setFloorFilter('All'); setTypeFilter('All'); setStatusFilter('All'); }}
              className="mt-4 text-yellow-600 text-xs uppercase tracking-widest font-bold hover:text-yellow-700 transition-colors"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {[1, 2, 3, 4, 5].map(floor => {
              const floorRooms = groupedRooms[floor];
              if (!floorRooms || floorRooms.length === 0) return null;
              
              return (
                <div key={`floor-${floor}`}>
                  <h3 className="text-2xl font-serif text-slate-900 mb-6 mt-2 border-b border-slate-200 pb-2">Floor {floor}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                    {floorRooms.map((room) => (
                      <div key={room.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-all group flex flex-col">
                        <div className="relative h-56 overflow-hidden shrink-0">
                          <img 
                            src={room.imageUrl} 
                            alt={`Room ${room.roomNumber}`} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                            referrerPolicy="no-referrer"
                          />
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditImageRoom(room);
                              setIsEditImageModalOpen(true);
                            }}
                            className="absolute top-4 left-4 bg-white/80 backdrop-blur-sm text-slate-700 px-2 py-1 rounded-md text-xs font-semibold hover:bg-white transition-colors z-10"
                          >
                            Edit
                          </button>
                          <div className="absolute top-4 right-4">
                            <span className={cn(
                              "px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center gap-2 bg-white/95 backdrop-blur-md shadow-sm",
                              getStatusText(room.status)
                            )}>
                              <span className={cn("w-2 h-2 rounded-full shadow-sm", getStatusColor(room.status))}></span>
                              {room.status}
                            </span>
                          </div>
                          <div className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-slate-900/80 via-slate-900/40 to-transparent">
                            <p className="text-white font-serif text-2xl font-bold tracking-wide">Room {room.roomNumber}</p>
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
                              <p className="text-slate-900 font-serif text-2xl font-bold">${room.pricePerNight}</p>
                              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Per Night</p>
                            </div>
                          </div>

                          <div className="mt-auto pt-5 border-t border-slate-100 flex justify-between items-center">
                            <button 
                              onClick={() => handleAction('View Details', room)}
                              className="text-slate-500 text-[11px] uppercase tracking-widest font-bold hover:text-yellow-600 transition-colors"
                            >
                              View Details
                            </button>
                            <button 
                              onClick={() => handleAction(room.status === 'Available' ? 'Book Now' : 'Manage', room)}
                              className={cn(
                              "px-5 py-2.5 rounded-lg text-[11px] uppercase tracking-widest font-bold transition-all transform hover:-translate-y-0.5",
                              room.status === 'Available' 
                                ? "bg-yellow-600 text-slate-950 hover:bg-yellow-500 shadow-md shadow-yellow-600/20" 
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            )}>
                              {room.status === 'Available' ? 'Book Now' : 'Manage'}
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
        onBookNow={(room) => {
          setActionRoom(room);
          setIsBookingModalOpen(true);
        }}
      />

      <BookingModal 
        isOpen={isBookingModalOpen} 
        onClose={() => setIsBookingModalOpen(false)} 
        roomNumber={actionRoom?.roomNumber || ''} 
        pricePerNight={actionRoom?.pricePerNight || 0} 
        capacity={actionRoom?.capacity || ''}
      />
      
      <ManageRoomModal 
        isOpen={isManageModalOpen} 
        onClose={() => setIsManageModalOpen(false)} 
        room={actionRoom} 
        onSave={handlePersistRoomUpdate}
      />

      <EditImageModal
        isOpen={isEditImageModalOpen}
        onClose={() => setIsEditImageModalOpen(false)}
        room={editImageRoom}
        onSave={handlePersistRoomUpdate}
      />
    </div>
  );
}
