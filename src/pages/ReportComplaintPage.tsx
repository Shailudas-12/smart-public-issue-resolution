import React, { useRef, useState } from 'react';
import { addDoc, collection, doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  Loader2,
  MapPin,
  Send,
  Trash2,
} from 'lucide-react';
import { db, getFriendlyErrorMessage, storage } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardShell } from '../components/DashboardShell';
import { useCitizenSidebar } from './CitizenDashboardPage';
import { COMPLAINT_CATEGORIES } from '../types/civic';

interface ReportComplaintPageProps {
  onNavigate: (path: string) => void;
}

function generateComplaintId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `CC-${y}${m}${d}-${rand}`;
}

export function ReportComplaintPage({ onNavigate }: ReportComplaintPageProps) {
  const { user, citizenProfile, logout } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState('No GPS coordinates attached');

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');
  const [createdId, setCreatedId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navItems = useCitizenSidebar('report', onNavigate);
  const displayName = citizenProfile?.fullName || user?.displayName || 'Citizen';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      showToast('Only JPEG, PNG, or WEBP photographs are allowed.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size must be 5 MB or less.', 'error');
      e.target.value = '';
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImagePreview(String(ev.target?.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.', 'warning');
      return;
    }
    setGpsStatus('Detecting current coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatitude(lat);
        setLongitude(lng);
        setGpsStatus(`GPS Attached: ${lat}, ${lng}`);
        showToast('GPS coordinates attached.', 'success');
      },
      () => {
        setGpsStatus('Unable to detect GPS (permission denied or unavailable).');
        showToast('Could not retrieve GPS location.', 'warning');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !user) return;

    setErrorMsg('');
    setCreatedId('');

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanLoc = location.trim();

    if (cleanTitle.length < 3) {
      setErrorMsg('Complaint title must be at least 3 characters.');
      return;
    }
    if (!category) {
      setErrorMsg('Please select a complaint category.');
      return;
    }
    if (cleanDesc.length < 10) {
      setErrorMsg('Please provide a detailed description (at least 10 characters).');
      return;
    }
    if (cleanLoc.length < 3) {
      setErrorMsg('Please enter the location or street address.');
      return;
    }

    setSubmitting(true);
    try {
      const complaintId = generateComplaintId();
      let photoURL = '';

      if (imageFile) {
        try {
          const safeFileName = `${Date.now()}_${imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
          const storageRef = ref(storage, `complaints/${user.uid}/${safeFileName}`);
          await uploadBytes(storageRef, imageFile, { contentType: imageFile.type });
          photoURL = await getDownloadURL(storageRef);
        } catch (uploadErr) {
          const uploadMsg = getFriendlyErrorMessage(uploadErr);
          setErrorMsg(`Photo upload failed: ${uploadMsg}`);
          showToast(`Photo upload failed: ${uploadMsg}`, 'error');
          return;
        }
      }

      const rawName = (citizenProfile?.fullName || user?.displayName || '').trim();
      const safeCitizenName = rawName.length >= 2 ? rawName.slice(0, 120) : 'Citizen';
      const rawEmail = (user.email || citizenProfile?.email || '').trim();
      const safeCitizenEmail = rawEmail.length >= 3 ? rawEmail.slice(0, 254) : 'citizen@civicconnect.local';

      await addDoc(collection(db, 'complaints'), {
        complaintId,
        userId: user.uid,
        citizenName: safeCitizenName,
        citizenEmail: safeCitizenEmail,
        title: cleanTitle,
        category,
        description: cleanDesc,
        location: cleanLoc,
        latitude,
        longitude,
        photoURL,
        status: 'SUBMITTED',
        adminRemarks: '',
        resolutionNote: '',
        rejectionReason: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        completedAt: null,
      });

      // Update aggregate public stats non-blockingly so stats rules never prevent filing a complaint
      try {
        await runTransaction(db, async (transaction) => {
          const statsRef = doc(db, 'stats', 'summary');
          const statsSnap = await transaction.get(statsRef);
          if (statsSnap.exists()) {
            const data = statsSnap.data();
            transaction.update(statsRef, {
              totalComplaints: Number(data.totalComplaints || 0) + 1,
              pendingComplaints: Number(data.pendingComplaints || 0) + 1,
              completedComplaints: Number(data.completedComplaints || 0),
              updatedAt: serverTimestamp(),
            });
          } else {
            transaction.set(statsRef, {
              totalComplaints: 1,
              completedComplaints: 0,
              pendingComplaints: 1,
              updatedAt: serverTimestamp(),
            });
          }
        });
      } catch (statsErr) {
        console.warn('Complaint saved, but stats/summary could not be updated:', statsErr);
      }

      setCreatedId(complaintId);
      showToast(`Complaint ${complaintId} submitted successfully!`, 'success');
      setTitle('');
      setCategory('');
      setDescription('');
      setLocation('');
      setLatitude(null);
      setLongitude(null);
      setGpsStatus('No GPS coordinates attached');
      clearImage();
    } catch (err) {
      const friendly = getFriendlyErrorMessage(err);
      setErrorMsg(friendly);
      showToast(friendly, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      brandLabel="CivicConnect"
      pageTitle="Report New Issue"
      userName={displayName}
      userSublabel="Citizen Account"
      navItems={navItems}
      onNavigateHome={() => onNavigate('/')}
      onLogout={async () => {
        await logout();
        onNavigate('/login');
      }}
    >
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">Submit a Public Issue Complaint</h2>
          <span className="text-xs text-slate-500">Required fields marked *</span>
        </div>

        <div className="p-6">
          {errorMsg && (
            <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <span>{errorMsg}</span>
            </div>
          )}

          {createdId && (
            <div role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                <span>Complaint Submitted Successfully</span>
              </div>
              <p className="mt-1 text-sm">
                Your generated Complaint ID:{' '}
                <strong className="font-mono text-base">{createdId}</strong>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(`/track-complaint?id=${encodeURIComponent(createdId)}`)
                  }
                  className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
                >
                  Track This Complaint
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/my-complaints')}
                  className="rounded-lg border border-emerald-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                >
                  View My Complaints
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="issueTitle" className="block text-sm font-semibold text-slate-700">
                  Complaint Title <span className="text-red-600">*</span>
                </label>
                <input
                  id="issueTitle"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Deep pothole near Central Market"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="issueCategory" className="block text-sm font-semibold text-slate-700">
                  Complaint Category <span className="text-red-600">*</span>
                </label>
                <select
                  id="issueCategory"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                  required
                >
                  <option value="">-- Select Category --</option>
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="issueDescription" className="block text-sm font-semibold text-slate-700">
                Complaint Description <span className="text-red-600">*</span>
              </label>
              <textarea
                id="issueDescription"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the problem, severity, safety hazard, and nearby landmarks..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="issueLocation" className="block text-sm font-semibold text-slate-700">
                Location / Address <span className="text-red-600">*</span>
              </label>
              <input
                id="issueLocation"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Street name, ward number, locality landmark"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-700">
                Optional GPS Location
              </span>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleDetectGps}
                  className="inline-flex items-center gap-2 rounded-lg border border-teal-700 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Detect Current GPS Coordinates</span>
                </button>
                {latitude !== null && longitude !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setLatitude(null);
                      setLongitude(null);
                      setGpsStatus('No GPS coordinates attached');
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Clear GPS
                  </button>
                )}
                <span className="text-xs text-slate-600 font-mono">{gpsStatus}</span>
              </div>
            </div>

            <div>
              <label htmlFor="issueImage" className="block text-sm font-semibold text-slate-700">
                Upload Complaint Photograph{' '}
                <span className="font-normal text-slate-500">
                  (Optional — JPEG, PNG, WEBP, Max 5 MB)
                </span>
              </label>
              <div
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center hover:border-teal-700 hover:bg-teal-50/40 transition-colors"
              >
                <CloudUpload className="h-7 w-7 text-teal-700" />
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  Click to select a complaint photograph (optional)
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  You can submit a complaint with or without a photo. Uploaded images are stored in Firebase Cloud Storage.
                </p>
                <input
                  ref={fileInputRef}
                  id="issueImage"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {imagePreview && (
                <div className="mt-3 inline-block">
                  <img
                    src={imagePreview}
                    alt="Complaint upload preview"
                    className="max-h-52 rounded-lg border border-slate-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearImage}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove Photo</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{submitting ? 'Submitting Complaint...' : 'Submit Complaint'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/citizen-dashboard')}
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardShell>
  );
}
