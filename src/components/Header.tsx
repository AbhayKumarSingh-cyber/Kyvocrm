'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Header() {
  const pathname = usePathname();

  const navTabs = [
    { name: 'Overview', href: '/dashboard' },
    { name: 'Hiring', href: '/dashboard/hiring' },
    { name: 'HRMS', href: '/dashboard/hrms' },
    { name: 'Sales', href: '/dashboard/sales' },
    { name: 'Project', href: '/dashboard/project' },
    { name: 'Accounts', href: '/billing/revenue' },
  ];

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-30">
      {/* Top Navigation Tabs */}
      <nav className="flex items-center gap-2">
        {navTabs.map((tab) => {
          const isActive = pathname === tab.href;
          return (
            <Link
              key={tab.name}
              href={tab.href}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-amber-400 text-black shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.name}
            </Link>
          );
        })}
      </nav>

      {/* Right Actions: Search, Notifications, Profile */}
      <div className="flex items-center gap-4">
        {/* Search Icon */}
        <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full">
          🔍
        </button>

        {/* Notification Bell */}
        <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full">
          🔔
        </button>

        {/* User Profile Pill */}
        <div className="flex items-center gap-3 pl-2 border-l border-gray-200">
          <div className="w-9 h-9 rounded-full bg-amber-400 flex items-center justify-center font-bold text-black text-sm">
            AK
          </div>
          <div className="hidden md:block text-left">
            <div className="text-sm font-semibold text-gray-800">Abhay Kumar Singh</div>
            <div className="text-xs text-gray-500">Super Admin</div>
          </div>
        </div>
      </div>
    </header>
  );
}