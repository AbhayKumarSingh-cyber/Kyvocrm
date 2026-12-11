'use client';
import React, { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { canAccessPath, getRolePolicy, ModuleKey } from '@/lib/permissions';

const TOP_TABS: Array<{ key: ModuleKey; label: string; href: string }> = [
  { key: 'overview', label: 'Overview', href: '/dashboard' },
  { key: 'hiring', label: 'Hiring', href: '/dashboard/hiring' },
  { key: 'hrms', label: 'HRMS', href: '/dashboard/hrms' },
  { key: 'sales', label: 'Sales', href: '/dashboard/sales' },
  { key: 'project', label: 'Project', href: '/dashboard/project' },
  { key: 'accounts', label: 'Accounts', href: '/billing/revenue' },
];

const clearClientAuth = () => {
  try {
    localStorage.removeItem('kyvo_current_user');
    sessionStorage.clear();
  } catch {
    // ignore storage errors
  }
  document.cookie = 'kyvo_auth=; path=/; max-age=0; SameSite=Lax';
};

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [currentUser, setCurrentUser] = useState({
    name: '',
    email: '',
    role: '',
  });

  useEffect(() => {
    if (loggingOut) return;

    const syncUser = () => {
      const saved = localStorage.getItem('kyvo_current_user');
      if (!saved) {
        clearClientAuth();
        window.location.assign('/login');
        return;
      }

      try {
        const parsed = JSON.parse(saved);
        if (!parsed?.name) {
          clearClientAuth();
          window.location.assign('/login');
          return;
        }

        const userRole = parsed.role || 'Team Member';
        setCurrentUser({
          name: parsed.name,
          email: parsed.email || '',
          role: userRole,
        });

        if (!canAccessPath(userRole, pathname)) {
          const policy = getRolePolicy(userRole);
          router.replace(policy.defaultHome);
        }
      } catch {
        clearClientAuth();
        window.location.assign('/login');
      }
    };

    syncUser();
    window.addEventListener('storage', syncUser);
    return () => window.removeEventListener('storage', syncUser);
  }, [pathname, router, loggingOut]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setMenuOpen(false);

    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // still clear client state and redirect
    } finally {
      clearClientAuth();
      window.location.assign('/login');
    }
  };

  const policy = getRolePolicy(currentUser.role || 'Team Member');
  const visibleTabs = TOP_TABS.filter((tab) =>
    policy.allowedModules.includes(tab.key)
  );

  const initials = currentUser.name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between gap-4">
      <nav className="flex items-center gap-2 overflow-x-auto">
        {visibleTabs.map((tab) => {
          const isActive =
            tab.href === '/dashboard'
              ? pathname === '/dashboard'
              : pathname.startsWith(tab.href);

          return (
            <Link
              key={tab.label}
              href={tab.href}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-amber-400 text-black'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-4 shrink-0">
        <button
          type="button"
          aria-label="Search"
          className="text-purple-700 hover:bg-purple-50 p-2 rounded-lg transition-colors cursor-pointer"
        >
          🔍
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className="text-amber-500 hover:bg-amber-50 p-2 rounded-lg transition-colors cursor-pointer"
        >
          🔔
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer text-left"
          >
            <div className="w-9 h-9 rounded-full bg-amber-400 text-black font-bold text-xs flex items-center justify-center shrink-0">
              {initials || 'DB'}
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-gray-900">
                {currentUser.name || 'Signing out...'}
              </p>
              <p className="text-xs text-gray-500">
                {currentUser.role || ''}
              </p>
            </div>
            <span className="text-xs text-gray-400 ml-0.5">▾</span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-lg py-1.5 z-50">
              <div className="px-3.5 py-2 border-b border-gray-100 flex items-center gap-2.5">
                <img
                  src="/digital-bros-logo.png"
                  alt="Digital Bros"
                  className="w-6 h-6 rounded-md object-cover shrink-0 bg-black"
                />
                <span className="text-xs font-extrabold text-gray-900 truncate">
                  Digital Bros
                </span>
              </div>
              {currentUser.email && (
                <div className="px-3.5 py-2 border-b border-gray-100">
                  <p className="text-xs font-semibold text-gray-900 truncate">
                    {currentUser.name}
                  </p>
                  <p className="text-[11px] text-gray-500 truncate">
                    {currentUser.email}
                  </p>
                </div>
              )}
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="w-full px-3.5 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loggingOut ? 'Signing Out...' : 'Sign Out / Logout'}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}