'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

type CurrentUserInfo = {
  name: string;
  email: string;
  role: string;
  phone?: string;
};

type OverviewEmployee = {
  id: string;
  name: string;
  email: string;
  crm: string;
  role: string;
  phone: string;
  status: string;
};

type TaskItem = {
  id: string;
  title: string;
  assignee: string;
  scope: 'mine' | 'given' | 'everyone';
  status: 'open' | 'done';
  dayFilter: string;
};

type OnboardingItem = {
  id: string;
  name: string;
  email: string;
  bucket: 'waiting' | 'changes' | 'not_started' | 'done';
};

type PermissionRoleRow = {
  id: string;
  role: string;
  badgeType: 'SYSTEM' | 'CUSTOM';
  crm: string;
  crmHighlight: boolean;
  members: number;
  permissionsCount: number;
};

type ApprovalItem = {
  id: string;
  requester: string;
  type: string;
  status: string;
  createdAt: string;
};

type AdminActivityItem = {
  id: string;
  adminName: string;
  action: string;
  target: string;
  timestamp: string;
};

const DEFAULT_ROLES: PermissionRoleRow[] = [
  { id: 'r-1', role: 'Accounts Manager', badgeType: 'SYSTEM', crm: 'Accounts', crmHighlight: true, members: 0, permissionsCount: 48 },
  { id: 'r-2', role: 'Accounts Viewer', badgeType: 'SYSTEM', crm: 'Accounts', crmHighlight: false, members: 0, permissionsCount: 22 },
  { id: 'r-3', role: 'Hiring Manager', badgeType: 'SYSTEM', crm: 'Hiring', crmHighlight: true, members: 0, permissionsCount: 32 },
  { id: 'r-4', role: 'Hiring Viewer', badgeType: 'SYSTEM', crm: 'Hiring', crmHighlight: false, members: 0, permissionsCount: 14 },
  { id: 'r-5', role: 'HRMS Manager', badgeType: 'SYSTEM', crm: 'HRMS', crmHighlight: true, members: 0, permissionsCount: 61 },
  { id: 'r-6', role: 'HRMS Viewer', badgeType: 'SYSTEM', crm: 'HRMS', crmHighlight: false, members: 0, permissionsCount: 28 },
  { id: 'r-7', role: 'Projects Manager', badgeType: 'SYSTEM', crm: 'Projects', crmHighlight: true, members: 0, permissionsCount: 28 },
  { id: 'r-8', role: 'Projects Viewer', badgeType: 'SYSTEM', crm: 'Projects', crmHighlight: false, members: 0, permissionsCount: 13 },
  { id: 'r-9', role: 'Sales Manager', badgeType: 'SYSTEM', crm: 'Sales', crmHighlight: true, members: 0, permissionsCount: 52 },
  { id: 'r-10', role: 'Sales Viewer', badgeType: 'SYSTEM', crm: 'Sales', crmHighlight: false, members: 0, permissionsCount: 22 },
];

