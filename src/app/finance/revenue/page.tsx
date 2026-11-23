'use client';
import React, { useState } from 'react';

export default function RevenuePage() {
  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');

  return (
    <div className="flex-1 bg-gray-50 min-h-screen p-8">
      {/* Trial Banner */}
      <div className="bg-amber-100 border-l-4 border-amber-500 text-amber-800 p-3 mb-6 text-sm flex justify-between items-center rounded shadow-sm">
        <span>⚠️ 13 days left in your free Pro trial. <a href="#" className="underline font-semibold">Choose a plan</a></span>
      </div>

      {/* Header section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Revenue</h1>
          <p className="text-gray-500 text-sm">Track and manage all your revenue streams in one place</p>
        </div>
        <div className="flex gap-3">
          <button className="border bg-white px-4 py-2 rounded-lg text-sm shadow-sm hover:bg-gray-50">📥 Export</button>
          <button className="border bg-white px-4 py-2 rounded-lg text-sm shadow-sm hover:bg-gray-50">📅 All Time</button>
          <button className="bg-amber-400 hover:bg-amber-500 text-black font-medium px-4 py-2 rounded-lg text-sm shadow-sm">
            + Add Revenue
          </button>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex gap-4 mb-6">
        <input
          type="text"
          placeholder="Search record..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border bg-white rounded-lg px-4 py-2 w-1/3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        <button className="border bg-white px-4 py-2 rounded-lg text-sm shadow-sm flex items-center gap-2">⚙️ Filters</button>
      </div>

      {/* Total Metric Card */}
      <div className="bg-white p-6 rounded-xl shadow-sm w-72 mb-6 border">
        <span className="text-xs font-bold text-gray-400 tracking-wider">TOTAL REVENUE</span>
        <div className="text-3xl font-extrabold mt-1 text-gray-900">₹0</div>
        <span className="text-xs text-gray-500">0 entries</span>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
              <th className="p-4">Date</th>
              <th className="p-4">Revenue Type</th>
              <th className="p-4">Client</th>
              <th className="p-4">Project</th>
              <th className="p-4">Product</th>
              <th className="p-4">Category</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Department</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-12 text-gray-400 text-sm">
                  No revenue records match the current filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}