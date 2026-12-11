'use client';

import React, { useState, useEffect } from 'react';

type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'Active' | 'Invited' | 'Suspended';
  joinedDate: string;
};

const INITIAL_MEMBERS: TeamMember[] = [
  {
    id: '1',
    name: 'Abhay Kumar Singh',
    email: 'abhaysingh90061@gmail.com',
    role: 'Super Admin',
    status: 'Active',
    joinedDate: 'Today',
  },
];

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>(INITIAL_MEMBERS);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [inviteOpen, setInviteOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Team Member');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('kyvo_team_page_members');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMembers(parsed);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('kyvo_team_page_members', JSON.stringify(members));
    } catch {}
  }, [members]);

  const getInitials = (fullName: string) =>
    fullName
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'AK';

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    const newMember: TeamMember = {
      id: Date.now().toString(),
      name: name.trim(),
      email: email.trim(),
      role,
      status: 'Active',
      joinedDate: new Date().toISOString().split('T')[0],
    };

    setMembers((prev) => [newMember, ...prev]);
    setName('');
    setEmail('');
    setRole('Team Member');
    setInviteOpen(false);
  };

  const handleToggleStatus = (id: string) => {
    setMembers((prev) =>
      prev.map((m) =>
        m.id === id
          ? { ...m, status: m.status === 'Active' ? 'Suspended' : 'Active' }
          : m
      )
    );
  };

  const handleDelete = (id: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== id));
  };

  const handleExport = () => {
    const rows = [
      ['Name', 'Email', 'Role', 'Status', 'Joined Date'],
      ...filtered.map((m) => [m.name, m.email, m.role, m.status, m.joinedDate]),
    ];
    const csv = rows
      .map((r) =>
        r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'digital-bros-team-members.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const roles = ['ALL', ...Array.from(new Set(members.map((m) => m.role)))];

  const filtered = members.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.role.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || m.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const activeCount = members.filter((m) => m.status === 'Active').length;

  return (
    <div className="flex-1 bg-gray-50 min-h-screen p-4 sm:p-8">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div className="flex items-center gap-3">
          <img
            src="/digital-bros-logo.png"
            alt="Digital Bros"
            className="w-10 h-10 rounded-xl object-cover shrink-0 bg-black"
          />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Digital Bros · Team Management
            </h1>
            <p className="text-gray-500 text-sm">
              Manage Digital Bros members, roles, and access permissions
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="border bg-white px-4 py-2 rounded-lg text-sm shadow-sm hover:bg-gray-50 cursor-pointer"
          >
            📥 Export
          </button>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="bg-amber-400 hover:bg-amber-500 text-black font-medium px-4 py-2 rounded-lg text-sm shadow-sm cursor-pointer"
          >
            + Invite Member
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
        <input
          type="text"
          placeholder="Search team member..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border bg-white rounded-lg px-4 py-2 w-full sm:w-1/3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="border bg-white rounded-lg px-4 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
        >
          {roles.map((r) => (
            <option key={r} value={r}>
              {r === 'ALL' ? '⚙️ All Roles' : r}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm w-full max-w-xs mb-6 border">
        <span className="text-xs font-bold text-gray-400 tracking-wider">
          TOTAL MEMBERS
        </span>
        <div className="text-3xl font-extrabold mt-1 text-gray-900">
          {members.length}
        </div>
        <span className="text-xs text-gray-500">
          {activeCount} active workspace users
        </span>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
              <th className="p-4">Member Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Role</th>
              <th className="p-4">Status</th>
              <th className="p-4">Joined Date</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-sm text-gray-400">
                  No team members match the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((m) => (
                <tr key={m.id} className="border-b last:border-b-0 hover:bg-gray-50 text-sm">
                  <td className="p-4 font-semibold flex items-center gap-2 text-gray-900">
                    <span className="w-7 h-7 bg-amber-200 text-amber-800 text-xs font-bold rounded-full flex items-center justify-center shrink-0">
                      {getInitials(m.name)}
                    </span>
                    <span>{m.name}</span>
                  </td>
                  <td className="p-4 text-gray-600">{m.email}</td>
                  <td className="p-4">
                    <span className="bg-amber-100 text-amber-800 text-xs font-medium px-2.5 py-1 rounded">
                      {m.role}
                    </span>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(m.id)}
                      className={`text-xs font-medium px-2.5 py-1 rounded cursor-pointer ${
                        m.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {m.status}
                    </button>
                  </td>
                  <td className="p-4 text-gray-500">{m.joinedDate}</td>
                  <td className="p-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(m.id)}
                      className="text-xs border px-2.5 py-1 rounded hover:bg-gray-100 cursor-pointer"
                    >
                      Toggle
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(m.id)}
                      className="text-xs border border-rose-200 text-rose-600 px-2.5 py-1 rounded hover:bg-rose-50 cursor-pointer"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {inviteOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl border shadow-lg w-full max-w-md p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <img
                src="/digital-bros-logo.png"
                alt="Digital Bros"
                className="w-7 h-7 rounded-md object-cover shrink-0 bg-black"
              />
              <h2 className="text-lg font-bold text-gray-900">
                Invite to Digital Bros
              </h2>
            </div>
            <form onSubmit={handleInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border rounded-lg px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border rounded-lg px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full border rounded-lg px-3.5 py-2 text-sm"
                >
                  <option value="Super Admin">Super Admin</option>
                  <option value="Sales Manager">Sales Manager</option>
                  <option value="Accountant">Accountant</option>
                  <option value="Team Member">Team Member</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="px-4 py-2 text-sm border rounded-lg text-gray-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-amber-400 hover:bg-amber-500 text-black rounded-lg cursor-pointer"
                >
                  Send Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}