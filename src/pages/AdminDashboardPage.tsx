import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Chart, registerables } from 'chart.js';
import {
  Ban,
  CheckCircle2,
  ClipboardList,
  Clock,
  Inbox,
  LayoutDashboard,
  Loader2,
  Save,
  Search,
  SearchCheck,
  ShieldCheck,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { db, formatTimestamp, getFriendlyErrorMessage, toIsoDateOnly } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell';
import { StatusBadge } from '../components/StatusBadge';
import {
  COMPLAINT_CATEGORIES,
  type CitizenProfile,
  type ComplaintRecord,
  type ComplaintStatus,
} from '../types/civic';

Chart.register(...registerables);

type AdminView =
  | 'overview'
  | 'all'
  | 'new'
  | 'in_progress'
  | 'completed'
  | 'rejected'
  | 'citizens'
  | 'profile';

interface AdminDashboardPageProps {
  onNavigate: (path: string) => void;
}

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const { user, adminProfile, logout } = useAuth();
  const { showToast } = useToast();

  const [activeView, setActiveView] = useState<AdminView>('overview');
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [citizens, setCitizens] = useState<CitizenProfile[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Table Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');

  // Manage Modal State
  const [editing, setEditing] = useState<ComplaintRecord | null>(null);
  const [editStatus, setEditStatus] = useState<ComplaintStatus>('SUBMITTED');
  const [editRemarks, setEditRemarks] = useState('');
  const [editResolution, setEditResolution] = useState('');
  const [editRejection, setEditRejection] = useState('');
  const [savingUpdate, setSavingUpdate] = useState(false);

  // Chart refs
  const catCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const statusCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const monthlyCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'complaints'), orderBy('createdAt', 'desc'));
    const unsubComplaints = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ComplaintRecord, 'id'>),
        }));
        setComplaints(list);
        setLoadingData(false);

        const totalComplaints = list.length;
        const completedComplaints = list.filter((c) => c.status === 'COMPLETED').length;
        const pendingComplaints = list.filter((c) =>
          ['SUBMITTED', 'UNDER_REVIEW', 'IN_PROGRESS'].includes(c.status)
        ).length;

        void setDoc(
          doc(db, 'stats', 'summary'),
          {
            totalComplaints,
            completedComplaints,
            pendingComplaints,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => {});
      },
      (err) => {
        showToast(getFriendlyErrorMessage(err), 'error');
        setLoadingData(false);
      }
    );

    const unsubCitizens = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        setCitizens(snap.docs.map((d) => d.data() as CitizenProfile));
      },
      (err) => showToast(getFriendlyErrorMessage(err), 'error')
    );

    return () => {
      unsubComplaints();
      unsubCitizens();
    };
  }, [showToast]);

  const counts = useMemo(() => {
    return {
      total: complaints.length,
      submitted: complaints.filter((c) => c.status === 'SUBMITTED').length,
      review: complaints.filter((c) => c.status === 'UNDER_REVIEW').length,
      progress: complaints.filter((c) => c.status === 'IN_PROGRESS').length,
      completed: complaints.filter((c) => c.status === 'COMPLETED').length,
      rejected: complaints.filter((c) => c.status === 'REJECTED').length,
    };
  }, [complaints]);

  // Render Chart.js charts from live Firestore data whenever overview is visible
  useEffect(() => {
    if (activeView !== 'overview') return;

    const chartInstances: Chart[] = [];

    if (catCanvasRef.current) {
      const catCounts = COMPLAINT_CATEGORIES.map(
        (cat) => complaints.filter((c) => c.category === cat).length
      );
      chartInstances.push(
        new Chart(catCanvasRef.current, {
          type: 'bar',
          data: {
            labels: COMPLAINT_CATEGORIES.map((c) =>
              c.length > 18 ? `${c.slice(0, 18)}…` : c
            ),
            datasets: [
              {
                label: 'Complaints',
                data: catCounts,
                backgroundColor: '#0f766e',
                borderRadius: 6,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
          },
        })
      );
    }

    if (statusCanvasRef.current) {
      chartInstances.push(
        new Chart(statusCanvasRef.current, {
          type: 'doughnut',
          data: {
            labels: ['Submitted', 'Under Review', 'In Progress', 'Completed', 'Rejected'],
            datasets: [
              {
                data: [
                  counts.submitted,
                  counts.review,
                  counts.progress,
                  counts.completed,
                  counts.rejected,
                ],
                backgroundColor: ['#0284c7', '#d97706', '#4f46e5', '#059669', '#dc2626'],
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' } },
          },
        })
      );
    }

    if (monthlyCanvasRef.current) {
      const monthMap: Record<string, number> = {};
      complaints.forEach((c) => {
        if (!c.createdAt) return;
        const d =
          typeof c.createdAt.toDate === 'function'
            ? c.createdAt.toDate()
            : new Date(c.createdAt as unknown as string);
        if (Number.isNaN(d.getTime())) return;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        monthMap[key] = (monthMap[key] || 0) + 1;
      });
      const keys = Object.keys(monthMap).sort();
      const labels = keys.map((k) => {
        const [yr, mo] = k.split('-');
        return new Date(Number(yr), Number(mo) - 1, 1).toLocaleDateString('en-IN', {
          month: 'short',
          year: 'numeric',
        });
      });

      chartInstances.push(
        new Chart(monthlyCanvasRef.current, {
          type: 'line',
          data: {
            labels: labels.length ? labels : ['No Data Yet'],
            datasets: [
              {
                label: 'Monthly Complaints',
                data: keys.length ? keys.map((k) => monthMap[k]) : [0],
                borderColor: '#064e3b',
                backgroundColor: 'rgba(15, 118, 110, 0.16)',
                fill: true,
                tension: 0.3,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
          },
        })
      );
    }

    return () => {
      chartInstances.forEach((inst) => inst.destroy());
    };
  }, [activeView, complaints, counts]);

  const switchView = (view: AdminView) => {
    setActiveView(view);
    if (view === 'all' || view === 'new') {
      setStatusFilter('ALL');
    } else if (view === 'in_progress') {
      setStatusFilter('IN_PROGRESS');
    } else if (view === 'completed') {
      setStatusFilter('COMPLETED');
    } else if (view === 'rejected') {
      setStatusFilter('REJECTED');
    }
  };

  const navItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'Dashboard',
      icon: <LayoutDashboard className="h-4 w-4" />,
      active: activeView === 'overview',
      onClick: () => switchView('overview'),
    },
    {
      id: 'all',
      label: 'All Complaints',
      icon: <ClipboardList className="h-4 w-4" />,
      active: activeView === 'all',
      onClick: () => switchView('all'),
    },
    {
      id: 'new',
      label: 'New Complaints',
      icon: <Inbox className="h-4 w-4" />,
      active: activeView === 'new',
      onClick: () => switchView('new'),
    },
    {
      id: 'in_progress',
      label: 'In Progress',
      icon: <Wrench className="h-4 w-4" />,
      active: activeView === 'in_progress',
      onClick: () => switchView('in_progress'),
    },
    {
      id: 'completed',
      label: 'Completed',
      icon: <CheckCircle2 className="h-4 w-4" />,
      active: activeView === 'completed',
      onClick: () => switchView('completed'),
    },
    {
      id: 'rejected',
      label: 'Rejected',
      icon: <Ban className="h-4 w-4" />,
      active: activeView === 'rejected',
      onClick: () => switchView('rejected'),
    },
    {
      id: 'citizens',
      label: 'Manage Citizens',
      icon: <Users className="h-4 w-4" />,
      active: activeView === 'citizens',
      onClick: () => switchView('citizens'),
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: <UserCheck className="h-4 w-4" />,
      active: activeView === 'profile',
      onClick: () => switchView('profile'),
    },
  ];

  const filteredComplaints = useMemo(() => {
    const term = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (activeView === 'new' && !['SUBMITTED', 'UNDER_REVIEW'].includes(c.status)) {
        return false;
      }
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (dateFilter && toIsoDateOnly(c.createdAt) !== dateFilter) return false;
      if (
        term &&
        !c.complaintId.toLowerCase().includes(term) &&
        !c.title.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [complaints, activeView, statusFilter, categoryFilter, dateFilter, search]);

  const openManageModal = (c: ComplaintRecord) => {
    setEditing(c);
    setEditStatus(c.status);
    setEditRemarks(c.adminRemarks || '');
    setEditResolution(c.resolutionNote || '');
    setEditRejection(c.rejectionReason || '');
  };

  const handleSaveAdminUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;

    const cleanRemarks = editRemarks.trim();
    const cleanResolution = editResolution.trim();
    const cleanRejection = editRejection.trim();

    if (editStatus === 'COMPLETED' && !cleanResolution) {
      showToast('Resolution note is mandatory when marking a complaint as COMPLETED.', 'error');
      return;
    }
    if (editStatus === 'REJECTED' && !cleanRejection) {
      showToast('Rejection reason is mandatory when marking a complaint as REJECTED.', 'error');
      return;
    }

    setSavingUpdate(true);
    try {
      const payload: Record<string, unknown> = {
        status: editStatus,
        adminRemarks: cleanRemarks,
        resolutionNote: editStatus === 'COMPLETED' ? cleanResolution : '',
        rejectionReason: editStatus === 'REJECTED' ? cleanRejection : '',
        updatedAt: serverTimestamp(),
      };
      if (editStatus === 'COMPLETED') {
        payload.completedAt = serverTimestamp();
      }

      await updateDoc(doc(db, 'complaints', editing.id), payload);
      setEditing(null);
      showToast(`Complaint ${editing.complaintId} updated to ${editStatus}.`, 'success');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    } finally {
      setSavingUpdate(false);
    }
  };

  const viewTitles: Record<AdminView, string> = {
    overview: 'Administrator Dashboard',
    all: 'All Complaints',
    new: 'New & Under Review Complaints',
    in_progress: 'In Progress Complaints',
    completed: 'Completed Complaints',
    rejected: 'Rejected Complaints',
    citizens: 'Manage Citizens',
    profile: 'Administrator Profile',
  };

  const isComplaintsTableView = ['all', 'new', 'in_progress', 'completed', 'rejected'].includes(
    activeView
  );

  return (
    <DashboardShell
      brandLabel="CivicConnect Admin"
      isAdmin
      pageTitle={viewTitles[activeView]}
      userName={adminProfile?.fullName || adminProfile?.name || 'Municipal Administrator'}
      userSublabel={user?.email || 'ADMIN'}
      navItems={navItems}
      onNavigateHome={() => onNavigate('/')}
      onLogout={async () => {
        await logout();
        onNavigate('/admin-login');
      }}
    >
      {/* Overview View */}
      {activeView === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {[
              { label: 'Total Complaints', val: counts.total, icon: <ClipboardList className="h-5 w-5 text-teal-700" /> },
              { label: 'Submitted', val: counts.submitted, icon: <Clock className="h-5 w-5 text-sky-700" /> },
              { label: 'Under Review', val: counts.review, icon: <SearchCheck className="h-5 w-5 text-amber-700" /> },
              { label: 'In Progress', val: counts.progress, icon: <Wrench className="h-5 w-5 text-indigo-700" /> },
              { label: 'Completed', val: counts.completed, icon: <CheckCircle2 className="h-5 w-5 text-emerald-700" /> },
              { label: 'Rejected', val: counts.rejected, icon: <Ban className="h-5 w-5 text-red-700" /> },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-500">{kpi.label}</div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                    {loadingData ? '—' : kpi.val}
                  </div>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
                  {kpi.icon}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-4 text-sm font-bold text-slate-900">Complaints by Category</h3>
              <div className="h-72">
                <canvas ref={catCanvasRef} />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-4 text-sm font-bold text-slate-900">Complaints by Status</h3>
              <div className="h-72">
                <canvas ref={statusCanvasRef} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 text-sm font-bold text-slate-900">Monthly Complaint Statistics</h3>
            <div className="h-72">
              <canvas ref={monthlyCanvasRef} />
            </div>
          </div>
        </div>
      )}

      {/* Complaints Management Table View */}
      {isComplaintsTableView && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">{viewTitles[activeView]}</h2>
            <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
              {filteredComplaints.length} Records
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50 px-6 py-3.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Complaint ID or Title..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by submission date"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
            />

            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('ALL');
                setStatusFilter('ALL');
                setDateFilter('');
              }}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Complaint ID</th>
                  <th className="px-5 py-3.5">Citizen Name</th>
                  <th className="px-5 py-3.5">Complaint Title</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Location</th>
                  <th className="px-5 py-3.5">Submission Date</th>
                  <th className="px-5 py-3.5">Current Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loadingData ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-10 text-center text-slate-500">
                      Loading complaints...
                    </td>
                  </tr>
                ) : filteredComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-slate-500">
                      No complaints match the current filters.
                    </td>
                  </tr>
                ) : (
                  filteredComplaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {c.complaintId}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-800">{c.citizenName}</div>
                        {c.citizenEmail && (
                          <div className="text-xs text-slate-500">{c.citizenEmail}</div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-900">{c.title}</td>
                      <td className="px-5 py-3.5 text-slate-600">{c.category}</td>
                      <td className="px-5 py-3.5 text-slate-600">{c.location}</td>
                      <td className="px-5 py-3.5 text-slate-600 tabular-nums whitespace-nowrap">
                        {formatTimestamp(c.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openManageModal(c)}
                          className="rounded-md bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manage Citizens View */}
      {activeView === 'citizens' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">Registered Citizens</h2>
            <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
              {citizens.length} Citizens
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-6 py-3.5">Full Name</th>
                  <th className="px-6 py-3.5">Email Address</th>
                  <th className="px-6 py-3.5">Mobile Number</th>
                  <th className="px-6 py-3.5">Joined Date</th>
                  <th className="px-6 py-3.5 text-right">Complaints Filed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {citizens.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                      No registered citizens found.
                    </td>
                  </tr>
                ) : (
                  citizens.map((u) => {
                    const count = complaints.filter((c) => c.userId === u.uid).length;
                    return (
                      <tr key={u.uid} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5 font-semibold text-slate-900">{u.fullName}</td>
                        <td className="px-6 py-3.5 text-slate-600">{u.email}</td>
                        <td className="px-6 py-3.5 text-slate-600 tabular-nums">{u.mobileNumber || '—'}</td>
                        <td className="px-6 py-3.5 text-slate-600 tabular-nums">
                          {formatTimestamp(u.createdAt)}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono font-bold text-teal-800 tabular-nums">
                          {count}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admin Profile View */}
      {activeView === 'profile' && (
        <div className="max-w-lg rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">Administrator Profile</h2>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
              <ShieldCheck className="h-4 w-4" />
              <span>ADMIN VERIFIED</span>
            </span>
          </div>
          <div className="p-6 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Administrator Name</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">
                {adminProfile?.fullName || adminProfile?.name || user?.displayName || 'Municipal Administrator'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Email Address</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{user?.email || '—'}</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Account Role</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">
                {adminProfile?.role || 'ADMIN'}
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                await logout();
                onNavigate('/admin-login');
              }}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              Secure Logout
            </button>
          </div>
        </div>
      )}

      {/* Manage Complaint Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{editing.title}</h3>
                <p className="font-mono text-xs text-slate-500">
                  Complaint ID: {editing.complaintId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Citizen Name</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">{editing.citizenName}</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Citizen Email</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">{editing.citizenEmail || '—'}</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Category</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">{editing.category}</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Location</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">{editing.location}</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-2">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Submitted On</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                    {formatTimestamp(editing.createdAt)}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Description</div>
                <p className="mt-1 text-sm text-slate-800">{editing.description}</p>
              </div>

              {editing.latitude !== null && editing.longitude !== null && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm">
                  <span className="font-semibold text-slate-700">GPS Coordinates: </span>
                  <span className="font-mono text-slate-900">
                    {editing.latitude}, {editing.longitude}
                  </span>
                </div>
              )}

              {(editing.photoURL || editing.imageUrl) && (
                <div>
                  <div className="mb-1.5 text-xs font-bold text-slate-600 uppercase">
                    Uploaded Complaint Photograph
                  </div>
                  <img
                    src={editing.photoURL || editing.imageUrl}
                    alt="Complaint photo"
                    className="max-h-56 rounded-lg border border-slate-200 object-cover"
                  />
                </div>
              )}

              <hr className="border-slate-200" />

              <form id="adminManageForm" onSubmit={handleSaveAdminUpdate} className="space-y-4">
                <div>
                  <label htmlFor="admStatusSelect" className="block text-sm font-semibold text-slate-700">
                    Update Complaint Status <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="admStatusSelect"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as ComplaintStatus)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                  >
                    <option value="SUBMITTED">SUBMITTED</option>
                    <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="admRemarksInput" className="block text-sm font-semibold text-slate-700">
                    Administrator Remarks
                  </label>
                  <textarea
                    id="admRemarksInput"
                    rows={3}
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                    placeholder="Add inspection or progress remarks visible to the citizen..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>

                {editStatus === 'COMPLETED' && (
                  <div>
                    <label htmlFor="admResolutionInput" className="block text-sm font-semibold text-emerald-900">
                      Resolution Note <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="admResolutionInput"
                      rows={3}
                      value={editResolution}
                      onChange={(e) => setEditResolution(e.target.value)}
                      placeholder="Describe the action taken to resolve this issue (mandatory for COMPLETED)..."
                      className="mt-1 w-full rounded-lg border border-emerald-400 bg-emerald-50/40 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                      required
                    />
                  </div>
                )}

                {editStatus === 'REJECTED' && (
                  <div>
                    <label htmlFor="admRejectionInput" className="block text-sm font-semibold text-red-900">
                      Rejection Reason <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="admRejectionInput"
                      rows={3}
                      value={editRejection}
                      onChange={(e) => setEditRejection(e.target.value)}
                      placeholder="Provide a clear reason for rejecting this complaint (mandatory for REJECTED)..."
                      className="mt-1 w-full rounded-lg border border-red-400 bg-red-50/40 px-3.5 py-2.5 text-sm focus:border-red-700 focus:outline-none"
                      required
                    />
                  </div>
                )}
              </form>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="adminManageForm"
                disabled={savingUpdate}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60 cursor-pointer"
              >
                {savingUpdate ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>{savingUpdate ? 'Saving...' : 'Save Status Update'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
