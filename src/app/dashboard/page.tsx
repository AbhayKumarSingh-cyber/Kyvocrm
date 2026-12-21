'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getRolePolicy } from '@/lib/permissions';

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
  phone: string | null;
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

type LiveTimeMeta = {
  greeting: string;
  tagline: string;
  dateLabel: string;
  shortMonth: string;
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

function getLiveTimeMeta(now: Date = new Date()): LiveTimeMeta {
  const istHour = Number(
    new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    }).format(now)
  );

  const greeting =
    istHour < 12
      ? 'Good morning'
      : istHour < 17
        ? 'Good afternoon'
        : 'Good evening';

  const tagline =
    istHour < 12
      ? 'READY FOR THE DAY'
      : istHour < 17
        ? 'POWERING THROUGH THE DAY'
        : 'WINDING DOWN FOR THE DAY';

  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Asia/Kolkata',
  })
    .format(now)
    .replace(',', '');

  const shortMonth = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(now);

  return { greeting, tagline, dateLabel, shortMonth };
}

function OverviewContent() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [currentUser, setCurrentUser] = useState<CurrentUserInfo>({
    name: '',
    email: '',
    role: 'Team Member',
    phone: '',
  });

  const [timeMeta, setTimeMeta] = useState<LiveTimeMeta>(() =>
    getLiveTimeMeta()
  );

  const [employees, setEmployees] = useState<OverviewEmployee[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [employeeError, setEmployeeError] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editingEmployeeId, setEditingEmployeeId] = useState<string | null>(null);
  const [savingEmployee, setSavingEmployee] = useState(false);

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

  // Modals: f1 = Name/Title/Role, f2 = Email/Assignee/CRM, f3 = Phone/Permissions, f4 = Role/Notes
  const [modalKind, setModalKind] = useState<null | 'employee' | 'task' | 'permission'>(null);
  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');
  const [empPassword, setEmpPassword] = useState('');
  const [showEmpPassword, setShowEmpPassword] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    const syncClock = () => setTimeMeta(getLiveTimeMeta(new Date()));
    syncClock();
    const interval = setInterval(syncClock, 60_000);
    return () => clearInterval(interval);
  }, []);

  const fetchEmployeesFromDb = useCallback(async () => {
    setLoadingEmployees(true);
    setEmployeeError(null);
    try {
      const res = await fetch('/api/employees', { cache: 'no-store' });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load employees.');
      }

      const list: Array<{
        id: string;
        name: string;
        email: string;
        phone?: string | null;
        role?: string | null;
      }> = Array.isArray(data.employees) ? data.employees : [];

      const mapped: OverviewEmployee[] = list.map((item) => ({
        id: item.id,
        name: item.name,
        email: item.email,
        crm: 'All CRMs',
        role: item.role || 'Team Member',
        phone: item.phone ?? null,
        status: 'Active',
      }));

      setEmployees(mapped);
    } catch (err: unknown) {
      setEmployeeError(
        err instanceof Error ? err.message : 'Unable to connect to database.'
      );
    } finally {
      setLoadingEmployees(false);
    }
  }, []);

  useEffect(() => {
    let loggedUser: CurrentUserInfo = {
      name: '',
      email: '',
      role: 'Team Member',
      phone: '',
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
            phone: parsed.phone || '',
          };
        }
      }
    } catch {}

    setCurrentUser(loggedUser);
    setTimeMeta(getLiveTimeMeta(new Date()));
    fetchEmployeesFromDb();

    if (loggedUser.name) {
      setOnboardingList([
        {
          id: 'onb-1',
          name: loggedUser.name,
          email: loggedUser.email,
          bucket: 'done',
        },
      ]);
    }
  }, [activeTab, fetchEmployeesFromDb]);

  const policy = getRolePolicy(currentUser.role);

  const visibleEmployees = policy.canSeeSuperAdmins
    ? employees
    : employees.filter((e) => e.role.trim().toLowerCase() !== 'super admin');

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
    kind: NonNullable<typeof modalKind>,
    defaults: [string, string, string, string] = ['', '', '', ''],
    editId: string | null = null
  ) => {
    if (kind === 'employee' && !policy.canManageEmployees) return;
    if (kind === 'permission' && !policy.canManagePermissions) return;

    setModalError(null);
    setEditingEmployeeId(editId);
    setF1(defaults[0]);
    setF2(defaults[1]);
    setF3(defaults[2]);
    setF4(defaults[3]);
    setEmpPassword('');
    setShowEmpPassword(false);
    setModalKind(kind);
    setOpenMenuId(null);
  };

  const closeModal = () => {
    setModalKind(null);
    setEditingEmployeeId(null);
    setModalError(null);
    setEmpPassword('');
    setShowEmpPassword(false);
  };

  const handleDeleteEmployee = async (emp: OverviewEmployee) => {
    if (!policy.canManageEmployees) return;
    setOpenMenuId(null);
    setEmployeeError(null);
    try {
      const res = await fetch(`/api/employees/${emp.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete employee.');
      }
      setEmployees((prev) => prev.filter((item) => item.id !== emp.id));
    } catch (err: unknown) {
      setEmployeeError(
        err instanceof Error ? err.message : 'Delete failed.'
      );
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f1.trim() || !modalKind) return;
    setModalError(null);

    if (modalKind === 'employee') {
      if (!policy.canManageEmployees) return;

      if (!editingEmployeeId && empPassword.trim().length < 6) {
        setModalError('Password must be at least 6 characters.');
        return;
      }
      if (editingEmployeeId && empPassword.trim() && empPassword.trim().length < 6) {
        setModalError('New password must be at least 6 characters.');
        return;
      }

      setSavingEmployee(true);
      try {
        if (editingEmployeeId) {
          const payload: {
            name: string;
            email: string;
            phone: string | null;
            role: string;
            password?: string;
          } = {
            name: f1.trim(),
            email: f2.trim(),
            phone: f3.trim() ? f3.trim() : null,
            role: f4.trim() || 'Team Member',
          };

          if (empPassword.trim()) {
            payload.password = empPassword.trim();
          }

          const res = await fetch(`/api/employees/${editingEmployeeId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Failed to update employee.');
          }

          const updatedEmp = data.employee;
          setEmployees((prev) =>
            prev.map((item) =>
              item.id === editingEmployeeId
                ? {
                    ...item,
                    name: updatedEmp.name,
                    email: updatedEmp.email,
                    phone: updatedEmp.phone ?? null,
                    role: updatedEmp.role || 'Team Member',
                  }
                : item
            )
          );
        } else {
          const res = await fetch('/api/employees', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: f1.trim(),
              email: f2.trim(),
              phone: f3.trim() ? f3.trim() : null,
              role: f4.trim() || 'Team Member',
              password: empPassword.trim(),
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Failed to add employee.');
          }

          const createdEmp = data.employee;
          setEmployees((prev) => [
            {
              id: createdEmp.id,
              name: createdEmp.name,
              email: createdEmp.email,
              crm: 'All CRMs',
              role: createdEmp.role || 'Team Member',
              phone: createdEmp.phone ?? null,
              status: 'Active',
            },
            ...prev,
          ]);
        }
        closeModal();
      } catch (err: unknown) {
        setModalError(
          err instanceof Error ? err.message : 'Something went wrong.'
        );
      } finally {
        setSavingEmployee(false);
      }
      return;
    }

    if (modalKind === 'task') {
      setTasks((prev) => [
        {
          id: `tsk-${Date.now()}`,
          title: f1.trim(),
          assignee: f2.trim() || currentUser.name || 'Team Member',
          scope: taskScope,
          status: 'open',
          dayFilter,
        },
        ...prev,
      ]);
    } else if (modalKind === 'permission') {
      if (!policy.canManagePermissions) return;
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

    closeModal();
  };

  const totalUsersCount = visibleEmployees.length;
  const superAdminCount = policy.canSeeSuperAdmins
    ? employees.filter((e) => e.role.trim().toLowerCase() === 'super admin').length
    : 0;
  const adminCount = visibleEmployees.filter(
    (e) => e.role.trim().toLowerCase() === 'admin'
  ).length;
  const standardUserCount = Math.max(
    0,
    totalUsersCount - superAdminCount - adminCount
  );

  const completedTasksCount = tasks.filter((t) => t.status === 'done').length;

  const setupSteps = [
    'Connect the WhatsApp agent',
    'Add your Digital Bros team members and assign CRM roles',
    'Configure company policies and working hours',
    'Set up hiring pipeline stages',
    'Create sales pipeline and lead stages',
    'Add active delivery projects',
    'Configure revenue and expense categories',
    'Review approval workflows',
    'Invite employees for onboarding',
  ];

  const crmModulesMeta = [
    { name: 'Hiring', icon: '👥', keywords: ['hiring', 'hr'] },
    { name: 'HRMS', icon: '📋', keywords: ['hrms', 'hr'] },
    { name: 'Sales', icon: '📈', keywords: ['sales'] },
    { name: 'Accounts', icon: '🧾', keywords: ['accounts', 'accountant', 'billing', 'finance'] },
    { name: 'Project', icon: '📊', keywords: ['project', 'pm', 'developer', 'engineer', 'team member'] },
  ];

  const crmPermissionCards = crmModulesMeta.map((mod) => {
    const singularName = mod.name.toLowerCase().replace(/s$/, '');
    const matchedRoles = rolesList.filter((r) => {
      const crmLower = r.crm.toLowerCase();
      return crmLower.includes(mod.name.toLowerCase()) || crmLower.includes(singularName);
    });

    const matchedUsers = visibleEmployees.filter((emp) => {
      const roleText = (emp.role || '').toLowerCase();
      return (
        roleText === 'super admin' ||
        mod.keywords.some((kw) => roleText.includes(kw))
      );
    });

    return {
      name: mod.name,
      roles: matchedRoles.length,
      users: matchedUsers.length,
      icon: mod.icon,
    };
  });

  const getCrmUserCount = (label: string) =>
    crmPermissionCards.find((c) => c.name.toLowerCase().startsWith(label.toLowerCase()))
      ?.users ?? 0;

  let tabContent: React.ReactNode = null;

  // 1. OVERVIEW DASHBOARD
  if (activeTab === 'dashboard') {
    tabContent = (
      <div className="space-y-6">
        <div className="bg-[#070b18] text-white rounded-3xl p-7 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/digital-bros-logo.png"
                alt="Digital Bros"
                className="w-7 h-7 rounded-lg object-cover shrink-0 bg-black"
              />
              <p className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">
                DIGITAL BROS · {timeMeta.tagline}
              </p>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">
              {timeMeta.greeting}, {currentUser.name || 'Member'}
            </h1>
            <div className="inline-flex items-center gap-2 bg-white/10 text-slate-200 text-xs font-medium px-3.5 py-1.5 rounded-full">
              <span>📅</span>
              <span>{timeMeta.dateLabel}</span>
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

        <div className="bg-gradient-to-r from-white via-[#f7f9ff] to-[#eef3ff] border border-blue-100 rounded-2xl p-5 space-y-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center text-base shrink-0">
                🚀
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Get started with Digital Bros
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
              {policy.canSeeSuperAdmins && (
                <div className="flex items-center justify-between text-slate-700">
                  <span>Super Admin</span>
                  <span className="font-bold text-slate-900">
                    {superAdminCount}
                  </span>
                </div>
              )}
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
                <span className="font-semibold text-slate-900">
                  {getCrmUserCount('Hiring')}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>HRMS</span>
                <span className="font-semibold text-slate-900">
                  {getCrmUserCount('HRMS')}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Sales</span>
                <span className="font-semibold text-slate-900">
                  {getCrmUserCount('Sales')}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Projects</span>
                <span className="font-semibold text-slate-900">
                  {getCrmUserCount('Project')}
                </span>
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
                    Digital Bros new accounts per month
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
              <span className="w-8 text-slate-400">{timeMeta.shortMonth}</span>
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
                Roles defined per Digital Bros module, and who holds them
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
  } else if (activeTab === 'employees') {
    const filteredEmployees = visibleEmployees
      .filter(
        (emp) =>
          emp.name.toLowerCase().includes(search.toLowerCase()) ||
          emp.email.toLowerCase().includes(search.toLowerCase()) ||
          (emp.phone || '').toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) =>
        sortOrder === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name)
      );

    tabContent = (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Employees',
            'Manage Digital Bros employees, roles, and CRM access'
          )}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchEmployeesFromDb}
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ↻ Refresh
            </button>
            {policy.canManageEmployees && (
              <button
                type="button"
                onClick={() =>
                  openModal('employee', ['', '', '', 'Team Member'], null)
                }
                className="bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <span>+ Add</span>
                <span>▾</span>
              </button>
            )}
          </div>
        </div>

        {employeeError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-3 rounded-xl">
            {employeeError}
          </div>
        )}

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

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-visible shadow-2xs">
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
              {loadingEmployees ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-5 text-center text-xs text-slate-400"
                  >
                    Loading employees from database...
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-5 text-center text-xs text-slate-400"
                  >
                    No employees found in database.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => (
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
                          <p className="font-semibold text-slate-900">
                            {emp.name}
                          </p>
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
                    <td className="py-4 px-5">
                      {emp.phone && emp.phone.trim() ? emp.phone : '—'}
                    </td>
                    <td className="py-4 px-5">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {emp.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right relative">
                      {policy.canManageEmployees && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId((prev) =>
                                prev === emp.id ? null : emp.id
                              )
                            }
                            className="text-slate-500 hover:text-slate-900 font-bold px-2 py-1 rounded-lg cursor-pointer"
                            aria-label="Actions"
                          >
                            ⋮
                          </button>

                          {openMenuId === emp.id && (
                            <div className="absolute right-5 top-12 z-20 w-36 bg-white border border-slate-200 rounded-xl shadow-md py-1 text-left text-xs">
                              <button
                                type="button"
                                onClick={() =>
                                  openModal(
                                    'employee',
                                    [
                                      emp.name,
                                      emp.email,
                                      emp.phone || '',
                                      emp.role,
                                    ],
                                    emp.id
                                  )
                                }
                                className="w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 font-medium text-left cursor-pointer"
                              >
                                Edit Details
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteEmployee(emp)}
                                className="w-full px-3.5 py-2 hover:bg-rose-50 text-rose-600 font-medium text-left cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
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
  } else if (activeTab === 'tasks') {
    const visibleTasks = tasks.filter(
      (t) =>
        (taskScope === 'everyone' || t.scope === taskScope) &&
        t.status === taskStatus
    );

    tabContent = (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Tasks',
            'Simple to-dos for you and your Digital Bros team'
          )}
          <button
            type="button"
            onClick={() =>
              openModal('task', ['', currentUser.name || 'Member', '', ''])
            }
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
  } else if (activeTab === 'onboarding') {
    const waitingCount = onboardingList.filter((i) => i.bucket === 'waiting').length;
    const changesCount = onboardingList.filter((i) => i.bucket === 'changes').length;
    const notStartedCount = onboardingList.filter(
      (i) => i.bucket === 'not_started'
    ).length;
    const doneCount = onboardingList.filter((i) => i.bucket === 'done').length;

    const currentItems = onboardingList.filter(
      (item) => item.bucket === onboardingBucket
    );

    tabContent = (
      <div className="space-y-6">
        {renderBrandHeader(
          'Onboarding',
          "New Digital Bros employees' own details — review what they send, and see who hasn't started"
        )}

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
  } else if (activeTab === 'permissions') {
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

    tabContent = (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Permission Management',
            'Manage roles, permissions, and user access controls across your Digital Bros team hierarchy'
          )}
          {policy.canManagePermissions && (
            <button
              type="button"
              onClick={() => openModal('permission', ['', 'Sales', '15', ''])}
              className="bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Create Permission
            </button>
          )}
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
  } else if (activeTab === 'approvals') {
    const filteredApprovals = approvals.filter((a) =>
      a.requester.toLowerCase().includes(search.toLowerCase())
    );

    tabContent = (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Approval Requests',
            'Manage the Digital Bros Approval Requests assigned to you.'
          )}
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
  } else {
    const filteredActivities = activities.filter(
      (act) =>
        act.adminName.toLowerCase().includes(search.toLowerCase()) ||
        act.action.toLowerCase().includes(search.toLowerCase())
    );

    tabContent = (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Admin Activity',
            "Changes made by admin accounts. Your own changes and Digital Bros's automated ones are not shown."
          )}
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
      </div>
    );
  }

  return (
    <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
      {tabContent}

      {modalKind && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <img
                src="/digital-bros-logo.png"
                alt="Digital Bros"
                className="w-7 h-7 rounded-md object-cover shrink-0 bg-black"
              />
              <h2 className="text-lg font-bold text-slate-900">
                {modalKind === 'employee'
                  ? editingEmployeeId
                    ? 'Digital Bros · Edit Member'
                    : 'Digital Bros · Add Member'
                  : modalKind === 'task'
                    ? 'Digital Bros · New Task'
                    : 'Digital Bros · Create Permission Role'}
              </h2>
            </div>
            <form onSubmit={handleModalSubmit} className="space-y-4">
              {modalError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3 py-2 rounded-xl">
                  {modalError}
                </div>
              )}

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
                    type={modalKind === 'employee' ? 'email' : 'text'}
                    required={modalKind === 'employee'}
                    value={f2}
                    onChange={(e) => setF2(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {modalKind === 'employee'
                      ? 'Phone Number'
                      : modalKind === 'permission'
                        ? 'Permissions Count'
                        : 'Notes'}
                  </label>
                  <input
                    type="text"
                    placeholder={modalKind === 'employee' ? '+91 98765 43210' : ''}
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

              {modalKind === 'employee' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {editingEmployeeId
                      ? 'New Password (leave blank to keep unchanged)'
                      : 'Login Password'}
                  </label>
                  <div className="relative">
                    <input
                      type={showEmpPassword ? 'text' : 'password'}
                      required={!editingEmployeeId}
                      minLength={6}
                      placeholder={
                        editingEmployeeId
                          ? 'Enter new password to reset'
                          : 'Minimum 6 characters'
                      }
                      value={empPassword}
                      onChange={(e) => setEmpPassword(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 pr-16 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEmpPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-700 cursor-pointer"
                    >
                      {showEmpPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEmployee}
                  className="px-4 py-2 text-sm font-semibold bg-blue-700 text-white rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {savingEmployee ? 'Saving...' : 'Save'}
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
          Loading Digital Bros Overview workspace...
        </div>
      }
    >
      <OverviewContent />
    </Suspense>
  );
}