'use client';
import React, { useState } from 'react';

export default function TeamPage() {
  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');

  return (
    <div className="flex-1 bg-gray-50 min-h-screen p-8">
      {/* Header section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Team Management</h1>
          <p className="text-gray-500 text-sm">Manage organization members, roles, and access permissions</p>
        </div>
        <div className="flex gap-3">
          <button className="border bg-white px-4 py-2 rounded-lg text-sm shadow-sm hover:bg-gray-50">📥 Export</button>
          <button className="bg-amber-400 hover:bg-amber-500 text-black font-medium px-4 py-2 rounded-lg text-sm shadow-sm">
            + Invite Member
          </button>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex gap-4 mb-6">
        <input
          type="text"
          placeholder="Search team member..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border bg-white rounded-lg px-4 py-2 w-1/3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        <button className="border bg-white px-4 py-2 rounded-lg text-sm shadow-sm flex items-center gap-2">⚙️ Roles Filter</button>
      </div>

      {/* Total Team Summary Card */}
      <div className="bg-white p-6 rounded-xl shadow-sm w-72 mb-6 border">
        <span className="text-xs font-bold text-gray-400 tracking-wider">TOTAL MEMBERS</span>
        <div className="text-3xl font-extrabold mt-1 text-gray-900">1</div>
        <span className="text-xs text-gray-500">Active workspace users</span>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
              <th className="p-4">Member Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Role</th>
              <th className="p-4">Status</th>
              <th className="p-4">Joined Date</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {/* Pre-populated with user's admin profile */}
            <tr className="border-b hover:bg-gray-50 text-sm">
              <td className="p-4 font-semibold flex items-center gap-2">
                <span className="w-7 h-7 bg-amber-200 text-amber-800 text-xs font-bold rounded-full flex items-center justify-center">AK</span>
                Abhay Kumar Singh
              </td>
              <td className="p-4 text-gray-600">admin@kyvocrm.com</td>
              <td className="p-4">
                <span className="bg-amber-100 text-amber-800 text-xs font-medium px-2.5 py-1 rounded">Super Admin</span>
              </td>
              <td className="p-4">
                <span className="bg-emerald-100 text-emerald-800 text-xs font-medium px-2.5 py-1 rounded">Active</span>
              </td>
              <td className="p-4 text-gray-500">Today</td>
              <td className="p-4 text-gray-400">...</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}