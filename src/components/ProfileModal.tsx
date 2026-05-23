import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, User, CheckCircle, Camera, Loader2 } from 'lucide-react';
import { useUser } from '../contexts/UserContext';
import { userService } from '../services/api';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode: 'view' | 'edit';
}

export function ProfileModal({ isOpen, onClose, initialMode }: ProfileModalProps) {
  const { profile, refreshCurrentUser } = useUser();
  const [mode, setMode] = useState<'view' | 'edit'>(initialMode);

  const [editName, setEditName] = useState(profile.name);
  const [editRole, setEditRole] = useState(profile.role);
  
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
      setAvatarPreview(profile.avatarUrl);
      setAvatarFile(null);
      setSuccessMsg('');
      setIsLoading(false);
    }
  }, [isOpen, initialMode, profile]);

  if (!isOpen) return null;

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
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      const payload = await userService.updateProfile(formData) as any;
      if (!payload?.success) {
        throw new Error(payload?.message || 'Profile update failed');
      }

      await refreshCurrentUser();
      setSuccessMsg('Profile updated successfully!');

      setTimeout(() => {
        onClose();
      }, 1000);
      
    } catch (e: any) {
      console.error(e);
      setSuccessMsg(e?.message || 'Operation failed');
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
            className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-serif font-bold text-xl text-slate-900">
                {mode === 'edit' ? 'Edit Profile' : 'My Account'}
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
            <div className="p-6 space-y-6">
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
                <div className="space-y-4 text-center">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-1">Full Name</p>
                    <p className="text-lg font-medium text-slate-900">{profile.name}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-1">Role</p>
                    <p className="text-lg font-medium text-slate-900 inline-block px-3 py-1 bg-slate-100 rounded-full text-sm">{profile.role}</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                      Full Name
                    </label>
                    <input 
                      type="text" 
                      value={editName} 
                      onChange={e => setEditName(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308] transition-all placeholder:text-slate-400"
                      placeholder="Enter your full name"
                    />
                  </div>
                  {/* Role is explicitly marked readonly to limit scope per standard access rights */}
                  <div className="opacity-70">
                    <label className="block text-xs uppercase tracking-widest text-[#0F172A] font-bold mb-2">
                      Role
                    </label>
                    <input 
                      type="text" 
                      value={editRole}
                      readOnly
                      className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500 outline-none cursor-not-allowed"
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
                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Save Changes'}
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
                  Edit Profile
                </button>
              ) : (
                <button 
                  onClick={onClose}
                  disabled={isLoading}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
