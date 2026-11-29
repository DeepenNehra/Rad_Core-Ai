import React, { useState } from 'react';
import { Lock, ShieldCheck, UserPlus, LogIn, X, Sparkles, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthCardProps {
  embedded?: boolean;
  onSuccess?: () => void;
}

export const AuthFormCard: React.FC<AuthCardProps> = ({ embedded = false, onSuccess }) => {
  const { login, register, closeAuthModal } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Radiologist');
  const [department, setDepartment] = useState('Diagnostic Radiology');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fillDemoDoctor = () => {
    setMode('login');
    setUsername('dr.nehra');
    setPassword('doctor123');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await login(username, password);
      } else {
        await register({
          username,
          email,
          full_name: fullName,
          password,
          role,
          department,
        });
      }
      onSuccess?.();
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Authentication failed';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-stone-200/80 rounded-[2rem] shadow-soft w-full max-w-md overflow-hidden">
      {/* Warm Tactile Header */}
      <div className="bg-[#FDFCF8] px-6 py-5 border-b border-stone-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#EFEDF4] flex items-center justify-center text-[#292524]">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold tracking-tight text-[#292524]">
              Clinician access
            </h2>
            <p className="text-xs text-[#78716C]">
              Sign in to unlock workstation &amp; archive
            </p>
          </div>
        </div>
        {!embedded && (
          <button
            onClick={closeAuthModal}
            className="text-[#78716C] hover:text-[#292524] p-1.5 rounded-full hover:bg-stone-100 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="px-6 pt-5">
        <div className="grid grid-cols-2 gap-1 bg-stone-100/90 p-1 rounded-full text-xs">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 rounded-full font-medium flex items-center justify-center gap-1.5 transition-all ${
              mode === 'login'
                ? 'bg-white text-[#292524] shadow-soft'
                : 'text-[#78716C] hover:text-[#292524]'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign in</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`py-2 rounded-full font-medium flex items-center justify-center gap-1.5 transition-all ${
              mode === 'register'
                ? 'bg-white text-[#292524] shadow-soft'
                : 'text-[#78716C] hover:text-[#292524]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Create account</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {error && (
          <div className="p-3.5 rounded-2xl bg-[#FFE4E1]/70 border border-[#FFB7B2] text-[#292524] text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-700 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'login' && (
          <div className="p-3.5 rounded-2xl bg-[#E8EFE8]/85 border border-stone-200/60 flex items-center justify-between gap-2">
            <div className="text-xs text-[#292524]">
              <span className="font-medium block">Demo clinician pass</span>
              <span className="font-mono text-[11px] text-[#78716C]">
                dr.nehra / doctor123
              </span>
            </div>
            <button
              type="button"
              onClick={fillDemoDoctor}
              className="px-3 py-1.5 rounded-full bg-white hover:bg-stone-50 border border-stone-200 text-[#292524] text-xs font-medium flex items-center gap-1 transition-all shadow-2xs"
            >
              <Sparkles className="w-3 h-3 text-[#FFB7B2]" />
              <span>Auto-fill</span>
            </button>
          </div>
        )}

        {mode === 'register' && (
          <>
            <div>
              <label className="block text-xs font-medium text-[#292524] mb-1">
                Full name &amp; credentials
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. A. Sharma, MD"
                className="w-full bg-stone-50 border border-stone-200 rounded-full px-4 py-2.5 text-sm text-[#292524] focus:outline-none focus:bg-white focus:border-[#FFB7B2]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292524] mb-1">
                Institutional email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="clinician@hospital.org"
                className="w-full bg-stone-50 border border-stone-200 rounded-full px-4 py-2.5 text-sm text-[#292524] focus:outline-none focus:bg-white focus:border-[#FFB7B2]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#292524] mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-full px-3 py-2 text-xs text-[#292524] focus:outline-none focus:border-[#FFB7B2]"
                >
                  <option value="Radiologist">Radiologist</option>
                  <option value="Attending Physician">Attending Physician</option>
                  <option value="Orthopedic Surgeon">Orthopedic Surgeon</option>
                  <option value="Resident">Resident</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292524] mb-1">Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-full px-3 py-2 text-xs text-[#292524] focus:outline-none focus:border-[#FFB7B2]"
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-medium text-[#292524] mb-1">
            {mode === 'login' ? 'Username or email' : 'Username'}
          </label>
          <input
            type="text"
            name="username"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={mode === 'login' ? 'dr.nehra' : 'choose_username'}
            className="w-full bg-stone-50 border border-stone-200 rounded-full px-4 py-2.5 text-sm text-[#292524] focus:outline-none focus:bg-white focus:border-[#FFB7B2] font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292524] mb-1">Password</label>
          <input
            type="password"
            name="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
            minLength={4}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full bg-stone-50 border border-stone-200 rounded-full px-4 py-2.5 text-sm text-[#292524] focus:outline-none focus:bg-white focus:border-[#FFB7B2]"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 px-5 rounded-full bg-[#292524] hover:bg-stone-800 hover:scale-[1.01] text-[#FDFCF8] font-medium text-sm shadow-soft transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <ShieldCheck className="w-4 h-4 text-[#FFB7B2]" />
          <span>
            {isSubmitting
              ? 'Verifying credentials...'
              : mode === 'login'
              ? 'Sign in & open workstation'
              : 'Create account & continue'}
          </span>
        </button>

        <p className="text-[11px] text-center text-[#78716C] pt-1">
          Protected with 30-day JWT sessions &amp; bcrypt salted hashing
        </p>
      </form>
    </div>
  );
};

export const AuthModal: React.FC = () => {
  const { isAuthModalOpen, closeAuthModal } = useAuth();
  if (!isAuthModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#292524]/35 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={closeAuthModal}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
        <AuthFormCard />
      </div>
    </div>
  );
};
