'use client';

import React, { useState, useEffect, useCallback } from 'react';

type ExpenseRecord = {
  id: string;
  date: string;
  title: string;
  vendor: string;
  categories: string;
  amount: number;
  department: string;
};

const SYNC_CHANNEL_NAME = 'kyvo-accounts-sync';

function notifyAccountsChanged() {
  if (typeof window === 'undefined') return;
  try {
    const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
    ch.postMessage({ type: 'accounts-updated', at: Date.now() });
    ch.close();
  } catch {}
  window.dispatchEvent(new Event('kyvo-accounts-updated'));
}

export default function BillingExpensePage() {
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDate, setEditingDate] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [vendor, setVendor] = useState('');
  const [category, setCategory] = useState('General');
  const [amount, setAmount] = useState('');
  const [department, setDepartment] = useState('Operations');

  const loadExpenses = useCallback(async () => {
    try {
      const res = await fetch('/api/accounts', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setExpenses(Array.isArray(data.expenses) ? data.expenses : []);
    } catch (err) {
      console.error('Failed to load expenses:', err);
    }
  }, []);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onEvent = () => loadExpenses();
    window.addEventListener('kyvo-accounts-updated', onEvent);

    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.onmessage = () => loadExpenses();
    } catch {}

    return () => {
      window.removeEventListener('kyvo-accounts-updated', onEvent);
      if (ch) ch.close();
    };
  }, [loadExpenses]);

  const resetForm = () => {
    setTitle('');
    setVendor('');
    setCategory('General');
    setAmount('');
    setDepartment('Operations');
    setEditingId(null);
    setEditingDate(null);
    setModalOpen(false);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setEditingDate(null);
    setTitle('');
    setVendor('');
    setCategory('General');
    setAmount('');
    setDepartment('Operations');
    setModalOpen(true);
  };

  const openEditModal = (item: ExpenseRecord) => {
    setEditingId(item.id);
    setEditingDate(item.date);
    setTitle(item.title);
    setVendor(item.vendor);
    setCategory(item.categories);
    setAmount(String(item.amount));
    setDepartment(item.department);
    setModalOpen(true);
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const today = new Date().toISOString().split('T')[0];
    const payload = {
      date: editingDate || today,
      title: title.trim(),
      vendor: vendor.trim() || 'Vendor',
      categories: category.trim() || 'General',
      amount: Number(amount) || 0,
      department: department.trim() || 'Operations',
    };

    if (editingId) {
      await fetch('/api/accounts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'expense',
          id: editingId,
          payload,
        }),
      });
    } else {
      await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'expense',
          payload,
        }),
      });
    }

    resetForm();
    await loadExpenses();
    notifyAccountsChanged();
  };

  const handleDeleteExpense = async (id: string) => {
    await fetch(
      `/api/accounts?entity=expense&id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    await loadExpenses();
    notifyAccountsChanged();
  };

  const filtered = expenses
    .filter(
      (item) =>
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.vendor.toLowerCase().includes(search.toLowerCase()) ||
        item.categories.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) =>
      sortOrder === 'newest'
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date)
    );

  const totalExpense = expenses.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/digital-bros-logo.png"
            alt="Digital Bros"
            className="w-9 h-9 rounded-xl object-cover shrink-0 bg-black"
          />
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Digital Bros · Expenses
            </h1>
            <p className="text-xs text-slate-500">
              Track and manage Digital Bros expense records
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
        >
          + Add Expense
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Search record..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-full sm:w-64"
        />
        <button
          type="button"
          onClick={() =>
            setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
          }
          className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer"
        >
          ≡ {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
        </button>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 w-full max-w-xs shadow-2xs">
        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          TOTAL EXPENSES
        </p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-rose-600">
            ₹{totalExpense.toLocaleString('en-IN')}
          </span>
          <span className="text-xs text-slate-400">
            {expenses.length} entries
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
        <table className="w-full text-left border-collapse min-w-[740px]">
          <thead>
            <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <th className="py-3.5 px-5">DATE</th>
              <th className="py-3.5 px-5">TITLE</th>
              <th className="py-3.5 px-5">VENDOR</th>
              <th className="py-3.5 px-5">CATEGORIES</th>
              <th className="py-3.5 px-5">AMOUNT</th>
              <th className="py-3.5 px-5">DEPARTMENT</th>
              <th className="py-3.5 px-5 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center">
                  <div className="text-5xl mb-3">📒</div>
                  <p className="text-sm text-slate-400">
                    No expense records match the current filters.
                  </p>
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr
                  key={item.id}
                  className="border-b last:border-b-0 text-sm text-slate-700"
                >
                  <td className="py-3.5 px-5">{item.date}</td>
                  <td className="py-3.5 px-5 font-semibold text-slate-900">
                    {item.title}
                  </td>
                  <td className="py-3.5 px-5">{item.vendor}</td>
                  <td className="py-3.5 px-5">{item.categories}</td>
                  <td className="py-3.5 px-5 font-semibold text-rose-600">
                    ₹{item.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-5">{item.department}</td>
                  <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="px-2.5 py-1 text-xs font-medium border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteExpense(item.id)}
                      className="px-2.5 py-1 text-xs font-medium border border-rose-200 hover:bg-rose-50 rounded-lg text-rose-600 cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <img
                src="/digital-bros-logo.png"
                alt="Digital Bros"
                className="w-7 h-7 rounded-md object-cover shrink-0 bg-black"
              />
              <h2 className="text-lg font-bold text-slate-900">
                {editingId
                  ? 'Edit Digital Bros Expense'
                  : 'Add Digital Bros Expense'}
              </h2>
            </div>
            <form onSubmit={handleSaveExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Vendor
                  </label>
                  <input
                    type="text"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-xl cursor-pointer"
                >
                  {editingId ? 'Update Expense' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}