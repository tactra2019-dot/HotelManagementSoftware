import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Globe, User, Building, Settings2, Bell, Shield, CheckCircle, Loader2, LogOut } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';
import { useUser } from '../../contexts/UserContext';
import { userService } from '../../services/api';
import { useSettings } from '../../contexts/SettingsContext';
import { clearAuthStorage, isAdminRole } from '../../utils/authStorage';
import { normalizeLanguage } from '../../utils/language';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenProfile: (mode: 'view' | 'edit') => void;
}

type TabKey = 'language' | 'account' | 'hotel' | 'rooms' | 'notifications' | 'security';

type NotificationPreferences = {
  bookingAlerts: boolean;
  paymentAlerts: boolean;
  supportAlerts: boolean;
  housekeepingAlerts: boolean;
};

const defaultNotifications: NotificationPreferences = {
  bookingAlerts: true,
  paymentAlerts: true,
  supportAlerts: true,
  housekeepingAlerts: true,
};

const normalizeNotifications = (value: any): NotificationPreferences => {
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      parsed = {};
    }
  }

  return {
    bookingAlerts: Boolean(parsed?.bookingAlerts ?? parsed?.booking ?? defaultNotifications.bookingAlerts),
    paymentAlerts: Boolean(parsed?.paymentAlerts ?? parsed?.payment ?? defaultNotifications.paymentAlerts),
    supportAlerts: Boolean(parsed?.supportAlerts ?? parsed?.support ?? defaultNotifications.supportAlerts),
    housekeepingAlerts: Boolean(parsed?.housekeepingAlerts ?? parsed?.housekeeping ?? parsed?.maintenance ?? defaultNotifications.housekeepingAlerts),
  };
};

const normalizeSettings = (data: any) => ({
  HotelName: data?.HotelName || '',
  Email: data?.Email || '',
  Phone: data?.Phone || '',
  Address: data?.Address || '',
  Currency: data?.Currency || 'USD',
  Language: normalizeLanguage(data?.Language ?? data?.language ?? data?.regionalPreferences?.language),
  Theme: data?.Theme || 'light',
  DefaultRoomPrice: Number(data?.DefaultRoomPrice ?? 150),
  Notifications: normalizeNotifications(data?.Notifications),
});

