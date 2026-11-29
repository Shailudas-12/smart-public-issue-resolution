import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { testFirestoreConnection } from './firebase/config';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { HomePage } from './pages/HomePage';
import { AdminLoginPage, LoginPage, RegisterPage } from './pages/AuthPages';
import { CitizenDashboardPage } from './pages/CitizenDashboardPage';
import { ReportComplaintPage } from './pages/ReportComplaintPage';
import { MyComplaintsPage } from './pages/MyComplaintsPage';
import { TrackComplaintPage } from './pages/TrackComplaintPage';
import { CitizenProfilePage } from './pages/CitizenProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function normalizePath(rawPath: string): string {
  const [pathname] = rawPath.split('?');
  const cleaned = pathname.replace(/\.html$/, '') || '/';
  if (cleaned === '/index') return '/';
  return cleaned;
}

function CivicRouter() {
  const { user, role, loading } = useAuth();
  const [currentUrl, setCurrentUrl] = useState(
    () => window.location.pathname + window.location.search
  );

  useEffect(() => {
    void testFirestoreConnection();
    const onPopState = () => {
      setCurrentUrl(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentUrl(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const route = normalizePath(currentUrl);

  // Guard protected routes
  if (
    route === '/citizen-dashboard' ||
    route === '/report-complaint' ||
    route === '/my-complaints' ||
    route === '/track-complaint' ||
    route === '/citizen-profile'
  ) {
    if (loading) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="flex items-center gap-3 text-sm font-semibold text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-teal-700" />
            <span>Verifying CivicConnect session...</span>
          </div>
        </div>
      );
    }
    if (!user) {
      return <LoginPage onNavigate={navigate} currentPath="/login" />;
    }
    if (role === 'ADMIN' && route !== '/track-complaint') {
      return <AdminDashboardPage onNavigate={navigate} />;
    }
  }

  if (route === '/admin-dashboard') {
    if (loading) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="flex items-center gap-3 text-sm font-semibold text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-teal-700" />
            <span>Verifying administrator authorization...</span>
          </div>
        </div>
      );
    }
    if (!user || role !== 'ADMIN') {
      return <AdminLoginPage onNavigate={navigate} currentPath="/admin-login" />;
    }
    return <AdminDashboardPage onNavigate={navigate} />;
  }

  switch (route) {
    case '/register':
      return <RegisterPage onNavigate={navigate} currentPath={route} />;
    case '/login':
      return <LoginPage onNavigate={navigate} currentPath={route} />;
    case '/admin-login':
      return <AdminLoginPage onNavigate={navigate} currentPath={route} />;
    case '/citizen-dashboard':
      return <CitizenDashboardPage onNavigate={navigate} />;
    case '/report-complaint':
      return <ReportComplaintPage onNavigate={navigate} />;
    case '/my-complaints':
      return <MyComplaintsPage onNavigate={navigate} />;
    case '/track-complaint':
      return <TrackComplaintPage onNavigate={navigate} />;
    case '/citizen-profile':
      return <CitizenProfilePage onNavigate={navigate} />;
    case '/':
    default:
      return <HomePage onNavigate={navigate} currentPath={route} />;
  }
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CivicRouter />
      </AuthProvider>
    </ToastProvider>
  );
}
