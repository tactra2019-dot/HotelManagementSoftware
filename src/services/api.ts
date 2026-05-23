import axios from 'axios';
import { clearAuthStorage, getAuthToken } from '../utils/authStorage';

// Central API Configuration
const api = axios.create({
  baseURL: (import.meta as any).env.VITE_API_URL || '/api',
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
    if (error.response?.status === 401) {
      clearAuthStorage();
    }
    // Log API error globally (could be wired to a Toast/Snackbar system)
    console.error('API Error:', error.response?.data?.message || error.message);
    return Promise.reject(error.response?.data || error);
  }
);

export const authService = {
  login: (data: { username: string; password: string }) =>
    api.post('/auth/login', data),
};

// Room Service Endpoints
export const roomService = {
  getRooms: (params?: Record<string, any>) => 
    api.get('/rooms', { params }),
    
  getRoomById: (id: string | number) => 
    api.get(`/rooms/${id}`),
    
  updateRoom: (id: string | number, data: any) => {
    const isFormData = data instanceof FormData;
    return api.put(`/rooms/${id}`, data, {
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
  createTicket: (data: { subject: string; message: string }) => 
    api.post('/support', data)
};

export const settingsService = {
  getSettings: () => api.get('/settings'),
  updateSettings: (data: any) => api.put('/settings', data)
};

export default api;
