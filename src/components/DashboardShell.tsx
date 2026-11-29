import React, { useState } from 'react';
import { Building2, LogOut, Menu, ShieldCheck, X } from 'lucide-react';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}

interface DashboardShellProps {
  brandLabel: string;
  isAdmin?: boolean;
  pageTitle: string;
  userName: string;
  userSublabel?: string;
  navItems: SidebarNavItem[];
  onNavigateHome: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function DashboardShell({
  brandLabel,
  isAdmin = false,
  pageTitle,
  userName,
  userSublabel,
  navItems,
  onNavigateHome,
  onLogout,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const initials = (userName || (isAdmin ? 'A' : 'C')).trim().charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-emerald-950 text-white transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-emerald-900/80 px-5">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 text-left font-bold tracking-tight text-white cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white">
              {isAdmin ? <ShieldCheck className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
            </span>
            <span className="text-base whitespace-nowrap">{brandLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden rounded-md p-1.5 text-emerald-200 hover:bg-emerald-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                item.onClick();
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                item.active
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-emerald-100/80 hover:bg-emerald-900/70 hover:text-white'
              }`}
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="border-t border-emerald-900/80 p-3">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-emerald-100/85 hover:bg-red-900/40 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-lg font-bold text-slate-900">{pageTitle}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-700 text-xs font-bold text-white">
                {initials}
              </span>
              <div className="hidden sm:block text-left leading-tight">
                <div className="text-xs font-semibold text-slate-900 max-w-[160px] truncate">
                  {userName}
                </div>
                {userSublabel && (
                  <div className="text-[11px] text-slate-500">{userSublabel}</div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
