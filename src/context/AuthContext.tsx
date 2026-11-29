import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import type { AdminProfile, CitizenProfile, UserRole } from '../types/civic';

interface AuthContextValue {
  user: User | null;
  role: UserRole | null;
  citizenProfile: CitizenProfile | null;
  adminProfile: AdminProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  role: null,
  citizenProfile: null,
  adminProfile: null,
  loading: true,
  refreshProfile: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [citizenProfile, setCitizenProfile] = useState<CitizenProfile | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const resolveUserSession = async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUser(null);
      setRole(null);
      setCitizenProfile(null);
      setAdminProfile(null);
      setLoading(false);
      return;
    }

    try {
      const tokenResult = await firebaseUser.getIdTokenResult(true);
      const hasAdminClaim = tokenResult.claims.admin === true;

      if (hasAdminClaim) {
        let backendAuthorized = true;
        try {
          const verifyRes = await fetch('/api/admin/verify', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${tokenResult.token}`,
            },
          });
          if (verifyRes.status === 401 || verifyRes.status === 403) {
            backendAuthorized = false;
          } else if (
            verifyRes.ok &&
            verifyRes.headers.get('content-type')?.includes('application/json')
          ) {
            const payload = (await verifyRes.json()) as { authorized?: boolean };
            backendAuthorized = payload.authorized === true;
          }
        } catch {
          // If backend endpoint is unreachable in static hosting, Firestore Rules still enforce claims server-side
        }

        if (!backendAuthorized) {
          await signOut(auth);
          setUser(null);
          setRole(null);
          setAdminProfile(null);
          setCitizenProfile(null);
          setLoading(false);
          return;
        }

        let resolvedAdminDoc: AdminProfile | null = null;
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          if (adminSnap.exists() && adminSnap.data().role === 'ADMIN') {
            const data = adminSnap.data();
            resolvedAdminDoc = {
              uid: firebaseUser.uid,
              fullName: data.fullName || data.name || firebaseUser.displayName || 'Municipal Administrator',
              email: data.email || firebaseUser.email || '',
              role: 'ADMIN',
              createdAt: data.createdAt || null,
            };
          }
        } catch {
          // Fallback to verified claim metadata
        }

        setUser(firebaseUser);
        setRole('ADMIN');
        setAdminProfile(
          resolvedAdminDoc ?? {
            uid: firebaseUser.uid,
            fullName: firebaseUser.displayName || 'Municipal Administrator',
            email: firebaseUser.email || '',
            role: 'ADMIN',
          }
        );
        setCitizenProfile(null);
        setLoading(false);
        return;
      }

      const userSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
      if (userSnap.exists() && userSnap.data().role === 'CITIZEN') {
        setUser(firebaseUser);
        setRole('CITIZEN');
        setCitizenProfile(userSnap.data() as CitizenProfile);
        setAdminProfile(null);
      } else {
        setUser(firebaseUser);
        setRole('CITIZEN');
        setCitizenProfile({
          uid: firebaseUser.uid,
          fullName: firebaseUser.displayName || 'Citizen',
          email: firebaseUser.email || '',
          role: 'CITIZEN',
        });
        setAdminProfile(null);
      }
    } catch {
      setUser(firebaseUser);
      setRole(null);
      setCitizenProfile(null);
      setAdminProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setLoading(true);
      void resolveUserSession(firebaseUser);
    });
    return () => unsubscribe();
  }, []);

  const refreshProfile = async () => {
    if (auth.currentUser) {
      await resolveUserSession(auth.currentUser);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setRole(null);
    setCitizenProfile(null);
    setAdminProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        citizenProfile,
        adminProfile,
        loading,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
