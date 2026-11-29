import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Existing Firebase project configuration provided for CivicConnect
export const firebaseConfig = {
  apiKey: "AIzaSyB47Low3s3Of6b_Q0Pafb-_-DSXjmH2gI4",
  authDomain: "smartpublicissuereporting.firebaseapp.com",
  projectId: "smartpublicissuereporting",
  storageBucket: "smartpublicissuereporting.firebasestorage.app",
  messagingSenderId: "30882001680",
  appId: "1:30882001680:web:b1d26e34aa821a7da36b95",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
    },
  };
}

export async function testFirestoreConnection(): Promise<{ ok: boolean; reason?: string }> {
  try {
    await getDocFromServer(doc(db, 'stats', 'summary'));
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      return {
        ok: false,
        reason: 'Firestore appears offline or unreachable. Ensure Cloud Firestore is enabled in project smartpublicissuereporting.',
      };
    }
    if (message.includes('permission-denied') || message.includes('Missing or insufficient permissions')) {
      return {
        ok: false,
        reason: 'Firestore security rules are blocking public read on stats/summary. Deploy firebase/firestore.rules to smartpublicissuereporting.',
      };
    }
    return { ok: true };
  }
}

export function getFriendlyErrorMessage(error: unknown): string {
  const err = error as { code?: string; message?: string };
  const code = err?.code || '';

  switch (code) {
    case 'auth/invalid-email':
      return 'The email address format is invalid.';
    case 'auth/user-not-found':
      return 'No account found with this email.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email address is already registered.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
      return 'Firebase Authentication configuration issue: verify Email/Password sign-in is enabled and authorized domains are configured for project smartpublicissuereporting.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/user-token-expired':
    case 'auth/requires-recent-login':
      return 'Your session has expired. Please sign in again.';
    case 'permission-denied':
      return 'Missing Firestore permissions or unauthorized action. Please verify your account role and Firestore rules.';
    case 'unavailable':
      return 'Cloud Firestore is temporarily unavailable. Please try again shortly.';
    case 'storage/unauthorized':
    case 'storage/unauthenticated':
      return 'Unauthorized: Missing Firebase Storage permissions. Ensure firebase/storage.rules are deployed to smartpublicissuereporting (or submit without a photo).';
    case 'storage/canceled':
      return 'Image upload was canceled.';
    case 'storage/retry-limit-exceeded':
      return 'Image upload timed out due to network issues. Please try again.';
    case 'storage/bucket-not-found':
    case 'storage/project-not-found':
    case 'storage/unknown':
      return 'Image upload failed. Verify that Firebase Storage is enabled in project smartpublicissuereporting (or submit without a photo).';
    default:
      if (err?.message?.includes('Missing or insufficient permissions')) {
        return 'Missing Firestore permissions. Ensure firebase/firestore.rules are deployed to smartpublicissuereporting.';
      }
      return err?.message && !err.message.includes('Firebase:')
        ? err.message
        : 'An unexpected error occurred. Please check your Firebase configuration and try again.';
  }
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return '—';
  const maybeTs = ts as { toDate?: () => Date };
  const date = typeof maybeTs.toDate === 'function' ? maybeTs.toDate() : new Date(ts as string | number);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toIsoDateOnly(ts: unknown): string {
  if (!ts) return '';
  const maybeTs = ts as { toDate?: () => Date };
  const date = typeof maybeTs.toDate === 'function' ? maybeTs.toDate() : new Date(ts as string | number);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
}
