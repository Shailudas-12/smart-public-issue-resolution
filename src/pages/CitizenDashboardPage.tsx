import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  Gauge,
  Route,
  SearchCheck,
  User,
  Wrench,
} from 'lucide-react';
import { db, formatTimestamp, getFriendlyErrorMessage } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell';
import { StatusBadge } from '../components/StatusBadge';
import type { ComplaintRecord } from '../types/civic';

interface CitizenPageProps {
  onNavigate: (path: string) => void;
}

export function useCitizenSidebar(
  activeId: string,
  onNavigate: (path: string) => void
): SidebarNavItem[] {
  return [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <Gauge className="h-4 w-4" />,
      active: activeId === 'dashboard',
      onClick: () => onNavigate('/citizen-dashboard'),
    },
    {
      id: 'report',
      label: 'Report New Issue',
      icon: <FilePlus2 className="h-4 w-4" />,
      active: activeId === 'report',
      onClick: () => onNavigate('/report-complaint'),
    },
    {
      id: 'complaints',
      label: 'My Complaints',
      icon: <ClipboardList className="h-4 w-4" />,
      active: activeId === 'complaints',
      onClick: () => onNavigate('/my-complaints'),
    },
    {
      id: 'track',
      label: 'Track Complaint',
      icon: <Route className="h-4 w-4" />,
      active: activeId === 'track',
      onClick: () => onNavigate('/track-complaint'),
    },
    {
      id: 'profile',
      label: 'My Profile',
      icon: <User className="h-4 w-4" />,
      active: activeId === 'profile',
      onClick: () => onNavigate('/citizen-profile'),
    },
  ];
}

export function CitizenDashboardPage({ onNavigate }: CitizenPageProps) {
  const { user, citizenProfile, logout } = useAuth();
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'complaints'), where('userId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ComplaintRecord, 'id'>),
        }));
        items.sort(
          (a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)
        );
        setComplaints(items);
        setLoadingData(false);
      },
      (err) => {
        showToast(getFriendlyErrorMessage(err), 'error');
        setLoadingData(false);
      }
    );
    return () => unsub();
  }, [user, showToast]);

  const navItems = useCitizenSidebar('dashboard', onNavigate);
  const displayName = citizenProfile?.fullName || user?.displayName || 'Citizen';

  const stats = [
    {
      label: 'Total Complaints',
      value: complaints.length,
      icon: <ClipboardList className="h-5 w-5 text-teal-700" />,
    },
    {
      label: 'Submitted',
      value: complaints.filter((c) => c.status === 'SUBMITTED').length,
      icon: <Clock className="h-5 w-5 text-sky-700" />,
    },
    {
      label: 'Under Review',
      value: complaints.filter((c) => c.status === 'UNDER_REVIEW').length,
      icon: <SearchCheck className="h-5 w-5 text-amber-700" />,
    },
    {
      label: 'In Progress',
      value: complaints.filter((c) => c.status === 'IN_PROGRESS').length,
      icon: <Wrench className="h-5 w-5 text-indigo-700" />,
    },
    {
      label: 'Completed',
      value: complaints.filter((c) => c.status === 'COMPLETED').length,
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-700" />,
    },
  ];

  const recent = complaints.slice(0, 6);

  return (
    <DashboardShell
      brandLabel="CivicConnect"
      pageTitle="Citizen Dashboard"
      userName={displayName}
      userSublabel="Citizen Account"
      navItems={navItems}
      onNavigateHome={() => onNavigate('/')}
      onLogout={async () => {
        await logout();
        onNavigate('/login');
      }}
    >
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Welcome back, {displayName}</h2>
          <p className="text-sm text-slate-600">
            Track your reported public issues and view official updates in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/report-complaint')}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <FilePlus2 className="h-4 w-4" />
          <span>Report New Issue</span>
        </button>
      </div>

      {/* KPI Row */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5"
          >
            <div>
              <div className="text-xs font-semibold text-slate-500">{stat.label}</div>
              <div className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {loadingData ? '—' : stat.value}
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 border border-slate-200">
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Recent Complaints Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-base font-bold text-slate-900">Recent Complaints</h3>
          <button
            type="button"
            onClick={() => onNavigate('/my-complaints')}
            className="text-sm font-semibold text-teal-700 hover:underline cursor-pointer"
          >
            View All Complaints
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
              <tr>
                <th className="px-6 py-3.5">Complaint ID</th>
                <th className="px-6 py-3.5">Complaint Title &amp; Outcome</th>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Last Updated</th>
                <th className="px-6 py-3.5">Current Status</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loadingData ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    Loading your complaints from Firestore...
                  </td>
                </tr>
              ) : recent.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <p className="font-medium text-slate-700">No complaints submitted yet.</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Spot a pothole, broken streetlight, or drainage issue? Submit your first report.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('/report-complaint')}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
                    >
                      Report an Issue
                    </button>
                  </td>
                </tr>
              ) : (
                recent.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {c.complaintId}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-slate-900">{c.title}</div>
                      {c.status === 'COMPLETED' && c.resolutionNote && (
                        <div className="mt-1 text-xs text-emerald-800">
                          <span className="font-semibold">Resolution Note:</span> {c.resolutionNote}
                        </div>
                      )}
                      {c.status === 'REJECTED' && c.rejectionReason && (
                        <div className="mt-1 text-xs text-red-800">
                          <span className="font-semibold">Rejection Reason:</span> {c.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{c.category}</td>
                    <td className="px-6 py-3.5 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatTimestamp(c.updatedAt || c.createdAt)}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(`/track-complaint?id=${encodeURIComponent(c.complaintId)}`)
                        }
                        className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
