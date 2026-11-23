'use client';
import React, { useState } from 'react';

export default function HiringPage() {
  const [search, setSearch] = useState('');

  return (
    <div className="flex-1 bg-gray-50 min-h-screen p-8">
      {/* Header section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Hiring</h1>
          <p className="text-gray-500 text-sm">Manage open job roles, candidates, and interview stages</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-amber-400 hover:bg-amber-500 text-black font-medium px-4 py-2 rounded-lg text-sm shadow-sm">
            + Post Job
          </button>
        </div>
      </div>

      {/* Summary Cards Grid */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <span className="text-xs font-bold text-gray-400 tracking-wider">OPEN POSITIONS</span>
          <div className="text-3xl font-extrabold mt-1 text-gray-900">0</div>
          <span className="text-xs text-gray-500">Active job listings</span>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <span className="text-xs font-bold text-gray-400 tracking-wider">TOTAL APPLICANTS</span>
          <div className="text-3xl font-extrabold mt-1 text-gray-900">0</div>
          <span className="text-xs text-gray-500">Across all openings</span>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <span className="text-xs font-bold text-gray-400 tracking-wider">INTERVIEWS SCHEDULED</span>
          <div className="text-3xl font-extrabold mt-1 text-gray-900">0</div>
          <span className="text-xs text-gray-500">Upcoming rounds</span>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex gap-4 mb-6">
        <input
          type="text"
          placeholder="Search candidates or job roles..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border bg-white rounded-lg px-4 py-2 w-1/3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
      </div>

      {/* Candidates / Jobs Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
              <th className="p-4">Candidate / Role</th>
              <th className="p-4">Department</th>
              <th className="p-4">Stage</th>
              <th className="p-4">Applied Date</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={5} className="text-center py-12 text-gray-400 text-sm">
                No hiring records found. Post a job to start tracking applicants.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}