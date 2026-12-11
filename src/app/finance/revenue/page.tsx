'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';

type RevenueRecord = {
  id: string;
  date: string;
  revenueType: string;
  client: string;
  project: string;
  product: string;
  category: string;
  amount: number;
  department: string;
};

export default function RevenuePage() {
  const [data, setData] = useState<RevenueRecord[]>([]);
  const [wonLeadsCount, setWonLeadsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [revenueType, setRevenueType] = useState('');
  const [client, setClient] = useState('');
  const [project, setProject] = useState('General');
  const [product, setProduct] = useState('Service');
  const [category, setCategory] = useState('Manual Entry');
  const [amount, setAmount] = useState('');
  const [department, setDepartment] = useState('Sales');

  const fetchRevenues = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/accounts', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load revenues from database');
      }

      const list = Array.isArray(json.revenues) ? json.revenues : [];
      setWonLeadsCount(Number(json.wonLeadsCount) || 0);
      setData(
        list.map((item: Record<string, unknown>) => ({
          id: String(item.id),
          date: String(item.date || ''),
          revenueType: String(item.revenueType || 'Revenue Entry'),
          client: String(item.client || 'Direct Client'),
          project: String(item.project || 'General'),
          product: String(item.product || 'Service'),
          category: String(item.category || 'Manual Entry'),
          amount: Number(item.amount) || 0,
          department: String(item.department || 'Sales'),
        }))
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load revenues');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRevenues();
  }, [fetchRevenues]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, saving]);

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter(
      (item) =>
        item.revenueType.toLowerCase().includes(q) ||
        item.client.toLowerCase().includes(q) ||
        item.project.toLowerCase().includes(q) ||
        item.product.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q) ||
        item.date.toLowerCase().includes(q)
    );
  }, [data, search]);

  const totalRevenue = useMemo(
    () =>
      filteredData.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [filteredData]
  );

  const handleSyncWonLeads = async () => {
    if (syncing) return;
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync-won-leads' }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to sync won leads');
      }
      await fetchRevenues();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const handleAddRevenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const numericAmount = Number(amount);
    if (
      !revenueType.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      setError(
        'Please enter a revenue source/type and an amount greater than 0.'
      );
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/revenue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: date || new Date().toISOString().split('T')[0],
          revenueType: revenueType.trim(),
          client: client.trim() || 'Direct Client',
          project: project.trim() || 'General',
          product: product.trim() || 'Service',
          category: category.trim() || 'Manual Entry',
          amount: numericAmount,
          department: department.trim() || 'Sales',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to save revenue');
      }

      await fetchRevenues();
      setRevenueType('');
      setClient('');
      setProject('General');
      setProduct('Service');
      setAmount('');
      setIsModalOpen(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add revenue');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRevenue = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/revenue/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to delete revenue');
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
              Digital Bros · Revenue
            </h1>
            <p className="text-gray-500 text-sm">
              Track client payments, won deals, and Digital Bros revenue streams
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncWonLeads}
            className="border bg-white px-4 py-2 rounded-lg text-sm shadow-sm hover:bg-gray-50 cursor-pointer disabled:opacity-50"
          >
            {syncing ? 'Syncing...' : `⚡ Sync Won Leads (${wonLeadsCount})`}
          </button>
          <button
            type="button"
            onClick={fetchRevenues}
            className="border bg-white px-4 py-2 rounded-lg text-sm shadow-sm hover:bg-gray-50 cursor-pointer"
          >
            ↻ Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setIsModalOpen(true);
            }}
            className="bg-amber-400 hover:bg-amber-500 text-black font-medium px-4 py-2 rounded-lg text-sm shadow-sm cursor-pointer"
          >
            + Add Revenue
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
          placeholder="Search Digital Bros revenue, client, or won deal..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border bg-white rounded-lg px-4 py-2 w-1/3 min-w-[240px] text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm w-72 mb-6 border">
        <span className="text-xs font-bold text-gray-400 tracking-wider">
          DIGITAL BROS TOTAL REVENUE
        </span>
        <div className="text-3xl font-extrabold mt-1 text-gray-900">
          ₹{totalRevenue.toLocaleString('en-IN')}
        </div>
        <span className="text-xs text-gray-500">
          {filteredData.length}{' '}
          {filteredData.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
              <th className="p-4">Date</th>
              <th className="p-4">Revenue Type</th>
              <th className="p-4">Client</th>
              <th className="p-4">Category</th>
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
                  Loading Digital Bros revenues from PostgreSQL...
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="text-center py-12 text-gray-400 text-sm"
                >
                  No Digital Bros revenue records match the current filters.
                </td>
              </tr>
            ) : (
              filteredData.map((item) => (
                <tr
                  key={item.id}
                  className="border-b last:border-b-0 text-sm text-gray-700"
                >
                  <td className="p-4">{item.date}</td>
                  <td className="p-4 font-medium text-gray-900">
                    {item.revenueType}
                  </td>
                  <td className="p-4">{item.client}</td>
                  <td className="p-4">{item.category}</td>
                  <td className="p-4 font-semibold text-gray-900">
                    ₹{item.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="p-4">{item.department}</td>
                  <td className="p-4">
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDeleteRevenue(item.id)}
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
                Digital Bros · Add Revenue
              </h2>
            </div>
            <form onSubmit={handleAddRevenue} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Revenue Type / Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Website Development / Retainer"
                  value={revenueType}
                  onChange={(e) => setRevenueType(e.target.value)}
                  className="w-full border rounded-lg px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Client Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Acme Corp"
                    value={client}
                    onChange={(e) => setClient(e.target.value)}
                    className="w-full border rounded-lg px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    placeholder="15000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full border rounded-lg px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border rounded-lg px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Project
                  </label>
                  <input
                    type="text"
                    value={project}
                    onChange={(e) => setProject(e.target.value)}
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

              <div className="grid grid-cols-1">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Product / Service
                  </label>
                  <input
                    type="text"
                    value={product}
                    onChange={(e) => setProduct(e.target.value)}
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
                  {saving ? 'Saving...' : 'Save Revenue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}