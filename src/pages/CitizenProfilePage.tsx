import React, { useEffect, useState } from 'react';
import { updateProfile } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { AlertCircle, CheckCircle2, Loader2, Save } from 'lucide-react';
import { db, formatTimestamp, getFriendlyErrorMessage } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardShell } from '../components/DashboardShell';
import { useCitizenSidebar } from './CitizenDashboardPage';

interface CitizenProfilePageProps {
  onNavigate: (path: string) => void;
}

export function CitizenProfilePage({ onNavigate }: CitizenProfilePageProps) {
  const { user, citizenProfile, refreshProfile, logout } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(citizenProfile?.fullName || '');
  const [mobileNumber, setMobileNumber] = useState(citizenProfile?.mobileNumber || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (citizenProfile) {
      setFullName(citizenProfile.fullName || '');
      setMobileNumber(citizenProfile.mobileNumber || '');
    }
  }, [citizenProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg('');
    setSuccessMsg('');

    const cleanName = fullName.trim();
    const cleanMobile = mobileNumber.trim();
    if (cleanName.length < 2) {
      setErrorMsg('Full name must be at least 2 characters.');
      return;
    }
    if (cleanMobile && !/^[0-9+\-\s]{10,15}$/.test(cleanMobile)) {
      setErrorMsg('Please enter a valid mobile number (10 to 15 digits) or leave it blank.');
      return;
    }

    setSaving(true);
    try {
      const updatePayload: Record<string, string> = {
        fullName: cleanName,
      };
      if (cleanMobile) {
        updatePayload.mobileNumber = cleanMobile;
      }
      await updateDoc(doc(db, 'users', user.uid), updatePayload);
      await updateProfile(user, { displayName: cleanName });
      await refreshProfile();
      setSuccessMsg('Profile updated successfully.');
      showToast('Profile updated.', 'success');
    } catch (err) {
      setErrorMsg(getFriendlyErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const navItems = useCitizenSidebar('profile', onNavigate);
  const displayName = citizenProfile?.fullName || user?.displayName || 'Citizen';

  return (
    <DashboardShell
      brandLabel="CivicConnect"
      pageTitle="My Profile"
      userName={displayName}
      userSublabel="Citizen Account"
      navItems={navItems}
      onNavigateHome={() => onNavigate('/')}
      onLogout={async () => {
        await logout();
        onNavigate('/login');
      }}
    >
      <div className="max-w-xl rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Citizen Account Details</h2>
          <span className="text-xs font-bold text-emerald-800">Role: CITIZEN</span>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          {errorMsg && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor="profName" className="block text-sm font-semibold text-slate-700">
              Full Name
            </label>
            <input
              id="profName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
              required
            />
          </div>

          <div>
            <label htmlFor="profEmail" className="block text-sm font-semibold text-slate-700">
              Email Address
            </label>
            <input
              id="profEmail"
              type="email"
              value={citizenProfile?.email || user?.email || ''}
              disabled
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600"
            />
          </div>

          <div>
            <label htmlFor="profMobile" className="block text-sm font-semibold text-slate-700">
              Mobile Number
            </label>
            <input
              id="profMobile"
              type="tel"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
              required
            />
          </div>

          <div>
            <label htmlFor="profJoined" className="block text-sm font-semibold text-slate-700">
              Member Since
            </label>
            <input
              id="profJoined"
              type="text"
              value={formatTimestamp(citizenProfile?.createdAt)}
              disabled
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600 tabular-nums"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{saving ? 'Updating...' : 'Update Profile'}</span>
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}
