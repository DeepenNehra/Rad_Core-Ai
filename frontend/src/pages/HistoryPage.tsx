import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Database,
  Lock,
  ShieldCheck,
  Search,
  Eye,
  Trash2,
  CheckCircle2,
  AlertOctagon,
  FileCheck,
  Loader2,
  FolderOpen,
} from 'lucide-react';
import { api } from '../api/client';
import { StudySummary } from '../types';
import { useAuth } from '../context/AuthContext';
import { AuthFormCard } from '../components/AuthModal';

const MODALITIES = [
  'All',
  'X-Ray',
  'X-Ray (Chest)',
  'X-Ray (Bone / Fracture)',
  'CT',
  'MRI',
  'Ultrasound',
];

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();
  const [history, setHistory] = useState<StudySummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [modalityFilter, setModalityFilter] = useState<string>('All');
  const [loadingStudyId, setLoadingStudyId] = useState<string | null>(null);

  const fetchHistory = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.getHistory({
        limit: 100,
        modality: modalityFilter !== 'All' ? modalityFilter : undefined,
      });
      setHistory(data);
    } catch (err: any) {
      if (err.response?.status === 401) {
        logout();
      }
      setError(err.response?.data?.detail || err.message || 'Failed to fetch history');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchHistory();
    }
  }, [isAuthenticated, modalityFilter]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (r) =>
        r.study_id.toLowerCase().includes(q) ||
        (r.patient_id || '').toLowerCase().includes(q) ||
        (r.top_finding || '').toLowerCase().includes(q) ||
        (r.modality || '').toLowerCase().includes(q)
    );
  }, [history, searchQuery]);

  const stats = useMemo(() => {
    const total = history.length;
    const critical = history.filter((h) => h.has_critical_finding || h.urgency_level === 'URGENT').length;
    const signed = history.filter((h) => Boolean(h.signed_off_by)).length;
    const dicom = history.filter((h) => Boolean(h.is_dicom)).length;
    return { total, critical, signed, dicom };
  }, [history]);

  const handleViewStudy = async (studyId: string) => {
    setLoadingStudyId(studyId);
    try {
      const fullRecord = await api.getStudy(studyId);
      navigate('/workstation', { state: { loadedStudy: fullRecord } });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Could not load study details');
    } finally {
      setLoadingStudyId(null);
    }
  };

  const handleSignOff = async (studyId: string) => {
    try {
      const updated = await api.signOffStudy(studyId);
      setHistory((prev) =>
        prev.map((item) => (item.study_id === studyId ? { ...item, ...updated } : item))
      );
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to sign off study');
    }
  };

  const handleDelete = async (studyId: string) => {
    if (!window.confirm(`Delete study record ${studyId} from archive?`)) return;
    try {
      await api.deleteStudy(studyId);
      setHistory((prev) => prev.filter((item) => item.study_id !== studyId));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to delete study');
    }
  };

  // Protected Auth Gate if not logged in
  if (!isAuthenticated) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              <Lock className="w-3.5 h-3.5 text-amber-700" />
              <span>Protected Patient Archive</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 tracking-tight">
              Clinician Authentication Required
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Patient diagnostic reports, DICOM metadata, and prescription drafts are protected by{' '}
              <strong className="text-teal-700">JWT (HS256) Bearer Authentication</strong>. Sign in
              to inspect past studies, perform physician sign-offs, and manage audit records.
            </p>

            <div className="space-y-2.5 pt-2 text-xs">
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white border border-slate-200 shadow-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-900 block">Role-Based Clinician Access</span>
                  <span className="text-slate-600">
                    Every API request to <code className="text-teal-700 font-mono">/api/v1/history</code> &amp;{' '}
                    <code className="text-teal-700 font-mono">/studies/*</code> verifies a signed JWT token.
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white border border-slate-200 shadow-sm">
                <FileCheck className="w-4 h-4 text-teal-700 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-900 block">Digital Sign-Off Audit Trail</span>
                  <span className="text-slate-600">
                    Authenticated physicians can digitally verify studies and stamp their credentials onto exported PDFs.
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <AuthFormCard embedded />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Page Header */}
      <div className="bg-white border border-stone-200/80 rounded-[2rem] p-6 shadow-soft flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#292524] flex items-center gap-2.5">
            <Database className="w-5 h-5 text-[#e07a73]" />
            <span>Protected case history &amp; audit archive</span>
          </h1>
          <p className="text-xs text-[#78716C] mt-1">
            Authenticated session: <strong className="text-[#292524]">{user?.full_name}</strong>{' '}
            ({user?.role}) · Persistent archive verified via JWT.
          </p>
        </div>

        <button
          onClick={fetchHistory}
          className="px-5 py-2.5 rounded-full bg-[#292524] hover:bg-stone-800 text-xs text-[#FDFCF8] font-medium transition-colors"
        >
          Refresh archive
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200/80 rounded-3xl p-5 shadow-soft">
          <span className="text-[11px] uppercase font-medium text-[#78716C]">Total studies</span>
          <p className="text-2xl font-semibold text-[#292524] mt-1 tabular-nums">{stats.total}</p>
        </div>
        <div className="bg-[#FFE4E1]/55 border border-[#FFB7B2]/60 rounded-3xl p-5 shadow-soft">
          <span className="text-[11px] uppercase font-medium text-[#292524]">Urgent / critical</span>
          <p className="text-2xl font-semibold text-rose-800 mt-1 tabular-nums">{stats.critical}</p>
        </div>
        <div className="bg-[#E8EFE8] border border-stone-200/70 rounded-3xl p-5 shadow-soft">
          <span className="text-[11px] uppercase font-medium text-[#292524]">MD signed off</span>
          <p className="text-2xl font-semibold text-emerald-800 mt-1 tabular-nums">{stats.signed}</p>
        </div>
        <div className="bg-[#EFEDF4] border border-stone-200/70 rounded-3xl p-5 shadow-soft">
          <span className="text-[11px] uppercase font-medium text-[#292524]">DICOM studies</span>
          <p className="text-2xl font-semibold text-[#292524] mt-1 tabular-nums">{stats.dicom}</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-stone-200/80 rounded-[2rem] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-soft">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by study ID, patient ID, or finding..."
            className="w-full bg-stone-50 border border-stone-200 rounded-full pl-10 pr-4 py-2 text-xs text-[#292524] placeholder:text-[#78716C] focus:outline-none focus:border-[#FFB7B2] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {MODALITIES.map((mod) => (
            <button
              key={mod}
              onClick={() => setModalityFilter(mod)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all ${
                modalityFilter === mod
                  ? 'bg-[#292524] text-[#FDFCF8] border-[#292524] shadow-2xs'
                  : 'bg-[#FDFCF8] text-[#78716C] border-stone-200 hover:text-[#292524] hover:bg-stone-50'
              }`}
            >
              {mod}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-3xl bg-[#FFE4E1]/70 border border-[#FFB7B2] text-[#292524] text-xs">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-stone-200/80 rounded-[2rem] shadow-soft overflow-hidden">
        {isLoading ? (
          <div className="text-center py-16 text-[#78716C] text-xs space-y-2">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#e07a73]" />
            <p>Retrieving encrypted clinical archive...</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="text-center py-16 text-[#78716C] space-y-2">
            <FolderOpen className="w-10 h-10 mx-auto text-stone-300" />
            <p className="text-sm font-semibold text-[#292524]">No matching studies found</p>
            <p className="text-xs max-w-sm mx-auto">
              Run an analysis on the Doctor Workstation to automatically persist studies here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FDFCF8] text-[11px] uppercase tracking-wider text-[#78716C] border-b border-stone-100">
                <tr>
                  <th className="py-3.5 px-5">Study ID</th>
                  <th className="py-3.5 px-4">Patient</th>
                  <th className="py-3.5 px-4">Modality</th>
                  <th className="py-3.5 px-4">Primary Finding</th>
                  <th className="py-3.5 px-4">Urgency</th>
                  <th className="py-3.5 px-4">Verification</th>
                  <th className="py-3.5 px-4">Timestamp</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-[#292524]">
                {filteredHistory.map((record) => {
                  const count = record.findings_count ?? record.finding_count ?? 0;
                  return (
                    <tr key={record.study_id} className="hover:bg-[#FDFCF8] transition-colors">
                      <td className="py-3.5 px-5 font-mono font-semibold text-[#292524]">
                        {record.study_id}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-[#292524] font-medium">
                          {record.patient_id || 'PT-UNKNOWN'}
                        </div>
                        <div className="text-[10px] text-[#78716C]">
                          {record.age ? `${record.age}y` : 'Age N/A'}, {record.gender || 'Unknown'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EFEDF4] text-[#292524] text-[11px] font-medium">
                          {record.modality}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#292524] max-w-[200px] truncate">
                          {record.top_finding || `${count} findings`}
                        </div>
                        <div className="text-[10px] text-[#78716C] flex items-center gap-1.5">
                          <span>{count} total</span>
                          {record.has_critical_finding && (
                            <span className="text-rose-700 font-bold inline-flex items-center gap-0.5">
                              <AlertOctagon className="w-3 h-3" />
                              CRITICAL
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            record.urgency_level === 'URGENT'
                              ? 'bg-[#FFE4E1] text-rose-800'
                              : record.urgency_level === 'INTERMEDIATE'
                              ? 'bg-[#EFEDF4] text-[#292524]'
                              : 'bg-[#E8EFE8] text-emerald-800'
                          }`}
                        >
                          {record.urgency_level}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {record.signed_off_by ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-800 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                            {record.signed_off_by}
                          </span>
                        ) : (
                          <button
                            onClick={() => handleSignOff(record.study_id)}
                            className="px-2.5 py-1 rounded-full bg-[#E8EFE8] hover:bg-emerald-100 text-[#292524] text-[10px] font-medium transition-colors"
                          >
                            Sign off
                          </button>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#78716C] text-[11px] font-mono tabular-nums">
                        {new Date(record.created_at).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleViewStudy(record.study_id)}
                            disabled={loadingStudyId === record.study_id}
                            className="px-3 py-1 rounded-full bg-[#FFB7B2]/45 hover:bg-[#FFB7B2] text-[#292524] text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                            title="Open Full Report & CDS"
                          >
                            {loadingStudyId === record.study_id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Eye className="w-3 h-3" />
                            )}
                            <span>Open</span>
                          </button>
                          <button
                            onClick={() => handleDelete(record.study_id)}
                            className="p-1.5 rounded-full text-[#78716C] hover:text-rose-700 hover:bg-[#FFE4E1] transition-colors"
                            title="Delete Study"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
