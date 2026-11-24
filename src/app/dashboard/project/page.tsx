'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

type CurrentUserInfo = {
  name: string;
  email: string;
  role: string;
  phone?: string;
};

type ProjectEmployee = {
  id: string;
  name: string;
  email: string;
  role: string;
  mobile: string;
  projectsCount: string;
  ticketsCount: string;
  status: string;
};

type ProjectRecord = {
  id: string;
  name: string;
  key: string;
  type: string;
  team: string;
  runningFor: string;
  sprints: string;
  status: string;
  createdAt: string;
};

type TicketRecord = {
  id: string;
  title: string;
  project: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Open' | 'Resolved';
  assignee: string;
};

type EodReportRecord = {
  id: string;
  member: string;
  task: string;
  ticketsMoved: string;
  reportDate: string;
  isMine: boolean;
};

function ProjectContent() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [reportScope, setReportScope] = useState<'all' | 'mine'>('all');
  const [selectedPerson, setSelectedPerson] = useState('All people');

  const [currentUser, setCurrentUser] = useState<CurrentUserInfo>({
    name: 'Abhay kumar singh',
    email: 'abhaysingh90061@gmail.com',
    role: 'Super Admin',
    phone: '+91 90061 77968',
  });

  const [employees, setEmployees] = useState<ProjectEmployee[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [eodReports, setEodReports] = useState<EodReportRecord[]>([]);

  const [modalType, setModalType] = useState<null | 'project' | 'eod'>(null);
  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');

  useEffect(() => {
    let loggedUser: CurrentUserInfo = {
      name: 'Abhay kumar singh',
      email: 'abhaysingh90061@gmail.com',
      role: 'Super Admin',
      phone: '+91 90061 77968',
    };

    try {
      const savedUser = localStorage.getItem('kyvo_current_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (parsed?.name) {
          loggedUser = {
            name: parsed.name,
            email: parsed.email || 'member@kyvocrm.com',
            role: parsed.role || 'Team Member',
            phone: parsed.phone || '+91 90061 77968',
          };
        }
      }
    } catch {}

    setCurrentUser(loggedUser);

    try {
      const savedMembers = localStorage.getItem('kyvo_team_members');
      const existing: Array<{
        id?: string;
        name: string;
        email: string;
        role?: string;
        phone?: string;
        status?: string;
      }> = savedMembers ? JSON.parse(savedMembers) : [];

      const exists = existing.some(
        (m) =>
          m.email.toLowerCase() === loggedUser.email.toLowerCase() ||
          m.name.toLowerCase() === loggedUser.name.toLowerCase()
      );

      const merged = exists
        ? existing
        : [
            {
              id: `mem-${Date.now()}`,
              name: loggedUser.name,
              email: loggedUser.email,
              role: loggedUser.role,
              phone: loggedUser.phone || '+91 90061 77968',
              status: 'Active',
            },
            ...existing,
          ];

      localStorage.setItem('kyvo_team_members', JSON.stringify(merged));

      setEmployees(
        merged.map((m, idx) => ({
          id: m.id || `emp-${idx}`,
          name: m.name,
          email: m.email,
          role: '—',
          mobile: m.phone || '+91 90061 77968',
          projectsCount: '—',
          ticketsCount: '—',
          status: m.status || 'Active',
        }))
      );
    } catch {
      setEmployees([
        {
          id: 'default-emp',
          name: loggedUser.name,
          email: loggedUser.email,
          role: '—',
          mobile: loggedUser.phone || '+91 90061 77968',
          projectsCount: '—',
          ticketsCount: '—',
          status: 'Active',
        },
      ]);
    }
  }, [activeTab]);

  const firstName = currentUser.name.trim().split(/\s+/)[0] || 'User';

  const getInitials = (fullName: string) =>
    fullName
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'AK';

  const openModal = (
    type: 'project' | 'eod',
    defaults: [string, string, string, string] = ['', '', '', '']
  ) => {
    setF1(defaults[0]);
    setF2(defaults[1]);
    setF3(defaults[2]);
    setF4(defaults[3]);
    setModalType(type);
  };

  const handleModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f1.trim() || !modalType) return;

    const today = new Date().toISOString().split('T')[0];

    if (modalType === 'project') {
      const cleanName = f1.trim();
      setProjects((prev) => [
        {
          id: Date.now().toString(),
          name: cleanName,
          key: f2.trim().toUpperCase() || cleanName.slice(0, 3).toUpperCase(),
          type: f3.trim() || 'Scrum',
          team: currentUser.name,
          runningFor: 'Sprint 1',
          sprints: '1 Active',
          status: 'Active',
          createdAt: today,
        },
        ...prev,
      ]);
    } else if (modalType === 'eod') {
      setEodReports((prev) => [
        {
          id: Date.now().toString(),
          member: currentUser.name,
          task: f1.trim(),
          ticketsMoved: f2.trim() || '1 ticket moved',
          reportDate: f3.trim() || today,
          isMine: true,
        },
        ...prev,
      ]);
    }

    setModalType(null);
  };

  // 1. PROJECT DASHBOARD
  if (activeTab === 'dashboard') {
    const openTicketsCount = tickets.filter((t) => t.status === 'Open').length;
    const completedTicketsCount = tickets.filter(
      (t) => t.status === 'Resolved'
    ).length;

    return (
      <div className="flex-1 bg-[#f4f2fb] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Project Dashboard
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">Tuesday 24 November</p>
          </div>
          <button
            type="button"
            className="bg-white border border-slate-200 text-slate-800 text-sm font-medium px-4 py-2 rounded-xl shadow-2xs flex items-center gap-2"
          >
            <span>All Time</span>
            <span>📅</span>
          </button>
        </div>

        {/* 4 Top Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-4">
              <span className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  📊
                </span>
                <span>Active Projects</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {projects.length}
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-4">
              <span className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  📋
                </span>
                <span>Tickets Completed</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {completedTicketsCount}
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-4">
              <span className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  ⏱️
                </span>
                <span>Average Ticket Completion Time</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-2xl font-bold text-slate-900 mb-2">—</div>
            <p className="text-xs text-purple-600">
              • No tickets resolved in this window yet
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-4">
              <span className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  🎟️
                </span>
                <span>Open Tickets</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {openTicketsCount}
            </div>
          </div>
        </div>

        {/* Bottom 2 Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                🧾
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Tickets by Status
                </h2>
                <p className="text-xs text-slate-400">
                  {projects.length === 0
                    ? 'No projects yet'
                    : `${projects.length} active project(s)`}
                </p>
              </div>
            </div>

            <div className="flex-1 border border-dashed border-slate-200 rounded-xl flex items-center justify-center p-10 text-center">
              <p className="text-xs text-slate-400">
                {projects.length === 0
                  ? 'No projects yet.'
                  : `${tickets.length} ticket(s) logged.`}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                ⚠️
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Tickets by Priority
                </h2>
                <p className="text-xs text-slate-400">{tickets.length} total</p>
              </div>
            </div>

            <div className="flex-1 border border-dashed border-slate-200 rounded-xl flex items-center justify-center p-10 text-center">
              <p className="text-xs text-slate-400">
                No tickets raised in this window.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. PROJECTS VIEW
  if (activeTab === 'projects') {
    const filteredProjects = projects.filter((p) =>
      p.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f2fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Create, manage, and monitor all your projects in one place
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ⬇ Export
            </button>
            <button
              type="button"
              onClick={() => openModal('project', ['', 'PRJ', 'Scrum', ''])}
              className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Project
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search Project..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
          <span className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-700">
            All Status ▾
          </span>
          <span className="text-xs text-slate-400">Sort by</span>
          <span className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700">
            Created date ▾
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
          <button
            type="button"
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
          >
            All Time 📅
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-purple-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">PROJECT NAME</th>
                <th className="py-3.5 px-5">KEY</th>
                <th className="py-3.5 px-5">TYPE</th>
                <th className="py-3.5 px-5">TEAM</th>
                <th className="py-3.5 px-5">RUNNING FOR</th>
                <th className="py-3.5 px-5">SPRINTS</th>
                <th className="py-3.5 px-5">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="text-5xl mb-3">🗂️</div>
                    <p className="text-sm text-slate-400">
                      No projects match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredProjects.map((proj) => (
                  <tr
                    key={proj.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {proj.name}
                    </td>
                    <td className="py-3.5 px-5">{proj.key}</td>
                    <td className="py-3.5 px-5">{proj.type}</td>
                    <td className="py-3.5 px-5">{proj.team}</td>
                    <td className="py-3.5 px-5">{proj.runningFor}</td>
                    <td className="py-3.5 px-5">{proj.sprints}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {proj.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 3. TICKETS VIEW
  if (activeTab === 'tickets') {
    return (
      <div className="flex-1 bg-[#f4f2fb] min-h-screen p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Tickets</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Track and manage leads through your sales stages
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              Export ⬇
            </button>
            <button
              type="button"
              className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-700 cursor-pointer"
            >
              ☷
            </button>
          </div>
        </div>

        <div className="min-h-[420px] flex flex-col items-center justify-center text-center">
          <div className="text-6xl mb-4">📋</div>
          <p className="text-sm text-slate-500 max-w-md">
            {projects.length === 0
              ? "You aren't assigned to any projects yet, so there are no tickets to show."
              : 'No tickets created yet.'}
          </p>
        </div>
      </div>
    );
  }

  // 4. EMPLOYEES VIEW
  if (activeTab === 'employees') {
    const filteredEmployees = employees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(search.toLowerCase()) ||
        emp.email.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f2fb] min-h-screen p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Employees</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Who is on the delivery team, what they are working on, and how much of it.
          </p>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
            <span className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              👥
            </span>
            <div>
              <p className="text-xl font-bold text-slate-900">
                {filteredEmployees.length}
              </p>
              <p className="text-xs text-slate-400">Employees</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
            <span className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              🎟️
            </span>
            <div>
              <p className="text-xl font-bold text-slate-900">0</p>
              <p className="text-xs text-slate-400">Open tickets</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
            <span className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              🕒
            </span>
            <div>
              <p className="text-xl font-bold text-slate-900">0</p>
              <p className="text-xs text-slate-400">Overdue</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
            <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              ✓
            </span>
            <div>
              <p className="text-xl font-bold text-emerald-600">
                {filteredEmployees.length}
              </p>
              <p className="text-xs text-slate-400">Available</p>
            </div>
          </div>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search employees..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
          <span className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-700">
            All Status ▾
          </span>
          <span className="text-xs text-slate-400">Sort by</span>
          <span className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700">
            Name ▾
          </span>
          <button
            type="button"
            onClick={() =>
              setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
            }
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer"
          >
            ≡ {sortOrder === 'newest' ? 'A–Z' : 'Z–A'}
          </button>
        </div>

        {/* Employees Table */}
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-purple-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">MOBILE</th>
                <th className="py-3.5 px-5">PROJECTS</th>
                <th className="py-3.5 px-5">TICKETS</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp) => (
                <tr
                  key={emp.id}
                  className="border-b last:border-b-0 text-sm text-slate-700"
                >
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-purple-100 text-purple-800 font-bold text-xs flex items-center justify-center shrink-0">
                        {getInitials(emp.name)}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {emp.name}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-950 text-white">
                            {currentUser.role}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-5">{emp.role}</td>
                  <td className="py-4 px-5">{emp.mobile}</td>
                  <td className="py-4 px-5">{emp.projectsCount}</td>
                  <td className="py-4 px-5">{emp.ticketsCount}</td>
                  <td className="py-4 px-5">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                      {emp.status}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right text-slate-500">👁️</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <div>
              Rows per page{' '}
              <span className="border border-slate-200 rounded-lg px-2 py-1 ml-1 font-medium text-slate-700">
                20 ▾
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span>
                1–{filteredEmployees.length} of {filteredEmployees.length}
              </span>
              <span className="w-7 h-7 rounded-lg bg-purple-600 text-white font-semibold flex items-center justify-center">
                1
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 5. EOD REPORTS VIEW
  const filteredReports = eodReports.filter((r) => {
    const matchesSearch =
      r.member.toLowerCase().includes(search.toLowerCase()) ||
      r.task.toLowerCase().includes(search.toLowerCase());
    const matchesScope = reportScope === 'all' || r.isMine;
    const matchesPerson =
      selectedPerson === 'All people' || r.member === selectedPerson;
    return matchesSearch && matchesScope && matchesPerson;
  });

  return (
    <div className="flex-1 bg-[#f4f2fb] min-h-screen p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">EOD Reports</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Log what you worked on today and the tickets it moved
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModal('eod', ['', '1 ticket moved', '2026-11-24', ''])}
          className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
        >
          + Log EOD
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search by member or task..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />

          <div className="bg-white border border-slate-200 rounded-xl p-1 flex items-center text-xs font-semibold">
            <button
              type="button"
              onClick={() => setReportScope('all')}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
                reportScope === 'all'
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-600'
              }`}
            >
              All reports
            </button>
            <button
              type="button"
              onClick={() => setReportScope('mine')}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
                reportScope === 'mine'
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-600'
              }`}
            >
              My reports
            </button>
          </div>

          <select
            value={selectedPerson}
            onChange={(e) => setSelectedPerson(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700"
          >
            <option value="All people">All people</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.name}>
                {emp.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
        >
          All Time 📅
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-xs text-slate-400">Sort by</span>
        <span className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700">
          Report date ▾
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

      <div className="bg-white border border-slate-200/80 rounded-2xl p-12 min-h-[320px] flex items-center justify-center shadow-2xs">
        {filteredReports.length === 0 ? (
          <div className="text-center">
            <div className="text-5xl mb-3">📋</div>
            <p className="text-sm text-slate-400">
              No EOD reports match the current filters.
            </p>
          </div>
        ) : (
          <div className="w-full space-y-3">
            {filteredReports.map((rep) => (
              <div
                key={rep.id}
                className="border border-slate-100 rounded-xl p-4 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{rep.task}</p>
                  <p className="text-xs text-slate-500">
                    {rep.member} • {rep.ticketsMoved}
                  </p>
                </div>
                <span className="text-xs text-slate-400">{rep.reportDate}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {modalType && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4 capitalize">
              {modalType === 'project' ? 'Add Project' : 'Log EOD Report'}
            </h2>
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {modalType === 'project' ? 'Project Name' : 'Work Summary'}
                </label>
                <input
                  type="text"
                  required
                  value={f1}
                  onChange={(e) => setF1(e.target.value)}
                  className="w-full border rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {modalType === 'project' ? 'Project Key' : 'Tickets Moved'}
                  </label>
                  <input
                    type="text"
                    value={f2}
                    onChange={(e) => setF2(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {modalType === 'project' ? 'Type' : 'Report Date'}
                  </label>
                  <input
                    type="text"
                    value={f3}
                    onChange={(e) => setF3(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-purple-600 text-white rounded-xl cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProjectPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 bg-[#f4f2fb] min-h-screen p-8 text-sm text-slate-400">
          Loading Project workspace...
        </div>
      }
    >
      <ProjectContent />
    </Suspense>
  );
}