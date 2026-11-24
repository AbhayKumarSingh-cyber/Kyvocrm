'use client';
import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

const TOP_TABS = [
  { label: 'Overview', href: '/dashboard' },
  { label: 'Hiring', href: '/dashboard/hiring' },
  { label: 'HRMS', href: '/dashboard/hrms' },
  { label: 'Sales', href: '/dashboard/sales' },
  { label: 'Project', href: '/dashboard/project' },
  { label: 'Accounts', href: '/billing/revenue' },
];

export default function Header() {
  const pathname = usePathname();

  const [currentUser, setCurrentUser] = useState({
    name: 'Abhay Kumar Singh',
    role: 'Super Admin',
  });

  useEffect(() => {
    const syncUser = () => {
      const saved = localStorage.getItem('kyvo_current_user');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed?.name) {
            setCurrentUser({
              name: parsed.name,
              role: parsed.role || 'Team Member',
            });
          }
        } catch {}
      }
    };

    syncUser();
    window.addEventListener('storage', syncUser);
    return () => window.removeEventListener('storage', syncUser);
  }, [pathname]);

  const initials = currentUser.name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between gap-4">
      {/* Top Navigation Tabs */}
      <nav className="flex items-center gap-2 overflow-x-auto">
        {TOP_TABS.map((tab) => {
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

      {/* Right Utility & Dynamic User Profile */}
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

        <div className="flex items-center gap-2.5 pl-1">
          <div className="w-9 h-9 rounded-full bg-amber-400 text-black font-bold text-xs flex items-center justify-center shrink-0">
            {initials || 'AK'}
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-gray-900">
              {currentUser.name}
            </p>
            <p className="text-xs text-gray-500">{currentUser.role}</p>
          </div>
        </div>
      </div>
    </header>
  );
}