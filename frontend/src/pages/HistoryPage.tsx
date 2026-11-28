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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <Database className="w-5 h-5 text-teal-700" />
            <span>Protected Case History &amp; Clinical Audit Archive</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Authenticated Session: <strong className="text-emerald-700">{user?.full_name}</strong>{' '}
            ({user?.role}) • Persistent archive verified via JWT.
          </p>
        </div>

        <button
          onClick={fetchHistory}
          className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs text-teal-800 font-semibold transition-colors"
        >
          Refresh Archive
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <span className="text-[11px] uppercase font-semibold text-slate-500">Total Studies</span>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{stats.total}</p>
        </div>
        <div className="bg-white border border-rose-200 rounded-xl p-4 shadow-sm">
          <span className="text-[11px] uppercase font-semibold text-rose-700">Urgent / Critical</span>
          <p className="text-2xl font-bold text-rose-600 mt-1 tabular-nums">{stats.critical}</p>
        </div>
        <div className="bg-white border border-emerald-200 rounded-xl p-4 shadow-sm">
          <span className="text-[11px] uppercase font-semibold text-emerald-700">MD Signed Off</span>
          <p className="text-2xl font-bold text-emerald-600 mt-1 tabular-nums">{stats.signed}</p>
        </div>
        <div className="bg-white border border-teal-200 rounded-xl p-4 shadow-sm">
          <span className="text-[11px] uppercase font-semibold text-teal-700">DICOM Studies</span>
          <p className="text-2xl font-bold text-teal-700 mt-1 tabular-nums">{stats.dicom}</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Study ID, Patient ID, or Finding..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {MODALITIES.map((mod) => (
            <button
              key={mod}
              onClick={() => setModalityFilter(mod)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                modalityFilter === mod
                  ? 'bg-teal-700 text-white border-teal-700 font-semibold shadow-sm'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {mod}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="text-center py-16 text-slate-500 text-xs space-y-2">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-teal-700" />
            <p>Retrieving encrypted clinical archive...</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="text-center py-16 text-slate-500 space-y-2">
            <FolderOpen className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-sm font-semibold text-slate-900">No Matching Studies Found</p>
            <p className="text-xs max-w-sm mx-auto">
              Run an analysis on the Doctor Workstation to automatically persist studies here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Study ID</th>
                  <th className="py-3.5 px-4">Patient</th>
                  <th className="py-3.5 px-4">Modality</th>
                  <th className="py-3.5 px-4">Primary Finding</th>
                  <th className="py-3.5 px-4">Urgency</th>
                  <th className="py-3.5 px-4">Verification</th>
                  <th className="py-3.5 px-4">Timestamp</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-slate-700">
                {filteredHistory.map((record) => {
                  const count = record.findings_count ?? record.finding_count ?? 0;
                  return (
                    <tr key={record.study_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-teal-700">
                        {record.study_id}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono text-slate-900 font-medium">
                          {record.patient_id || 'PT-UNKNOWN'}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {record.age ? `${record.age}y` : 'Age N/A'}, {record.gender || 'Unknown'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-800 text-[11px] font-medium">
                          {record.modality}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 max-w-[200px] truncate">
                          {record.top_finding || `${count} findings`}
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1.5">
                          <span>{count} total</span>
                          {record.has_critical_finding && (
                            <span className="text-rose-700 font-bold inline-flex items-center gap-0.5">
                              <AlertOctagon className="w-3 h-3" />
                              CRITICAL
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase ${
                            record.urgency_level === 'URGENT'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : record.urgency_level === 'INTERMEDIATE'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {record.urgency_level}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {record.signed_off_by ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            {record.signed_off_by}
                          </span>
                        ) : (
                          <button
                            onClick={() => handleSignOff(record.study_id)}
                            className="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10px] font-semibold transition-colors"
                          >
                            Sign Off
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-[11px] font-mono tabular-nums">
                        {new Date(record.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleViewStudy(record.study_id)}
                            disabled={loadingStudyId === record.study_id}
                            className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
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
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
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
