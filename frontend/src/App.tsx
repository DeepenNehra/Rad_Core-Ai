import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Header } from './components/Header';
import { LandingPage } from './pages/LandingPage';
import { HomePage } from './pages/HomePage';
import { HistoryPage } from './pages/HistoryPage';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';

const RequireAuth: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
};

const GRAIN_SVG_URI = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`;

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-[#FDFCF8] text-[#292524] flex flex-col font-sans antialiased overflow-x-hidden relative">
        {/* Global Analog Paper Grain Overlay (0.35 opacity, overlay blend) */}
        <div
          aria-hidden="true"
          className="fixed inset-0 z-50 pointer-events-none opacity-35 mix-blend-overlay"
          style={{ backgroundImage: GRAIN_SVG_URI }}
        />

        <Header />

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route
              path="/workstation"
              element={
                <RequireAuth>
                  <HomePage />
                </RequireAuth>
              }
            />
            <Route
              path="/history"
              element={
                <RequireAuth>
                  <HistoryPage />
                </RequireAuth>
              }
            />
            <Route path="*" element={<LandingPage />} />
          </Routes>
        </main>

        <AuthModal />

        <footer className="border-t border-stone-200/70 py-8 px-6 text-center text-xs text-[#78716C] bg-[#FDFCF8]">
          <p className="font-medium text-[#292524]">
            Medivista Clinical — Multimodal clinical imaging copilot crafted for calm, accurate care
          </p>
          <p className="text-[11px] text-[#78716C] mt-1">
            Clinical notice: Not an autonomous diagnostic device. Every finding requires licensed
            physician verification.
          </p>
        </footer>
      </div>
    </AuthProvider>
  );
};

export default App;
