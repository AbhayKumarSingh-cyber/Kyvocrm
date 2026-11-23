'use client';
import React, { useState } from 'react';

export default function ReportsPage() {
  const [reportType, setReportType] = useState('financial');

  return (
    <div className="flex-1 bg-gray-50 min-h-screen p-8">
      {/* Header section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-500 text-sm">Generate and analyze business performance analytics</p>
        </div>
        <div className="flex gap-3">
          <button className="border bg-white px-4 py-2 rounded-lg text-sm shadow-sm hover:bg-gray-50">📥 Export PDF</button>
          <button className="bg-amber-400 hover:bg-amber-500 text-black font-medium px-4 py-2 rounded-lg text-sm shadow-sm">
            Generate Report
          </button>
        </div>
      </div>

      {/* Filter / Category Selector */}
      <div className="flex gap-4 mb-6">
        <select 
          value={reportType} 
          onChange={(e) => setReportType(e.target.value)}
          className="border bg-white rounded-lg px-4 py-2 w-1/3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        >
          <option value="financial">Financial Summary Report</option>
          <option value="revenue">Revenue Stream Analytics</option>
          <option value="expense">Operational Expense Breakdown</option>
          <option value="tax">Tax & Invoicing Report</option>
        </select>
        <button className="border bg-white px-4 py-2 rounded-lg text-sm shadow-sm flex items-center gap-2">📅 Custom Date Range</button>
      </div>

      {/* Summary Cards Grid */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <span className="text-xs font-bold text-gray-400 tracking-wider">NET PROFIT</span>
          <div className="text-3xl font-extrabold mt-1 text-gray-900">₹0</div>
          <span className="text-xs text-gray-500">For selected period</span>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <span className="text-xs font-bold text-gray-400 tracking-wider">TOTAL INFLOW</span>
          <div className="text-3xl font-extrabold mt-1 text-emerald-600">₹0</div>
          <span className="text-xs text-gray-500">Revenue collected</span>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <span className="text-xs font-bold text-gray-400 tracking-wider">TOTAL OUTFLOW</span>
          <div className="text-3xl font-extrabold mt-1 text-rose-600">₹0</div>
          <span className="text-xs text-gray-500">Expenses & salaries</span>
        </div>
      </div>

      {/* Analytics Visual Placeholder */}
      <div className="bg-white rounded-xl shadow-sm border p-8 text-center text-gray-400">
        <p className="text-base font-semibold text-gray-700 mb-2">No analytical data available for visualization</p>
        <p className="text-sm">Record revenue, expenses, or invoices to view real-time performance graphs.</p>
      </div>
    </div>
  );
}