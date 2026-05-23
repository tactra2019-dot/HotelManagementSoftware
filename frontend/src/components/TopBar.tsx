import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Settings, Check, User, Edit3, LogOut, X, Bed, FileText, Sparkles, Users, BarChart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '../contexts/I18nContext';
import { useUser } from '../contexts/UserContext';
import { ProfileModal } from './ProfileModal';
import { SettingsModal } from './modals/SettingsModal';
import { API_SOCKET_URL, guestService, notificationService, roomService } from '../services/api';
import { isGuestRole } from '../utils/authStorage';
import { io } from 'socket.io-client';

type SearchCategory = 'Pages' | 'Rooms' | 'Guests';

interface SearchItem {
  id: string;
  category: SearchCategory;
  title: string;
  subtitle?: string;
  path: string;
  status?: string;
  icon?: React.ElementType;
}

export function TopBar() {
  const navigate = useNavigate();
  const { profile, clearCurrentUser } = useUser();
  const { t } = useI18n();

  // Search State
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Notifications State
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [roomSearchItems, setRoomSearchItems] = useState<SearchItem[]>([]);
  const [guestSearchItems, setGuestSearchItems] = useState<SearchItem[]>([]);

  useEffect(() => {
    // Initial fetch
    fetchNotifications();
    fetchRoomSearchItems();
    fetchGuestSearchItems();

    const socket = io(API_SOCKET_URL);
    socket.on('newNotification', (newNotification) => {
      setNotifications(prev => [newNotification, ...prev]);
    });
    socket.on('bookingChanged', () => {
      fetchRoomSearchItems();
      fetchGuestSearchItems();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await notificationService.getNotifications() as any;
      if (res?.success) {
        setNotifications(res.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchRoomSearchItems = async () => {
    try {
      const payload = await roomService.getRooms({ limit: 100 }) as any;
      const rooms = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : [];

      const mappedRooms = rooms
        .filter((room: any) => room?.RoomID && room?.RoomNumber)
        .map((room: any) => ({
          id: `room-${room.RoomID}`,
          category: 'Rooms' as const,
          title: `Room ${room.RoomNumber} - ${room?.RoomType?.TypeName || 'Room'}`,
          subtitle: room?.Floor ? `Floor ${room.Floor}` : undefined,
          path: `/rooms/${room.RoomID}`,
          status: room?.Status ? String(room.Status).replace(/_/g, ' ') : undefined,
          icon: Bed,
        }));

      setRoomSearchItems(mappedRooms);
    } catch (e) {
      console.error(e);
      setRoomSearchItems([]);
    }
  };

  const fetchGuestSearchItems = async () => {
    try {
      const payload = await guestService.getGuests() as any;
      const guests = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : [];

      const mappedGuests = guests
        .filter((guest: any) => guest?.GuestID && guest?.FullName)
        .map((guest: any) => {
          const activeBooking = Array.isArray(guest.Bookings)
            ? guest.Bookings.find((booking: any) => ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'].includes(String(booking?.Status || '').toUpperCase()))
            : null;

          return {
            id: `guest-${guest.GuestID}`,
            category: 'Guests' as const,
            title: guest.FullName,
            subtitle: activeBooking?.Room?.RoomNumber ? `Room ${activeBooking.Room.RoomNumber}` : guest.Email || guest.PhoneNumber,
            path: `/guests/${guest.GuestID}`,
            status: activeBooking?.Status ? String(activeBooking.Status).replace(/_/g, ' ') : undefined,
            icon: User,
          };
        });

      setGuestSearchItems(mappedGuests);
    } catch (e) {
      console.error(e);
      setGuestSearchItems([]);
    }
  };

  const markAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      await fetchNotifications();
    } catch (e) {
      console.error(e);
    }
  };

  const markAsRead = async (id: number) => {
    try {
      const payload = await notificationService.markAsRead(id) as any;
      const updatedNotification = payload?.data;
      setNotifications(notifications.map(n => n.NotificationID === id ? (updatedNotification || { ...n, IsRead: true }) : n));
    } catch (e) {
      console.error(e);
    }
  };

  function timeAgo(dateString: string) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    if (diffMs < 60000) return 'Just now';
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    return `${Math.floor(diffHrs / 24)}d ago`;
  }

  // Profile State
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  
  // Edit Profile Dialog State
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalMode, setProfileModalMode] = useState<'view' | 'edit'>('view');

  // Settings Modal State
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // Logout Alert Dialog State
  const [isLogoutAlertOpen, setIsLogoutAlertOpen] = useState(false);

  const staticSearchIndex = useMemo<SearchItem[]>(() => [
    { id: 'p1', category: 'Pages', title: t('dashboard'), path: '/dashboard', icon: BarChart },
    { id: 'p2', category: 'Pages', title: t('roomInventory'), path: '/room-inventory', icon: Bed },
    { id: 'p3', category: 'Pages', title: t('guestServices'), path: '/guest-services', icon: Users },
    { id: 'p4', category: 'Pages', title: t('concierge'), path: '/concierge', icon: Bell },
    { id: 'p5', category: 'Pages', title: t('housekeeping'), path: '/housekeeping', icon: Sparkles },
    { id: 'p6', category: 'Pages', title: t('analytics'), path: '/analytics', icon: FileText },
  ], [t]);

  const searchIndex = useMemo(() => {
    return [...staticSearchIndex, ...roomSearchItems, ...guestSearchItems];
  }, [roomSearchItems, guestSearchItems, staticSearchIndex]);

  // Filter Logic
  const filteredResults = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const lowerQuery = searchTerm.toLowerCase();
    return searchIndex.filter(item =>
      item.title.toLowerCase().includes(lowerQuery) || 
      item.subtitle?.toLowerCase().includes(lowerQuery) ||
      item.status?.toLowerCase().includes(lowerQuery)
    );
  }, [searchIndex, searchTerm]);

  // Group Results
  const groupedResults = useMemo(() => {
    const groups: Record<SearchCategory, SearchItem[]> = { Pages: [], Rooms: [], Guests: [] };
    filteredResults.forEach(item => {
      groups[item.category].push(item);
    });
    return groups;
  }, [filteredResults]);

  // Handle click outside for all dropdowns
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) setIsSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) setIsNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) setIsProfileOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.IsRead).length;

  const handleLogout = () => {
    setIsLogoutAlertOpen(false);
    clearCurrentUser();
    navigate('/login');
  };

  const handleSearchSelect = (item: SearchItem) => {
    setIsSearchOpen(false);
    setSearchTerm('');
    if (item.path) {
      navigate(item.path);
    }
  };

  const isGuest = isGuestRole(profile.role);
  const displayName = profile.name || profile.username;

  return (
    <>
      <header className="sticky top-0 z-40 flex h-20 items-center justify-between border-b border-slate-200/15 bg-white/80 px-12 backdrop-blur-xl">
        <div className="relative w-96" ref={searchRef}>
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-outline" />
          <input
            type="text"
            placeholder={t('searchRoomsGuestsBookings')}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsSearchOpen(true);
            }}
            onFocus={() => setIsSearchOpen(true)}
            className="w-full rounded-lg border-none bg-transparent py-2.5 pl-11 pr-4 text-base text-on-surface-variant transition-all focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          
          {/* Search Dropdown */}
          {isSearchOpen && searchTerm.trim() !== '' && (
            <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-outline-variant/20 overflow-hidden z-50">
              {filteredResults.length === 0 ? (
                <div className="p-4 text-center text-[15px] text-slate-500">
                  No results found for "{searchTerm}"
                </div>
              ) : (
                <div className="max-h-96 overflow-y-auto py-2">
                  {(Object.keys(groupedResults) as SearchCategory[]).map(category => {
                    const items = groupedResults[category];
                    if (items.length === 0) return null;
                    
                    return (
                      <div key={category} className="mb-2 last:mb-0">
                        <div className="bg-slate-50/50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-slate-400">
                          {category}
                        </div>
                        {items.map(item => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              handleSearchSelect(item);
                            }}
                            className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                          >
                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-primary group-hover:bg-primary/10 transition-colors">
                              {item.icon ? <item.icon size={16} /> : (
                                <>
                                  {category === 'Pages' && <FileText size={16} />}
                                  {category === 'Rooms' && <Bed size={16} />}
                                  {category === 'Guests' && <User size={16} />}
                                </>
                              )}
                            </div>
                            <div className="flex-1 overflow-hidden">
                              <p className="truncate text-[15px] font-medium text-slate-900">{item.title}</p>
                              {item.subtitle && <p className="truncate text-[13px] text-slate-500">{item.subtitle}</p>}
                            </div>
                            {item.status && (
                              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                                {item.status}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center space-x-8">
          <div className="flex items-center space-x-6">
            
            {/* Notification Popover */}
            <div className="relative" ref={notifRef}>
              <button 
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className={cn(
                  "relative flex items-center rounded-full p-2 text-primary transition-opacity",
                  isNotifOpen ? "opacity-80 bg-primary/10" : "hover:opacity-80"
                )}
              >
                <Bell size={24} />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">
                    {unreadCount}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <div className="absolute right-0 mt-4 w-80 bg-white rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-outline-variant/20 z-50 overflow-hidden">
                  <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <h4 className="font-serif font-bold text-slate-900">{t('notifications')}</h4>
                    <button onClick={markAllRead} className="text-sm font-medium text-primary hover:underline">
                      {t('markAllRead')}
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-[15px] text-slate-500">{t('noNewNotifications')}</div>
                    ) : (
                      notifications.map(n => (
                        <div 
                          key={n.NotificationID} 
                          onClick={() => { if (!n.IsRead) markAsRead(n.NotificationID) }}
                          className={cn(
                            "p-4 border-b border-slate-50 last:border-0 transition-colors cursor-pointer",
                            n.IsRead ? "opacity-70 bg-white" : "bg-primary/5 border-l-2 border-l-primary hover:bg-primary/10"
                          )}
                        >
                          <p className="mb-1 text-[15px] font-bold text-slate-800">{n.Title}</p>
                          <p className="text-[15px] font-medium text-slate-600">{n.Message}</p>
                          <span className="mt-1 block text-xs uppercase tracking-wider text-slate-500">{timeAgo(n.CreatedAt)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            
            {/* Settings Button (Opens Modal) */}
            <button 
              onClick={() => setIsSettingsModalOpen(true)}
              aria-label={t('settings')}
              className="flex items-center rounded-full p-2 text-primary transition-opacity hover:opacity-80"
            >
              <Settings size={24} />
            </button>
          </div>

          {/* User Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button 
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center space-x-4 pl-8 border-l border-slate-200 hover:opacity-80 transition-opacity text-left"
            >
              <div className="text-right">
                <p className="text-base font-semibold text-slate-900">{displayName}</p>
                <p className={cn(
                  "text-xs font-bold uppercase tracking-widest",
                  isGuest ? "text-yellow-600" : "text-primary"
                )}>{profile.role}</p>
              </div>
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt="User avatar"
                  className="h-11 w-11 rounded-full object-cover ring-2 ring-primary/20"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-full ring-2",
                  isGuest ? "bg-gradient-to-br from-yellow-500 to-amber-700 ring-yellow-600/30" : "bg-slate-100 ring-primary/20"
                )}>
                  <User size={22} className={isGuest ? "text-white" : "text-slate-400"} />
                </div>
              )}
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-4 w-56 bg-white rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-outline-variant/20 py-2 z-50">
                <button 
                  onClick={() => { setProfileModalMode('view'); setIsProfileModalOpen(true); setIsProfileOpen(false); }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-[15px] text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <User size={16} className="text-slate-400" /> 
                  <span className="font-medium">{t('myAccount')}</span>
                </button>
                <button 
                  onClick={() => { setProfileModalMode('edit'); setIsProfileModalOpen(true); setIsProfileOpen(false); }} 
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-[15px] text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <Edit3 size={16} className="text-slate-400" /> 
                  <span className="font-medium">{t('editProfile')}</span>
                </button>
                <div className="h-px bg-slate-100 my-2"></div>
                <button 
                  onClick={() => { setIsLogoutAlertOpen(true); setIsProfileOpen(false); }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-[15px] text-red-600 transition-colors hover:bg-red-50"
                >
                  <LogOut size={16} className="text-red-500" /> 
                  <span className="font-medium">{t('logout')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Profile Modal */}
      <ProfileModal 
        isOpen={isProfileModalOpen} 
        onClose={() => setIsProfileModalOpen(false)} 
        initialMode={profileModalMode} 
      />

      {/* Settings Modal */}
      <SettingsModal 
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        onOpenProfile={(mode) => {
          setProfileModalMode(mode);
          setIsProfileModalOpen(true);
        }}
      />

      {/* Logout Confirmation Alert Dialog */}
      {isLogoutAlertOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
          <div className="animate-in fade-in rounded-xl bg-white p-6 shadow-2xl duration-200 w-full max-w-md">
            <h3 className="font-serif font-bold text-xl text-slate-900 mb-2">{t('areYouSure')}</h3>
            <p className="mb-6 text-[15px] text-slate-500">
              {isGuest ? t('logoutGuestMessage') : t('logoutAdminMessage')}
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setIsLogoutAlertOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-[15px] font-bold text-slate-600 transition-colors hover:bg-slate-100"
              >
                {t('cancel')}
              </button>
              <button 
                onClick={handleLogout}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-[15px] font-bold text-white shadow-sm transition-all hover:bg-red-700"
              >
                {t('yesLogOut')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
