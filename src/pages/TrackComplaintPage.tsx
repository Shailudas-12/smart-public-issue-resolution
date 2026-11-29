import React, { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  Ban,
  CheckCircle2,
  Clock,
  Route,
  Search,
  SearchCheck,
  Wrench,
} from 'lucide-react';
import { db, formatTimestamp, getFriendlyErrorMessage } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardShell } from '../components/DashboardShell';
import { StatusBadge } from '../components/StatusBadge';
import { useCitizenSidebar } from './CitizenDashboardPage';
import type { ComplaintRecord } from '../types/civic';

interface TrackComplaintPageProps {
  onNavigate: (path: string) => void;
}

const STEPS = [
  {
    key: 'SUBMITTED',
    title: '1. SUBMITTED',
    desc: 'Complaint logged in Firestore',
    icon: <Clock className="h-5 w-5" />,
  },
  {
    key: 'UNDER_REVIEW',
    title: '2. UNDER REVIEW',
    desc: 'Verified by municipal officer',
    icon: <SearchCheck className="h-5 w-5" />,
  },
  {
    key: 'IN_PROGRESS',
    title: '3. IN PROGRESS',
    desc: 'Field team resolving issue',
    icon: <Wrench className="h-5 w-5" />,
  },
  {
    key: 'COMPLETED',
    title: '4. COMPLETED',
    desc: 'Issue resolved & closed',
    icon: <CheckCircle2 className="h-5 w-5" />,
  },
] as const;

