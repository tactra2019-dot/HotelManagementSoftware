import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Settings, Check, User, Edit3, LogOut, X, Bed, FileText, Sparkles, Users, BarChart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser } from '../contexts/UserContext';
import { ProfileModal } from './ProfileModal';
import { SettingsModal } from './modals/SettingsModal';
import { notificationService } from '../services/api';
import { io } from 'socket.io-client';

const API_URL = (import.meta as any).env.VITE_API_URL || '';

// --- Mock Search Index ---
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

const SEARCH_INDEX: SearchItem[] = [
  { id: 'p1', category: 'Pages', title: 'Dashboard', path: '/dashboard', icon: BarChart },
  { id: 'p2', category: 'Pages', title: 'Room Inventory', path: '/room-inventory', icon: Bed },
  { id: 'p3', category: 'Pages', title: 'Guest Services', path: '/guest-services', icon: Users },
  { id: 'p4', category: 'Pages', title: 'Concierge', path: '/concierge', icon: Bell },
  { id: 'p5', category: 'Pages', title: 'Housekeeping Dashboard', path: '/housekeeping', icon: Sparkles },
  { id: 'p6', category: 'Pages', title: 'Analytics', path: '/analytics', icon: FileText },
  
  { id: 'r1', category: 'Rooms', title: 'Room 101 - Standard', path: '/rooms/101', status: 'Available', icon: Bed },
  { id: 'r2', category: 'Rooms', title: 'Room 204 - Superior', path: '/rooms/204', status: 'Occupied', icon: Bed },
  { id: 'r3', category: 'Rooms', title: 'Room 305 - Suite', path: '/rooms/305', status: 'Inspected', icon: Bed },
  { id: 'r4', category: 'Rooms', title: 'Room 402 - Penthouse', path: '/rooms/402', status: 'Cleaning', icon: Bed },
  { id: 'r5', category: 'Rooms', title: 'Room 501 - Deluxe', path: '/rooms/501', status: 'Maintenance', icon: Bed },

  { id: 'g1', category: 'Guests', title: 'Nguyen Van An', path: '/guests/nguyen-van-an', status: 'Checked-in', subtitle: 'Room 301', icon: User },
  { id: 'g2', category: 'Guests', title: 'Sarah Jenkins', path: '/guests/sarah-jenkins', status: 'Checked-out', subtitle: 'Room 105', icon: User },
  { id: 'g3', category: 'Guests', title: 'Marco Rossi', path: '/guests/marco-rossi', status: 'Confirmed', subtitle: 'Room 402', icon: User },
  { id: 'g4', category: 'Guests', title: 'Li Wei', path: '/guests/li-wei', status: 'Checked-out', subtitle: 'Room 212', icon: User },
  { id: 'g5', category: 'Guests', title: 'Michael Scott', path: '/guests/michael-scott', status: 'Arriving Today', subtitle: 'Room 302', icon: User },
];

