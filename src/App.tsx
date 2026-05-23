import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  DoorOpen, 
  BookOpen, 
  LogIn, 
  Clock,
  X
} from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { StatCard } from './components/StatCard';
import { RevenueChart } from './components/RevenueChart';
import { BookingsTable } from './components/BookingsTable';
import { ConciergeCard } from './components/ConciergeCard';
import { HousekeepingCard } from './components/HousekeepingCard';
import { RoomInventory } from './components/RoomInventory';
import { GuestServices } from './components/GuestServices';
import { GuestCRM } from './components/GuestCRM';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { HousekeepingTasks } from './components/HousekeepingTasks';
import { LoginPage } from './components/LoginPage';
import { Footer } from './components/Footer';
import { clearAuthStorage, getAuthToken, getStoredRole } from './utils/authStorage';

export type Page = 'Dashboard' | 'Room Inventory' | 'Guest Services' | 'Concierge' | 'Housekeeping' | 'Analytics';

const mockDashboardData = {
  lists: {
    availableRooms: [
      { title: 'Room 101', subtitle: 'Standard • Cleaned' },
      { title: 'Room 305', subtitle: 'Suite • Inspected' },
      { title: 'Room 402', subtitle: 'Penthouse • Cleaned' },
    ],
    bookedRooms: [
      { title: 'Room 204', subtitle: 'Occupied • Checkout: Tomorrow' },
      { title: 'Room 501', subtitle: 'Occupied • Checkout: Oct 28' },
    ],
    checkIns: [
      { title: 'Michael Scott', subtitle: 'ETA: 14:00 • Room 302' },
      { title: 'Dwight Schrute', subtitle: 'ETA: 15:30 • Room 303' },
    ],
    pendingBookings: [
      { title: 'Jim Halpert', subtitle: 'Awaiting Deposit • Oct 30' },
      { title: 'Pam Beesly', subtitle: 'Missing ID • Nov 02' },
    ]
  },
  statsSubValues: {
    availableRooms: "Total Units: 60",
    bookedRooms: "+12% VS LY",
    currentCheckIns: "Today",
    pendingBookings: "Action Required"
  },
  revenue: {
    chartData: [
      { name: 'Mon', revenue: 1500 },
      { name: 'Tue', revenue: 2100 },
      { name: 'Wed', revenue: 1800 },
      { name: 'Thu', revenue: 2840 },
      { name: 'Fri', revenue: 2300 },
      { name: 'Sat', revenue: 3100 },
      { name: 'Sun', revenue: 2600 },
    ],
    highestDay: "$2,840",
    totalWeek: "$14,520"
  },
  recentBookings: [
    { name: 'Nguyen Van An', room: '301', type: 'Deluxe', checkIn: 'Oct 24, 2023', checkOut: 'Oct 28, 2023', status: 'Confirmed' },
    { name: 'Sarah Jenkins', room: '105', type: 'Penthouse', checkIn: 'Oct 22, 2023', checkOut: 'Oct 25, 2023', status: 'Checked-Out' },
    { name: 'Marco Rossi', room: '402', type: 'Executive Suite', checkIn: 'Oct 25, 2023', checkOut: 'Oct 30, 2023', status: 'Confirmed' },
    { name: 'Li Wei', room: '212', type: 'Standard', checkIn: 'Oct 20, 2023', checkOut: 'Oct 24, 2023', status: 'Checked-Out' },
  ]
};

