'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';

type ExpenseRecord = {
  id: string;
  date: string;
  title: string;
  vendor: string;
  categories: string;
  amount: number;
  department: string;
};

export default function ExpensePage() {
  const [data, setData] = useState<ExpenseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [categories, setCategories] = useState('Software & Cloud');
  const [vendor, setVendor] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [department, setDepartment] = useState('Operations');

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/accounts', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load expenses from database');
      }

      const list = Array.isArray(json.expenses) ? json.expenses : [];
      setData(
        list.map((item: Record<string, unknown>) => ({
          id: String(item.id),
          date: String(item.date || ''),
          title: String(item.title || 'Operational Expense'),
          vendor: String(item.vendor || 'Vendor'),
          categories: String(item.categories || 'General'),
          amount: Number(item.amount) || 0,
          department: String(item.department || 'Operations'),
        }))
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load expenses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter(
      (item) =>
        item.categories.toLowerCase().includes(q) ||
        item.vendor.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q) ||
        item.date.toLowerCase().includes(q)
    );
  }, [data, search]);

  const totalExpenses = useMemo(
    () =>
      filteredData.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [filteredData]
  );

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!vendor.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid vendor name and amount greater than 0.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const cleanTitle = title.trim() || `${categories.trim() || 'Expense'} - ${vendor.trim()}`;
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'expense',
          payload: {
            date: date || new Date().toISOString().split('T')[0],
            title: cleanTitle,
            vendor: vendor.trim(),
            categories: categories.trim() || 'General',
            amount: numericAmount,
            department: department.trim() || 'Operations',
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to save expense');
      }

      await fetchExpenses();
      setVendor('');
      setTitle('');
      setAmount('');
      setIsModalOpen(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add expense');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(
        `/api/accounts?entity=expense&id=${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to delete expense');
      }
      setData((prev) => prev.filter((item) => item.id !== id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex-1 bg-gray-50 min-h-screen p-8">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div className="flex items-center gap-3">
          <img
            src="/digital-bros-logo.png"
            alt="Digital Bros"
            className="w-10 h-10 rounded-xl object-cover shrink-0 bg-black"
          />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Digital Bros · Expense
            </h1>
            <p className="text-gray-500 text-sm">
              Track and manage Digital Bros business operational expenses
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={fetchExpenses}
            className="border bg-white px-4 py-2 rounded-lg text-sm shadow-sm hover:bg-gray-50 cursor-pointer"
          >
            ↻ Refresh
          </button>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="bg-amber-400 hover:bg-amber-500 text-black font-medium px-4 py-2 rounded-lg text-sm shadow-sm cursor-pointer"
          >
            + Add Expense
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="flex gap-4 mb-6">
        <input
          type="text"
          placeholder="Search Digital Bros expense..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border bg-white rounded-lg px-4 py-2 w-1/3 min-w-[240px] text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm w-72 mb-6 border">
        <span className="text-xs font-bold text-gray-400 tracking-wider">
          DIGITAL BROS TOTAL EXPENSES
        </span>
        <div className="text-3xl font-extrabold mt-1 text-gray-900">
          ₹{totalExpenses.toLocaleString('en-IN')}
        </div>
        <span className="text-xs text-gray-500">
          {filteredData.length}{' '}
          {filteredData.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
              <th className="p-4">Date</th>
              <th className="p-4">Title</th>
              <th className="p-4">Category</th>
              <th className="p-4">Paid To</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Department</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="text-center py-12 text-gray-400 text-sm"
                >
                  Loading Digital Bros expenses from PostgreSQL...
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="text-center py-12 text-gray-400 text-sm"
                >
                  No Digital Bros expense records match the current filters.
                </td>
              </tr>
            ) : (
              filteredData.map((item) => (
                <tr
                  key={item.id}
                  className="border-b last:border-b-0 text-sm text-gray-700"
                >
                  <td className="p-4">{item.date}</td>
                  <td className="p-4 font-medium text-gray-900">{item.title}</td>
                  <td className="p-4">{item.categories}</td>
                  <td className="p-4">{item.vendor}</td>
                  <td className="p-4 font-semibold text-gray-900">
                    ₹{item.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="p-4">{item.department}</td>
                  <td className="p-4">
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDeleteExpense(item.id)}
                      className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      {deletingId === item.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <img
                src="/digital-bros-logo.png"
                alt="Digital Bros"
                className="w-7 h-7 rounded-md object-cover shrink-0 bg-black"
              />
              <h2 className="text-lg font-bold text-gray-900">
                Digital Bros · Add Expense
              </h2>
            </div>
            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Expense Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Cloud Hosting / Office Internet"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border rounded-lg px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Paid To (Vendor)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AWS / Vercel / Vendor"
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  className="w-full border rounded-lg px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    placeholder="5000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full border rounded-lg px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full border rounded-lg px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={categories}
                    onChange={(e) => setCategories(e.target.value)}
                    className="w-full border rounded-lg px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full border rounded-lg px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm border rounded-lg text-gray-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-semibold bg-amber-400 hover:bg-amber-500 text-black rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}