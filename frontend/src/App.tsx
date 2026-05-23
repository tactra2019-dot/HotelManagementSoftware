import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  DoorOpen,
  BookOpen,
  LogIn,
  Clock,
  X,
} from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { StatCard } from './components/StatCard';
import { RevenueChart } from './components/RevenueChart';
import { BookingsTable } from './components/BookingsTable';
import { ConciergeCard } from './components/ConciergeCard';
import { HousekeepingCard } from './components/HousekeepingCard';
import { RoomInventory } from './components/RoomInventory';
import { AdminBookingManagement } from './components/AdminBookingManagement';
import { GuestServices } from './components/GuestServices';
import { GuestCRM } from './components/GuestCRM';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { HousekeepingTasks } from './components/HousekeepingTasks';
import { LoginPage } from './components/LoginPage';
import { Footer } from './components/Footer';
import { SupportModal } from './components/modals/SupportModal';
import { GuestLayout, GuestPortal, GuestInvoices } from './components/GuestLayout';
import { GuestBookRoom } from './components/GuestBookRoom';
import { GuestServiceRequest } from './components/GuestServiceRequest';
import { GuestCheckIn } from './components/GuestCheckIn';
import { GuestCheckOut } from './components/GuestCheckOut';
import { GuestPayments } from './components/GuestPayments';
import { I18nProvider, useI18n } from './contexts/I18nContext';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { UserProvider, useUser } from './contexts/UserContext';
import { API_SOCKET_URL, analyticsService, bookingService, dashboardService, roomService } from './services/api';
import { clearAuthStorage, getAuthToken, getStoredRole, isAdminRole } from './utils/authStorage';
import { formatCurrency } from './utils/currency';
import { io } from 'socket.io-client';

export type Page = 'Dashboard' | 'Room Inventory' | 'Booking Management' | 'Guest Services' | 'Concierge' | 'Housekeeping' | 'Analytics';

type DashboardRoomItem = {
  title: string;
  subtitle: string;
};

type RevenuePoint = {
  name: string;
  date: string;
  revenue: number;
  isFuture: boolean;
};