function DashboardHome() {
  const [sheetData, setSheetData] = useState<{ title: string, type: string } | null>(null);

  return (
    <>
      {/* Header */}
      <div>
        <span className="text-primary text-xs uppercase tracking-widest block mb-2">Operations Overview</span>
        <h2 className="text-4xl font-serif font-bold text-on-surface">Main Dashboard</h2>
      </div>

      {/* Stats Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={DoorOpen} 
          value={mockDashboardData.lists.availableRooms.length.toString().padStart(2, '0')} 
          label="Available Rooms" 
          subValue={mockDashboardData.statsSubValues.availableRooms} 
          onClick={() => setSheetData({ title: 'Available Rooms List', type: 'available' })}
        />
        <StatCard 
          icon={BookOpen} 
          value={mockDashboardData.lists.bookedRooms.length.toString().padStart(2, '0')} 
          label="Booked Rooms" 
          subValue={mockDashboardData.statsSubValues.bookedRooms} 
          onClick={() => setSheetData({ title: 'Booked Rooms List', type: 'booked' })}
        />
        <StatCard 
          icon={LogIn} 
          value={mockDashboardData.lists.checkIns.length.toString().padStart(2, '0')} 
          label="Current Check-ins" 
          subValue={mockDashboardData.statsSubValues.currentCheckIns} 
          onClick={() => setSheetData({ title: 'Current Check-ins', type: 'checkins' })}
        />
        <StatCard 
          icon={Clock} 
          value={mockDashboardData.lists.pendingBookings.length.toString().padStart(2, '0')} 
          label="Pending Bookings" 
          subValue={mockDashboardData.statsSubValues.pendingBookings} 
          isAlert 
          onClick={() => setSheetData({ title: 'Pending Bookings', type: 'pending' })}
        />
      </section>

      {/* Main Content Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <RevenueChart 
            data={mockDashboardData.revenue.chartData}
            highestDay={mockDashboardData.revenue.highestDay}
            totalWeek={mockDashboardData.revenue.totalWeek}
          />
        </div>
        <div className="lg:col-span-2">
          <BookingsTable bookings={mockDashboardData.recentBookings} />
        </div>
      </section>

      {/* Bottom Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <ConciergeCard />
        <HousekeepingCard />
      </section>

      {/* Slide-out Sheet */}
      {sheetData && (
        <div className="fixed inset-0 z-[200] flex justify-end bg-slate-900/40 backdrop-blur-sm" onClick={() => setSheetData(null)}>
          <div 
            className="w-full max-w-md bg-slate-900 h-full shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col border-l border-slate-800"
            onClick={e => e.stopPropagation()}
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
                   {mockDashboardData.lists.availableRooms.map((item, i) => (
                     <li key={i} className="p-4 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-primary/50 transition-colors cursor-pointer">
                       <p className="text-primary font-bold text-lg">{item.title}</p>
                       <p className="text-sm text-slate-400">{item.subtitle}</p>
                     </li>
                   ))}
                 </ul>
               )}
               {sheetData.type === 'booked' && (
                 <ul className="space-y-3">
                   {mockDashboardData.lists.bookedRooms.map((item, i) => (
                     <li key={i} className="p-4 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-primary/50 transition-colors cursor-pointer">
                       <p className="text-primary font-bold text-lg">{item.title}</p>
                       <p className="text-sm text-slate-400">{item.subtitle}</p>
                     </li>
                   ))}
                 </ul>
               )}
               {sheetData.type === 'checkins' && (
                 <ul className="space-y-3">
                   {mockDashboardData.lists.checkIns.map((item, i) => (
                     <li key={i} className="p-4 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-primary/50 transition-colors cursor-pointer">
                       <p className="text-primary font-bold text-lg">{item.title}</p>
                       <p className="text-sm text-slate-400">{item.subtitle}</p>
                     </li>
                   ))}
                 </ul>
               )}
               {sheetData.type === 'pending' && (
                 <ul className="space-y-3">
                   {mockDashboardData.lists.pendingBookings.map((item, i) => (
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

import { SupportModal } from './components/modals/SupportModal';

function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isSupportOpen, setIsSupportOpen] = useState(false);

  let activePage: Page = 'Dashboard';
  if (location.pathname.includes('/room-inventory') || location.pathname.includes('/rooms/')) activePage = 'Room Inventory';
  else if (location.pathname.includes('/guest-services') || location.pathname.includes('/guests/')) activePage = 'Guest Services';
  else if (location.pathname.includes('/concierge')) activePage = 'Concierge';
  else if (location.pathname.includes('/housekeeping')) activePage = 'Housekeeping';
  else if (location.pathname.includes('/analytics')) activePage = 'Analytics';

  const handlePageChange = (page: Page) => {
    switch (page) {
      case 'Dashboard': navigate('/dashboard'); break;
      case 'Room Inventory': navigate('/room-inventory'); break;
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
      
      <main className="flex-1 ml-64 min-h-screen flex flex-col">
        <TopBar />
        
        <div className="p-12 space-y-12 flex-1">
          <Outlet />
        </div>

        <Footer />
      </main>

      <SupportModal isOpen={isSupportOpen} onClose={() => setIsSupportOpen(false)} />
    </div>
  );
}

import { GuestLayout, GuestPortal, GuestInvoices } from './components/GuestLayout';
import { GuestBookRoom } from './components/GuestBookRoom';
import { GuestServiceRequest } from './components/GuestServiceRequest';
import { GuestCheckIn } from './components/GuestCheckIn';
import { GuestCheckOut } from './components/GuestCheckOut';
import { GuestPayments } from './components/GuestPayments';
import { UserProvider, useUser } from './contexts/UserContext';

const ProtectedRoute = () => {
  const location = useLocation();
  const { currentUser, isProfileLoading } = useUser();
  const token = getAuthToken();
  if (!token) {
    return <Navigate to="/" replace />;
  }
  if (isProfileLoading) {
    return null;
  }

  const role = currentUser?.role || getStoredRole();
  if (!role) {
    clearAuthStorage();
    return <Navigate to="/" replace />;
  }

  if (role === 'GUEST' && !location.pathname.startsWith('/guest')) {
    return <Navigate to="/guest/portal" replace />;
  }
  if (role === 'ADMIN' && location.pathname.startsWith('/guest')) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
};

export default function App() {
  return (
    <UserProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<DashboardHome />} />
              <Route path="/room-inventory" element={<RoomInventory />} />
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
    </UserProvider>
  );
}