function OverviewContent() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [currentUser, setCurrentUser] = useState<CurrentUserInfo>({
    name: 'Abhay kumar singh',
    email: 'abhaysingh90061@gmail.com',
    role: 'Super Admin',
    phone: '+91 90061 77968',
  });

  const [employees, setEmployees] = useState<OverviewEmployee[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [onboardingList, setOnboardingList] = useState<OnboardingItem[]>([]);
  const [rolesList, setRolesList] = useState<PermissionRoleRow[]>(DEFAULT_ROLES);
  const [approvals] = useState<ApprovalItem[]>([]);
  const [activities] = useState<AdminActivityItem[]>([]);

  const [showOnboardingGuide, setShowOnboardingGuide] = useState(false);
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Tasks filters
  const [taskScope, setTaskScope] = useState<'mine' | 'given' | 'everyone'>('mine');
  const [taskStatus, setTaskStatus] = useState<'open' | 'done'>('open');
  const [dayFilter, setDayFilter] = useState('Any day');

  // Onboarding sub-tab
  const [onboardingBucket, setOnboardingBucket] = useState<
    'waiting' | 'changes' | 'not_started' | 'done'
  >('waiting');

  // Permissions CRM filter
  const [crmFilter, setCrmFilter] = useState('All CRMs');

  // Modals
  const [modalKind, setModalKind] = useState<null | 'employee' | 'task' | 'permission'>(null);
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
        crm?: string;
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
              crm: 'All CRMs',
              role: loggedUser.role,
              phone: loggedUser.phone || '+91 90061 77968',
              status: 'Active',
            },
            ...existing,
          ];

      localStorage.setItem('kyvo_team_members', JSON.stringify(merged));

      setEmployees(
        merged.map((m, idx) => ({
          id: m.id || `ov-emp-${idx}`,
          name: m.name,
          email: m.email,
          crm: m.crm || 'All CRMs',
          role: m.role || 'Team Member',
          phone: m.phone || '+91 90061 77968',
          status: m.status || 'Active',
        }))
      );

      setOnboardingList([
        {
          id: 'onb-1',
          name: loggedUser.name,
          email: loggedUser.email,
          bucket: 'done',
        },
      ]);
    } catch {
      setEmployees([
        {
          id: 'default-ov-emp',
          name: loggedUser.name,
          email: loggedUser.email,
          crm: 'All CRMs',
          role: loggedUser.role,
          phone: loggedUser.phone || '+91 90061 77968',
          status: 'Active',
        },
      ]);
      setOnboardingList([
        {
          id: 'onb-default',
          name: loggedUser.name,
          email: loggedUser.email,
          bucket: 'done',
        },
      ]);
    }
  }, [activeTab]);

  const getInitials = (fullName: string) =>
    fullName
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'AK';

  const openModal = (
    kind: NonNullable<typeof modalKind>,
    defaults: [string, string, string, string] = ['', '', '', '']
  ) => {
    setF1(defaults[0]);
    setF2(defaults[1]);
    setF3(defaults[2]);
    setF4(defaults[3]);
    setModalKind(kind);
  };

  const handleModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f1.trim() || !modalKind) return;

    if (modalKind === 'employee') {
      const nextMember: OverviewEmployee = {
        id: `emp-${Date.now()}`,
        name: f1.trim(),
        email: f2.trim() || 'member@kyvocrm.com',
        crm: f3.trim() || 'All CRMs',
        role: f4.trim() || 'Team Member',
        phone: '+91 90061 77968',
        status: 'Active',
      };
      setEmployees((prev) => {
        const updated = [nextMember, ...prev];
        try {
          localStorage.setItem('kyvo_team_members', JSON.stringify(updated));
        } catch {}
        return updated;
      });
    } else if (modalKind === 'task') {
      setTasks((prev) => [
        {
          id: `tsk-${Date.now()}`,
          title: f1.trim(),
          assignee: f2.trim() || currentUser.name,
          scope: taskScope,
          status: 'open',
          dayFilter,
        },
        ...prev,
      ]);
    } else if (modalKind === 'permission') {
      setRolesList((prev) => [
        {
          id: `rol-${Date.now()}`,
          role: f1.trim(),
          badgeType: 'CUSTOM',
          crm: f2.trim() || 'Sales',
          crmHighlight: false,
          members: 0,
          permissionsCount: Number(f3) || 10,
        },
        ...prev,
      ]);
    }

    setModalKind(null);
  };

  const totalUsersCount = employees.length;
  const superAdminCount = employees.filter(
    (e) => e.role.toLowerCase() === 'super admin'
  ).length;
  const adminCount = employees.filter(
    (e) => e.role.toLowerCase() === 'admin'
  ).length;
  const standardUserCount = Math.max(0, totalUsersCount - superAdminCount - adminCount);

  const completedTasksCount = tasks.filter((t) => t.status === 'done').length;

  const setupSteps = [
    'Connect the WhatsApp agent',
    'Add your team members and assign CRM roles',
    'Configure company policies and working hours',
    'Set up hiring pipeline stages',
    'Create sales pipeline and lead stages',
    'Add active delivery projects',
    'Configure revenue and expense categories',
    'Review approval workflows',
    'Invite employees for onboarding',
  ];

  const crmPermissionCards = [
    { name: 'Hiring', roles: 2, users: 0, icon: '👥' },
    { name: 'HRMS', roles: 2, users: 0, icon: '📋' },
    { name: 'Sales', roles: 2, users: 0, icon: '📈' },
    { name: 'Accounts', roles: 2, users: 0, icon: '🧾' },
    { name: 'Project', roles: 2, users: 0, icon: '📊' },
  ];

  // 1. OVERVIEW DASHBOARD
  if (activeTab === 'dashboard') {
    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 space-y-6">
        {/* Top Dark Banner */}
        <div className="bg-[#070b18] text-white rounded-3xl p-7 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="space-y-3">
            <p className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">
              WINDING DOWN FOR THE DAY
            </p>
            <h1 className="text-3xl font-bold tracking-tight">
              Good evening, {currentUser.name}
            </h1>
            <div className="inline-flex items-center gap-2 bg-white/10 text-slate-200 text-xs font-medium px-3.5 py-1.5 rounded-full">
              <span>📅</span>
              <span>Tuesday 24 November</span>
            </div>
          </div>

          <button
            type="button"
            className="bg-white text-slate-900 text-sm font-semibold px-4 py-2.5 rounded-xl shadow-2xs flex items-center gap-2 cursor-pointer"
          >
            <span>All Time</span>
            <span>📅</span>
          </button>
        </div>

        {/* Get started with KYVO */}
        <div className="bg-gradient-to-r from-white via-[#f7f9ff] to-[#eef3ff] border border-blue-100 rounded-2xl p-5 space-y-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center text-base shrink-0">
                🚀
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Get started with KYVO
                </h2>
                <p className="text-xs text-slate-500">
                  A few first steps and your whole business is running in one place.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500">0 of 9 done</span>
              <button
                type="button"
                onClick={() => setShowOnboardingGuide((v) => !v)}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <span>Show steps</span>
                <span>{showOnboardingGuide ? '▴' : '▾'}</span>
              </button>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-200/80 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-lg">
            <span className="text-[10px] font-extrabold uppercase bg-blue-600 text-white px-1.5 py-0.5 rounded">
              NEXT
            </span>
            <span>Connect the WhatsApp agent</span>
            <span>→</span>
          </div>

          <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden">
            <div className="w-0 h-full bg-blue-600 rounded-full" />
          </div>

          {showOnboardingGuide && (
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs text-slate-600">
              {setupSteps.map((step, idx) => (
                <div
                  key={step}
                  className="bg-white/80 border border-slate-200/70 rounded-xl px-3 py-2 flex items-center gap-2"
                >
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs flex flex-col justify-between min-h-[150px]">
            <div className="flex items-center justify-between text-sm font-semibold text-slate-700">
              <span className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-xs">
                  👤
                </span>
                <span>Total Users</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {totalUsersCount}
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-700">
              <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-xs">
                👤
              </span>
              <span>Users by Type</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-700">
                <span>Super Admin</span>
                <span className="font-bold text-slate-900">{superAdminCount}</span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>Admin</span>
                <span className="font-semibold text-slate-700">{adminCount}</span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>Standard User</span>
                <span className="font-semibold text-slate-700">
                  {standardUserCount}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-700">
              <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-xs">
                👥
              </span>
              <span>Users per CRM</span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>Hiring</span>
                <span className="font-semibold text-slate-900">1</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>HRMS</span>
                <span className="font-semibold text-slate-900">1</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Sales</span>
                <span className="font-semibold text-slate-900">1</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Projects</span>
                <span className="font-semibold text-slate-900">1</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs flex flex-col justify-between min-h-[150px]">
            <div className="flex items-center justify-between text-sm font-semibold text-slate-700">
              <span className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-xs">
                  ☑️
                </span>
                <span>Tasks</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-slate-900">
                {completedTasksCount}
              </span>
              <span className="text-xs text-slate-400">
                of {tasks.length} completed
              </span>
            </div>
          </div>
        </div>

        {/* User Growth & Recent Requests */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  📈
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    User Growth
                  </h2>
                  <p className="text-xs text-slate-400">
                    New accounts per month
                  </p>
                </div>
              </div>
              <span className="border border-slate-200 rounded-xl px-3.5 py-1.5 text-xs font-medium text-slate-700">
                All Time 📅
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {totalUsersCount}
              </span>
              <span className="text-xs text-slate-400">
                new users this month
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="w-8 text-slate-400">Nov</span>
              <div className="flex-1 h-2 bg-blue-600 rounded-full" />
              <span className="font-bold text-slate-800">{totalUsersCount}</span>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  ✉️
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Recent Requests
                  </h2>
                  <p className="text-xs text-slate-400">Latest 5, this period</p>
                </div>
              </div>
              <span className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600">
                View all &gt;
              </span>
            </div>

            <div className="flex-1 border border-dashed border-slate-200 rounded-xl flex items-center justify-center p-8 text-center">
              <p className="text-xs text-slate-400">
                No requests in this period.
              </p>
            </div>
          </div>
        </div>

        {/* Permissions by CRM */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              🛡️
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Permissions by CRM
              </h2>
              <p className="text-xs text-slate-400">
                Roles defined per module, and who holds them
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {crmPermissionCards.map((card) => (
              <div
                key={card.name}
                className="border border-slate-200/80 rounded-xl p-4 flex flex-col justify-between min-h-[115px] hover:border-blue-200 transition-colors"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                  <span className="flex items-center gap-2">
                    <span className="text-blue-600">{card.icon}</span>
                    <span>{card.name}</span>
                  </span>
                  <span className="text-slate-400">↗</span>
                </div>

                <div className="flex items-center gap-2 text-xs mt-6">
                  <span className="font-bold text-slate-900">{card.roles}</span>
                  <span className="text-slate-400">roles</span>
                  <span className="font-bold text-slate-900 ml-1">
                    {card.users}
                  </span>
                  <span className="text-slate-400">users</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 2. EMPLOYEES VIEW
  if (activeTab === 'employees') {
    const filteredEmployees = employees
      .filter(
        (emp) =>
          emp.name.toLowerCase().includes(search.toLowerCase()) ||
          emp.email.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) =>
        sortOrder === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name)
      );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-slate-900">Employees</h1>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ⬇ Export
            </button>
            <button
              type="button"
              onClick={() => openModal('employee', ['', '', 'All CRMs', 'Team Member'])}
              className="bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <span>+ Add</span>
              <span>▾</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search users..."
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
            Name ▾
          </span>
          <button
            type="button"
            onClick={() =>
              setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
            }
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer"
          >
            ≡ {sortOrder === 'asc' ? 'A–Z' : 'Z–A'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-blue-50/60 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">MEMBER</th>
                <th className="py-3.5 px-5">CRM</th>
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">PHONE</th>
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
                      <span className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
                        {getInitials(emp.name)}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900">{emp.name}</p>
                        <p className="text-xs text-slate-400">{emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-950 text-white">
                      {emp.crm}
                    </span>
                  </td>
                  <td className="py-4 px-5">{emp.role}</td>
                  <td className="py-4 px-5">{emp.phone}</td>
                  <td className="py-4 px-5">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                      {emp.status}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right text-slate-400 font-bold">
                    ⋮
                  </td>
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
              <span className="w-7 h-7 rounded-lg bg-blue-700 text-white font-semibold flex items-center justify-center">
                1
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. TASKS VIEW
  if (activeTab === 'tasks') {
    const visibleTasks = tasks.filter(
      (t) =>
        (taskScope === 'everyone' || t.scope === taskScope) &&
        t.status === taskStatus
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Tasks</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Simple to-dos for you and your team
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal('task', ['', currentUser.name, '', ''])}
            className="bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + New task
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTaskScope('mine')}
              className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                taskScope === 'mine'
                  ? 'bg-blue-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              My tasks
            </button>
            <button
              type="button"
              onClick={() => setTaskScope('given')}
              className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                taskScope === 'given'
                  ? 'bg-blue-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              I gave out
            </button>
            <button
              type="button"
              onClick={() => setTaskScope('everyone')}
              className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                taskScope === 'everyone'
                  ? 'bg-blue-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              Everyone
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="bg-white border border-slate-200 rounded-full p-1 flex items-center text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTaskStatus('open')}
                className={`px-3.5 py-1 rounded-full cursor-pointer ${
                  taskStatus === 'open'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600'
                }`}
              >
                Open
              </button>
              <button
                type="button"
                onClick={() => setTaskStatus('done')}
                className={`px-3.5 py-1 rounded-full cursor-pointer ${
                  taskStatus === 'done'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600'
                }`}
              >
                Done
              </button>
            </div>

            <select
              value={dayFilter}
              onChange={(e) => setDayFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700"
            >
              <option value="Any day">Any day</option>
              <option value="Today">Today</option>
              <option value="This week">This week</option>
            </select>
          </div>
        </div>

        <div className="min-h-[360px] flex items-center justify-center text-center">
          {visibleTasks.length === 0 ? (
            <p className="text-xs text-slate-400">
              Nothing to do. Use New task to add one.
            </p>
          ) : (
            <div className="w-full max-w-2xl space-y-2.5 text-left">
              {visibleTasks.map((t) => (
                <div
                  key={t.id}
                  className="bg-white border border-slate-200/80 rounded-xl p-4 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{t.title}</p>
                    <p className="text-xs text-slate-500">
                      Assigned to {t.assignee} · {t.dayFilter}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setTasks((prev) =>
                        prev.map((item) =>
                          item.id === t.id
                            ? {
                                ...item,
                                status: item.status === 'open' ? 'done' : 'open',
                              }
                            : item
                        )
                      )
                    }
                    className="text-xs font-semibold px-3 py-1 rounded-lg bg-blue-50 text-blue-700 cursor-pointer"
                  >
                    {t.status === 'open' ? 'Mark Done' : 'Reopen'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. ONBOARDING VIEW
  if (activeTab === 'onboarding') {
    const waitingCount = onboardingList.filter((i) => i.bucket === 'waiting').length;
    const changesCount = onboardingList.filter((i) => i.bucket === 'changes').length;
    const notStartedCount = onboardingList.filter(
      (i) => i.bucket === 'not_started'
    ).length;
    const doneCount = onboardingList.filter((i) => i.bucket === 'done').length;

    const currentItems = onboardingList.filter(
      (item) => item.bucket === onboardingBucket
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Onboarding</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            New employees&apos; own details — review what they send, and see who hasn&apos;t started
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setOnboardingBucket('waiting')}
            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              onboardingBucket === 'waiting'
                ? 'bg-blue-700 text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Waiting for review ({waitingCount})
          </button>
          <button
            type="button"
            onClick={() => setOnboardingBucket('changes')}
            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              onboardingBucket === 'changes'
                ? 'bg-blue-700 text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Changes asked ({changesCount})
          </button>
          <button
            type="button"
            onClick={() => setOnboardingBucket('not_started')}
            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              onboardingBucket === 'not_started'
                ? 'bg-blue-700 text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Not started ({notStartedCount})
          </button>
          <button
            type="button"
            onClick={() => setOnboardingBucket('done')}
            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              onboardingBucket === 'done'
                ? 'bg-blue-700 text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Done ({doneCount})
          </button>
        </div>

        <div className="min-h-[340px] flex items-center justify-center text-center">
          {currentItems.length === 0 ? (
            <p className="text-xs text-slate-400">
              Nobody is waiting for a review.
            </p>
          ) : (
            <div className="w-full max-w-xl space-y-2.5">
              {currentItems.map((person) => (
                <div
                  key={person.id}
                  className="bg-white border border-slate-200/80 rounded-xl p-4 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{person.name}</p>
                    <p className="text-xs text-slate-400">{person.email}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                    Completed
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5. PERMISSIONS VIEW
  if (activeTab === 'permissions') {
    const filteredRoles = rolesList
      .filter(
        (r) =>
          (crmFilter === 'All CRMs' ||
            r.crm.toLowerCase() === crmFilter.toLowerCase()) &&
          r.role.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) =>
        sortOrder === 'asc'
          ? a.role.localeCompare(b.role)
          : b.role.localeCompare(a.role)
      );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Permission Management
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage roles, permissions, and user access controls across your team hierarchy
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal('permission', ['', 'Sales', '15', ''])}
            className="bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Create Permission
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search roles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-60"
          />

          <select
            value={crmFilter}
            onChange={(e) => setCrmFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700"
          >
            <option value="All CRMs">All CRMs</option>
            <option value="Accounts">Accounts</option>
            <option value="Hiring">Hiring</option>
            <option value="HRMS">HRMS</option>
            <option value="Projects">Projects</option>
            <option value="Sales">Sales</option>
          </select>

          <span className="text-xs text-slate-400">Sort by</span>
          <span className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700">
            Name ▾
          </span>
          <button
            type="button"
            onClick={() =>
              setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
            }
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer"
          >
            ≡ {sortOrder === 'asc' ? 'A–Z' : 'Z–A'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-blue-50/60 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">ASSIGNED CRM</th>
                <th className="py-3.5 px-5">MEMBERS</th>
                <th className="py-3.5 px-5">PERMISSIONS</th>
                <th className="py-3.5 px-5 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {filteredRoles.map((row) => (
                <tr
                  key={row.id}
                  className="border-b last:border-b-0 text-sm text-slate-700"
                >
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {row.role}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-500">
                        {row.badgeType}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-5">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        row.crmHighlight
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {row.crm} {row.crmHighlight ? '★' : ''}
                    </span>
                  </td>
                  <td className="py-3.5 px-5">{row.members}</td>
                  <td className="py-3.5 px-5">{row.permissionsCount} Permissions</td>
                  <td className="py-3.5 px-5 text-right text-slate-400 font-bold">
                    ⋮
                  </td>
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
                1–{filteredRoles.length} of {filteredRoles.length}
              </span>
              <span className="w-7 h-7 rounded-lg bg-blue-700 text-white font-semibold flex items-center justify-center">
                1
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 6. APPROVALS VIEW
  if (activeTab === 'approvals') {
    const filteredApprovals = approvals.filter((a) =>
      a.requester.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Approval Requests
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage the Approval Requests assigned to you.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              Export ⬇
            </button>
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              All Time 📅
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search requester nam..."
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
            Created date ▾
          </span>
          <button
            type="button"
            onClick={() =>
              setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
            }
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer"
          >
            ≡ {sortOrder === 'desc' ? 'Newest first' : 'Oldest first'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl min-h-[380px] flex flex-col items-center justify-center p-10 text-center shadow-2xs">
          {filteredApprovals.length === 0 ? (
            <>
              <p className="text-base font-bold text-slate-900">
                Nothing to approve
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                No requests match the current filters. Clear them to see the whole queue.
              </p>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  // 7. ADMIN ACTIVITY VIEW
  const filteredActivities = activities.filter(
    (act) =>
      act.adminName.toLowerCase().includes(search.toLowerCase()) ||
      act.action.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Activity</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Changes made by admin accounts. Your own changes and KYVO&apos;s automated ones are not shown.
          </p>
        </div>
        <button
          type="button"
          className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
        >
          All Time 📅
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-60"
        />
        <button
          type="button"
          className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
        >
          ☷ Filters
        </button>
        <button
          type="button"
          onClick={() =>
            setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))
          }
          className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
        >
          {sortOrder === 'desc' ? 'Newest first ▾' : 'Oldest first ▾'}
        </button>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
        <div className="min-h-[290px] flex items-center justify-center p-10 text-center">
          <p className="text-xs text-slate-400">
            {filteredActivities.length === 0
              ? 'No admin activity to show.'
              : `${filteredActivities.length} activity record(s).`}
          </p>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div>
            Rows per page{' '}
            <span className="border border-slate-200 rounded-lg px-2 py-1 ml-1 font-medium text-slate-700">
              10 ▾
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span>
              {filteredActivities.length === 0
                ? '0–0 of 0'
                : `1–${filteredActivities.length} of ${filteredActivities.length}`}
            </span>
            <span className="w-7 h-7 rounded-lg bg-blue-700 text-white font-semibold flex items-center justify-center">
              1
            </span>
          </div>
        </div>
      </div>

      {modalKind && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4 capitalize">
              {modalKind === 'employee'
                ? 'Add Member'
                : modalKind === 'task'
                  ? 'New Task'
                  : 'Create Permission Role'}
            </h2>
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {modalKind === 'employee'
                    ? 'Full Name'
                    : modalKind === 'task'
                      ? 'Task Title'
                      : 'Role Name'}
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
                    {modalKind === 'employee'
                      ? 'Email'
                      : modalKind === 'task'
                        ? 'Assignee'
                        : 'Assigned CRM'}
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
                    {modalKind === 'employee'
                      ? 'CRM'
                      : modalKind === 'permission'
                        ? 'Permissions Count'
                        : 'Notes'}
                  </label>
                  <input
                    type="text"
                    value={f3}
                    onChange={(e) => setF3(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              {modalKind === 'employee' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Role
                  </label>
                  <input
                    type="text"
                    value={f4}
                    onChange={(e) => setF4(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalKind(null)}
                  className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-blue-700 text-white rounded-xl cursor-pointer"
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

export default function OverviewDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 text-sm text-slate-400">
          Loading Overview workspace...
        </div>
      }
    >
      <OverviewContent />
    </Suspense>
  );
}