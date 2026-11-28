import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { Header } from './components/Header';
import { LandingPage } from './pages/LandingPage';
import { HomePage } from './pages/HomePage';
import { HistoryPage } from './pages/HistoryPage';
import { AuthProvider } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-clinical-canvas text-slate-900 flex flex-col font-sans antialiased">
        <Header />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/workstation" element={<HomePage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="*" element={<LandingPage />} />
          </Routes>
        </main>
        <AuthModal />
        <footer className="border-t border-slate-200 py-5 px-6 text-center text-xs text-slate-500 bg-white">
          <p className="font-medium text-slate-600">
            MEDIVISTA AI — Multimodal Clinical Imaging Copilot • Academic &amp; Research Decision Support
          </p>
          <p className="text-[11px] text-amber-700 mt-1">
            Mandatory clinical disclaimer: Not an autonomous diagnostic device. All AI findings must
            be verified and co-signed by a licensed clinician.
          </p>
        </footer>
      </div>
    </AuthProvider>
  );
};

export default App;