export function SettingsModal({ isOpen, onClose, onOpenProfile }: SettingsModalProps) {
  const { settings: savedSettings, reloadSettings, saveSettings } = useSettings();
  const { saveLanguage, t } = useI18n();
  const { currentUser } = useUser();
  const isAdmin = isAdminRole(currentUser?.role);
  const [activeTab, setActiveTab] = useState<TabKey>(() => isAdmin ? 'hotel' : 'account');
  
  // Settings State
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  const [settings, setSettings] = useState(() => normalizeSettings(savedSettings));

  // Security Form
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadSettings();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && !isAdmin && (activeTab === 'hotel' || activeTab === 'rooms')) {
      setActiveTab('account');
    }
  }, [activeTab, isAdmin, isOpen]);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const loadedSettings = await reloadSettings();
      setSettings(normalizeSettings(loadedSettings));
    } catch (e: any) {
      console.warn('Settings could not be loaded', e);
      setSettings(normalizeSettings(savedSettings));
    } finally {
      setIsLoading(false);
    }
  };

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setMessageType(type);
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const buildSettingsPayload = (scope?: TabKey) => {
    if (!isAdmin) {
      if (scope === 'notifications') {
        return {
          notificationPreferences: settings.Notifications,
        };
      }

      if (scope === 'language') {
        return {
          baseCurrency: settings.Currency,
        };
      }

      return {};
    }

    return {
      hotelName: settings.HotelName,
      email: settings.Email,
      phone: settings.Phone,
      address: settings.Address,
      baseCurrency: settings.Currency,
      regionalPreferences: {
        theme: settings.Theme,
      },
      defaultBaseRate: settings.DefaultRoomPrice,
      notificationPreferences: settings.Notifications,
    };
  };

  const handleSaveSettings = async (scope?: TabKey) => {
    setIsSaving(true);
    try {
      const result = await saveSettings(buildSettingsPayload(scope));

      setSettings(normalizeSettings(result.settings));
      showToast(result.source === 'local' ? t('settingsSavedLocally') : t('settingsSavedSuccessfully'), 'success');
    } catch (e: any) {
      console.error('Failed to save settings', e);
      showToast(e?.message || t('settingsCouldNotSave'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveLanguage = async () => {
    setIsSaving(true);
    try {
      await saveLanguage(normalizeLanguage(settings.Language));
      showToast(t('languageChangedLoginAgain'), 'success');
      window.setTimeout(() => {
        clearAuthStorage();
        window.location.href = '/login?languageChanged=1';
      }, 800);
    } catch (e: any) {
      console.error('Failed to save language', e);
      showToast(e?.message || t('languageCouldNotSave'), 'error');
      setIsSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    setPwdError('');
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPwdError(t('passwordsDoNotMatch'));
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setPwdError(t('passwordMinSix'));
      return;
    }

    setIsSaving(true);
    try {
      const res = await userService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      }) as any;
      
      if (res?.success) {
        showToast(t('passwordChangedSuccessfully'));
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        setPwdError(res?.message || t('failedChangePassword'));
      }
    } catch (e: any) {
       console.error(e);
       setPwdError(e?.message || t('currentPasswordIncorrect'));
    } finally {
      setIsSaving(false);
    }
  };

  const personalTabs: Array<{ id: TabKey; label: string; icon: typeof Building }> = [
    { id: 'account', label: t('accountProfile'), icon: User },
    { id: 'language', label: t('regionalSettings'), icon: Globe },
    { id: 'notifications', label: t('notifications'), icon: Bell },
    { id: 'security', label: t('security'), icon: Shield },
  ];

  const tabs: Array<{ id: TabKey; label: string; icon: typeof Building }> = isAdmin
    ? [
      { id: 'hotel', label: t('hotelConfiguration'), icon: Building },
      { id: 'rooms', label: t('roomSettings'), icon: Settings2 },
      { id: 'language', label: t('regionalSettings'), icon: Globe },
      { id: 'notifications', label: t('notifications'), icon: Bell },
      { id: 'account', label: t('accountProfile'), icon: User },
      { id: 'security', label: t('security'), icon: Shield },
    ]
    : personalTabs;

  const notificationOptions: Array<{ key: keyof NotificationPreferences; title: string; description: string }> = [
    { key: 'bookingAlerts', title: t('bookingAlerts'), description: t('bookingAlertsDesc') },
    { key: 'paymentAlerts', title: t('paymentAlerts'), description: t('paymentAlertsDesc') },
    { key: 'supportAlerts', title: t('supportAlerts'), description: t('supportAlertsDesc') },
    { key: 'housekeepingAlerts', title: t('housekeepingAlerts'), description: t('housekeepingAlertsDesc') },
  ];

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
            <h3 className="font-serif font-bold text-xl text-slate-900">{isAdmin ? t('adminSettings') : t('settings')}</h3>
            <p className="text-xs text-slate-500 mt-1">{isAdmin ? t('configureAdminWorkspace') : t('configureUserSettings')}</p>
          </div>
          <div className="flex items-center gap-4">
            <AnimatePresence>
              {successMsg && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ring-1 ${
                    messageType === 'error'
                      ? 'text-red-600 bg-red-50 ring-red-200'
                      : 'text-emerald-600 bg-emerald-50 ring-emerald-200'
                  }`}
                >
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
                
                {isAdmin && activeTab === 'hotel' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">{t('hotelConfiguration')}</h4>
                      <p className="text-sm text-slate-500 mb-6">{t('masterDataHotel')}</p>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-2">{t('propertyName')}</label>
                        <input type="text" value={settings.HotelName} onChange={e => setSettings({...settings, HotelName: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]" />
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-2">{t('address')}</label>
                        <input type="text" value={settings.Address} onChange={e => setSettings({...settings, Address: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs uppercase font-bold text-slate-500 mb-2">{t('contactEmail')}</label>
                          <input type="email" value={settings.Email} onChange={e => setSettings({...settings, Email: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]" />
                        </div>
                        <div>
                          <label className="block text-xs uppercase font-bold text-slate-500 mb-2">{t('phoneNumber')}</label>
                          <input type="text" value={settings.Phone} onChange={e => setSettings({...settings, Phone: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]" />
                        </div>
                      </div>
                    </div>
                    <div className="pt-6 border-t border-slate-100 flex justify-end">
                      <button onClick={() => handleSaveSettings('hotel')} disabled={isSaving} className="px-6 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-slate-800 disabled:opacity-50 flex items-center gap-2">
                        {isSaving && <Loader2 size={16} className="animate-spin" />} {t('saveConfiguration')}
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'language' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">{t('regionalSettings')}</h4>
                      <p className="text-sm text-slate-500 mb-6">{t('languagePreferences')}</p>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-2">{t('systemLanguage')}</label>
                        <select value={settings.Language} onChange={e => setSettings({...settings, Language: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]">
                          <option value="en-US">{t('englishUs')}</option>
                          <option value="vi-VN">{t('vietnamese')}</option>
                        </select>
                      </div>
                      {!isAdmin && (
                        <div>
                          <label className="block text-xs uppercase font-bold text-slate-500 mb-2">{t('baseCurrency')}</label>
                          <select value={settings.Currency} onChange={e => setSettings({...settings, Currency: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]">
                            <option value="USD">USD ($)</option>
                            <option value="VND">VND</option>
                            <option value="EUR">EUR</option>
                          </select>
                        </div>
                      )}
                    </div>
                    <div className="pt-6 border-t border-slate-100 flex flex-col justify-end gap-3 sm:flex-row">
                      {!isAdmin && (
                        <button onClick={() => handleSaveSettings('language')} disabled={isSaving} className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-bold shadow-sm hover:bg-slate-50 disabled:opacity-50">
                          {isSaving ? t('saving') : t('savePreferences')}
                        </button>
                      )}
                      <button onClick={handleSaveLanguage} disabled={isSaving} className="px-6 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-slate-800 disabled:opacity-50">
                        {isSaving ? t('saving') : t('saveLanguage')}
                      </button>
                    </div>
                  </div>
                )}

                {isAdmin && activeTab === 'rooms' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">{t('roomSettings')}</h4>
                      <p className="text-sm text-slate-500 mb-6">{t('currencyDisplayPreference')}</p>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-2">{t('baseCurrency')}</label>
                        <select value={settings.Currency} onChange={e => setSettings({...settings, Currency: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]">
                          <option value="USD">USD ($)</option>
                          <option value="VND">VND</option>
                          <option value="EUR">EUR</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-2">{t('defaultBaseRateNightlyUsd')}</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">$</span>
                          <input type="number" min="0" value={settings.DefaultRoomPrice} onChange={e => setSettings({...settings, DefaultRoomPrice: parseFloat(e.target.value) || 0})} className="w-full pl-16 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#E8A317] focus:border-[#E8A317]" />
                        </div>
                      </div>
                    </div>
                    <div className="pt-6 border-t border-slate-100 flex justify-end">
                      <button onClick={() => handleSaveSettings('rooms')} disabled={isSaving} className="px-6 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-slate-800 disabled:opacity-50">
                        {isSaving ? t('saving') : t('saveOperations')}
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'notifications' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">{t('notifications')}</h4>
                      <p className="text-sm text-slate-500 mb-6">{t('manageSystemAlerts')}</p>
                    </div>
                    <div className="space-y-4">
                      {notificationOptions.map((option) => (
                        <div key={option.key} className="flex items-center justify-between p-4 border border-slate-100 rounded-xl bg-slate-50/50">
                          <div>
                            <p className="font-semibold text-sm text-slate-900">{option.title}</p>
                            <p className="text-xs text-slate-500">{option.description}</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              className="sr-only peer"
                              checked={settings.Notifications[option.key]}
                              onChange={e => setSettings({
                                ...settings,
                                Notifications: {
                                  ...settings.Notifications,
                                  [option.key]: e.target.checked,
                                },
                              })}
                            />
                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E8A317]"></div>
                          </label>
                        </div>
                      ))}

                    </div>
                    <div className="pt-6 border-t border-slate-100 flex justify-end">
                      <button onClick={() => handleSaveSettings('notifications')} disabled={isSaving} className="px-6 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-slate-800 disabled:opacity-50">
                        {isSaving ? t('saving') : t('savePreferences')}
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'account' && (
                  <div className="space-y-6">
                     <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">{t('accountProfile')}</h4>
                      <p className="text-sm text-slate-500 mb-6">{t('manageCoreProfile')}</p>
                    </div>
                    <div className="space-y-3">
                       <button onClick={() => { onClose(); onOpenProfile('view'); }} className="w-full p-4 border border-slate-200 hover:border-[#E8A317] rounded-xl flex items-center justify-between group transition-all bg-white">
                         <div className="flex items-center gap-4">
                           <div className="w-10 h-10 shrink-0 rounded-full bg-slate-100 flex items-center justify-center"><User className="text-slate-400 group-hover:text-[#E8A317]" size={20} /></div>
                           <div className="text-left">
                             <p className="text-sm font-bold text-slate-900">{t('viewPublicProfile')}</p>
                             <p className="text-xs text-slate-500">{t('previewStaffProfile')}</p>
                           </div>
                         </div>
                       </button>
                       <button onClick={() => { onClose(); onOpenProfile('edit'); }} className="w-full p-4 border border-slate-200 hover:border-[#E8A317] rounded-xl flex items-center justify-between group transition-all bg-white">
                         <div className="flex items-center gap-4">
                           <div className="w-10 h-10 shrink-0 rounded-full bg-slate-100 flex items-center justify-center"><Settings2 className="text-slate-400 group-hover:text-[#E8A317]" size={20} /></div>
                           <div className="text-left">
                             <p className="text-sm font-bold text-slate-900">{t('editProfileVariables')}</p>
                             <p className="text-xs text-slate-500">{t('changeDisplayAvatar')}</p>
                           </div>
                         </div>
                       </button>
                    </div>
                  </div>
                )}

                {activeTab === 'security' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-1">{t('security')}</h4>
                      <p className="text-sm text-slate-500 mb-6">{t('auditPassword')}</p>
                    </div>

                    <div className="bg-slate-50/50 p-6 rounded-xl border border-slate-100 space-y-4">
                      <h5 className="text-sm font-bold text-slate-900 uppercase tracking-widest">{t('changePassword')}</h5>
                      
                      {pwdError && <p className="text-xs text-red-600 bg-red-50 p-2 rounded border border-red-100">{pwdError}</p>}
                      
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">{t('currentPassword')}</label>
                        <input type="password" value={passwordForm.currentPassword} onChange={e => setPasswordForm({...passwordForm, currentPassword: e.target.value})} className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:border-[#E8A317] focus:ring-[#E8A317]" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs uppercase font-bold text-slate-500 mb-1">{t('newPassword')}</label>
                          <input type="password" value={passwordForm.newPassword} onChange={e => setPasswordForm({...passwordForm, newPassword: e.target.value})} className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:border-[#E8A317] focus:ring-[#E8A317]" />
                        </div>
                        <div>
                          <label className="block text-xs uppercase font-bold text-slate-500 mb-1">{t('confirmPassword')}</label>
                          <input type="password" value={passwordForm.confirmPassword} onChange={e => setPasswordForm({...passwordForm, confirmPassword: e.target.value})} className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:border-[#E8A317] focus:ring-[#E8A317]" />
                        </div>
                      </div>
                      <div className="pt-2 flex justify-end">
                        <button onClick={handlePasswordChange} disabled={!passwordForm.currentPassword || !passwordForm.newPassword || isSaving} className="px-5 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 disabled:opacity-50">
                          {isSaving ? t('encrypting') : t('updatePassword')}
                        </button>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-slate-100 space-y-4">
                      <h5 className="text-sm font-bold text-slate-900 uppercase tracking-widest">{t('activeSessions')}</h5>
                      <div className="flex items-center justify-between p-4 bg-white border border-red-100 rounded-xl">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{t('killAllOtherSessions')}</p>
                          <p className="text-xs text-slate-500">{t('logoutEverywhere')}</p>
                        </div>
                        <button 
                          onClick={() => {
                            clearAuthStorage();
                            window.location.reload();
                          }}
                          className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors"
                        >
                          <LogOut size={14} /> {t('panicLogout')}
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
