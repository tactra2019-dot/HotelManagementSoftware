import React, { useState, useEffect } from 'react';
import { Loader2, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RoomData {
  RoomID: number;
  RoomNumber: string;
  Floor?: number;
  Status: string;
  ImageURL: string | null;
  RoomType: {
    TypeName: string;
    Price: number;
    MaxPersons: number;
    ImageURL: string | null;
  };
}

const fallbackMockRooms: RoomData[] = [
  { 
    RoomID: 10001, 
    RoomNumber: '101', 
    Floor: 1,
    Status: 'AVAILABLE', 
    ImageURL: 'https://images.unsplash.com/photo-1582719478250-c894e4dc240e?q=80&w=600&auto=format&fit=crop', 
    RoomType: { TypeName: 'DELUXE', Price: 250, MaxPersons: 2, ImageURL: null } 
  },
  { 
    RoomID: 10002, 
    RoomNumber: '103', 
    Floor: 1,
    Status: 'AVAILABLE', 
    ImageURL: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?q=80&w=600&auto=format&fit=crop', 
    RoomType: { TypeName: 'SUPERIOR', Price: 175, MaxPersons: 2, ImageURL: null } 
  },
  { 
    RoomID: 10003, 
    RoomNumber: '105', 
    Floor: 1,
    Status: 'AVAILABLE', 
    ImageURL: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?q=80&w=600&auto=format&fit=crop', 
    RoomType: { TypeName: 'SUITE', Price: 400, MaxPersons: 4, ImageURL: null } 
  },
  { 
    RoomID: 10004, 
    RoomNumber: '201', 
    Floor: 2,
    Status: 'AVAILABLE', 
    ImageURL: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?q=80&w=600&auto=format&fit=crop', 
    RoomType: { TypeName: 'DELUXE', Price: 250, MaxPersons: 2, ImageURL: null } 
  },
  { 
    RoomID: 10005, 
    RoomNumber: '202', 
    Floor: 2,
    Status: 'AVAILABLE', 
    ImageURL: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?q=80&w=600&auto=format&fit=crop', 
    RoomType: { TypeName: 'SUPERIOR', Price: 175, MaxPersons: 2, ImageURL: null } 
  },
  { 
    RoomID: 10006, 
    RoomNumber: '205', 
    Floor: 2,
    Status: 'AVAILABLE', 
    ImageURL: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?q=80&w=600&auto=format&fit=crop', 
    RoomType: { TypeName: 'PENTHOUSE', Price: 550, MaxPersons: 4, ImageURL: null } 
  }
];

export function GuestBookRoom() {
  const [rooms, setRooms] = useState<RoomData[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUsingMockData, setIsUsingMockData] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState('');

  const fetchRooms = async () => {
    try {
      const res = await fetch('/api/rooms');
      if (!res.ok) throw new Error('Database connection failed');
      const data = await res.json();
      
      if (data && data.length > 0) {
        // Only show AVAILABLE rooms
        const availableRooms = data.filter((room: RoomData) => room.Status === 'AVAILABLE');
        setRooms(availableRooms);
        setIsUsingMockData(false);
      } else {
        setRooms(fallbackMockRooms);
        setIsUsingMockData(true);
      }
    } catch (err) {
      console.warn("API Error, falling back to mock data.", err);
      // Ensure mock data only shows AVAILABLE
      setRooms(fallbackMockRooms.filter(room => room.Status === 'AVAILABLE'));
      setIsUsingMockData(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleBook = async (roomId: number) => {
    setActionLoading(roomId);
    setSuccessMsg("");
    try {
      if (isUsingMockData) {
        // Simulate API delay for mock data
        await new Promise(resolve => setTimeout(resolve, 800));
        setRooms(prev => prev.filter(r => r.RoomID !== roomId));
        setSuccessMsg("Room successfully booked (Mock Mode)!");
        return;
      }

      const response = await fetch('/api/guest/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId,
          checkInDate: new Date().toISOString(),
          checkOutDate: new Date(Date.now() + 86400000).toISOString(),
          guestId: null
        })
      });
      
      if (response.ok) {
        setSuccessMsg(`Room successfully booked!`);
        fetchRooms();
      } else {
        const errData = await response.json();
        alert(`Failed to book: ${errData.error}`);
      }
    } catch (e) {
      console.error(e);
      alert('Network or server error occurred');
    } finally {
      setActionLoading(null);
      setTimeout(() => setSuccessMsg(""), 4000);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-yellow-600" />
      </div>
    );
  }

  // Filter Rooms
  const filteredRooms = rooms.filter(room => {
    const term = searchTerm.toLowerCase();
    const rNum = room.RoomNumber.toLowerCase();
    const rType = room.RoomType?.TypeName.toLowerCase() || '';
    const rPrice = room.RoomType?.Price.toString() || '';
    return rNum.includes(term) || rType.includes(term) || rPrice.includes(term);
  });

  // Group by Floor
  const groupedRooms = filteredRooms.reduce((acc, room) => {
    const floor = room.Floor || 1;
    if (!acc[floor]) acc[floor] = [];
    acc[floor].push(room);
    return acc;
  }, {} as Record<number, RoomData[]>);

  const sortedFloors = Object.keys(groupedRooms).map(Number).sort((a, b) => a - b);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      <div>
        <h2 className="text-4xl font-serif font-bold text-slate-900 drop-shadow-sm mb-2">Book a Room</h2>
        <p className="text-slate-500 font-medium">Select an elegant suite for your upcoming stay.</p>
        
        {/* Local Search */}
        <div className="relative max-w-md mt-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-yellow-600 w-5 h-5 pointer-events-none" />
          <input 
            type="text" 
            placeholder="Search by room number, type, or price..." 
            className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-500/50 focus:border-yellow-500 transition-all text-slate-800 shadow-sm placeholder:text-slate-400" 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
          />
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-6 py-4 rounded-xl flex items-center justify-between shadow-sm animate-in fade-in slide-in-from-top-2">
          <p className="font-bold">{successMsg}</p>
          <button onClick={() => setSuccessMsg("")} className="text-emerald-600 hover:text-emerald-900">&times;</button>
        </div>
      )}

      {sortedFloors.length === 0 ? (
        <div className="py-12 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200/60 border-dashed">
          <p className="text-lg font-medium">No rooms match your search criteria.</p>
          <p className="text-sm mt-1">Try adjusting your filters or search terms.</p>
        </div>
      ) : (
        <div className="space-y-12">
          {sortedFloors.map(floor => (
            <div key={floor} className="space-y-6">
              <h2 className="text-2xl font-serif text-[#0F172A] border-b border-slate-200 pb-3 flex items-center gap-3">
                <span className="bg-slate-100 text-slate-500 text-xs px-2.5 py-1 rounded-md font-sans tracking-widest uppercase shadow-inner">Level</span>
                Floor {floor}
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {groupedRooms[floor].map(room => {
                  const isProcessing = actionLoading === room.RoomID;
                  const imgUrl = room.ImageURL || room.RoomType?.ImageURL || 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&q=80&w=800';
                  
                  return (
                    <div key={room.RoomID} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col group hover:shadow-xl transition-all duration-500 hover:-translate-y-1">
                      
                      {/* Top Half: Image & Badge */}
                      <div className="relative h-56 sm:h-64 overflow-hidden">
                        <img 
                          src={imgUrl} 
                          alt={`Room ${room.RoomNumber}`}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          referrerPolicy="no-referrer"
                        />
                        
                        {/* Available Badge */}
                        <div className="absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1 bg-white/95 rounded-full shadow-lg backdrop-blur-md">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          <span className="text-emerald-600 text-[10px] font-bold uppercase tracking-widest">
                            Available
                          </span>
                        </div>
                        
                        {/* Gradient Overlay & Room Number */}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/20 to-transparent"></div>
                        
                        <div className="absolute bottom-4 left-6">
                          <span className="text-white drop-shadow-md text-[10px] uppercase tracking-widest font-bold block mb-1">Room</span>
                          <span className="text-3xl font-serif font-bold text-white tracking-wide" style={{ textShadow: "0px 2px 4px rgba(0,0,0,0.5)" }}>
                            {room.RoomNumber}
                          </span>
                        </div>
                      </div>
                      
                      {/* Bottom Half: Details & Action */}
                      <div className="p-6 flex-1 flex flex-col justify-between bg-white">
                        <div className="mb-6 flex justify-between items-end">
                          {/* Left Side: Type & Persons */}
                          <div>
                            <h3 className="text-sm font-bold text-yellow-600 uppercase tracking-widest mb-1">
                              {room.RoomType?.TypeName || 'Standard'}
                            </h3>
                            <p className="text-slate-400 text-xs font-medium tracking-wide">
                              Up to {room.RoomType?.MaxPersons || 2} persons
                            </p>
                          </div>
                          
                          {/* Right Side: Price */}
                          <div className="text-right">
                            <span className="text-2xl font-bold text-[#0F172A] block leading-none mb-1">
                              ${room.RoomType?.Price || 200}
                            </span>
                            <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block">
                              PER NIGHT
                            </span>
                          </div>
                        </div>
                        
                        {/* Footer Actions */}
                        <div className="flex items-center gap-4 mt-auto">
                           <button className="text-xs uppercase tracking-widest font-bold text-blue-500 hover:text-blue-700 transition-colors">
                             VIEW DETAILS
                           </button>
                          <button 
                            onClick={() => handleBook(room.RoomID)}
                            disabled={isProcessing}
                            className="flex-1 bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-sm py-3.5 rounded-xl shadow-[0_4px_14px_0_rgba(234,179,8,0.39)] hover:shadow-[0_6px_20px_rgba(234,179,8,0.23)] hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-70 disabled:hover:translate-y-0 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                          >
                            {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Book Now'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
