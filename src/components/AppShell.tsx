'use client';
import React from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import Header from './Header';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = pathname === '/login';

  if (isAuthPage) {
    return (
      <div data-brand="Digital Bros" className="min-h-screen bg-gray-50">
        {children}
      </div>
    );
  }

  return (
    <div
      data-brand="Digital Bros"
      className="flex min-h-screen bg-gray-50"
    >
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-6 print:p-0">{children}</main>
      </div>
    </div>
  );
}