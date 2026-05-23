import axios from 'axios';
import { clearAuthStorage, getAuthToken } from '../utils/authStorage';

export const API_BASE_URL = (import.meta as any).env.VITE_API_URL || 'http://localhost:5000/api';
export const API_SOCKET_URL = API_BASE_URL.replace(/\/api\/?$/, '');

// Central API Configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request Interceptor: Attach Auth Token
api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response Interceptor: Global Error Handling & Data Extraction
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.message || error.response?.data?.error || error.message;
    if (error.response?.status === 401) {
      clearAuthStorage();
    }
    // Log API error globally (could be wired to a Toast/Snackbar system)
    console.error('API Error:', message);
    return Promise.reject(error.response?.data || error);
  }
);

export const authService = {
  login: (data: { email: string; password: string; loginType: 'ADMIN' | 'GUEST' }) =>
    api.post('/auth/login', data),
  register: (data: {
    FullName: string;
    DateOfBirth: string;
    Email: string;
    Username: string;
    PhoneNumber: string;
    IdentityNumber: string;
    Address: string;
    Password: string;
    ConfirmPassword: string;
  }) =>
    api.post('/auth/register', data),
};

// Room Service Endpoints
export const roomService = {
  getRooms: (params?: Record<string, any>) => 
    api.get('/rooms', { params }),
    
  getRoomById: (id: string | number) => 
    api.get(`/rooms/${id}`),
    
  updateRoom: (id: string | number, data: any) => {
    const isFormData = data instanceof FormData;
    const payload = isFormData || data?.pricePerNight === undefined
      ? data
      : { ...data, price: data.pricePerNight };

    return api.put(`/rooms/${id}`, payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined
    });
  },
  
  updateRoomStatus: (id: string | number, status: string) => 
    api.put(`/rooms/${id}/status`, { status }),
    
  createRoom: (data: any) => 
    api.post('/rooms', data),
    
  deleteRoom: (id: string | number) => 
    api.delete(`/rooms/${id}`)
};

// User / Profile Service Endpoints
export const userService = {
  getMe: () => api.get('/users/me'),
  updateProfile: (data: any) => {
    const isFormData = data instanceof FormData;
    return api.put(`/users/me`, data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined
    });
  },
  changePassword: (data: any) =>
    api.put(`/users/password`, data)
};

export const notificationService = {
  getNotifications: () => api.get('/notifications'),
  markAsRead: (id: number) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
};

export const supportService = {
  getMyTickets: () =>
    api.get('/support/my'),
  createTicket: (data: { issueType: string; subject: string; message: string }) =>
    api.post('/support', data),
  getAdminTickets: (params?: Record<string, any>) =>
    api.get('/admin/support-tickets', { params }),
  getAdminTicketById: (id: string | number) =>
    api.get(`/admin/support-tickets/${id}`),
  updateAdminTicketStatus: (id: string | number, status: string) =>
    api.put(`/admin/support-tickets/${id}/status`, { status }),
  replyToAdminTicket: (id: string | number, adminReply: string) =>
    api.put(`/admin/support-tickets/${id}/reply`, { adminReply }),
  deleteAdminTicket: (id: string | number) =>
    api.delete(`/admin/support-tickets/${id}`),
};

export const guestPortalService = {
  getAvailableRooms: () => api.get('/guest/rooms/available'),
  getMyStay: () => api.get('/guest/my-stay'),
  createBooking: (data: any) => api.post('/guest/bookings', data),
  getInvoices: () => api.get('/guest/invoices'),
  getServiceRequests: () => api.get('/guest/service-requests'),
  createServiceRequest: (data: any) => api.post('/guest/service-requests', data),
  getSupportTickets: () => api.get('/support/my'),
  createSupportTicket: (data: { issueType: string; subject: string; message: string }) => api.post('/support', data),
  getCheckIn: () => api.get('/guest/check-in'),
  getPaymentDue: () => api.get('/guest/payments/due'),
  payInvoices: (data: {
    invoiceIds: Array<string | number>;
    paymentMethod: 'ONLINE_PAYMENT' | 'CARD' | 'CASH';
    cardLast4?: string;
  }) => api.post('/guest/payments/pay', data),
};

export const settingsService = {
  getSettings: () => api.get('/settings/me'),
  updateSettings: (data: any) => api.put('/settings/me', data),
  getMySettings: () => api.get('/settings/me'),
  updateMySettings: (data: any) => api.put('/settings/me', data)
};

// Booking Service Endpoints
export const bookingService = {
  getBookings: () => api.get('/bookings'),
  getMyBookings: () => api.get('/bookings/me'),
  createBooking: (data: any) => api.post('/bookings', data),
  checkIn: (id: string | number) => api.put(`/bookings/${id}/checkin`),
  checkout: (id: string | number) => api.put(`/bookings/${id}/checkout`),
  updateStatus: (id: string | number, status: string) => api.put(`/bookings/${id}/status`, { status }),
};

export const adminBookingService = {
  getBookings: (params?: Record<string, any>) => api.get('/admin/bookings', { params }),
  getBookingById: (id: string | number) => api.get(`/admin/bookings/${id}`),
  updateStatus: (id: string | number, status: string) => api.put(`/admin/bookings/${id}/status`, { status }),
  deleteBooking: (id: string | number) => api.delete(`/admin/bookings/${id}`),
};

export const serviceRequestService = {
  getRequests: () => api.get('/services'),
  getMyRequests: () => api.get('/services/me'),
  getHousekeepingRequests: () => api.get('/services/housekeeping'),
  createRequest: (data: any) => api.post('/services', data),
  updateRequest: (id: string | number, data: any) => api.put(`/services/${id}`, data),
  completeRequest: (id: string | number) => api.put(`/services/${id}/complete`),
};

export const invoiceService = {
  getInvoices: () => api.get('/invoices'),
  getMyInvoices: () => api.get('/invoices/me'),
  getSummary: () => api.get('/invoices/summary'),
  updateInvoice: (id: string | number, data: any) => api.put(`/invoices/${id}`, data),
  markPaid: (id: string | number, paymentMethod: string) => api.put(`/invoices/${id}/pay`, { paymentMethod }),
};

export const guestService = {
  getGuests: (params?: Record<string, any>) => api.get('/guests', { params }),
  getMyGuestProfile: () => api.get('/guests/me'),
  createGuest: (data: any) => api.post('/guests', data),
  updateGuest: (id: string | number, data: any) => api.put(`/guests/${id}`, data),
};

export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
  getRoomOverview: () => api.get('/dashboard/room-overview'),
  getRecentBookings: () => api.get('/dashboard/recent-bookings'),
  getCheckinsToday: () => api.get('/dashboard/checkins-today'),
  getConciergePriority: () => api.get('/dashboard/concierge-priority'),
  assignConciergePriority: (id: string | number) => api.patch(`/dashboard/concierge-priority/${id}/assign`),
  dismissConciergePriority: (id: string | number) => api.patch(`/dashboard/concierge-priority/${id}/dismiss`),
  getHousekeepingStatus: () => api.get('/dashboard/housekeeping-status'),
};

export const analyticsService = {
  getRevenueThisWeek: () => api.get('/analytics/revenue-this-week'),
  getRevenueLast7Days: () => api.get('/analytics/revenue-this-week'),
};

export default api;
