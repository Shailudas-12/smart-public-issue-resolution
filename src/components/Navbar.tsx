import React, { useState } from 'react';
import { Building2, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  onNavigate: (path: string) => void;
  currentPath: string;
}

export function Navbar({ onNavigate, currentPath }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, role } = useAuth();

  const handleLinkClick = (e: React.MouseEvent, target: string) => {
    e.preventDefault();
    setMobileOpen(false);
    if (target.startsWith('#')) {
      if (currentPath !== '/') {
        onNavigate('/');
        setTimeout(() => {
          document.getElementById(target.slice(1))?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(target.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      onNavigate(target);
    }
  };

  const navItems = [
    { label: 'Home', target: '#home' },
    { label: 'About Us', target: '#about' },
    { label: 'How It Works', target: '#how-it-works' },
    { label: 'Services', target: '#services' },
    { label: 'Contact', target: '#contact' },
  ];

  const dashboardPath = role === 'ADMIN' ? '/admin-dashboard' : '/citizen-dashboard';

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-emerald-950 whitespace-nowrap shrink-0"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white">
            <Building2 className="h-5 w-5" />
          </span>
          <span>CivicConnect</span>
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navItems.map((item) => (
            <a
              key={item.target}
              href={item.target}
              onClick={(e) => handleLinkClick(e, item.target)}
              className="hover:text-teal-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-4 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate(dashboardPath)}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {role === 'ADMIN' ? 'Admin Dashboard' : 'Citizen Dashboard'}
            </button>
          ) : (
            <>
              <a
                href="/login"
                onClick={(e) => handleLinkClick(e, '/login')}
                className="text-sm font-semibold text-slate-700 hover:text-teal-700 transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </a>
              <a
                href="/register"
                onClick={(e) => handleLinkClick(e, '/register')}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0"
              >
                Register
              </a>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle navigation menu"
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <a
              key={item.target}
              href={item.target}
              onClick={(e) => handleLinkClick(e, item.target)}
              className="block rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2 border-t border-slate-200 flex flex-col gap-2">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate(dashboardPath);
                }}
                className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white"
              >
                {role === 'ADMIN' ? 'Admin Dashboard' : 'Citizen Dashboard'}
              </button>
            ) : (
              <>
                <a
                  href="/login"
                  onClick={(e) => handleLinkClick(e, '/login')}
                  className="block w-full rounded-lg border border-slate-300 px-4 py-2.5 text-center text-sm font-semibold text-slate-700"
                >
                  Login
                </a>
                <a
                  href="/register"
                  onClick={(e) => handleLinkClick(e, '/register')}
                  className="block w-full rounded-lg bg-teal-700 px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Register
                </a>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