const toTitleCase = (value?: string) => {
  if (!value) return 'Unknown';
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

const mapRoomToDashboardItem = (room: any): DashboardRoomItem | null => {
  if (!room?.RoomNumber) {
    return null;
  }

  const roomType = toTitleCase(room?.RoomType?.TypeName);
  const roomStatus = toTitleCase(room?.Status);

  return {
    title: `Room ${room.RoomNumber}`,
    subtitle: `${roomType} - ${roomStatus}`,
  };
};

const extractApiData = (payload: any) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const formatDate = (value?: string) => {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const normalizeStatusLabel = (value?: string) => toTitleCase(value || '').replace(/\s/g, '-');

const mapBookingToTableRow = (booking: any) => ({
  name: booking?.Guest?.FullName || 'Guest',
  room: booking?.Room?.RoomNumber || 'N/A',
  type: booking?.Room?.RoomType?.TypeName || 'Room',
  checkIn: formatDate(booking?.CheckInDate),
  checkOut: formatDate(booking?.CheckOutDate),
  status: normalizeStatusLabel(booking?.Status),
});

const mapBookingToListItem = (booking: any): DashboardRoomItem => ({
  title: booking?.Guest?.FullName || 'Guest',
  subtitle: `Room ${booking?.Room?.RoomNumber || 'N/A'} - ${normalizeStatusLabel(booking?.Status)}`,
});

const mapRevenuePoint = (point: any): RevenuePoint => ({
  name: String(point?.day || ''),
  date: String(point?.date || ''),
  revenue: Number(point?.revenue || 0),
  isFuture: Boolean(point?.isFuture),
});

function DashboardHome() {
  const { baseCurrency } = useSettings();
  const { t } = useI18n();
  const [sheetData, setSheetData] = useState<{ title: string; type: string } | null>(null);
  const [availableRooms, setAvailableRooms] = useState<DashboardRoomItem[]>([]);
  const [bookedRooms, setBookedRooms] = useState<DashboardRoomItem[]>([]);
  const [checkIns, setCheckIns] = useState<DashboardRoomItem[]>([]);
  const [pendingBookings, setPendingBookings] = useState<DashboardRoomItem[]>([]);
  const [recentBookings, setRecentBookings] = useState<any[]>([]);
  const [revenueData, setRevenueData] = useState<RevenuePoint[]>([]);
  const [highestDayRevenue, setHighestDayRevenue] = useState(0);
  const [totalWeekRevenue, setTotalWeekRevenue] = useState(0);
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);
  const [roomsError, setRoomsError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      try {
        setIsLoadingRooms(true);
        setRoomsError(null);

        const [roomsPayload, bookingsPayload, recentPayload, checkinsPayload, revenuePayload] = await Promise.all([
          roomService.getRooms({ limit: 100 }) as any,
          bookingService.getBookings() as any,
          dashboardService.getRecentBookings() as any,
          dashboardService.getCheckinsToday() as any,
          analyticsService.getRevenueThisWeek() as any,
        ]);

        const dbRooms = extractApiData(roomsPayload);
        const dbBookings = extractApiData(bookingsPayload);
        const dbRecentBookings = extractApiData(recentPayload);
        const dbCheckins = extractApiData(checkinsPayload);

        if (!isMounted) {
          return;
        }

        const liveAvailableRooms = dbRooms
          .filter((room: any) => String(room?.Status || '').toUpperCase() === 'AVAILABLE')
          .map(mapRoomToDashboardItem)
          .filter((room: DashboardRoomItem | null): room is DashboardRoomItem => room !== null);

        const liveBookedRooms = dbRooms
          .filter((room: any) => ['RESERVED', 'OCCUPIED'].includes(String(room?.Status || '').toUpperCase()))
          .map(mapRoomToDashboardItem)
          .filter((room: DashboardRoomItem | null): room is DashboardRoomItem => room !== null);

        setAvailableRooms(liveAvailableRooms);
        setBookedRooms(liveBookedRooms);
        setCheckIns(dbCheckins.map(mapBookingToListItem));
        setPendingBookings(
          dbBookings
            .filter((booking: any) => String(booking?.Status || '').toUpperCase() === 'CONFIRMED')
            .map(mapBookingToListItem)
        );
        setRecentBookings(dbRecentBookings.map(mapBookingToTableRow));

        const revenueSeries = extractApiData(revenuePayload).map(mapRevenuePoint);
        const actualRevenueSeries = revenueSeries.filter((point) => !point.isFuture);
        const highestRevenue = actualRevenueSeries.reduce((highest, point) => Math.max(highest, point.revenue), 0);
        const weekRevenue = actualRevenueSeries.reduce((total, point) => total + point.revenue, 0);
        setRevenueData(revenueSeries);
        setHighestDayRevenue(highestRevenue);
        setTotalWeekRevenue(weekRevenue);

        if (dbRooms.length === 0) {
          setRoomsError('No rooms were returned from the database.');
        }
      } catch (error: any) {
        console.error('Failed to load dashboard rooms', error);

        if (!isMounted) {
          return;
        }

        const message = typeof error?.error === 'string' && error.error.includes('Not authorized')
          ? 'Your session expired while loading live room data. Please sign in again.'
          : error?.message || error?.error || 'Could not load live room data for the dashboard.';

        setRoomsError(message);
        setAvailableRooms([]);
        setBookedRooms([]);
        setCheckIns([]);
        setPendingBookings([]);
        setRecentBookings([]);
        setRevenueData([]);
        setHighestDayRevenue(0);
        setTotalWeekRevenue(0);
      } finally {
        if (isMounted) {
          setIsLoadingRooms(false);
        }
      }
    };

    loadDashboardData();

    const socket = io(API_SOCKET_URL);
    socket.on('bookingChanged', loadDashboardData);

    return () => {
      isMounted = false;
      socket.disconnect();
    };
  }, []);

  return (
    <>
      <div>
        <span className="text-primary text-xs uppercase tracking-widest block mb-2">{t('operationsOverview')}</span>
        <h2 className="text-4xl font-serif font-bold text-on-surface">{t('mainDashboard')}</h2>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={DoorOpen}
          value={availableRooms.length.toString().padStart(2, '0')}
          label={t('availableRooms')}
          subValue={isLoadingRooms ? t('syncingDatabase') : t('liveInventoryValue')}
          onClick={() => setSheetData({ title: t('availableRoomsList'), type: 'available' })}
        />
        <StatCard
          icon={BookOpen}
          value={bookedRooms.length.toString().padStart(2, '0')}
          label={t('bookedRooms')}
          subValue={roomsError ? t('liveRoomSyncAttention') : t('reservedOrOccupiedNow')}
          onClick={() => setSheetData({ title: t('bookedRoomsList'), type: 'booked' })}
        />
        <StatCard
          icon={LogIn}
          value={checkIns.length.toString().padStart(2, '0')}
          label={t('currentCheckIns')}
          subValue={t('today')}
          onClick={() => setSheetData({ title: t('currentCheckIns'), type: 'checkins' })}
        />
        <StatCard
          icon={Clock}
          value={pendingBookings.length.toString().padStart(2, '0')}
          label={t('pendingBookings')}
          subValue={t('confirmed')}
          isAlert
          onClick={() => setSheetData({ title: t('pendingBookings'), type: 'pending' })}
        />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <RevenueChart
            data={revenueData}
            highestDay={formatCurrency(highestDayRevenue, baseCurrency)}
            totalWeek={formatCurrency(totalWeekRevenue, baseCurrency)}
          />
        </div>
        <div className="lg:col-span-2">
          <BookingsTable bookings={recentBookings} />
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <ConciergeCard />
        <HousekeepingCard />
      </section>

      {roomsError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {roomsError}
        </div>
      )}

      {sheetData && (
        <div className="fixed inset-0 z-[200] flex justify-end bg-slate-900/40 backdrop-blur-sm" onClick={() => setSheetData(null)}>
          <div
            className="w-full max-w-md bg-slate-900 h-full shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col border-l border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-6 border-b border-slate-800 flex justify-between items-center bg-slate-900">
              <h3 className="font-serif font-bold text-xl text-white">{sheetData.title}</h3>
              <button onClick={() => setSheetData(null)} className="text-slate-400 hover:text-white transition-colors p-2 rounded-full hover:bg-slate-800">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-4 bg-slate-900">
              {sheetData.type === 'available' && (
                <ul className="space-y-3">
                  {isLoadingRooms ? (
                    <li className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                      <p className="text-sm text-slate-400">{t('loadingAvailableRooms')}</p>
                    </li>
                  ) : availableRooms.length === 0 ? (
                    <li className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                      <p className="text-sm text-slate-400">{t('noAvailableRoomsDb')}</p>
                    </li>
                  ) : (
                    availableRooms.map((item, i) => (
                      <li key={i} className="p-4 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-primary/50 transition-colors cursor-pointer">
                        <p className="text-primary font-bold text-lg">{item.title}</p>
                        <p className="text-sm text-slate-400">{item.subtitle}</p>
                      </li>
                    ))
                  )}
                </ul>
              )}
              {sheetData.type === 'booked' && (
                <ul className="space-y-3">
                  {isLoadingRooms ? (
                    <li className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                      <p className="text-sm text-slate-400">{t('loadingBookedRooms')}</p>
                    </li>
                  ) : bookedRooms.length === 0 ? (
                    <li className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                      <p className="text-sm text-slate-400">{t('noBookedRoomsDb')}</p>
                    </li>
                  ) : (
                    bookedRooms.map((item, i) => (
                      <li key={i} className="p-4 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-primary/50 transition-colors cursor-pointer">
                        <p className="text-primary font-bold text-lg">{item.title}</p>
                        <p className="text-sm text-slate-400">{item.subtitle}</p>
                      </li>
                    ))
                  )}
                </ul>
              )}
              {sheetData.type === 'checkins' && (
                <ul className="space-y-3">
                  {checkIns.length === 0 ? (
                    <li className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                      <p className="text-sm text-slate-400">{t('noCheckInsToday')}</p>
                    </li>
                  ) : checkIns.map((item, i) => (
                    <li key={i} className="p-4 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-primary/50 transition-colors cursor-pointer">
                      <p className="text-primary font-bold text-lg">{item.title}</p>
                      <p className="text-sm text-slate-400">{item.subtitle}</p>
                    </li>
                  ))}
                </ul>
              )}
              {sheetData.type === 'pending' && (
                <ul className="space-y-3">
                  {pendingBookings.length === 0 ? (
                    <li className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                      <p className="text-sm text-slate-400">{t('noConfirmedBookingsAction')}</p>
                    </li>
                  ) : pendingBookings.map((item, i) => (
                    <li key={i} className="p-4 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-primary/50 transition-colors cursor-pointer">
                      <p className="text-primary font-bold text-lg">{item.title}</p>
                      <p className="text-sm text-slate-400">{item.subtitle}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isSupportOpen, setIsSupportOpen] = useState(false);

  let activePage: Page = 'Dashboard';
  if (location.pathname.includes('/room-inventory') || location.pathname.includes('/rooms/')) activePage = 'Room Inventory';
  else if (location.pathname.includes('/booking-management')) activePage = 'Booking Management';
  else if (location.pathname.includes('/guest-services') || location.pathname.includes('/guests/')) activePage = 'Guest Services';
  else if (location.pathname.includes('/concierge')) activePage = 'Concierge';
  else if (location.pathname.includes('/housekeeping')) activePage = 'Housekeeping';
  else if (location.pathname.includes('/analytics')) activePage = 'Analytics';

  const handlePageChange = (page: Page) => {
    switch (page) {
      case 'Dashboard': navigate('/dashboard'); break;
      case 'Room Inventory': navigate('/room-inventory'); break;
      case 'Booking Management': navigate('/booking-management'); break;
      case 'Guest Services': navigate('/guest-services'); break;
      case 'Concierge': navigate('/concierge'); break;
      case 'Housekeeping': navigate('/housekeeping'); break;
      case 'Analytics': navigate('/analytics'); break;
    }
  };

  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar
        activePage={activePage}
        onPageChange={handlePageChange}
        onSupportClick={() => setIsSupportOpen(true)}
      />

      <main className="flex-1 ml-64 min-h-screen min-w-0 flex flex-col">
        <TopBar />

        <div className="min-w-0 p-12 space-y-12 flex-1">
          <Outlet />
        </div>

        <Footer />
      </main>

      <SupportModal isOpen={isSupportOpen} onClose={() => setIsSupportOpen(false)} />
    </div>
  );
}

const ProtectedRoute = () => {
  const location = useLocation();
  const { currentUser, isProfileLoading } = useUser();
  const token = getAuthToken();
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  if (isProfileLoading) {
    return null;
  }

  const role = currentUser?.role || getStoredRole();
  if (!role) {
    clearAuthStorage();
    return <Navigate to="/login" replace />;
  }

  const isGuestPortalPath = location.pathname === '/guest' || location.pathname.startsWith('/guest/');

  if (!isAdminRole(role) && !isGuestPortalPath) {
    return <Navigate to="/guest/portal" replace />;
  }
  if (isAdminRole(role) && isGuestPortalPath) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
};

export default function App() {
  return (
    <UserProvider>
      <SettingsProvider>
        <I18nProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LoginPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/dashboard" element={<DashboardHome />} />
                  <Route path="/room-inventory" element={<RoomInventory />} />
                  <Route path="/booking-management" element={<AdminBookingManagement />} />
                  <Route path="/guest-services" element={<GuestServices />} />
                  <Route path="/concierge" element={<GuestCRM />} />
                  <Route path="/housekeeping" element={<HousekeepingTasks />} />
                  <Route path="/analytics" element={<AnalyticsDashboard />} />
                  <Route path="/rooms/:id" element={<RoomInventory />} />
                  <Route path="/guests/:id" element={<GuestServices />} />
                </Route>

                <Route path="/guest" element={<GuestLayout />}>
                  <Route path="portal" element={<GuestPortal />} />
                  <Route path="book" element={<GuestBookRoom />} />
                  <Route path="services" element={<GuestServiceRequest />} />
                  <Route path="invoices" element={<GuestInvoices />} />
                  <Route path="check-in" element={<GuestCheckIn />} />
                  <Route path="check-out" element={<GuestCheckOut />} />
                  <Route path="payments" element={<GuestPayments />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </I18nProvider>
      </SettingsProvider>
    </UserProvider>
  );
}
