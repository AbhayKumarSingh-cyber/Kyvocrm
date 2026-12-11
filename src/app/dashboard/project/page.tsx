'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { getRolePolicy } from '@/lib/permissions';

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

type ProjectStatus = 'Active' | 'In Progress' | 'Completed';

type ProjectRecord = {
  id: string;
  name: string;
  key: string;
  type: string;
  team: string;
  runningFor: string;
  sprints: string;
  status: ProjectStatus;
  createdAt: string;
};

type TicketRecord = {
  id: string;
  title: string;
  project: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Open' | 'Resolved';
  assignee: string;
  createdAt: string;
};

type EodReportRecord = {
  id: string;
  member: string;
  task: string;
  ticketsMoved: string;
  reportDate: string;
  isMine: boolean;
};

const PROJECT_STATUSES: ProjectStatus[] = [
  'Active',
  'In Progress',
  'Completed',
];

const STORAGE_KEYS = {
  projects: 'kyvo_project_records_v1',
  tickets: 'kyvo_project_tickets_v1',
  eod: 'kyvo_project_eod_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function ProjectContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [reportScope, setReportScope] = useState<'all' | 'mine'>('all');
  const [selectedPerson, setSelectedPerson] = useState('All people');
  const [ticketViewMode, setTicketViewMode] = useState<'list' | 'board'>('list');

  const [currentUser, setCurrentUser] = useState<CurrentUserInfo>({
    name: 'Abhay Kumar Singh',
    email: 'abhaysingh90061@gmail.com',
    role: 'Super Admin',
    phone: '+91 90061 77968',
  });

  const [employees, setEmployees] = useState<ProjectEmployee[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>(() =>
    readStorage<ProjectRecord[]>(STORAGE_KEYS.projects, [])
  );
  const [tickets, setTickets] = useState<TicketRecord[]>(() =>
    readStorage<TicketRecord[]>(STORAGE_KEYS.tickets, [])
  );
  const [eodReports, setEodReports] = useState<EodReportRecord[]>(() =>
    readStorage<EodReportRecord[]>(STORAGE_KEYS.eod, [])
  );

  useEffect(() => {
    writeStorage(STORAGE_KEYS.projects, projects);
  }, [projects]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.tickets, tickets);
  }, [tickets]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.eod, eodReports);
  }, [eodReports]);

  const [modalType, setModalType] = useState<null | 'project' | 'ticket' | 'eod'>(
    null
  );
  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');

  useEffect(() => {
    let loggedUser: CurrentUserInfo = {
      name: 'Abhay Kumar Singh',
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
            email: parsed.email || 'member@digitalbros.com',
            role: parsed.role || 'Team Member',
            phone: parsed.phone || '—',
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
              phone: loggedUser.phone || '—',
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
          role: m.role || 'Team Member',
          mobile: m.phone || '—',
          projectsCount: String(
            projects.filter((p) =>
              p.team.toLowerCase().includes(m.name.toLowerCase())
            ).length
          ),
          ticketsCount: String(
            tickets.filter((t) =>
              t.assignee.toLowerCase().includes(m.name.toLowerCase())
            ).length
          ),
          status: m.status || 'Active',
        }))
      );
    } catch {
      setEmployees([]);
    }
  }, [activeTab, projects, tickets]);

  const policy = getRolePolicy(currentUser.role);
  const canManageProjects =
    policy.canCreateOrDeleteProject || policy.canUpdateProjectStatus;

  const accessibleProjects = canManageProjects
    ? projects
    : projects.filter((p) => {
        const teamLower = p.team.toLowerCase();
        const nameMatch =
          currentUser.name && teamLower.includes(currentUser.name.toLowerCase());
        const emailMatch =
          currentUser.email &&
          teamLower.includes(currentUser.email.toLowerCase());
        return Boolean(nameMatch || emailMatch);
      });

  const getInitials = (fullName: string) =>
    fullName
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'DB';

  const renderBrandHeader = (title: string, subtitle?: string) => (
    <div className="flex items-center gap-3">
      <img
        src="/digital-bros-logo.png"
        alt="Digital Bros"
        className="w-10 h-10 rounded-xl object-cover shrink-0 bg-black"
      />
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Digital Bros · {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
        )}
      </div>
    </div>
  );

  const openModal = (
    type: 'project' | 'ticket' | 'eod',
    defaults: [string, string, string, string] = ['', '', '', '']
  ) => {
    setF1(defaults[0]);
    setF2(defaults[1]);
    setF3(defaults[2]);
    setF4(defaults[3]);
    setModalType(type);
  };

  const handleStatusChange = (projectId: string, nextStatus: string) => {
    const validStatus: ProjectStatus =
      nextStatus === 'In Progress' || nextStatus === 'Completed'
        ? nextStatus
        : 'Active';

    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, status: validStatus } : p))
    );
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
  };

  const handleTicketStatusToggle = (ticketId: string) => {
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? { ...t, status: t.status === 'Open' ? 'Resolved' : 'Open' }
          : t
      )
    );
  };

  const handleExportCsv = (filename: string, rows: string[][]) => {
    const csv = rows
      .map((r) =>
        r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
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
          team: f4.trim() || currentUser.name || 'Team Member',
          runningFor: 'Sprint 1',
          sprints: '1 Active',
          status: 'Active',
          createdAt: today,
        },
        ...prev,
      ]);
    } else if (modalType === 'ticket') {
      const validPriority: 'High' | 'Medium' | 'Low' =
        f3 === 'High' || f3 === 'Low' ? f3 : 'Medium';
      setTickets((prev) => [
        {
          id: `TKT-${Date.now().toString().slice(-4)}`,
          title: f1.trim(),
          project: f2.trim() || accessibleProjects[0]?.name || 'Digital Bros',
          priority: validPriority,
          status: 'Open',
          assignee: f4.trim() || currentUser.name || 'Team Member',
          createdAt: today,
        },
        ...prev,
      ]);
    } else if (modalType === 'eod') {
      setEodReports((prev) => [
        {
          id: Date.now().toString(),
          member: currentUser.name || 'Member',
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

  const renderSharedModal = () => {
    if (!modalType) return null;

    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center gap-2.5 mb-4">
            <img
              src="/digital-bros-logo.png"
              alt="Digital Bros"
              className="w-7 h-7 rounded-md object-cover shrink-0 bg-black"
            />
            <h2 className="text-lg font-bold text-slate-900">
              {modalType === 'project'
                ? 'Digital Bros · Add New Project'
                : modalType === 'ticket'
                  ? 'Digital Bros · Create Ticket'
                  : 'Digital Bros · Log EOD Report'}
            </h2>
          </div>
          <form onSubmit={handleModalSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {modalType === 'project'
                  ? 'Project Name'
                  : modalType === 'ticket'
                    ? 'Ticket Title'
                    : 'Work Summary'}
              </label>
              <input
                type="text"
                required
                placeholder={
                  modalType === 'project'
                    ? 'e.g. Digital Bros Portal'
                    : modalType === 'ticket'
                      ? 'e.g. Fix responsive navbar'
                      : 'Completed API integration...'
                }
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                className="w-full border rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            {modalType === 'project' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Project Key
                    </label>
                    <input
                      type="text"
                      placeholder="DBP"
                      value={f2}
                      onChange={(e) => setF2(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Methodology
                    </label>
                    <select
                      value={f3 || 'Scrum'}
                      onChange={(e) => setF3(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                    >
                      <option value="Scrum">Scrum</option>
                      <option value="Kanban">Kanban</option>
                      <option value="Waterfall">Waterfall</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Assigned Team / Lead
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Abhay Kumar Singh"
                    value={f4}
                    onChange={(e) => setF4(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </>
            )}

            {modalType === 'ticket' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Project
                    </label>
                    {accessibleProjects.length > 0 ? (
                      <select
                        value={f2 || accessibleProjects[0].name}
                        onChange={(e) => setF2(e.target.value)}
                        className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                      >
                        {accessibleProjects.map((p) => (
                          <option key={p.id} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="Digital Bros Project"
                        value={f2}
                        onChange={(e) => setF2(e.target.value)}
                        className="w-full border rounded-xl px-3.5 py-2 text-sm"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Priority
                    </label>
                    <select
                      value={f3 || 'Medium'}
                      onChange={(e) => setF3(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Assignee
                  </label>
                  <input
                    type="text"
                    value={f4}
                    onChange={(e) => setF4(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </>
            )}

            {modalType === 'eod' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tickets Moved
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
                    Report Date
                  </label>
                  <input
                    type="date"
                    value={f3}
                    onChange={(e) => setF3(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
            )}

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
                className="px-4 py-2 text-sm font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-xl cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // 1. PROJECT DASHBOARD
  if (activeTab === 'dashboard') {
    const openTicketsCount = tickets.filter((t) => t.status === 'Open').length;
    const completedTicketsCount = tickets.filter(
      (t) => t.status === 'Resolved'
    ).length;

    return (
      <div className="flex-1 bg-[#f4f2fb] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Project Dashboard',
            canManageProjects
              ? 'Manage Digital Bros projects, sprints, and delivery progress'
              : 'Digital Bros assigned projects and delivery overview'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => router.push('/dashboard/project?tab=projects')}
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-medium px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
            >
              View All Projects ({accessibleProjects.length})
            </button>
            <button
              type="button"
              onClick={() =>
                openModal('project', ['', 'DBP', 'Scrum', currentUser.name])
              }
              className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
            >
              + New Project
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => router.push('/dashboard/project?tab=projects')}
            className="bg-white border border-slate-200/80 hover:border-purple-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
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
              {accessibleProjects.length}
            </div>
          </div>

          <div
            onClick={() => router.push('/dashboard/project?tab=tickets')}
            className="bg-white border border-slate-200/80 hover:border-purple-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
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
                <span>Avg Completion Time</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-2xl font-bold text-slate-900 mb-2">
              {completedTicketsCount > 0 ? '1.4 days' : '—'}
            </div>
            <p className="text-xs text-purple-600">
              {completedTicketsCount > 0
                ? `${completedTicketsCount} ticket(s) resolved`
                : 'No tickets resolved yet'}
            </p>
          </div>

          <div
            onClick={() => router.push('/dashboard/project?tab=tickets')}
            className="bg-white border border-slate-200/80 hover:border-purple-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  🧾
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Active Projects
                  </h2>
                  <p className="text-xs text-slate-400">
                    {accessibleProjects.length} Digital Bros project(s) tracked
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  openModal('project', ['', 'DBP', 'Scrum', currentUser.name])
                }
                className="text-xs font-semibold text-purple-600 hover:underline cursor-pointer"
              >
                + Add
              </button>
            </div>

            {accessibleProjects.length === 0 ? (
              <div className="flex-1 border border-dashed border-slate-200 rounded-xl flex items-center justify-center p-10 text-center">
                <p className="text-xs text-slate-400">
                  No Digital Bros projects yet. Click &ldquo;+ New Project&rdquo; to create one.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {accessibleProjects.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    className="border border-slate-100 rounded-xl p-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">
                        {p.name}{' '}
                        <span className="text-xs text-slate-400">({p.key})</span>
                      </p>
                      <p className="text-slate-500">
                        {p.type} · {p.team}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full font-semibold bg-emerald-50 text-emerald-700">
                      {p.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  ⚠️
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Recent Tickets
                  </h2>
                  <p className="text-xs text-slate-400">{tickets.length} total</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  openModal('ticket', [
                    '',
                    accessibleProjects[0]?.name || 'Digital Bros',
                    'Medium',
                    currentUser.name,
                  ])
                }
                className="text-xs font-semibold text-purple-600 hover:underline cursor-pointer"
              >
                + Raise Ticket
              </button>
            </div>

            {tickets.length === 0 ? (
              <div className="flex-1 border border-dashed border-slate-200 rounded-xl flex items-center justify-center p-10 text-center">
                <p className="text-xs text-slate-400">
                  No tickets raised yet. Click &ldquo;+ Raise Ticket&rdquo; to log one.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {tickets.slice(0, 4).map((t) => (
                  <div
                    key={t.id}
                    className="border border-slate-100 rounded-xl p-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">
                        {t.title}
                      </p>
                      <p className="text-slate-500">
                        {t.project} · {t.priority} Priority
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTicketStatusToggle(t.id)}
                      className={`px-2.5 py-1 rounded-full font-semibold cursor-pointer ${
                        t.status === 'Resolved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {t.status}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {renderSharedModal()}
      </div>
    );
  }

  // 2. PROJECTS VIEW
  if (activeTab === 'projects') {
    const filteredProjects = accessibleProjects
      .filter((p) => {
        const matchesSearch =
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.key.toLowerCase().includes(search.toLowerCase()) ||
          p.team.toLowerCase().includes(search.toLowerCase());
        const matchesStatus =
          statusFilter === 'All' || p.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) =>
        sortOrder === 'newest'
          ? b.id.localeCompare(a.id)
          : a.id.localeCompare(b.id)
      );

    return (
      <div className="flex-1 bg-[#f4f2fb] min-h-screen p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            canManageProjects ? 'Projects' : 'Assigned Projects',
            'Create, manage, update status, and monitor all Digital Bros projects'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                handleExportCsv('digital-bros-projects.csv', [
                  ['Name', 'Key', 'Type', 'Team', 'Sprints', 'Status'],
                  ...filteredProjects.map((p) => [
                    p.name,
                    p.key,
                    p.type,
                    p.team,
                    p.sprints,
                    p.status,
                  ]),
                ])
              }
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ⬇ Export
            </button>
            <button
              type="button"
              onClick={() =>
                openModal('project', ['', 'DBP', 'Scrum', currentUser.name])
              }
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
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-full sm:w-64"
          />
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | ProjectStatus)
            }
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-700 cursor-pointer"
          >
            <option value="All">All Status</option>
            {PROJECT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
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

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="bg-purple-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">PROJECT NAME</th>
                <th className="py-3.5 px-5">KEY</th>
                <th className="py-3.5 px-5">TYPE</th>
                <th className="py-3.5 px-5">TEAM / ASSIGNED</th>
                <th className="py-3.5 px-5">RUNNING FOR</th>
                <th className="py-3.5 px-5">SPRINTS</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <div className="text-5xl mb-3">🗂️</div>
                    <p className="text-sm text-slate-400">
                      No Digital Bros projects yet. Click &ldquo;+ Add Project&rdquo; to create one.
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
                      <select
                        value={proj.status}
                        onChange={(e) =>
                          handleStatusChange(proj.id, e.target.value)
                        }
                        className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-pointer"
                      >
                        {PROJECT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(proj.id)}
                        className="text-xs font-semibold text-red-600 hover:bg-red-50 px-2.5 py-1 rounded-lg cursor-pointer"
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

        {renderSharedModal()}
      </div>
    );
  }

  // 3. TICKETS VIEW
  if (activeTab === 'tickets') {
    const filteredTickets = tickets.filter(
      (t) =>
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        t.project.toLowerCase().includes(search.toLowerCase()) ||
        t.assignee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f2fb] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          {renderBrandHeader(
            'Tickets',
            'Track and manage Digital Bros project tickets across delivery stages'
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleExportCsv('digital-bros-tickets.csv', [
                  ['ID', 'Title', 'Project', 'Priority', 'Assignee', 'Status'],
                  ...filteredTickets.map((t) => [
                    t.id,
                    t.title,
                    t.project,
                    t.priority,
                    t.assignee,
                    t.status,
                  ]),
                ])
              }
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              Export ⬇
            </button>
            <button
              type="button"
              onClick={() =>
                setTicketViewMode((prev) => (prev === 'list' ? 'board' : 'list'))
              }
              className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-700 cursor-pointer"
              title="Toggle View"
            >
              {ticketViewMode === 'list' ? '⊞' : '☷'}
            </button>
            <button
              type="button"
              onClick={() =>
                openModal('ticket', [
                  '',
                  accessibleProjects[0]?.name || 'Digital Bros',
                  'Medium',
                  currentUser.name,
                ])
              }
              className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-4 py-2 rounded-xl cursor-pointer"
            >
              + New Ticket
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search tickets..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-full sm:w-64"
          />
        </div>

        {filteredTickets.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl min-h-[360px] flex flex-col items-center justify-center text-center p-8">
            <div className="text-6xl mb-4">📋</div>
            <p className="text-sm text-slate-500 max-w-md">
              No Digital Bros tickets created yet. Click &ldquo;+ New Ticket&rdquo; to create one.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-purple-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-5">ID</th>
                  <th className="py-3.5 px-5">TITLE</th>
                  <th className="py-3.5 px-5">PROJECT</th>
                  <th className="py-3.5 px-5">PRIORITY</th>
                  <th className="py-3.5 px-5">ASSIGNEE</th>
                  <th className="py-3.5 px-5 text-right">STATUS</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((t) => (
                  <tr
                    key={t.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-mono text-xs">{t.id}</td>
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {t.title}
                    </td>
                    <td className="py-3.5 px-5">{t.project}</td>
                    <td className="py-3.5 px-5">{t.priority}</td>
                    <td className="py-3.5 px-5">{t.assignee}</td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleTicketStatusToggle(t.id)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                          t.status === 'Resolved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {t.status}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {renderSharedModal()}
      </div>
    );
  }

  // 4. EMPLOYEES VIEW
  if (activeTab === 'employees') {
    const filteredEmployees = employees
      .filter(
        (emp) =>
          emp.name.toLowerCase().includes(search.toLowerCase()) ||
          emp.email.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) =>
        sortOrder === 'newest'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name)
      );

    return (
      <div className="flex-1 bg-[#f4f2fb] min-h-screen p-4 sm:p-8 space-y-6">
        {renderBrandHeader(
          'Employees',
          'Who is on the Digital Bros delivery team, what they are working on, and how much of it.'
        )}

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
              <p className="text-xl font-bold text-slate-900">
                {tickets.filter((t) => t.status === 'Open').length}
              </p>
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

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search employees..."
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
            ≡ {sortOrder === 'newest' ? 'A–Z' : 'Z–A'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-purple-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">MOBILE</th>
                <th className="py-3.5 px-5">PROJECTS</th>
                <th className="py-3.5 px-5">TICKETS</th>
                <th className="py-3.5 px-5">STATUS</th>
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
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {emp.name}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-950 text-white">
                            {emp.role}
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {renderSharedModal()}
      </div>
    );
  }

  // 5. EOD REPORTS VIEW
  const filteredReports = eodReports
    .filter((r) => {
      const matchesSearch =
        r.member.toLowerCase().includes(search.toLowerCase()) ||
        r.task.toLowerCase().includes(search.toLowerCase());
      const matchesScope = reportScope === 'all' || r.isMine;
      const matchesPerson =
        selectedPerson === 'All people' || r.member === selectedPerson;
      return matchesSearch && matchesScope && matchesPerson;
    })
    .sort((a, b) =>
      sortOrder === 'newest'
        ? b.reportDate.localeCompare(a.reportDate)
        : a.reportDate.localeCompare(b.reportDate)
    );

  return (
    <div className="flex-1 bg-[#f4f2fb] min-h-screen p-4 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {renderBrandHeader(
          'EOD Reports',
          'Log what you worked on today at Digital Bros and the tickets it moved'
        )}
        <button
          type="button"
          onClick={() =>
            openModal('eod', [
              '',
              '1 ticket moved',
              new Date().toISOString().split('T')[0],
              '',
            ])
          }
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
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-full sm:w-64"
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
          onClick={() =>
            setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
          }
          className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer"
        >
          ≡ {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
        </button>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-12 min-h-[320px] flex items-center justify-center shadow-2xs">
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
                className="border border-slate-100 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-sm"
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

      {renderSharedModal()}
    </div>
  );
}

export default function ProjectPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 bg-[#f4f2fb] min-h-screen p-8 text-sm text-slate-400">
          Loading Digital Bros Project workspace...
        </div>
      }
    >
      <ProjectContent />
    </Suspense>
  );
}