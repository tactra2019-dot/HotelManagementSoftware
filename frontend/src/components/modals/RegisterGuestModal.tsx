import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, User, CreditCard, Phone, Mail, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '../../contexts/I18nContext';

export interface NewGuestData {
  fullName: string;
  identityNumber: string;
  phone: string;
  email: string;
  nationality: string;
}

interface RegisterGuestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (guestData: NewGuestData) => void;
}

export function RegisterGuestModal({ isOpen, onClose, onSave }: RegisterGuestModalProps) {
  const { t } = useI18n();
  const [formData, setFormData] = useState<NewGuestData>({
    fullName: '',
    identityNumber: '',
    phone: '',
    email: '',
    nationality: 'Vietnam',
  });

  const [errors, setErrors] = useState<Partial<Record<keyof NewGuestData, string>>>({});

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error when typing
    if (errors[name as keyof NewGuestData]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSave = () => {
    const newErrors: Partial<Record<keyof NewGuestData, string>> = {};
    if (!formData.fullName.trim()) newErrors.fullName = 'Full Name is required';
    if (!formData.identityNumber.trim()) newErrors.identityNumber = 'Identity/Passport is required';
    if (!formData.phone.trim()) newErrors.phone = 'Phone Number is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSave(formData);
    // Reset form
    setFormData({
      fullName: '',
      identityNumber: '',
      phone: '',
      email: '',
      nationality: 'Vietnam',
    });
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
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 bg-slate-900 border-b border-slate-800">
              <h3 className="text-xl font-serif font-bold text-white">
                {t('registerNewGuest')}
              </h3>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {t('fullName')} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="e.g., John Doe"
                    className={cn(
                      "w-full pl-10 pr-4 py-3 bg-slate-50 border focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 rounded-xl text-sm transition-all outline-none",
                      errors.fullName ? "border-red-500" : "border-slate-200"
                    )}
                  />
                </div>
                {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {t('identityPassportNumber')} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="text"
                    name="identityNumber"
                    value={formData.identityNumber}
                    onChange={handleChange}
                    placeholder="e.g., P-123456789"
                    className={cn(
                      "w-full pl-10 pr-4 py-3 bg-slate-50 border focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 rounded-xl text-sm transition-all outline-none",
                      errors.identityNumber ? "border-red-500" : "border-slate-200"
                    )}
                  />
                </div>
                {errors.identityNumber && <p className="text-red-500 text-xs mt-1">{errors.identityNumber}</p>}
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    {t('phoneNumber')} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input
                      type="text"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+1 234 567 890"
                      className={cn(
                        "w-full pl-10 pr-4 py-3 bg-slate-50 border focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 rounded-xl text-sm transition-all outline-none",
                        errors.phone ? "border-red-500" : "border-slate-200"
                      )}
                    />
                  </div>
                  {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    {t('emailAddress')}
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="john@example.com"
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 rounded-xl text-sm transition-all outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {t('nationality')}
                </label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <select
                    name="nationality"
                    value={formData.nationality}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 rounded-xl text-sm transition-all outline-none appearance-none"
                  >
                    <option value="Vietnam">{t('vietnam')}</option>
                    <option value="United States">{t('unitedStates')}</option>
                    <option value="United Kingdom">{t('unitedKingdom')}</option>
                    <option value="Japan">{t('japan')}</option>
                    <option value="China">{t('china')}</option>
                    <option value="South Korea">{t('southKorea')}</option>
                    <option value="Australia">{t('australia')}</option>
                    <option value="Other">{t('other')}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-slate-100 bg-slate-50 flex gap-3 justify-end">
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleSave}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-950 bg-yellow-500 hover:bg-yellow-400 shadow-md shadow-yellow-500/20 transition-all"
              >
                {t('saveGuest')}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
