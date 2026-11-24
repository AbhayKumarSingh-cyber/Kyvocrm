'use client';

import React, { useState } from 'react';

type ExpenseRecord = {
  id: string;
  date: string;
  title: string;
  vendor: string;
  categories: string;
  amount: number;
  department: string;
};

export default function BillingExpensePage() {
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [vendor, setVendor] = useState('');
  const [categories, setCategories] = useState('General');
  const [amount, setAmount] = useState('');
  const [department, setDepartment] = useState('Operations');

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const today = new Date().toISOString().split('T')[0];

    setExpenses((prev) => [
      {
        id: Date.now().toString(),
        date: today,
        title: title.trim(),
        vendor: vendor.trim() || 'Vendor',
        categories: categories.trim() || 'General',
        amount: Number(amount) || 0,
        department: department.trim() || 'Operations',
      },
      ...prev,
    ]);

    setTitle('');
    setVendor('');
    setCategories('General');
    setAmount('');
    setDepartment('Operations');
    setIsModalOpen(false);
  };

  const totalExpense = expenses.reduce((sum, item) => sum + item.amount, 0);

  const filteredExpenses = expenses
    .filter(
      (item) =>
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.vendor.toLowerCase().includes(search.toLowerCase()) ||
        item.categories.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) =>
      sortOrder === 'newest'
        ? Number(b.id) - Number(a.id)
        : Number(a.id) - Number(b.id)
    );

  return (
    <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search record..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
          <button
            type="button"
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
          >
            ☷ Filters
          </button>
          <span className="text-xs text-slate-400">Sort by</span>
          <span className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700">
            Transaction date ▾
          </span>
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

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
        >
          + Add Expense
        </button>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 w-full max-w-xs shadow-2xs">
        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          TOTAL EXPENSES
        </p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-rose-600">
            ₹{totalExpense}
          </span>
          <span className="text-xs text-slate-400">
            {expenses.length} entries
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <th className="py-3.5 px-5">DATE</th>
              <th className="py-3.5 px-5">TITLE</th>
              <th className="py-3.5 px-5">VENDOR</th>
              <th className="py-3.5 px-5">CATEGORIES</th>
              <th className="py-3.5 px-5">AMOUNT</th>
              <th className="py-3.5 px-5">DEPARTMENT</th>
            </tr>
          </thead>
          <tbody>
            {filteredExpenses.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-16 text-center">
                  <div className="text-5xl mb-3">📒</div>
                  <p className="text-sm text-slate-400">
                    No expense records match the current filters.
                  </p>
                </td>
              </tr>
            ) : (
              filteredExpenses.map((item) => (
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
                    ₹{item.amount}
                  </td>
                  <td className="py-3.5 px-5">{item.department}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              Add Expense
            </h2>
            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Cloud Hosting"
                  className="w-full border rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Vendor
                  </label>
                  <input
                    type="text"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    placeholder="e.g., AWS"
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
                    placeholder="0"
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={categories}
                    onChange={(e) => setCategories(e.target.value)}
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
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-amber-400 text-slate-950 rounded-xl cursor-pointer"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}