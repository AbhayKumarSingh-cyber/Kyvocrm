'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';

type SalaryRecord = {
  id: string;
  employee: string;
  role: string;
  phoneNumber: string;
  month: string;
  monthlyPay: number;
  status: 'Paid' | 'Pending';
};

export default function BillingSalariesPage() {
  const [data, setData] = useState<SalaryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Paid' | 'Pending'>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [employee, setEmployee] = useState('');
  const [role, setRole] = useState('Software Engineer');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [month, setMonth] = useState('Dec 2026');
  const [monthlyPay, setMonthlyPay] = useState('');
  const [status, setStatus] = useState<'Paid' | 'Pending'>('Paid');

  const fetchSalaries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/accounts', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load salaries from database');
      }

      const list = Array.isArray(json.salaries) ? json.salaries : [];
      setData(
        list.map((item: Record<string, unknown>) => ({
          id: String(item.id),
          employee: String(item.employee || 'Team Member'),
          role: String(item.role || 'Team Member'),
          phoneNumber: String(item.phoneNumber || ''),
          month: String(item.month || 'Dec 2026'),
          monthlyPay: Number(item.monthlyPay) || 0,
          status: item.status === 'Pending' ? 'Pending' : 'Paid',
        }))
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load salaries');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSalaries();
  }, [fetchSalaries]);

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
    return data.filter((item) => {
      const matchesStatus =
        statusFilter === 'All' || item.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        item.employee.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q) ||
        item.phoneNumber.toLowerCase().includes(q) ||
        item.month.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q)
      );
    });
  }, [data, search, statusFilter]);

  const totalPayroll = useMemo(
    () =>
      filteredData.reduce((sum, item) => sum + (Number(item.monthlyPay) || 0), 0),
    [filteredData]
  );

  const paidTotal = useMemo(
    () =>
      data
        .filter((item) => item.status === 'Paid')
        .reduce((sum, item) => sum + (Number(item.monthlyPay) || 0), 0),
    [data]
  );

  const handleAddSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const numericPay = Number(monthlyPay);
    if (!employee.trim() || !Number.isFinite(numericPay) || numericPay <= 0) {
      setError('Please enter an employee name and monthly pay greater than 0.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/salaries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee: employee.trim(),
          role: role.trim() || 'Team Member',
          phoneNumber: phoneNumber.trim(),
          month: month.trim() || 'Dec 2026',
          monthlyPay: numericPay,
          status,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to save salary record');
      }

      await fetchSalaries();
      setEmployee('');
      setPhoneNumber('');
      setMonthlyPay('');
      setStatus('Paid');
      setIsModalOpen(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add salary');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item: SalaryRecord) => {
    if (updatingId) return;
    const nextStatus: 'Paid' | 'Pending' =
      item.status === 'Paid' ? 'Pending' : 'Paid';
    setUpdatingId(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/salaries/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee: item.employee,
          role: item.role,
          phoneNumber: item.phoneNumber,
          month: item.month,
          monthlyPay: item.monthlyPay,
          status: nextStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to update salary status');
      }
      setData((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, status: nextStatus } : row
        )
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteSalary = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/salaries/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to delete salary record');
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
              Digital Bros · Salaries
            </h1>
            <p className="text-gray-500 text-sm">
              Manage monthly team payroll, payout status, and Digital Bros salary records
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={fetchSalaries}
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
            + Add Salary
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <input
          type="text"
          placeholder="Search employee, role, or month..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border bg-white rounded-lg px-4 py-2 w-1/3 min-w-[240px] text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        <div className="flex gap-2">
          {(['All', 'Paid', 'Pending'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                statusFilter === tab
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mb-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <span className="text-xs font-bold text-gray-400 tracking-wider">
            FILTERED PAYROLL TOTAL
          </span>
          <div className="text-3xl font-extrabold mt-1 text-gray-900">
            ₹{totalPayroll.toLocaleString('en-IN')}
          </div>
          <span className="text-xs text-gray-500">
            {filteredData.length}{' '}
            {filteredData.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <span className="text-xs font-bold text-gray-400 tracking-wider">
            PAID SALARIES TOTAL
          </span>
          <div className="text-3xl font-extrabold mt-1 text-emerald-700">
            ₹{paidTotal.toLocaleString('en-IN')}
          </div>
          <span className="text-xs text-gray-500">Settled in PostgreSQL</span>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
              <th className="p-4">Employee</th>
              <th className="p-4">Role</th>
              <th className="p-4">Month</th>
              <th className="p-4">Monthly Pay</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-center py-12 text-gray-400 text-sm"
                >
                  Loading Digital Bros salaries from PostgreSQL...
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-center py-12 text-gray-400 text-sm"
                >
                  No Digital Bros salary records match the current filters.
                </td>
              </tr>
            ) : (
              filteredData.map((item) => (
                <tr
                  key={item.id}
                  className="border-b last:border-b-0 text-sm text-gray-700"
                >
                  <td className="p-4">
                    <div className="font-medium text-gray-900">
                      {item.employee}
                    </div>
                    {item.phoneNumber && (
                      <div className="text-xs text-gray-400">
                        {item.phoneNumber}
                      </div>
                    )}
                  </td>
                  <td className="p-4">{item.role}</td>
                  <td className="p-4">{item.month}</td>
                  <td className="p-4 font-semibold text-gray-900">
                    ₹{item.monthlyPay.toLocaleString('en-IN')}
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.status === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={updatingId === item.id}
                        onClick={() => handleToggleStatus(item)}
                        className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {updatingId === item.id
                          ? 'Updating...'
                          : item.status === 'Paid'
                          ? 'Mark Pending'
                          : 'Mark Paid'}
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDeleteSalary(item.id)}
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {deletingId === item.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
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
                Digital Bros · Add Salary
              </h2>
            </div>
            <form onSubmit={handleAddSalary} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Employee Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Neha Sharma"
                  value={employee}
                  onChange={(e) => setEmployee(e.target.value)}
                  className="w-full border rounded-lg px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Role
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full border rounded-lg px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Month
                  </label>
                  <input
                    type="text"
                    required
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    className="w-full border rounded-lg px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Monthly Pay (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    placeholder="25000"
                    value={monthlyPay}
                    onChange={(e) => setMonthlyPay(e.target.value)}
                    className="w-full border rounded-lg px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value === 'Pending' ? 'Pending' : 'Paid')
                    }
                    className="w-full border rounded-lg px-3.5 py-2 text-sm bg-white"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Phone Number (Optional)
                </label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full border rounded-lg px-3.5 py-2 text-sm"
                />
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
                  {saving ? 'Saving...' : 'Save Salary'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}