import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, User, CheckCircle, Camera, Loader2, Mail, CalendarDays, Phone, BadgeCheck, MapPin, ShieldCheck } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useUser } from '../contexts/UserContext';
import { userService } from '../services/api';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode: 'view' | 'edit';
}

export function ProfileModal({ isOpen, onClose, initialMode }: ProfileModalProps) {
  const { t } = useI18n();
  const { currentUser, profile, refreshCurrentUser } = useUser();
  const [mode, setMode] = useState<'view' | 'edit'>(initialMode);

  const [editName, setEditName] = useState(profile.name);
  const [editRole, setEditRole] = useState(profile.role);
  const [editDateOfBirth, setEditDateOfBirth] = useState(profile.dateOfBirth || '');
  const [editPhoneNumber, setEditPhoneNumber] = useState(profile.phoneNumber || '');
  const [editIdentityNumber, setEditIdentityNumber] = useState(profile.identityNumber || '');
  const [editAddress, setEditAddress] = useState(profile.address || '');
  
  const [avatarPreview, setAvatarPreview] = useState(profile.avatarUrl);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setEditName(profile.name);
      setEditRole(profile.role);
      setEditDateOfBirth(profile.dateOfBirth || '');
      setEditPhoneNumber(profile.phoneNumber || '');
      setEditIdentityNumber(profile.identityNumber || '');
      setEditAddress(profile.address || '');
      setAvatarPreview(profile.avatarUrl);
      setAvatarFile(null);
      setSuccessMsg('');
      setIsLoading(false);
    }
  }, [isOpen, initialMode, profile]);

  if (!isOpen) return null;

  const canEditExtendedProfile = String(profile.role || '').toUpperCase() !== 'ADMIN';

  const displayValue = (value?: string | null) => {
    const normalized = String(value || '').trim();
    if (!normalized || normalized.toUpperCase() === 'N/A') {
      return t('notProvided');
    }
    return normalized;
  };

  const formatDisplayDate = (value?: string | null) => {
    const normalized = String(value || '').trim();
    if (!normalized) {
      return t('notProvided');
    }
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) {
      return t('notProvided');
    }
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const profileRows = [
    { label: t('fullName'), value: displayValue(profile.name), icon: User },
    { label: t('role'), value: displayValue(profile.role), icon: ShieldCheck },
    { label: t('emailUsername'), value: displayValue(profile.email || profile.username), icon: Mail },
    { label: t('dateOfBirth'), value: formatDisplayDate(profile.dateOfBirth), icon: CalendarDays },
    { label: t('phoneNumber'), value: displayValue(profile.phoneNumber), icon: Phone },
    { label: t('idNumber'), value: displayValue(profile.identityNumber), icon: BadgeCheck },
    { label: t('address'), value: displayValue(profile.address), icon: MapPin },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    if (!editName.trim()) return;
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append('fullName', editName.trim());
      if (canEditExtendedProfile) {
        formData.append('dateOfBirth', editDateOfBirth.trim());
        formData.append('phoneNumber', editPhoneNumber.trim());
        formData.append('identityNumber', editIdentityNumber.trim());
        formData.append('address', editAddress.trim());
      }
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      const payload = await userService.updateProfile(formData) as any;
      if (!payload?.success) {
        throw new Error(payload?.message || t('operationFailed'));
      }

      await refreshCurrentUser();
      setSuccessMsg(t('profileUpdatedSuccessfully'));

      setTimeout(() => {
        onClose();
      }, 1000);
      
    } catch (e: any) {
      console.error(e);
      setSuccessMsg(e?.message || t('operationFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-serif font-bold text-xl text-slate-900">
                {mode === 'edit' ? t('editProfile') : t('myAccount')}
              </h3>
              <button 
                onClick={onClose}
                disabled={isLoading}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-full hover:bg-slate-200/50"
              >
                <X size={20} />
              </button>
            </div>
            
            {/* Body */}
            <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
              {/* Avatar Section */}
              <div className="flex justify-center">
                <div className="relative group">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar" className="w-24 h-24 rounded-full object-cover ring-4 ring-[#E8A317]/20 shadow-md" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-slate-100 flex items-center justify-center ring-4 ring-[#E8A317]/20 shadow-md">
                      <User size={40} className="text-slate-400" />
                    </div>
                  )}

                  {mode === 'edit' && (
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Camera className="text-white w-6 h-6" />
                    </button>
                  )}
                  {/* Invisible file input triggered heavily by the overlay */}
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                  />
                </div>
              </div>

              {mode === 'view' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {profileRows.map(({ label, value, icon: Icon }) => (
                    <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                      <div className="flex items-center gap-2 text-slate-400 mb-2">
                        <Icon size={16} className="text-[#CA8A04]" />
                        <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">{label}</p>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 break-words">{value}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                      {t('fullName')}
                    </label>
                    <input 
                      type="text" 
                      value={editName} 
                      onChange={e => setEditName(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308] transition-all placeholder:text-slate-400"
                      placeholder={t('enterFullName')}
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                      {t('emailUsername')}
                    </label>
                    <input
                      type="text"
                      value={currentUser?.email || profile.email || profile.username}
                      readOnly
                      className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500 outline-none cursor-not-allowed"
                    />
                  </div>
                  {/* Role is explicitly marked readonly to limit scope per standard access rights */}
                  <div className="opacity-70">
                    <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                      {t('role')}
                    </label>
                    <input 
                      type="text" 
                      value={editRole}
                      readOnly
                      className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500 outline-none cursor-not-allowed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className={!canEditExtendedProfile ? 'opacity-70' : ''}>
                      <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                        {t('dateOfBirth')}
                      </label>
                      <input
                        type="date"
                        value={editDateOfBirth}
                        onChange={e => setEditDateOfBirth(e.target.value)}
                        readOnly={!canEditExtendedProfile}
                        className={`w-full px-4 py-3 border border-slate-200 rounded-xl text-sm outline-none transition-all ${
                          canEditExtendedProfile
                            ? 'bg-slate-50 text-slate-900 focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308]'
                            : 'bg-slate-100 text-slate-500 cursor-not-allowed'
                        }`}
                      />
                    </div>

                    <div className={!canEditExtendedProfile ? 'opacity-70' : ''}>
                      <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                        {t('phoneNumber')}
                      </label>
                      <input
                        type="tel"
                        value={editPhoneNumber}
                        onChange={e => setEditPhoneNumber(e.target.value)}
                        readOnly={!canEditExtendedProfile}
                        className={`w-full px-4 py-3 border border-slate-200 rounded-xl text-sm outline-none transition-all ${
                          canEditExtendedProfile
                            ? 'bg-slate-50 text-slate-900 focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308]'
                            : 'bg-slate-100 text-slate-500 cursor-not-allowed'
                        }`}
                        placeholder={t('notProvided')}
                      />
                    </div>
                  </div>

                  <div className={!canEditExtendedProfile ? 'opacity-70' : ''}>
                    <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                      {t('idNumber')}
                    </label>
                    <input
                      type="text"
                      value={editIdentityNumber}
                      onChange={e => setEditIdentityNumber(e.target.value)}
                      readOnly={!canEditExtendedProfile}
                      className={`w-full px-4 py-3 border border-slate-200 rounded-xl text-sm outline-none transition-all ${
                        canEditExtendedProfile
                          ? 'bg-slate-50 text-slate-900 focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308]'
                          : 'bg-slate-100 text-slate-500 cursor-not-allowed'
                      }`}
                      placeholder={t('notProvided')}
                    />
                  </div>

                  <div className={!canEditExtendedProfile ? 'opacity-70' : ''}>
                    <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                      {t('address')}
                    </label>
                    <textarea
                      rows={3}
                      value={editAddress}
                      onChange={e => setEditAddress(e.target.value)}
                      readOnly={!canEditExtendedProfile}
                      className={`w-full px-4 py-3 border border-slate-200 rounded-xl text-sm outline-none resize-none transition-all ${
                        canEditExtendedProfile
                          ? 'bg-slate-50 text-slate-900 focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308]'
                          : 'bg-slate-100 text-slate-500 cursor-not-allowed'
                      }`}
                      placeholder={t('notProvided')}
                    />
                  </div>

                  {/* Success Message UI component */}
                  {successMsg && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      className="flex items-center justify-center gap-2 text-emerald-600 bg-emerald-50 px-4 py-3 rounded-lg text-sm font-medium"
                    >
                      <CheckCircle size={16} />
                      <p>{successMsg}</p>
                    </motion.div>
                  )}

                  <button
                    onClick={handleSave}
                    disabled={isLoading}
                    className="w-full bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-sm py-3.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : t('saveChanges')}
                  </button>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3 items-center">
              {mode === 'view' ? (
                <button 
                  onClick={() => setMode('edit')}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#EAB308] text-slate-950 hover:bg-[#CA8A04] shadow-md transition-all"
                >
                  {t('editProfile')}
                </button>
              ) : (
                <button 
                  onClick={onClose}
                  disabled={isLoading}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors disabled:opacity-50"
                >
                  {t('cancel')}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