export function TrackComplaintPage({ onNavigate }: TrackComplaintPageProps) {
  const { user, role, citizenProfile, logout } = useAuth();
  const { showToast } = useToast();

  const initialQueryId = new URLSearchParams(window.location.search).get('id') || '';
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [selectedId, setSelectedId] = useState(initialQueryId);
  const [searchInput, setSearchInput] = useState(initialQueryId);

  useEffect(() => {
    if (!user) return;
    const q =
      role === 'ADMIN'
        ? collection(db, 'complaints')
        : query(collection(db, 'complaints'), where('userId', '==', user.uid));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ComplaintRecord, 'id'>),
        }));
        list.sort(
          (a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)
        );
        setComplaints(list);
      },
      (err) => showToast(getFriendlyErrorMessage(err), 'error')
    );
    return () => unsub();
  }, [user, role, showToast]);

  const activeComplaint = useMemo(() => {
    if (!selectedId) return null;
    return (
      complaints.find(
        (c) => c.complaintId.toUpperCase() === selectedId.trim().toUpperCase()
      ) || null
    );
  }, [complaints, selectedId]);

  const handleTrackSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchInput.trim().toUpperCase();
    if (!cleaned) {
      showToast('Please select a complaint or enter a Complaint ID.', 'warning');
      return;
    }
    setSelectedId(cleaned);
    const match = complaints.find((c) => c.complaintId.toUpperCase() === cleaned);
    if (!match) {
      showToast('No complaint found with that ID under your account.', 'error');
    }
  };

  const navItems = useCitizenSidebar('track', onNavigate);
  const displayName =
    role === 'ADMIN'
      ? 'Administrator'
      : citizenProfile?.fullName || user?.displayName || 'Citizen';

  const currentStepIdx = activeComplaint
    ? STEPS.findIndex((s) => s.key === activeComplaint.status)
    : -1;

  return (
    <DashboardShell
      brandLabel="CivicConnect"
      pageTitle="Track Complaint"
      userName={displayName}
      userSublabel={role === 'ADMIN' ? 'Administrator' : 'Citizen Account'}
      navItems={navItems}
      onNavigateHome={() => onNavigate('/')}
      onLogout={async () => {
        await logout();
        onNavigate('/login');
      }}
    >
      {/* Selector Bar */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-slate-900">Find &amp; Track Your Complaint</h2>
        <form
          onSubmit={handleTrackSearch}
          className="mt-4 flex flex-wrap items-end gap-4"
        >
          <div className="flex-1 min-w-[220px]">
            <label htmlFor="trackSelect" className="block text-xs font-semibold text-slate-600">
              Select from Your Complaints
            </label>
            <select
              id="trackSelect"
              value={activeComplaint ? activeComplaint.complaintId : ''}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setSearchInput(e.target.value);
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
            >
              <option value="">-- Choose a complaint --</option>
              {complaints.map((c) => (
                <option key={c.id} value={c.complaintId}>
                  {c.complaintId} — {c.title} ({c.status})
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-[220px]">
            <label htmlFor="trackInput" className="block text-xs font-semibold text-slate-600">
              Or Enter Complaint ID
            </label>
            <input
              id="trackInput"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="e.g., CC-20261129-1234"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-teal-700 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
          >
            <Search className="h-4 w-4" />
            <span>Track</span>
          </button>
        </form>
      </div>

      {/* Result */}
      {activeComplaint ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{activeComplaint.title}</h3>
              <p className="font-mono text-xs text-slate-500">
                Complaint ID: {activeComplaint.complaintId}
              </p>
            </div>
            <StatusBadge status={activeComplaint.status} />
          </div>

          <div className="p-6 space-y-6">
            {activeComplaint.status === 'REJECTED' && (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-950">
                <Ban className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
                <div>
                  <div className="text-sm font-bold">Complaint Rejected</div>
                  <p className="mt-0.5 text-sm">
                    {activeComplaint.rejectionReason || 'No rejection reason specified.'}
                  </p>
                </div>
              </div>
            )}

            {/* Visual Progress Timeline */}
            <div>
              <h4 className="mb-3 text-sm font-bold text-slate-800">Live Progress Timeline</h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {STEPS.map((step, idx) => {
                  const isRejected = activeComplaint.status === 'REJECTED';
                  const isDone = isRejected ? idx === 0 : idx <= currentStepIdx;
                  const isCurrent = !isRejected && idx === currentStepIdx;

                  return (
                    <div
                      key={step.key}
                      className={`rounded-xl border p-4 text-center transition-colors ${
                        isCurrent
                          ? 'border-emerald-600 bg-emerald-50/80'
                          : isDone
                            ? 'border-teal-600 bg-teal-50/50'
                            : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <div
                        className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full ${
                          isCurrent
                            ? 'bg-emerald-700 text-white'
                            : isDone
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {step.icon}
                      </div>
                      <div className="mt-2.5 text-xs font-bold text-slate-900">{step.title}</div>
                      <div className="mt-0.5 text-xs text-slate-600">{step.desc}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Category</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {activeComplaint.category}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Location</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {activeComplaint.location}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Submission Date</div>
                <div className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatTimestamp(activeComplaint.createdAt)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Last Updated</div>
                <div className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatTimestamp(activeComplaint.updatedAt)}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="text-[11px] font-bold text-slate-500 uppercase">
                Complaint Description
              </div>
              <p className="mt-1 text-sm text-slate-800">{activeComplaint.description}</p>
            </div>

            <div className="rounded-lg border border-sky-200 bg-sky-50 p-4">
              <div className="text-[11px] font-bold text-sky-800 uppercase">
                Administrator Remarks
              </div>
              <p className="mt-1 text-sm text-sky-950">
                {activeComplaint.adminRemarks || 'No administrator remarks added yet.'}
              </p>
            </div>

            {activeComplaint.status === 'COMPLETED' && activeComplaint.resolutionNote && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                <div className="text-[11px] font-bold text-emerald-800 uppercase">
                  Official Resolution Note
                </div>
                <p className="mt-1 text-sm font-semibold text-emerald-950">
                  {activeComplaint.resolutionNote}
                </p>
                {activeComplaint.completedAt && (
                  <p className="mt-1 text-xs text-emerald-800 tabular-nums">
                    Completed on: {formatTimestamp(activeComplaint.completedAt)}
                  </p>
                )}
              </div>
            )}

            {(activeComplaint.photoURL || activeComplaint.imageUrl) && (
              <div>
                <div className="mb-1.5 text-xs font-bold text-slate-600 uppercase">
                  Submitted Photograph
                </div>
                <img
                  src={activeComplaint.photoURL || activeComplaint.imageUrl}
                  alt="Complaint photo"
                  className="max-h-72 rounded-xl border border-slate-200 object-cover"
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <Route className="mx-auto h-10 w-10 text-teal-700" />
          <h3 className="mt-3 text-base font-bold text-slate-900">
            Select a complaint to view real-time tracking
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Status changes and resolution notes posted by administrators update automatically.
          </p>
        </div>
      )}
    </DashboardShell>
  );
}
