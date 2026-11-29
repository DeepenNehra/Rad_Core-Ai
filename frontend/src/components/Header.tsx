import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, History, Lock, Unlock, LogOut, Home } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const Header: React.FC = () => {
  const location = useLocation();
  const { user, isAuthenticated, openAuthModal, logout } = useAuth();
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [dbType, setDbType] = useState<string>('db');

  useEffect(() => {
    let isMounted = true;
    api
      .getHealth()
      .then((data) => {
        if (isMounted) {
          setIsHealthy(data.status === 'healthy');
          if (data.database_backend) setDbType(data.database_backend);
        }
      })
      .catch(() => {
        if (isMounted) setIsHealthy(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="sticky top-4 z-40 px-4 sm:px-6 pointer-events-none">
      <header className="pointer-events-auto mx-auto w-full max-w-5xl bg-white/70 backdrop-blur-[20px] border border-stone-200/75 rounded-full px-4 sm:px-5 py-2.5 shadow-soft flex items-center justify-between gap-3">
        {/* Softly Coral Dot Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
          <span className="w-7 h-7 rounded-full bg-[#FFB7B2] flex items-center justify-center shadow-2xs transition-transform duration-300 group-hover:scale-105">
            <span className="w-2 h-2 rounded-full bg-white" />
          </span>
          <span className="font-medium text-base tracking-tight text-[#292524]">
            Medivista
          </span>
          <span className="hidden sm:inline-block font-cursive text-xl text-[#78716C] leading-none -mb-0.5">
            clinical
          </span>
        </Link>

        {/* Center Navigation Links (14px Outfit Medium) */}
        {isAuthenticated ? (
          <nav className="flex items-center gap-1 sm:gap-2 text-[14px] font-medium">
            <Link
              to="/"
              className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-all ${
                location.pathname === '/'
                  ? 'bg-[#EFEDF4] text-[#292524]'
                  : 'text-[#78716C] hover:text-[#292524]'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Living room</span>
            </Link>
            <Link
              to="/workstation"
              className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-all ${
                location.pathname === '/workstation'
                  ? 'bg-[#E8EFE8] text-[#292524]'
                  : 'text-[#78716C] hover:text-[#292524]'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Workstation</span>
            </Link>
            <Link
              to="/history"
              className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-all ${
                location.pathname === '/history'
                  ? 'bg-[#EFEDF4] text-[#292524]'
                  : 'text-[#78716C] hover:text-[#292524]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Case history</span>
              <Unlock className="w-3 h-3 text-emerald-700" />
            </Link>
          </nav>
        ) : (
          <nav className="hidden md:flex items-center gap-6 text-[14px] font-medium text-[#78716C]">
            <a href="#scenarios" className="hover:text-[#292524] transition-colors">
              Scenarios
            </a>
            <a href="#preview" className="hover:text-[#292524] transition-colors">
              Experience
            </a>
            <a href="#faq" className="hover:text-[#292524] transition-colors">
              Questions
            </a>
            <a href="#portal" className="hover:text-[#292524] transition-colors">
              Clinician login
            </a>
          </nav>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div
            className="hidden lg:flex items-center gap-1.5 text-[11px] font-medium text-[#78716C] bg-stone-100/80 px-2.5 py-1 rounded-full"
            title={isHealthy ? `Engine ready (${dbType})` : 'Engine waking up'}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isHealthy === true
                  ? 'bg-emerald-500'
                  : isHealthy === false
                  ? 'bg-[#FFB7B2]'
                  : 'bg-amber-400'
              }`}
            />
            <span>{isHealthy === true ? 'Ready' : isHealthy === false ? 'Waking' : 'Syncing'}</span>
          </div>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-1.5 bg-[#E8EFE8] rounded-full pl-3 pr-1.5 py-1">
              <span className="text-xs font-medium text-[#292524] max-w-[110px] truncate">
                {user.full_name}
              </span>
              <button
                onClick={logout}
                className="p-1.5 rounded-full bg-white/80 text-[#78716C] hover:text-rose-700 transition-colors"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={openAuthModal}
              className="px-4 py-1.5 rounded-full bg-[#292524] hover:bg-stone-700 text-[#FDFCF8] text-[13px] font-medium flex items-center gap-1.5 transition-all"
            >
              <Lock className="w-3 h-3 text-[#FFB7B2]" />
              <span>Sign in</span>
            </button>
          )}
        </div>
      </header>
    </div>
  );
};
