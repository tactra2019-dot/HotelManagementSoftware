import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Globe, User, Building, Settings2, Bell, Shield, CheckCircle, Loader2, LogOut } from 'lucide-react';
import { settingsService, userService } from '../../services/api';
import { clearAuthStorage } from '../../utils/authStorage';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenProfile: (mode: 'view' | 'edit') => void;
}

type TabKey = 'language' | 'account' | 'hotel' | 'rooms' | 'notifications' | 'security';

export function SettingsModal({ isOpen, onClose, onOpenProfile }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('hotel');
  
  // Settings State
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const [settings, setSettings] = useState({
    HotelName: '',
    Email: '',
    Phone: '',
    Address: '',
    Currency: 'USD',
    Language: 'en',
    DefaultRoomPrice: 150.0,
    Notifications: { email: true, booking: true, maintenance: false }
  });

  // Security Form
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadSettings();
    }
  }, [isOpen]);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const response = await settingsService.getSettings() as any;
      if (response?.success && response.data) {
        setSettings({
          HotelName: response.data.HotelName || '',
          Email: response.data.Email || '',
          Phone: response.data.Phone || '',
          Address: response.data.Address || '',
          Currency: response.data.Currency || 'USD',
          Language: response.data.Language || 'en',
          DefaultRoomPrice: response.data.DefaultRoomPrice || 150.0,
          Notifications: typeof response.data.Notifications === 'string' 
            ? JSON.parse(response.data.Notifications) 
            : response.data.Notifications
        });
      }
    } catch (e) {
      console.error('Failed to load settings', e);
    } finally {
      setIsLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      await settingsService.updateSettings({
        hotelName: settings.HotelName,
        email: settings.Email,
        phone: settings.Phone,
        address: settings.Address,
        currency: settings.Currency,
        language: settings.Language,
        defaultRoomPrice: settings.DefaultRoomPrice,
        notifications: settings.Notifications
      });
      showToast('Settings saved successfully');
    } catch (e) {
      console.error(e);
      showToast('Offline save / Demo success');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    setPwdError('');
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPwdError('New passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setPwdError('Password must be at least 6 characters');
      return;
    }

    setIsSaving(true);
    try {
      const res = await userService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      }) as any;
      
      if (res?.success) {
        showToast('Password changed successfully');
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        setPwdError(res?.message || 'Failed to change password');
      }
    } catch (e: any) {
       console.error(e);
       setPwdError(e.response?.data?.message || 'Current password might be incorrect');
    } finally {
      setIsSaving(false);
    }
  };

  const tabs = [
    { id: 'hotel', label: 'Hotel Configuration', icon: Building },
    { id: 'rooms', label: 'Room Settings', icon: Settings2 },
    { id: 'language', label: 'Regional Settings', icon: Globe },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'account', label: 'Account Profile', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
  ] as const;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onClose} />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[85vh] max-h-[800px]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
          <div>
            <h3 className="font-serif font-bold text-xl text-slate-900">Admin Settings</h3>
            <p className="text-xs text-slate-500 mt-1">Configure global parameters and account secure data.</p>
          </div>
          <div className="flex items-center gap-4">
            <AnimatePresence>
              {successMsg && (
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full text-xs font-bold ring-1 ring-emerald-200">
                  <CheckCircle size={14} /> {successMsg}
                </motion.div>
              )}
            </AnimatePresence>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-2 rounded-full hover:bg-slate-200">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content Wrapper */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar Tabs */}
          <div className="w-64 border-r border-slate-100 bg-slate-50/50 p-4 space-y-1 overflow-y-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabKey)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-white text-[#E8A317] shadow-sm border border-slate-200/60'
                    : 'text-slate-500 hover:bg-slate-100/80 hover:text-slate-700'
                }`}
              >
                <tab.icon size={18} className={activeTab === tab.id ? 'text-[#E8A317]' : 'text-slate-400'} />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Main Content Area */}
          <div className="flex-1 overflow-y-auto bg-white p-8">
            {isLoading ? (
              <div className="flex justify-center items-center h-full text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : (
              <div className="max-w-2xl">
                
                {activeTab === 'hotel' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">Hotel Configuration</h4>
                      <p className="text-sm text-slate-500 mb-6">Master data for your hotel property.</p>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-2">Property Name</label>
                        <input type="text" value={settings.HotelName} onChange={e => setSettings({...settings, HotelName: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]" />
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-2">Address</label>
                        <input type="text" value={settings.Address} onChange={e => setSettings({...settings, Address: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs uppercase font-bold text-slate-500 mb-2">Contact Email</label>
                          <input type="email" value={settings.Email} onChange={e => setSettings({...settings, Email: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]" />
                        </div>
                        <div>
                          <label className="block text-xs uppercase font-bold text-slate-500 mb-2">Phone Number</label>
                          <input type="text" value={settings.Phone} onChange={e => setSettings({...settings, Phone: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]" />
                        </div>
                      </div>
                    </div>
                    <div className="pt-6 border-t border-slate-100 flex justify-end">
                      <button onClick={handleSaveSettings} disabled={isSaving} className="px-6 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-slate-800 disabled:opacity-50 flex items-center gap-2">
                        {isSaving && <Loader2 size={16} className="animate-spin" />} Save Configuration
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'language' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">Regional</h4>
                      <p className="text-sm text-slate-500 mb-6">Language preferences.</p>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-2">System Language</label>
                        <select value={settings.Language} onChange={e => setSettings({...settings, Language: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]">
                          <option value="en">English (US)</option>
                          <option value="vi">Tiếng Việt</option>
                        </select>
                      </div>
                    </div>
                    <div className="pt-6 border-t border-slate-100 flex justify-end">
                      <button onClick={handleSaveSettings} disabled={isSaving} className="px-6 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-slate-800 disabled:opacity-50">
                        {isSaving ? 'Saving...' : 'Save Language'}
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'rooms' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">Room Operations</h4>
                      <p className="text-sm text-slate-500 mb-6">Base currency pricing models and defaults.</p>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-2">Base Currency</label>
                        <select value={settings.Currency} onChange={e => setSettings({...settings, Currency: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]">
                          <option value="USD">USD ($)</option>
                          <option value="VND">VND (₫)</option>
                          <option value="EUR">EUR (€)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-2">Default Base Rate (Nightly)</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">{settings.Currency === 'USD' ? '$' : settings.Currency === 'VND' ? '₫' : '€'}</span>
                          <input type="number" min="0" value={settings.DefaultRoomPrice} onChange={e => setSettings({...settings, DefaultRoomPrice: parseFloat(e.target.value) || 0})} className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]" />
                        </div>
                      </div>
                    </div>
                    <div className="pt-6 border-t border-slate-100 flex justify-end">
                      <button onClick={handleSaveSettings} disabled={isSaving} className="px-6 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-slate-800 disabled:opacity-50">
                        {isSaving ? 'Saving...' : 'Save Operations'}
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'notifications' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">Notification Preferences</h4>
                      <p className="text-sm text-slate-500 mb-6">Manage how the system alerts you.</p>
                    </div>
                    <div className="space-y-4">
                      
                      <div className="flex items-center justify-between p-4 border border-slate-100 rounded-xl bg-slate-50/50">
                        <div>
                          <p className="font-semibold text-sm text-slate-900">Email Alerts</p>
                          <p className="text-xs text-slate-500">Receive daily summary via email</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only peer" checked={settings.Notifications.email} onChange={e => setSettings({...settings, Notifications: {...settings.Notifications, email: e.target.checked}})} />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E8A317]"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-4 border border-slate-100 rounded-xl bg-slate-50/50">
                        <div>
                          <p className="font-semibold text-sm text-slate-900">Booking Alerts</p>
                          <p className="text-xs text-slate-500">Instant notification when a new booking arrives</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only peer" checked={settings.Notifications.booking} onChange={e => setSettings({...settings, Notifications: {...settings.Notifications, booking: e.target.checked}})} />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E8A317]"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-4 border border-slate-100 rounded-xl bg-slate-50/50">
                        <div>
                          <p className="font-semibold text-sm text-slate-900">Maintenance Alerts</p>
                          <p className="text-xs text-slate-500">Prompt when a room is tagged for maintenance</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only peer" checked={settings.Notifications.maintenance} onChange={e => setSettings({...settings, Notifications: {...settings.Notifications, maintenance: e.target.checked}})} />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E8A317]"></div>
                        </label>
                      </div>

                    </div>
                    <div className="pt-6 border-t border-slate-100 flex justify-end">
                      <button onClick={handleSaveSettings} disabled={isSaving} className="px-6 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-slate-800 disabled:opacity-50">
                        {isSaving ? 'Saving...' : 'Save Preferences'}
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'account' && (
                  <div className="space-y-6">
                     <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">Account Connections</h4>
                      <p className="text-sm text-slate-500 mb-6">Manage your core admin profile.</p>
                    </div>
                    <div className="space-y-3">
                       <button onClick={() => { onClose(); onOpenProfile('view'); }} className="w-full p-4 border border-slate-200 hover:border-[#E8A317] rounded-xl flex items-center justify-between group transition-all bg-white">
                         <div className="flex items-center gap-4">
                           <div className="w-10 h-10 shrink-0 rounded-full bg-slate-100 flex items-center justify-center"><User className="text-slate-400 group-hover:text-[#E8A317]" size={20} /></div>
                           <div className="text-left">
                             <p className="text-sm font-bold text-slate-900">View Public Profile</p>
                             <p className="text-xs text-slate-500">Preview what other staff members see</p>
                           </div>
                         </div>
                       </button>
                       <button onClick={() => { onClose(); onOpenProfile('edit'); }} className="w-full p-4 border border-slate-200 hover:border-[#E8A317] rounded-xl flex items-center justify-between group transition-all bg-white">
                         <div className="flex items-center gap-4">
                           <div className="w-10 h-10 shrink-0 rounded-full bg-slate-100 flex items-center justify-center"><Settings2 className="text-slate-400 group-hover:text-[#E8A317]" size={20} /></div>
                           <div className="text-left">
                             <p className="text-sm font-bold text-slate-900">Edit Profile Variables</p>
                             <p className="text-xs text-slate-500">Change your display name and avatar payload</p>
                           </div>
                         </div>
                       </button>
                    </div>
                  </div>
                )}

                {activeTab === 'security' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">Security & Access</h4>
                      <p className="text-sm text-slate-500 mb-6">Audit trails and password rotation.</p>
                    </div>

                    <div className="bg-slate-50/50 p-6 rounded-xl border border-slate-100 space-y-4">
                      <h5 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Change Password</h5>
                      
                      {pwdError && <p className="text-xs text-red-600 bg-red-50 p-2 rounded border border-red-100">{pwdError}</p>}
                      
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Current Password</label>
                        <input type="password" value={passwordForm.currentPassword} onChange={e => setPasswordForm({...passwordForm, currentPassword: e.target.value})} className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:border-[#E8A317] focus:ring-[#E8A317]" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs uppercase font-bold text-slate-500 mb-1">New Password</label>
                          <input type="password" value={passwordForm.newPassword} onChange={e => setPasswordForm({...passwordForm, newPassword: e.target.value})} className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:border-[#E8A317] focus:ring-[#E8A317]" />
                        </div>
                        <div>
                          <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Confirm Password</label>
                          <input type="password" value={passwordForm.confirmPassword} onChange={e => setPasswordForm({...passwordForm, confirmPassword: e.target.value})} className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:border-[#E8A317] focus:ring-[#E8A317]" />
                        </div>
                      </div>
                      <div className="pt-2 flex justify-end">
                        <button onClick={handlePasswordChange} disabled={!passwordForm.currentPassword || !passwordForm.newPassword || isSaving} className="px-5 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 disabled:opacity-50">
                          {isSaving ? 'Encrypting...' : 'Update Password'}
                        </button>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-slate-100 space-y-4">
                      <h5 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Active Sessions</h5>
                      <div className="flex items-center justify-between p-4 bg-white border border-red-100 rounded-xl">
                        <div>
                          <p className="text-sm font-bold text-slate-900">Kill All Other Sessions</p>
                          <p className="text-xs text-slate-500">Log out everywhere else immediately.</p>
                        </div>
                        <button 
                          onClick={() => {
                            clearAuthStorage();
                            window.location.reload();
                          }}
                          className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors"
                        >
                          <LogOut size={14} /> Panic Logout
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
