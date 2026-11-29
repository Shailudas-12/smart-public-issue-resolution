import React, { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { FilePlus2, Search, X } from 'lucide-react';
import { db, formatTimestamp, getFriendlyErrorMessage } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardShell } from '../components/DashboardShell';
import { StatusBadge } from '../components/StatusBadge';
import { useCitizenSidebar } from './CitizenDashboardPage';
import type { ComplaintRecord } from '../types/civic';

interface MyComplaintsPageProps {
  onNavigate: (path: string) => void;
}

export function MyComplaintsPage({ onNavigate }: MyComplaintsPageProps) {
  const { user, citizenProfile, logout } = useAuth();
  const { showToast } = useToast();

  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState<ComplaintRecord | null>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'complaints'), where('userId', '==', user.uid));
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
        setLoadingData(false);
      },
      (err) => {
        showToast(getFriendlyErrorMessage(err), 'error');
        setLoadingData(false);
      }
    );
    return () => unsub();
  }, [user, showToast]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (!term) return true;
      return (
        c.complaintId.toLowerCase().includes(term) ||
        c.title.toLowerCase().includes(term) ||
        c.location.toLowerCase().includes(term)
      );
    });
  }, [complaints, search, statusFilter]);

  const navItems = useCitizenSidebar('complaints', onNavigate);
  const displayName = citizenProfile?.fullName || user?.displayName || 'Citizen';

  return (
    <DashboardShell
      brandLabel="CivicConnect"
      pageTitle="My Complaints"
      userName={displayName}
      userSublabel="Citizen Account"
      navItems={navItems}
      onNavigateHome={() => onNavigate('/')}
      onLogout={async () => {
        await logout();
        onNavigate('/login');
      }}
    >
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">All Submitted Complaints</h2>
          <button
            type="button"
            onClick={() => onNavigate('/report-complaint')}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>New Complaint</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50 px-6 py-3.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Complaint ID, title, or location..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-700 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
              <tr>
                <th className="px-6 py-3.5">Complaint ID</th>
                <th className="px-6 py-3.5">Title</th>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Location</th>
                <th className="px-6 py-3.5">Submitted Date</th>
                <th className="px-6 py-3.5">Current Status</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loadingData ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-500">
                    Loading complaints...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    No matching complaints found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {c.complaintId}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-900">{c.title}</td>
                    <td className="px-6 py-3.5 text-slate-600">{c.category}</td>
                    <td className="px-6 py-3.5 text-slate-600">{c.location}</td>
                    <td className="px-6 py-3.5 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatTimestamp(c.createdAt)}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelected(c)}
                          className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(`/track-complaint?id=${encodeURIComponent(c.complaintId)}`)
                          }
                          className="rounded-md bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
                        >
                          Track
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selected.title}</h3>
                <p className="font-mono text-xs text-slate-500">{selected.complaintId}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close details modal"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Category</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">{selected.category}</div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Status</div>
                  <div className="mt-1"><StatusBadge status={selected.status} /></div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Location</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">{selected.location}</div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Submitted On</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                    {formatTimestamp(selected.createdAt)}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Last Updated</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                    {formatTimestamp(selected.updatedAt || selected.createdAt)}
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Description</div>
                <p className="mt-1 text-sm text-slate-800">{selected.description}</p>
              </div>

              {selected.adminRemarks && (
                <div className="rounded-lg border border-sky-200 bg-sky-50 p-4">
                  <div className="text-[11px] font-bold text-sky-800 uppercase">Administrator Remarks</div>
                  <p className="mt-1 text-sm text-sky-950">{selected.adminRemarks}</p>
                </div>
              )}

              {selected.status === 'COMPLETED' && selected.resolutionNote && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                  <div className="text-[11px] font-bold text-emerald-800 uppercase">Official Resolution Note</div>
                  <p className="mt-1 text-sm font-semibold text-emerald-950">{selected.resolutionNote}</p>
                </div>
              )}

              {selected.status === 'REJECTED' && selected.rejectionReason && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                  <div className="text-[11px] font-bold text-red-800 uppercase">Rejection Reason</div>
                  <p className="mt-1 text-sm text-red-950">{selected.rejectionReason}</p>
                </div>
              )}

              {(selected.photoURL || selected.imageUrl) && (
                <div>
                  <div className="mb-1.5 text-xs font-bold text-slate-600 uppercase">
                    Uploaded Photograph
                  </div>
                  <img
                    src={selected.photoURL || selected.imageUrl}
                    alt="Complaint attachment"
                    className="max-h-64 rounded-lg border border-slate-200 object-cover"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-3.5">
              <button
                type="button"
                onClick={() => {
                  const cid = selected.complaintId;
                  setSelected(null);
                  onNavigate(`/track-complaint?id=${encodeURIComponent(cid)}`);
                }}
                className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
              >
                Open Full Timeline
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
