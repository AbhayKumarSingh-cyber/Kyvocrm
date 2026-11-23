'use client';
import React from 'react';
import Link from 'next/link';

export default function Sidebar() {
  return (
    <aside className="w-64 bg-white border-r min-h-screen flex flex-col justify-between text-gray-700 shrink-0">
      <div>
        {/* Logo / Header */}
        <div className="p-4 border-b flex items-center justify-between font-bold text-xl">
          <span className="flex items-center gap-2">
            <span className="bg-amber-400 p-1 rounded text-black text-sm">KY</span> KYVO
          </span>
          <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-500">v1.0</span>
        </div>

        {/* Navigation Links */}
        <div className="p-4 space-y-6 text-sm overflow-y-auto max-h-[calc(100vh-130px)]">
          {/* Main */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Main</p>
            <Link href="/dashboard" className="flex items-center gap-3 p-2 rounded hover:bg-gray-100">
              📊 Dashboard
            </Link>
          </div>

          {/* Finance */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Finance</p>
            <div className="space-y-1">
              <Link href="/finance/revenue" className="flex items-center gap-3 p-2 rounded bg-amber-50 text-amber-800 font-medium">
                💰 Revenue
              </Link>
              <Link href="/finance/expense" className="flex items-center gap-3 p-2 rounded hover:bg-gray-100">
                📄 Expense
              </Link>
              <Link href="/finance/salaries" className="flex items-center gap-3 p-2 rounded hover:bg-gray-100">
                💳 Salaries
              </Link>
            </div>
          </div>

          {/* Billing */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Billing</p>
            <div className="space-y-1">
              <Link href="/billing/clients" className="flex items-center gap-3 p-2 rounded hover:bg-gray-100">👥 Clients</Link>
              <Link href="/billing/projects" className="flex items-center gap-3 p-2 rounded hover:bg-gray-100">📁 Projects</Link>
              <Link href="/billing/products" className="flex items-center gap-3 p-2 rounded hover:bg-gray-100">📦 Products</Link>
              <Link href="/billing/customers" className="flex items-center gap-3 p-2 rounded hover:bg-gray-100">👤 Customers</Link>
              <Link href="/billing/invoices" className="flex items-center gap-3 p-2 rounded hover:bg-gray-100">📜 Invoices</Link>
              <Link href="/billing/reports" className="flex items-center gap-3 p-2 rounded hover:bg-gray-100">📊 Reports</Link>
            </div>
          </div>

          {/* Administration */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Administration</p>
            <Link href="/administration/team" className="flex items-center gap-3 p-2 rounded hover:bg-gray-100">🛡️ Team</Link>
          </div>
        </div>
      </div>

      {/* User Profile Footer */}
      <div className="p-4 border-t flex items-center justify-between bg-gray-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-amber-200 text-amber-800 font-bold rounded-full flex items-center justify-center">
            AK
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">Abhay Kumar Singh</p>
            <span className="text-xs text-gray-500">Super Admin</span>
          </div>
        </div>
      </div>
    </aside>
  );
}