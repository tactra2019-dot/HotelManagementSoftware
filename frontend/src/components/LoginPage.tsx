import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ArrowRight, ArrowLeft, Eye, EyeOff, Check, Users, User, Mail, Calendar, Phone, MapPin, CreditCard, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { authService } from '../services/api';
import { clearAuthStorage, isAdminRole, normalizeCurrentUser, normalizeRole, persistAuthSession } from '../utils/authStorage';
import { useI18n } from '../contexts/I18nContext';
import { useUser } from '../contexts/UserContext';
import { Logo } from './Logo';

export function LoginPage() {
  const [loginType, setLoginType] = useState<'ADMIN' | 'GUEST'>('ADMIN');
  const [currentView, setCurrentView] = useState<'login' | 'forgotPassword' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [resetUsername, setResetUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  
  // Register form states
  const [regFullName, setRegFullName] = useState('');
  const [regDob, setRegDob] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regIdNumber, setRegIdNumber] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const navigate = useNavigate();
  const { setAuthenticatedUser } = useUser();
  const { loadLanguageForUser, t } = useI18n();

  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem('dua_leo_saved_email') || localStorage.getItem('dua_leo_saved_username');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('languageChanged') === '1') {
      setSuccessMessage(t('languageChangedLoginAgain'));
    }
  }, []);

  const clearRegisterForm = () => {
    setRegFullName('');
    setRegDob('');
    setRegEmail('');
    setRegPhone('');
    setRegAddress('');
    setRegIdNumber('');
    setRegPassword('');
    setRegConfirmPassword('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setError('Email and password are required');
      return;
    }

    setIsLoading(true);

    try {
      clearAuthStorage();

      const data = await authService.login({ email: trimmedEmail, password, loginType }) as any;
      const token = String(data?.token || '');
      const user = normalizeCurrentUser(data?.user);
      const responseRole = normalizeRole(data?.role);

      if (!token || !user || (responseRole && responseRole !== user.role)) {
        throw new Error('Login succeeded but the authenticated user payload was invalid.');
      }

      if (loginType === 'ADMIN' && !isAdminRole(user.role)) {
        throw new Error('Access denied. This account is not an administrator.');
      }

      if (loginType === 'GUEST' && isAdminRole(user.role)) {
        throw new Error('Administrators must sign in using Admin Login.');
      }

      if (rememberMe) {
        localStorage.setItem('dua_leo_saved_email', trimmedEmail);
        localStorage.removeItem('dua_leo_saved_username');
      } else {
        localStorage.removeItem('dua_leo_saved_email');
        localStorage.removeItem('dua_leo_saved_username');
      }

      persistAuthSession(token, user);
      await loadLanguageForUser(user, { forceApply: true });
      setAuthenticatedUser(user);
      
      if (isAdminRole(user.role)) {
        navigate('/dashboard');
      } else {
        navigate('/guest/portal');
      }
    } catch (err: any) {
      setError(err.message || err.error || 'Network error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const fullName = regFullName.trim();
    const dateOfBirth = regDob.trim();
    const registrationEmail = regEmail.trim().toLowerCase();
    const phoneNumber = regPhone.trim();
    const identityNumber = regIdNumber.trim();
    const address = regAddress.trim();

    if (!fullName || !dateOfBirth || !registrationEmail || !phoneNumber || !identityNumber || !address || !regPassword || !regConfirmPassword) {
      setError('Please complete all required fields.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registrationEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (Number.isNaN(new Date(dateOfBirth).getTime())) {
      setError('Date of birth must be a valid date.');
      return;
    }

    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      clearAuthStorage();
      await authService.register({
        FullName: fullName,
        DateOfBirth: dateOfBirth,
        Email: registrationEmail,
        Username: registrationEmail,
        PhoneNumber: phoneNumber,
        IdentityNumber: identityNumber,
        Address: address,
        Password: regPassword,
        ConfirmPassword: regConfirmPassword,
      }) as any;

      clearRegisterForm();
      setEmail(registrationEmail);
      setPassword('');
      setLoginType('GUEST');
      setCurrentView('login');
      setSuccessMessage('Account created successfully. Please sign in.');
    } catch (err: any) {
      setError(err.message || err.error || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Column - Visuals (50%) */}
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center p-12">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://i.pinimg.com/736x/30/10/8e/30108e095f20ab318baf3ed2cf706e78.jpg" 
            alt="Luxury Hotel Suite" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-black/20 mix-blend-multiply" />
        </div>
        
        <div className="animate-in fade-in slide-in-from-bottom-4 relative z-10 max-w-2xl rounded-3xl border border-white/20 bg-white/10 p-12 text-center shadow-2xl backdrop-blur-lg duration-1000">
          <h2 className="text-4xl lg:text-5xl font-serif text-white font-semibold mb-6 leading-snug drop-shadow-lg">
            {t('elevatingHospitality')}<br/>{t('empoweringExcellence')}
          </h2>
          <p className="text-white/90 font-sans text-lg leading-loose drop-shadow-md">
            {t('loginHeroCopy')}
          </p>
        </div>
      </div>

      {/* Right Column - Login Form (50%) */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 lg:p-16 bg-slate-950 relative">
        <div className="w-full max-w-lg space-y-8">
          {currentView === 'login' ? (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
              {/* Header */}
              <div className="text-center">
                <Logo className="mb-6" />
                <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white mb-3 tracking-wide">{t('welcomeBack')}</h1>
                <p className="font-sans text-base uppercase tracking-widest text-yellow-600">
                  {loginType === 'ADMIN' ? t('loginSubtitleAdmin') : t('loginSubtitleGuest')}
                </p>
              </div>

              <form onSubmit={handleLogin} className={cn("space-y-6 mt-8", error && "animate-shake")}>
                {/* Role Tabs */}
                <div className="flex bg-slate-900/50 p-1.5 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginType('ADMIN');
                      setError('');
                    }}
                    className={cn(
                      "flex-1 rounded-lg py-3 text-[15px] font-semibold uppercase tracking-wider transition-all",
                      loginType === 'ADMIN' 
                        ? "bg-yellow-600 text-slate-950 shadow-md" 
                        : "text-slate-400 hover:text-white"
                    )}
                  >
                    {t('adminLogin')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginType('GUEST');
                      setError('');
                    }}
                    className={cn(
                      "flex-1 rounded-lg py-3 text-[15px] font-semibold uppercase tracking-wider transition-all",
                      loginType === 'GUEST' 
                        ? "bg-yellow-600 text-slate-950 shadow-md" 
                        : "text-slate-400 hover:text-white"
                    )}
                  >
                    {t('guestLogin')}
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Username Input */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="email"
                      className={cn(
                        "block text-base font-semibold tracking-wide transition-colors duration-200",
                        error ? "text-red-400" : "text-slate-200 group-focus-within:text-yellow-500"
                      )}
                    >
                      {t('email')}
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <User className={cn("h-5 w-5 transition-colors duration-200", error ? "text-red-500" : "text-slate-500 group-focus-within:text-yellow-600")} />
                      </div>
                      <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={cn(
                          "block h-14 w-full rounded-xl border bg-slate-900/50 pl-12 pr-4 font-sans text-base text-white shadow-inner transition-all duration-300 placeholder:text-slate-500 focus:outline-none",
                          error 
                            ? "border-red-500/50 focus:border-red-500 focus:ring-1 focus:ring-red-500/50" 
                            : "border-slate-800 focus:border-yellow-600 focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        )}
                        placeholder={t('enterEmailAddress')}
                        required
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="password"
                      className={cn(
                        "block text-base font-semibold tracking-wide transition-colors duration-200",
                        error ? "text-red-400" : "text-slate-200 group-focus-within:text-yellow-500"
                      )}
                    >
                      {t('password')}
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Lock className={cn("h-5 w-5 transition-colors duration-200", error ? "text-red-500" : "text-slate-500 group-focus-within:text-yellow-600")} />
                      </div>
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={cn(
                          "block h-14 w-full rounded-xl border bg-slate-900/50 pl-12 pr-12 font-sans text-base text-white shadow-inner transition-all duration-300 placeholder:text-slate-500 focus:outline-none",
                          error 
                            ? "border-red-500/50 focus:border-red-500 focus:ring-1 focus:ring-red-500/50" 
                            : "border-slate-800 focus:border-yellow-600 focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        )}
                        placeholder={t('enterPassword')}
                        required
                      />
                      <button 
                        type="button" 
                        onClick={() => setShowPassword(!showPassword)} 
                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-500 hover:text-yellow-500 cursor-pointer focus:outline-none group-focus-within:text-yellow-600 transition-colors duration-200"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  {error && (
                    <p className="animate-in fade-in slide-in-from-top-1 pl-2 pt-1 text-[15px] font-semibold text-red-500">
                      {error}
                    </p>
                  )}
                  {successMessage && (
                    <p className="animate-in fade-in slide-in-from-top-1 pl-2 pt-1 text-[15px] font-semibold text-emerald-400">
                      {successMessage}
                    </p>
                  )}
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="flex items-center justify-between pt-2">
                  <label className="flex items-center space-x-3 cursor-pointer group">
                    <div className={cn("w-5 h-5 border-2 rounded bg-slate-900/50 flex items-center justify-center transition-colors relative", rememberMe ? "border-yellow-600" : "border-slate-700 group-hover:border-yellow-600")}>
                      <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="peer sr-only" />
                      <Check className={cn("w-3.5 h-3.5 text-yellow-600 transition-opacity absolute", rememberMe ? "opacity-100" : "opacity-0")} strokeWidth={3} />
                    </div>
                    <span className="text-[15px] text-slate-300 transition-colors group-hover:text-white">{t('rememberMe')}</span>
                  </label>
                  <button type="button" onClick={() => setCurrentView('forgotPassword')} className="text-[15px] font-medium tracking-wide text-yellow-600 transition-colors hover:text-yellow-500">
                    {t('forgotPassword')}
                  </button>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-br from-[#d4af37] to-[#f5d76e] px-4 py-4 text-base font-bold text-slate-900 shadow-[0_4px_14px_0_rgba(212,175,55,0.3)] transition-all duration-300 hover:-translate-y-0.5 hover:from-[#f5d76e] hover:to-[#ffd700] hover:shadow-[0_6px_20px_rgba(212,175,55,0.4)] focus:outline-none focus:ring-2 focus:ring-yellow-600 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:from-[#d4af37] disabled:hover:to-[#f5d76e] disabled:hover:shadow-[0_4px_14px_0_rgba(212,175,55,0.3)]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-slate-900" />
                      <span className="tracking-wider uppercase">{t('signingIn')}</span>
                    </>
                  ) : (
                    <>
                      <span className="tracking-wider uppercase">{t('signIn')}</span>
                      <ArrowRight className="w-5 h-5 text-slate-900 group-hover:translate-x-2 transition-transform duration-300" />
                    </>
                  )}
                </button>

                {/* Registration Link */}
                <div className="text-center mt-6">
                  <span className="text-[15px] text-slate-400">{t('dontHaveAccount')} </span>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setSuccessMessage('');
                      setCurrentView('register');
                    }}
                    className="text-[15px] font-semibold text-yellow-600 transition-colors hover:text-yellow-500"
                  >
                    {t('register')}
                  </button>
                </div>
              </form>
            </div>
          ) : currentView === 'forgotPassword' ? (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
              {/* Header */}
              <div className="text-center">
                <Logo className="mb-6" />
                <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white mb-3 tracking-wide">{t('resetPassword')}</h1>
                <p className="px-4 font-sans text-base leading-relaxed text-slate-400">{t('retrieveAccount')}</p>
              </div>

              <form onSubmit={(e) => e.preventDefault()} className="space-y-6 mt-10">
                <div className="space-y-6">
                  {/* Username Input */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="reset-username"
                      className="block text-base font-semibold tracking-wide text-slate-200 transition-colors duration-200 group-focus-within:text-yellow-500"
                    >
                      {t('usernameOrEmail')}
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <User className="h-5 w-5 text-slate-500 group-focus-within:text-yellow-600 transition-colors duration-200" />
                      </div>
                      <input
                        id="reset-username"
                        type="text"
                        value={resetUsername}
                        onChange={(e) => setResetUsername(e.target.value)}
                        className="block h-14 w-full rounded-xl border border-slate-800 bg-slate-900/50 pl-12 pr-4 font-sans text-base text-white shadow-inner transition-all duration-300 placeholder:text-slate-500 focus:border-yellow-600 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        placeholder={t('enterUsernameEmailPhone')}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="group mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-yellow-600 px-4 py-4 text-base font-bold text-slate-950 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-yellow-500 focus:outline-none focus:ring-2 focus:ring-yellow-600 focus:ring-offset-2 focus:ring-offset-slate-950"
                >
                  <span className="tracking-wider uppercase">{t('sendResetLink')}</span>
                  <ArrowRight className="w-5 h-5 text-slate-950 group-hover:translate-x-1.5 transition-transform" />
                </button>

                {/* Back to Login */}
                <div className="text-center mt-6">
                  <button 
                    type="button" 
                    onClick={() => {
                      setError('');
                      setSuccessMessage('');
                      setCurrentView('login');
                    }} 
                    className="group inline-flex items-center justify-center gap-2 text-[15px] font-medium tracking-wide text-yellow-600 transition-colors hover:text-yellow-500"
                  >
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    {t('backToLogin')}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8 max-h-[80vh] overflow-y-auto no-scrollbar py-2 px-1">
              {/* Header */}
              <div className="text-center">
                <Logo className="mb-6" />
                <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white mb-3 tracking-wide">{t('createAnAccount')}</h1>
                <p className="px-4 font-sans text-base leading-relaxed text-slate-400">{t('joinLuxurySystem')}</p>
              </div>

              <form onSubmit={handleRegister} className="mt-10" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-6">
                  {/* Full Name */}
                  <div className="space-y-3 sm:col-span-2">
                    <label 
                      htmlFor="reg-fullname"
                      className="block text-base font-semibold tracking-wide text-slate-200 transition-colors duration-200 group-focus-within:text-yellow-500"
                    >
                      {t('fullName')}
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <User className="h-5 w-5 text-slate-500 group-focus-within:text-yellow-600 transition-colors duration-200" />
                      </div>
                      <input
                        id="reg-fullname"
                        type="text"
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        className="block h-14 w-full rounded-xl border border-slate-800 bg-slate-900/50 pl-12 pr-4 font-sans text-base text-white shadow-inner transition-all duration-300 placeholder:text-slate-500 focus:border-yellow-600 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        placeholder="John Doe"
                        required
                      />
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="reg-dob"
                      className="block text-base font-semibold tracking-wide text-slate-200 transition-colors duration-200 group-focus-within:text-yellow-500"
                    >
                      {t('dateOfBirth')}
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Calendar className="h-5 w-5 text-slate-500 group-focus-within:text-yellow-600 transition-colors duration-200" />
                      </div>
                      <input
                        id="reg-dob"
                        type="date"
                        value={regDob}
                        onChange={(e) => setRegDob(e.target.value)}
                        className="block h-14 w-full rounded-xl border border-slate-800 bg-slate-900/50 pl-12 pr-4 font-sans text-base text-white shadow-inner transition-all duration-300 placeholder:text-slate-500 focus:border-yellow-600 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)] [color-scheme:dark]"
                        required
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="reg-email"
                      className="block text-base font-semibold tracking-wide text-slate-200 transition-colors duration-200 group-focus-within:text-yellow-500"
                    >
                      {t('emailAddress')}
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Mail className="h-5 w-5 text-slate-500 group-focus-within:text-yellow-600 transition-colors duration-200" />
                      </div>
                      <input
                        id="reg-email"
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="block h-14 w-full rounded-xl border border-slate-800 bg-slate-900/50 pl-12 pr-4 font-sans text-base text-white shadow-inner transition-all duration-300 placeholder:text-slate-500 focus:border-yellow-600 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        placeholder="john@example.com"
                        required
                      />
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="reg-phone"
                      className="block text-base font-semibold tracking-wide text-slate-200 transition-colors duration-200 group-focus-within:text-yellow-500"
                    >
                      {t('phoneNumber')}
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Phone className="h-5 w-5 text-slate-500 group-focus-within:text-yellow-600 transition-colors duration-200" />
                      </div>
                      <input
                        id="reg-phone"
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="block h-14 w-full rounded-xl border border-slate-800 bg-slate-900/50 pl-12 pr-4 font-sans text-base text-white shadow-inner transition-all duration-300 placeholder:text-slate-500 focus:border-yellow-600 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        placeholder="+1 (555) 000-0000"
                        required
                      />
                    </div>
                  </div>

                  {/* ID Number */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="reg-id"
                      className="block text-base font-semibold tracking-wide text-slate-200 transition-colors duration-200 group-focus-within:text-yellow-500"
                    >
                      {t('idNumber')}
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <CreditCard className="h-5 w-5 text-slate-500 group-focus-within:text-yellow-600 transition-colors duration-200" />
                      </div>
                      <input
                        id="reg-id"
                        type="text"
                        value={regIdNumber}
                        onChange={(e) => setRegIdNumber(e.target.value)}
                        className="block h-14 w-full rounded-xl border border-slate-800 bg-slate-900/50 pl-12 pr-4 font-sans text-base text-white shadow-inner transition-all duration-300 placeholder:text-slate-500 focus:border-yellow-600 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        placeholder={t('passportOrNationalId')}
                        required
                      />
                    </div>
                  </div>

                  {/* Address */}
                  <div className="space-y-3 sm:col-span-2">
                    <label 
                      htmlFor="reg-address"
                      className="block text-base font-semibold tracking-wide text-slate-200 transition-colors duration-200 group-focus-within:text-yellow-500"
                    >
                      {t('address')}
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <MapPin className="h-5 w-5 text-slate-500 group-focus-within:text-yellow-600 transition-colors duration-200" />
                      </div>
                      <input
                        id="reg-address"
                        type="text"
                        value={regAddress}
                        onChange={(e) => setRegAddress(e.target.value)}
                        className="block h-14 w-full rounded-xl border border-slate-800 bg-slate-900/50 pl-12 pr-4 font-sans text-base text-white shadow-inner transition-all duration-300 placeholder:text-slate-500 focus:border-yellow-600 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        placeholder="123 Luxury Ave, Suite 100"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label 
                      htmlFor="reg-password"
                      className="block text-base font-semibold tracking-wide text-slate-200 transition-colors duration-200 group-focus-within:text-yellow-500"
                    >
                      {t('password')}
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-slate-500 group-focus-within:text-yellow-600 transition-colors duration-200" />
                      </div>
                      <input
                        id="reg-password"
                        type="password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="block h-14 w-full rounded-xl border border-slate-800 bg-slate-900/50 pl-12 pr-4 font-sans text-base text-white shadow-inner transition-all duration-300 placeholder:text-slate-500 focus:border-yellow-600 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        placeholder={t('minimumSixCharacters')}
                        required
                        minLength={6}
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label 
                      htmlFor="reg-confirm-password"
                      className="block text-base font-semibold tracking-wide text-slate-200 transition-colors duration-200 group-focus-within:text-yellow-500"
                    >
                      {t('confirmPassword')}
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-slate-500 group-focus-within:text-yellow-600 transition-colors duration-200" />
                      </div>
                      <input
                        id="reg-confirm-password"
                        type="password"
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        className="block h-14 w-full rounded-xl border border-slate-800 bg-slate-900/50 pl-12 pr-4 font-sans text-base text-white shadow-inner transition-all duration-300 placeholder:text-slate-500 focus:border-yellow-600 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        placeholder={t('repeatPassword')}
                        required
                        minLength={6}
                      />
                    </div>
                  </div>
                </div>

                {error && (
                  <p className="animate-in fade-in slide-in-from-top-1 pl-2 pt-4 text-[15px] font-semibold text-red-500">
                    {error}
                  </p>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-yellow-600 px-4 py-4 text-base font-bold text-slate-950 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-yellow-500 focus:outline-none focus:ring-2 focus:ring-yellow-600 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-slate-950" />
                      <span className="tracking-wider uppercase">{t('creating')}</span>
                    </>
                  ) : (
                    <>
                      <span className="tracking-wider uppercase">{t('createAccount')}</span>
                      <ArrowRight className="w-5 h-5 text-slate-950 group-hover:translate-x-1.5 transition-transform" />
                    </>
                  )}
                </button>

                {/* Back to Login */}
                <div className="text-center mt-6">
                  <button 
                    type="button" 
                    onClick={() => {
                      setError('');
                      setSuccessMessage('');
                      setCurrentView('login');
                    }} 
                    className="group inline-flex items-center justify-center gap-2 text-[15px] font-medium tracking-wide text-yellow-600 transition-colors hover:text-yellow-500"
                  >
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    {t('backToLogin')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Bottom Right User Icon */}
        <div className="absolute bottom-6 right-6 flex items-center gap-2 text-slate-500 bg-slate-900/50 px-3 py-1.5 rounded-full border border-slate-800/50 backdrop-blur-sm">
          <Users className="w-4 h-4" />
          <span className="font-mono text-[13px] font-bold">3</span>
        </div>
      </div>
    </div>
  );
}
