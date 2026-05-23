import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ArrowRight, ArrowLeft, Eye, EyeOff, Check, Hotel, Users, User, Mail, Calendar, Phone, MapPin, CreditCard, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { authService } from '../services/api';
import { clearAuthStorage, normalizeCurrentUser, normalizeRole, persistAuthSession } from '../utils/authStorage';
import { useUser } from '../contexts/UserContext';

export function LoginPage() {
  const [role, setRole] = useState<'ADMIN' | 'GUEST'>('ADMIN');
  const [currentView, setCurrentView] = useState<'login' | 'forgotPassword' | 'register'>('login');
  const [username, setUsername] = useState('');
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

  const navigate = useNavigate();
  const { setAuthenticatedUser } = useUser();

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const savedUsername = localStorage.getItem('dua_leo_saved_username');
    if (savedUsername) {
      setUsername(savedUsername);
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      clearAuthStorage();

      const data = await authService.login({ username, password }) as any;
      const token = String(data?.token || '');
      const user = normalizeCurrentUser(data?.user);
      const responseRole = normalizeRole(data?.role);

      if (!token || !user || (responseRole && responseRole !== user.role)) {
        throw new Error('Login succeeded but the authenticated user payload was invalid.');
      }

      if (rememberMe) {
        localStorage.setItem('dua_leo_saved_username', username);
      } else {
        localStorage.removeItem('dua_leo_saved_username');
      }

      persistAuthSession(token, user);
      setAuthenticatedUser(user);
      
      if (user.role === 'ADMIN') {
        navigate('/dashboard');
      } else {
        navigate('/guest/portal');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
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
        
        <div className="relative z-10 backdrop-blur-lg bg-white/10 border border-white/20 p-12 rounded-3xl max-w-2xl text-center shadow-2xl animate-in fade-in zoom-in-95 duration-1000 slide-in-from-bottom-4">
          <h2 className="text-4xl lg:text-5xl font-serif text-white font-semibold mb-6 leading-snug drop-shadow-lg">
            Elevating Hospitality.<br/>Empowering Excellence.
          </h2>
          <p className="text-white/90 font-sans text-lg leading-loose drop-shadow-md">
            Experience the pinnacle of luxury management with our state-of-the-art property management system.
          </p>
        </div>
      </div>

      {/* Right Column - Login Form (50%) */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 lg:p-16 bg-slate-950 relative">
        <div className="w-full max-w-md space-y-8">
          {currentView === 'login' ? (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
              {/* Header */}
              <div className="text-center">
                <Hotel className="w-12 h-12 text-yellow-600 mx-auto mb-6 drop-shadow-md" strokeWidth={1.5} />
                <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white mb-3 tracking-wide">Welcome Back</h1>
                <p className="text-yellow-600 font-sans text-sm tracking-widest uppercase">
                  Sign in to your {role === 'ADMIN' ? 'administrative' : 'guest'} account
                </p>
              </div>

              <form onSubmit={handleLogin} className={cn("space-y-6 mt-10", error && "animate-shake")}>
                {/* Role Tabs */}
                <div className="flex bg-slate-900/50 p-1.5 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setRole('ADMIN')}
                    className={cn(
                      "flex-1 py-2.5 text-sm font-semibold tracking-wider uppercase rounded-lg transition-all",
                      role === 'ADMIN' 
                        ? "bg-yellow-600 text-slate-950 shadow-md" 
                        : "text-slate-400 hover:text-white"
                    )}
                  >
                    Admin Login
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('GUEST')}
                    className={cn(
                      "flex-1 py-2.5 text-sm font-semibold tracking-wider uppercase rounded-lg transition-all",
                      role === 'GUEST' 
                        ? "bg-yellow-600 text-slate-950 shadow-md" 
                        : "text-slate-400 hover:text-white"
                    )}
                  >
                    Guest Login
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Username Input */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="username"
                      className={cn(
                        "block text-base sm:text-lg font-semibold tracking-wide transition-colors duration-200",
                        error ? "text-red-400" : "text-slate-200 group-focus-within:text-yellow-500"
                      )}
                    >
                      Username
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <User className={cn("h-5 w-5 transition-colors duration-200", error ? "text-red-500" : "text-slate-500 group-focus-within:text-yellow-600")} />
                      </div>
                      <input
                        id="username"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className={cn(
                          "block w-full h-14 pl-12 pr-4 bg-slate-900/50 border rounded-xl text-base text-white placeholder-slate-500 focus:outline-none transition-all duration-300 font-sans shadow-inner",
                          error 
                            ? "border-red-500/50 focus:border-red-500 focus:ring-1 focus:ring-red-500/50" 
                            : "border-slate-800 focus:border-yellow-600 focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        )}
                        placeholder="Enter your username, email, or phone"
                        required
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="password"
                      className={cn(
                        "block text-base sm:text-lg font-semibold tracking-wide transition-colors duration-200",
                        error ? "text-red-400" : "text-slate-200 group-focus-within:text-yellow-500"
                      )}
                    >
                      Password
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
                          "block w-full h-14 pl-12 pr-12 bg-slate-900/50 border rounded-xl text-base text-white placeholder-slate-500 focus:outline-none transition-all duration-300 font-sans shadow-inner",
                          error 
                            ? "border-red-500/50 focus:border-red-500 focus:ring-1 focus:ring-red-500/50" 
                            : "border-slate-800 focus:border-yellow-600 focus:ring-1 focus:ring-yellow-600/50 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)]"
                        )}
                        placeholder="Enter your password"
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
                    <p className="text-red-500 text-sm font-semibold pl-2 pt-1 animate-in fade-in slide-in-from-top-1">
                      {error}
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
                    <span className="text-sm text-slate-300 group-hover:text-white transition-colors">Remember me</span>
                  </label>
                  <button type="button" onClick={() => setCurrentView('forgotPassword')} className="text-sm text-yellow-600 hover:text-yellow-500 transition-colors font-medium tracking-wide">
                    Forgot Password?
                  </button>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-3 py-4 px-4 rounded-xl shadow-[0_4px_14px_0_rgba(212,175,55,0.3)] text-sm font-bold text-slate-900 bg-gradient-to-br from-[#d4af37] to-[#f5d76e] hover:from-[#f5d76e] hover:to-[#ffd700] hover:shadow-[0_6px_20px_rgba(212,175,55,0.4)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950 focus:ring-yellow-600 transition-all duration-300 transform hover:scale-[1.02] group mt-8 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:from-[#d4af37] disabled:hover:to-[#f5d76e] disabled:hover:shadow-[0_4px_14px_0_rgba(212,175,55,0.3)]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-slate-900" />
                      <span className="tracking-wider uppercase">Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span className="tracking-wider uppercase">Sign In</span>
                      <ArrowRight className="w-5 h-5 text-slate-900 group-hover:translate-x-2 transition-transform duration-300" />
                    </>
                  )}
                </button>

                {/* Registration Link */}
                <div className="text-center mt-6">
                  <span className="text-slate-400 text-sm">Don't have an account yet? </span>
                  <button type="button" onClick={() => setCurrentView('register')} className="text-yellow-600 hover:text-yellow-500 font-semibold text-sm transition-colors">
                    Register
                  </button>
                </div>
              </form>
            </div>
          ) : currentView === 'forgotPassword' ? (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
              {/* Header */}
              <div className="text-center">
                <Hotel className="w-12 h-12 text-yellow-600 mx-auto mb-6 drop-shadow-md" strokeWidth={1.5} />
                <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white mb-3 tracking-wide">Reset Password</h1>
                <p className="text-slate-400 font-sans text-sm px-4 leading-relaxed">Enter your username, email, or phone number to retrieve your account.</p>
              </div>

              <form onSubmit={(e) => e.preventDefault()} className="space-y-6 mt-10">
                <div className="space-y-6">
                  {/* Username Input */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="reset-username"
                      className="block text-base sm:text-lg font-semibold tracking-wide text-slate-200 group-focus-within:text-yellow-500 transition-colors duration-200"
                    >
                      Username or Email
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
                        className="block w-full h-14 pl-12 pr-4 bg-slate-900/50 border border-slate-800 rounded-xl text-base text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:border-yellow-600 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)] transition-all duration-300 font-sans shadow-inner"
                        placeholder="Enter your username, email, or phone"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-3 py-4 px-4 rounded-xl shadow-lg text-sm font-bold text-slate-950 bg-yellow-600 hover:bg-yellow-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950 focus:ring-yellow-600 transition-all transform hover:-translate-y-0.5 group mt-8"
                >
                  <span className="tracking-wider uppercase">Send Reset Link</span>
                  <ArrowRight className="w-5 h-5 text-slate-950 group-hover:translate-x-1.5 transition-transform" />
                </button>

                {/* Back to Login */}
                <div className="text-center mt-6">
                  <button 
                    type="button" 
                    onClick={() => setCurrentView('login')} 
                    className="inline-flex items-center justify-center gap-2 text-sm text-yellow-600 hover:text-yellow-500 transition-colors font-medium tracking-wide group"
                  >
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    Back to Login
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8 max-h-[80vh] overflow-y-auto no-scrollbar py-2 px-1">
              {/* Header */}
              <div className="text-center">
                <Hotel className="w-12 h-12 text-yellow-600 mx-auto mb-6 drop-shadow-md" strokeWidth={1.5} />
                <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white mb-3 tracking-wide">Create an Account</h1>
                <p className="text-slate-400 font-sans text-sm px-4 leading-relaxed">Join our luxury property management system.</p>
              </div>

              <form onSubmit={(e) => e.preventDefault()} className="mt-10">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-6">
                  {/* Full Name */}
                  <div className="space-y-3 sm:col-span-2">
                    <label 
                      htmlFor="reg-fullname"
                      className="block text-base sm:text-lg font-semibold tracking-wide text-slate-200 group-focus-within:text-yellow-500 transition-colors duration-200"
                    >
                      Full Name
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
                        className="block w-full h-14 pl-12 pr-4 bg-slate-900/50 border border-slate-800 rounded-xl text-base text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:border-yellow-600 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)] transition-all duration-300 font-sans shadow-inner"
                        placeholder="John Doe"
                        required
                      />
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="reg-dob"
                      className="block text-base sm:text-lg font-semibold tracking-wide text-slate-200 group-focus-within:text-yellow-500 transition-colors duration-200"
                    >
                      Date of Birth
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
                        className="block w-full h-14 pl-12 pr-4 bg-slate-900/50 border border-slate-800 rounded-xl text-base text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:border-yellow-600 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)] transition-all duration-300 font-sans shadow-inner [color-scheme:dark]"
                        required
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="reg-email"
                      className="block text-base sm:text-lg font-semibold tracking-wide text-slate-200 group-focus-within:text-yellow-500 transition-colors duration-200"
                    >
                      Email Address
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
                        className="block w-full h-14 pl-12 pr-4 bg-slate-900/50 border border-slate-800 rounded-xl text-base text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:border-yellow-600 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)] transition-all duration-300 font-sans shadow-inner"
                        placeholder="john@example.com"
                        required
                      />
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="reg-phone"
                      className="block text-base sm:text-lg font-semibold tracking-wide text-slate-200 group-focus-within:text-yellow-500 transition-colors duration-200"
                    >
                      Phone Number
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
                        className="block w-full h-14 pl-12 pr-4 bg-slate-900/50 border border-slate-800 rounded-xl text-base text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:border-yellow-600 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)] transition-all duration-300 font-sans shadow-inner"
                        placeholder="+1 (555) 000-0000"
                        required
                      />
                    </div>
                  </div>

                  {/* ID Number */}
                  <div className="space-y-3">
                    <label 
                      htmlFor="reg-id"
                      className="block text-base sm:text-lg font-semibold tracking-wide text-slate-200 group-focus-within:text-yellow-500 transition-colors duration-200"
                    >
                      ID Number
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
                        className="block w-full h-14 pl-12 pr-4 bg-slate-900/50 border border-slate-800 rounded-xl text-base text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:border-yellow-600 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)] transition-all duration-300 font-sans shadow-inner"
                        placeholder="Passport or National ID"
                        required
                      />
                    </div>
                  </div>

                  {/* Address */}
                  <div className="space-y-3 sm:col-span-2">
                    <label 
                      htmlFor="reg-address"
                      className="block text-base sm:text-lg font-semibold tracking-wide text-slate-200 group-focus-within:text-yellow-500 transition-colors duration-200"
                    >
                      Address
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
                        className="block w-full h-14 pl-12 pr-4 bg-slate-900/50 border border-slate-800 rounded-xl text-base text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:border-yellow-600 focus:shadow-[0_0_15px_rgba(212,175,55,0.15)] transition-all duration-300 font-sans shadow-inner"
                        placeholder="123 Luxury Ave, Suite 100"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-3 py-4 px-4 rounded-xl shadow-lg text-sm font-bold text-slate-950 bg-yellow-600 hover:bg-yellow-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950 focus:ring-yellow-600 transition-all transform hover:-translate-y-0.5 group mt-8"
                >
                  <span className="tracking-wider uppercase">Create Account</span>
                  <ArrowRight className="w-5 h-5 text-slate-950 group-hover:translate-x-1.5 transition-transform" />
                </button>

                {/* Back to Login */}
                <div className="text-center mt-6">
                  <button 
                    type="button" 
                    onClick={() => setCurrentView('login')} 
                    className="inline-flex items-center justify-center gap-2 text-sm text-yellow-600 hover:text-yellow-500 transition-colors font-medium tracking-wide group"
                  >
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    Back to Login
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Bottom Right User Icon */}
        <div className="absolute bottom-6 right-6 flex items-center gap-2 text-slate-500 bg-slate-900/50 px-3 py-1.5 rounded-full border border-slate-800/50 backdrop-blur-sm">
          <Users className="w-4 h-4" />
          <span className="text-xs font-bold font-mono">3</span>
        </div>
      </div>
    </div>
  );
}
