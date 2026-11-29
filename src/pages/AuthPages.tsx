import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { auth, db, getFriendlyErrorMessage } from '../firebase/config';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface AuthPageProps {
  onNavigate: (path: string) => void;
  currentPath: string;
}

export function RegisterPage({ onNavigate, currentPath }: AuthPageProps) {
  const { refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanMobile = mobileNumber.trim();

    if (cleanName.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (cleanMobile && !/^[0-9+\-\s]{10,15}$/.test(cleanMobile)) {
      setErrorMsg('Please enter a valid mobile number (10 to 15 digits) or leave it blank.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateProfile(cred.user, { displayName: cleanName });

      const userPayload: Record<string, unknown> = {
        uid: cred.user.uid,
        fullName: cleanName,
        email: cleanEmail,
        role: 'CITIZEN',
        createdAt: serverTimestamp(),
      };
      if (cleanMobile) {
        userPayload.mobileNumber = cleanMobile;
      }

      await setDoc(doc(db, 'users', cred.user.uid), userPayload);

      await refreshProfile();
      setSuccessMsg('Registration successful! Redirecting to your Citizen Dashboard...');
      showToast('Citizen account created successfully.', 'success');
      setTimeout(() => onNavigate('/citizen-dashboard'), 700);
    } catch (err) {
      setErrorMsg(getFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar onNavigate={onNavigate} currentPath={currentPath} />
      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-700 text-white">
              <UserPlus className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">Citizen Registration</h1>
            <p className="mt-1 text-sm text-slate-600">
              Create your CivicConnect account to report and track public issues.
            </p>
          </div>

          {errorMsg && (
            <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div role="status" className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="regName" className="block text-sm font-semibold text-slate-700">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="regName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Aarav Sharma"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="regEmail" className="block text-sm font-semibold text-slate-700">
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                id="regEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="regMobile" className="block text-sm font-semibold text-slate-700">
                Mobile Number <span className="text-xs font-normal text-slate-500">(Optional)</span>
              </label>
              <input
                id="regMobile"
                type="tel"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="10-digit mobile number"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="regPass" className="block text-sm font-semibold text-slate-700">
                Password <span className="text-red-600">*</span>
              </label>
              <div className="relative mt-1">
                <input
                  id="regPass"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-teal-700 focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-3 flex items-center text-slate-500 hover:text-slate-800"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="regConfirm" className="block text-sm font-semibold text-slate-700">
                Confirm Password <span className="text-red-600">*</span>
              </label>
              <div className="relative mt-1">
                <input
                  id="regConfirm"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-teal-700 focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label="Toggle confirm password visibility"
                  className="absolute inset-y-0 right-3 flex items-center text-slate-500 hover:text-slate-800"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'Creating Account...' : 'Create Citizen Account'}</span>
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already registered?{' '}
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              Sign In
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}

export function LoginPage({ onNavigate, currentPath }: AuthPageProps) {
  const { refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const tokenResult = await cred.user.getIdTokenResult(true);
      const isAdminClaim = tokenResult.claims.admin === true;

      await refreshProfile();

      if (isAdminClaim) {
        onNavigate('/admin-dashboard');
        return;
      }

      const userSnap = await getDoc(doc(db, 'users', cred.user.uid));
      if (!userSnap.exists() || userSnap.data().role !== 'CITIZEN') {
        await signOut(auth);
        setErrorMsg('Citizen profile not found in Firestore. Please register a citizen account.');
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const redirect = params.get('redirect');
      if (redirect && !redirect.includes('admin')) {
        onNavigate(redirect);
      } else {
        onNavigate('/citizen-dashboard');
      }
    } catch (err) {
      setErrorMsg(getFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg('');
    setInfoMsg('');
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Enter your registered email address above, then click Forgot Password.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setInfoMsg(`Password reset instructions sent to ${cleanEmail}.`);
      showToast('Password reset email sent.', 'success');
    } catch (err) {
      setErrorMsg(getFriendlyErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar onNavigate={onNavigate} currentPath={currentPath} />
      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-700 text-white">
              <LogIn className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">Citizen Login</h1>
            <p className="mt-1 text-sm text-slate-600">
              Sign in to report public issues and track complaint progress.
            </p>
          </div>

          {errorMsg && (
            <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div role="status" className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="loginEmail" className="block text-sm font-semibold text-slate-700">
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                id="loginEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="loginPass" className="block text-sm font-semibold text-slate-700">
                Password <span className="text-red-600">*</span>
              </label>
              <div className="relative mt-1">
                <input
                  id="loginPass"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-teal-700 focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-3 flex items-center text-slate-500 hover:text-slate-800"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleForgotPassword}
                className="font-semibold text-teal-700 hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/admin-login')}
                className="font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Administrator Login
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'Signing In...' : 'Login to Dashboard'}</span>
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to CivicConnect?{' '}
            <button
              type="button"
              onClick={() => onNavigate('/register')}
              className="font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              Register Here
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}

export function AdminLoginPage({ onNavigate, currentPath }: AuthPageProps) {
  const { refreshProfile } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid administrator email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const tokenResult = await cred.user.getIdTokenResult(true);
      const hasAdminClaim = tokenResult.claims.admin === true;

      if (!hasAdminClaim) {
        await signOut(auth);
        setErrorMsg("You don't have administrator permissions.");
        return;
      }

      // Verify ID token & custom claim on the backend server
      try {
        const verifyRes = await fetch('/api/admin/verify', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${tokenResult.token}`,
          },
        });
        if (verifyRes.status === 401 || verifyRes.status === 403) {
          const errPayload = (await verifyRes.json().catch(() => ({}))) as { error?: string };
          await signOut(auth);
          setErrorMsg(errPayload.error || "You don't have administrator permissions.");
          return;
        }
      } catch {
        // Fallback to Firebase Auth token & Firestore Security Rules when hosted statically
      }

      await refreshProfile();
      onNavigate('/admin-dashboard');
    } catch (err) {
      setErrorMsg(getFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar onNavigate={onNavigate} currentPath={currentPath} />
      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-950 text-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">Administrator Login</h1>
            <p className="mt-1 text-sm text-slate-600">
              Restricted to municipal officials with the verified admin custom claim.
            </p>
          </div>

          {errorMsg && (
            <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="admEmail" className="block text-sm font-semibold text-slate-700">
                Administrator Email <span className="text-red-600">*</span>
              </label>
              <input
                id="admEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@civicconnect.gov.in"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="admPass" className="block text-sm font-semibold text-slate-700">
                Password <span className="text-red-600">*</span>
              </label>
              <div className="relative mt-1">
                <input
                  id="admPass"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-teal-700 focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-3 flex items-center text-slate-500 hover:text-slate-800"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'Verifying Admin Claim...' : 'Secure Admin Sign In'}</span>
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Are you a citizen?{' '}
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              Go to Citizen Login
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
