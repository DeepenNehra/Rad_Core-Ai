import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Stethoscope,
  Activity,
  History,
  Lock,
  Unlock,
  LogIn,
  LogOut,
  ShieldAlert,
  UserCheck,
  Home,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const Header: React.FC = () => {
  const location = useLocation();
  const { user, isAuthenticated, openAuthModal, logout } = useAuth();
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [dbType, setDbType] = useState<string>('sqlite');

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
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shadow-sm group-hover:bg-teal-800 transition-colors">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-display font-bold text-lg text-slate-900 tracking-tight">
                MEDIVISTA<span className="text-teal-700">.AI</span>
              </span>
              <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                Clinical Copilot
              </span>
            </div>
            <p className="text-[11px] text-slate-500 -mt-0.5 hidden sm:block">
              Multimodal Radiology &amp; Decision Support
            </p>
          </div>
        </Link>

        {/* Navigation — ONLY visible after clinician signs in */}
        {isAuthenticated && (
          <nav className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <Link
              to="/"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                location.pathname === '/'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Home className="w-3.5 h-3.5 text-teal-700" />
              <span>Overview</span>
            </Link>
            <Link
              to="/workstation"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                location.pathname === '/workstation'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-teal-700" />
              <span>Workstation</span>
            </Link>
            <Link
              to="/history"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                location.pathname === '/history'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5 text-teal-700" />
              <span>Case History</span>
              <Unlock className="w-3 h-3 text-emerald-600" />
            </Link>
          </nav>
        )}

        {/* Status & Account */}
        <div className="flex items-center space-x-2.5">
          <div className="hidden md:flex items-center space-x-2 text-xs bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200">
            <span
              className={`w-2 h-2 rounded-full ${
                isHealthy === true
                  ? 'bg-emerald-500 animate-pulse'
                  : isHealthy === false
                  ? 'bg-rose-500'
                  : 'bg-amber-500'
              }`}
            />
            <span className="text-[11px] font-medium text-slate-600">
              {isHealthy === true
                ? `Engine Online (${dbType.toUpperCase()})`
                : isHealthy === false
                ? 'Backend Waking Up...'
                : 'Checking...'}
            </span>
          </div>

          {!isAuthenticated && (
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1.5 rounded-lg">
              <Lock className="w-3 h-3 text-amber-600" />
              <span>Workstation Locked</span>
            </div>
          )}

          {isAuthenticated && (
            <div className="hidden xl:flex items-center gap-1.5 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>MD Sign-Off Required</span>
            </div>
          )}

          {isAuthenticated && user ? (
            <div className="flex items-center space-x-2 bg-emerald-50/70 border border-emerald-200 rounded-xl pl-3 pr-1.5 py-1">
              <div className="flex items-center gap-1.5 text-xs">
                <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span className="text-slate-900 font-semibold text-[11px] max-w-[130px] truncate">
                  {user.full_name}
                </span>
              </div>
              <button
                onClick={logout}
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-100 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={openAuthModal}
              className="px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Clinician Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