export function TopBar() {
  const navigate = useNavigate();
  const { profile, clearCurrentUser } = useUser();

  // Search State
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Notifications State
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    // Initial fetch
    fetchNotifications();

    // Socket Setup - Temporarily disabled due to missing backend implementation
    /*
    const socket = io(API_URL);
    socket.on('newNotification', (newNotification) => {
      setNotifications(prev => [newNotification, ...prev]);
    });

    return () => {
      socket.disconnect();
    };
    */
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

  const markAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(notifications.map(n => ({ ...n, IsRead: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const markAsRead = async (id: number) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications(notifications.map(n => n.NotificationID === id ? { ...n, IsRead: true } : n));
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

  // Filter Logic
  const filteredResults = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const lowerQuery = searchTerm.toLowerCase();
    return SEARCH_INDEX.filter(item => 
      item.title.toLowerCase().includes(lowerQuery) || 
      item.subtitle?.toLowerCase().includes(lowerQuery) ||
      item.status?.toLowerCase().includes(lowerQuery)
    );
  }, [searchTerm]);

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
    navigate('/');
  };

  const handleSearchSelect = (item: SearchItem) => {
    setIsSearchOpen(false);
    setSearchTerm('');
    if (item.path) {
      navigate(item.path);
    }
  };

  const isGuest = profile.role === 'GUEST';
  const displayName = profile.name || profile.username;

  return (
    <>
      <header className="h-20 bg-white/80 backdrop-blur-xl border-b border-slate-200/15 flex items-center justify-between px-12 sticky top-0 z-40">
        <div className="relative w-96" ref={searchRef}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-outline w-5 h-5" />
          <input
            type="text"
            placeholder="Search rooms, guests, bookings..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsSearchOpen(true);
            }}
            onFocus={() => setIsSearchOpen(true)}
            className="w-full pl-10 pr-4 py-2 bg-transparent border-none focus:outline-none text-sm text-on-surface-variant focus:ring-2 focus:ring-primary/20 rounded-lg transition-all"
          />
          
          {/* Search Dropdown */}
          {isSearchOpen && searchTerm.trim() !== '' && (
            <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-outline-variant/20 overflow-hidden z-50">
              {filteredResults.length === 0 ? (
                <div className="p-4 text-center text-sm text-slate-500">
                  No results found for "{searchTerm}"
                </div>
              ) : (
                <div className="max-h-96 overflow-y-auto py-2">
                  {(Object.keys(groupedResults) as SearchCategory[]).map(category => {
                    const items = groupedResults[category];
                    if (items.length === 0) return null;
                    
                    return (
                      <div key={category} className="mb-2 last:mb-0">
                        <div className="px-4 py-1.5 text-[10px] uppercase tracking-widest font-bold text-slate-400 bg-slate-50/50">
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
                            className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center gap-3 transition-colors group"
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
                              <p className="text-sm font-medium text-slate-900 truncate">{item.title}</p>
                              {item.subtitle && <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>}
                            </div>
                            {item.status && (
                              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-full">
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
                  "relative text-primary transition-opacity flex items-center p-1 rounded-full",
                  isNotifOpen ? "opacity-80 bg-primary/10" : "hover:opacity-80"
                )}
              >
                <Bell size={22} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-primary text-on-primary text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <div className="absolute right-0 mt-4 w-80 bg-white rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-outline-variant/20 z-50 overflow-hidden">
                  <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <h4 className="font-serif font-bold text-slate-900">Notifications</h4>
                    <button onClick={markAllRead} className="text-xs text-primary font-medium hover:underline">
                      Mark all as read
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-sm text-slate-500">No new notifications</div>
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
                          <p className="text-sm text-slate-800 font-bold mb-1">{n.Title}</p>
                          <p className="text-sm text-slate-600 font-medium">{n.Message}</p>
                          <span className="text-[10px] text-slate-500 mt-1 block uppercase tracking-wider">{timeAgo(n.CreatedAt)}</span>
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
              className="text-primary hover:opacity-80 transition-opacity flex items-center p-1 rounded-full"
            >
              <Settings size={22} />
            </button>
          </div>

          {/* User Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button 
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center space-x-4 pl-8 border-l border-slate-200 hover:opacity-80 transition-opacity text-left"
            >
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900">{displayName}</p>
                <p className={cn(
                  "text-[10px] uppercase tracking-widest font-bold",
                  isGuest ? "text-yellow-600" : "text-primary"
                )}>{profile.role}</p>
              </div>
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt="User avatar"
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/20"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center ring-2",
                  isGuest ? "bg-gradient-to-br from-yellow-500 to-amber-700 ring-yellow-600/30" : "bg-slate-100 ring-primary/20"
                )}>
                  <User size={20} className={isGuest ? "text-white" : "text-slate-400"} />
                </div>
              )}
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-4 w-56 bg-white rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-outline-variant/20 py-2 z-50">
                <button 
                  onClick={() => { setProfileModalMode('view'); setIsProfileModalOpen(true); setIsProfileOpen(false); }}
                  className="w-full px-4 py-2.5 text-sm text-left flex items-center gap-3 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <User size={16} className="text-slate-400" /> 
                  <span className="font-medium">My Account</span>
                </button>
                <button 
                  onClick={() => { setProfileModalMode('edit'); setIsProfileModalOpen(true); setIsProfileOpen(false); }} 
                  className="w-full px-4 py-2.5 text-sm text-left flex items-center gap-3 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Edit3 size={16} className="text-slate-400" /> 
                  <span className="font-medium">Edit Profile</span>
                </button>
                <div className="h-px bg-slate-100 my-2"></div>
                <button 
                  onClick={() => { setIsLogoutAlertOpen(true); setIsProfileOpen(false); }}
                  className="w-full px-4 py-2.5 text-sm text-left flex items-center gap-3 text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut size={16} className="text-red-500" /> 
                  <span className="font-medium">Logout</span>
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
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="font-serif font-bold text-xl text-slate-900 mb-2">Are you absolutely sure?</h3>
            <p className="text-sm text-slate-500 mb-6">
              You will be logged out of the admin dashboard and need to sign in again.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setIsLogoutAlertOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors border border-slate-200"
              >
                Cancel
              </button>
              <button 
                onClick={handleLogout}
                className="px-4 py-2 rounded-lg text-sm font-bold bg-red-600 text-white hover:bg-red-700 shadow-sm transition-all"
              >
                Yes, log out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
