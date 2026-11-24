'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

type CurrentUserInfo = {
  name: string;
  email: string;
  role: string;
  phone?: string;
};

type MemberRecord = {
  id: string;
  name: string;
  email: string;
  department: string;
  role: string;
  shift: string;
  workMode: string;
  phone: string;
  status: string;
  profileStatus: string;
  crm: string;
};

type LeaveRecord = {
  id: string;
  employee: string;
  leaveType: string;
  leaveDate: string;
  totalDays: string;
  status: string;
  raisedOn: string;
};

type WfhRecord = {
  id: string;
  employee: string;
  date: string;
  totalDays: string;
  status: string;
  raisedOn: string;
};

type CompOffRecord = {
  id: string;
  employee: string;
  earned: string;
  used: string;
  remaining: string;
  validUntil: string;
};

type HolidayRecord = {
  id: string;
  name: string;
  type: string;
  date: string;
  year: 'this' | 'next';
};

type ReimbursementRecord = {
  id: string;
  employee: string;
  type: string;
  amount: string;
  status: string;
  expenseDate: string;
};

type SalaryRecord = {
  id: string;
  employee: string;
  monthlySalary: string;
  ctc: string;
  lastPaid: string;
  payrollStatus: string;
};

type ShiftItem = {
  id: string;
  name: string;
  hours: string;
  status: string;
};

type PolicyRecord = {
  id: string;
  title: string;
  category: string;
  effectiveDate: string;
  status: string;
};

type AnnouncementRecord = {
  id: string;
  title: string;
  audience: string;
  summary: string;
  date: string;
};

type NotificationRecord = {
  id: string;
  title: string;
  subtitle: string;
  time: string;
  read: boolean;
};

const DEPARTMENTS_LIST = [
  'Analytics',
  'Design',
  'Engineering',
  'Finance',
  'Human Resources',
  'Marketing',
  'Operations',
  'Product',
  'Sales',
];

function HrmsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [profileSubTab, setProfileSubTab] = useState<
    'overview' | 'salary' | 'tree'
  >('overview');
  const [holidayYear, setHolidayYear] = useState<'this' | 'next'>('this');

  const [currentUser, setCurrentUser] = useState<CurrentUserInfo>({
    name: 'Abhay kumar singh',
    email: 'abhaysingh90061@gmail.com',
    role: 'Super Admin',
    phone: '+91 90061 77968',
  });

  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [wfhList, setWfhList] = useState<WfhRecord[]>([]);
  const [compOffList, setCompOffList] = useState<CompOffRecord[]>([]);
  const [holidays, setHolidays] = useState<HolidayRecord[]>([]);
  const [reimbursements, setReimbursements] = useState<ReimbursementRecord[]>([]);
  const [salaries, setSalaries] = useState<SalaryRecord[]>([]);
  const [shifts, setShifts] = useState<ShiftItem[]>([
    { id: 's1', name: 'Early Shift', hours: '7:00 AM - 4:00 PM', status: 'Active' },
    { id: 's2', name: 'General Shift', hours: '9:00 AM - 6:00 PM', status: 'Active' },
    { id: 's3', name: 'Morning Shift', hours: '9:00 AM - 6:00 PM', status: 'Active' },
  ]);
  const [geofenceEnabled, setGeofenceEnabled] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [policies, setPolicies] = useState<PolicyRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  // Modal states
  const [modalType, setModalType] = useState<
    | null
    | 'leave'
    | 'wfh'
    | 'comp-off'
    | 'holiday'
    | 'reimbursement'
    | 'salary'
    | 'shift'
    | 'policy'
    | 'announcement'
  >(null);

  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');

  // Sync logged-in user into team & employees so every logged-in member shows up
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
      const existing: MemberRecord[] = savedMembers ? JSON.parse(savedMembers) : [];

      const exists = existing.some(
        (m) =>
          m.email.toLowerCase() === loggedUser.email.toLowerCase() ||
          m.name.toLowerCase() === loggedUser.name.toLowerCase()
      );

      const updated = exists
        ? existing
        : [
            {
              id: `mem-${Date.now()}`,
              name: loggedUser.name,
              email: loggedUser.email,
              department: '-',
              role: loggedUser.role,
              shift: '-',
              workMode: 'Onsite',
              phone: loggedUser.phone || '+91 90061 77968',
              status: 'Active',
              profileStatus: 'Complete',
              crm: 'All CRMs',
            },
            ...existing,
          ];

      setMembers(updated);
      localStorage.setItem('kyvo_team_members', JSON.stringify(updated));
    } catch {
      setMembers([
        {
          id: 'default-member',
          name: loggedUser.name,
          email: loggedUser.email,
          department: '-',
          role: loggedUser.role,
          shift: '-',
          workMode: 'Onsite',
          phone: loggedUser.phone || '+91 90061 77968',
          status: 'Active',
          profileStatus: 'Complete',
          crm: 'All CRMs',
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

  const pushNotification = (title: string, subtitle: string) => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title,
        subtitle,
        time: 'Just now',
        read: false,
      },
      ...prev,
    ]);
  };

  const openModalFor = (
    type: NonNullable<typeof modalType>,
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

    if (modalType === 'leave') {
      setLeaves((prev) => [
        {
          id: Date.now().toString(),
          employee: f1.trim(),
          leaveType: f2.trim() || 'Casual Leave',
          leaveDate: f3.trim() || today,
          totalDays: f4.trim() || '1 Day',
          status: 'Pending',
          raisedOn: today,
        },
        ...prev,
      ]);
      pushNotification(`Leave applied by ${f1.trim()}`, f2.trim() || 'Casual Leave');
    } else if (modalType === 'wfh') {
      setWfhList((prev) => [
        {
          id: Date.now().toString(),
          employee: f1.trim(),
          date: f2.trim() || today,
          totalDays: f3.trim() || '1 Day',
          status: 'Pending',
          raisedOn: today,
        },
        ...prev,
      ]);
      pushNotification(`WFH request by ${f1.trim()}`, f2.trim() || today);
    } else if (modalType === 'comp-off') {
      setCompOffList((prev) => [
        {
          id: Date.now().toString(),
          employee: f1.trim(),
          earned: f2.trim() || '1 Day',
          used: f3.trim() || '0 Days',
          remaining: f4.trim() || '1 Day',
          validUntil: '2026-12-31',
        },
        ...prev,
      ]);
    } else if (modalType === 'holiday') {
      setHolidays((prev) => [
        {
          id: Date.now().toString(),
          name: f1.trim(),
          type: f2.trim() || 'Gazetted',
          date: f3.trim() || today,
          year: holidayYear,
        },
        ...prev,
      ]);
    } else if (modalType === 'reimbursement') {
      setReimbursements((prev) => [
        {
          id: Date.now().toString(),
          employee: f1.trim(),
          type: f2.trim() || 'Travel',
          amount: f3.trim() || '₹1,000',
          status: 'Pending',
          expenseDate: f4.trim() || today,
        },
        ...prev,
      ]);
      pushNotification(
        `Reimbursement claim: ${f1.trim()}`,
        `${f2.trim() || 'Expense'} • ${f3.trim() || '₹1,000'}`
      );
    } else if (modalType === 'salary') {
      setSalaries((prev) => [
        {
          id: Date.now().toString(),
          employee: f1.trim(),
          monthlySalary: f2.trim() || '₹50,000',
          ctc: f3.trim() || '₹6,00,000',
          lastPaid: f4.trim() || today,
          payrollStatus: 'Processed',
        },
        ...prev,
      ]);
    } else if (modalType === 'shift') {
      setShifts((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          name: f1.trim(),
          hours: f2.trim() || '9:30 AM - 6:30 PM',
          status: 'Active',
        },
      ]);
    } else if (modalType === 'policy') {
      setPolicies((prev) => [
        {
          id: Date.now().toString(),
          title: f1.trim(),
          category: f2.trim() || 'General HR',
          effectiveDate: f3.trim() || today,
          status: 'Active',
        },
        ...prev,
      ]);
    } else if (modalType === 'announcement') {
      setAnnouncements((prev) => [
        {
          id: Date.now().toString(),
          title: f1.trim(),
          audience: f2.trim() || 'All Employees',
          summary: f3.trim() || 'Company-wide update',
          date: today,
        },
        ...prev,
      ]);
      pushNotification(`Announcement: ${f1.trim()}`, f2.trim() || 'All Employees');
    }

    setModalType(null);
  };

  // 1. DASHBOARD VIEW
  if (activeTab === 'dashboard') {
    const totalEmpCount = Math.max(members.length, 1);

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Good evening, {firstName}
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
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center">
                  👥
                </span>
                <span>Total Employees</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {totalEmpCount}
            </div>
            <p className="text-xs text-cyan-600">
              • Of {totalEmpCount} employees
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center">
                  📍
                </span>
                <span>Present Today</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">0</div>
            <p className="text-xs text-slate-400">
              • Of {totalEmpCount} employees
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center">
                  🚪
                </span>
                <span>On Leave</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {leaves.length}
            </div>
            <p className="text-xs text-slate-400">
              • Of {totalEmpCount} employees
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center">
                  🗓️
                </span>
                <span>Attendance Rate</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">0%</div>
            <p className="text-xs text-slate-400">&nbsp;</p>
          </div>
        </div>

        {/* Attendance Overview & Leave Requests */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                  🕒
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Attendance Overview
                  </h2>
                  <p className="text-xs text-slate-400">How the team showed up</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  All Time ▾
                </span>
                <button
                  type="button"
                  onClick={() => router.push('/dashboard/hrms?tab=attendance')}
                  className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Attendance log →
                </button>
              </div>
            </div>

            <div>
              <span className="text-2xl font-bold text-slate-900">0.0 hrs</span>{' '}
              <span className="text-xs text-slate-400">avg working hours</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600 font-medium">Present</span>
                  <span className="font-semibold text-slate-800">0%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100" />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600 font-medium">Late</span>
                  <span className="font-semibold text-slate-800">0%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100" />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                  ☂️
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Leave Requests
                  </h2>
                  <p className="text-xs text-slate-400">0 of 0 settled</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  All Time ▾
                </span>
                <button
                  type="button"
                  onClick={() => router.push('/dashboard/hrms?tab=leaves')}
                  className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Leave queue →
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center gap-8 my-6">
              <div className="w-28 h-28 rounded-full border-[10px] border-slate-100 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-slate-900">
                  {leaves.length}
                </span>
                <span className="text-[11px] text-slate-400">Total</span>
              </div>
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-center justify-between gap-6">
                  <span>• Pending</span>
                  <span className="font-semibold">{leaves.length}</span>
                </div>
                <div className="flex items-center justify-between gap-6">
                  <span>• Approved</span>
                  <span className="font-semibold">0</span>
                </div>
                <div className="flex items-center justify-between gap-6">
                  <span className="text-rose-500">• Rejected</span>
                  <span className="font-semibold">0</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Department Attendance & Upcoming Holidays */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                  🏢
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Department Attendance
                  </h2>
                  <p className="text-xs text-slate-400">Attendance rate by team</p>
                </div>
              </div>
              <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                All Time ▾
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
              {DEPARTMENTS_LIST.map((dept) => (
                <div key={dept}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600 font-medium">{dept}</span>
                    <span className="font-semibold text-slate-800">0%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100" />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                📅
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Upcoming Holidays
                </h2>
                <p className="text-xs text-slate-400">Next 10 on the calendar</p>
              </div>
            </div>

            <div className="flex-1 border border-dashed border-slate-200 rounded-xl flex items-center justify-center p-6 text-center">
              <p className="text-xs text-slate-400">
                {holidays.length === 0
                  ? 'No holidays scheduled yet.'
                  : `${holidays.length} holiday(s) added.`}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom 3 Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                🕒
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Recent Activity
                </h3>
                <p className="text-xs text-slate-400">Latest 10 updates</p>
              </div>
            </div>
            <div className="border border-dashed border-slate-200 rounded-xl py-10 text-center text-xs text-slate-400">
              No recent activity.
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                📋
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Recent Approvals
                </h3>
                <p className="text-xs text-slate-400">Latest 10 requests</p>
              </div>
            </div>
            <div className="border border-dashed border-slate-200 rounded-xl py-10 text-center text-xs text-slate-400">
              No requests yet.
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                🧾
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Recent Reimbursements
                </h3>
                <p className="text-xs text-slate-400">Latest 10 claims filed</p>
              </div>
            </div>
            <div className="border border-dashed border-slate-200 rounded-xl py-10 text-center text-xs text-slate-400">
              {reimbursements.length === 0
                ? 'No claims filed yet.'
                : `${reimbursements.length} claim(s) filed.`}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. MY PROFILE VIEW
  if (activeTab === 'profile') {
    const codePart = firstName.toUpperCase().slice(0, 8) || 'USER';

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setProfileSubTab('overview')}
            className={`px-4 py-2 rounded-full text-sm font-semibold cursor-pointer ${
              profileSubTab === 'overview'
                ? 'bg-cyan-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setProfileSubTab('salary')}
            className={`px-4 py-2 rounded-full text-sm font-semibold cursor-pointer ${
              profileSubTab === 'salary'
                ? 'bg-cyan-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Salary & Payslips
          </button>
          <button
            type="button"
            onClick={() => setProfileSubTab('tree')}
            className={`px-4 py-2 rounded-full text-sm font-semibold cursor-pointer ${
              profileSubTab === 'tree'
                ? 'bg-cyan-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Employee Tree
          </button>
        </div>

        {profileSubTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-8 flex flex-col items-center text-center shadow-2xs">
              <div className="relative mb-5">
                <div className="w-28 h-28 rounded-full border-4 border-cyan-500 bg-cyan-50 text-cyan-700 font-bold text-3xl flex items-center justify-center">
                  {getInitials(currentUser.name)}
                </div>
                <span className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-cyan-500 text-white text-xs flex items-center justify-center shadow">
                  📷
                </span>
              </div>

              <h2 className="text-xl font-bold text-slate-900">
                {currentUser.name}
              </h2>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-3">
                EMPLOYEE ID
              </p>
              <p className="text-sm font-bold text-cyan-600 mt-0.5">
                EMP-{codePart}-0001
              </p>

              <div className="w-full bg-cyan-50/70 rounded-2xl p-4 mt-6 space-y-2 text-xs text-slate-700">
                <p className="break-all">✉️ {currentUser.email}</p>
                <p>📞 {currentUser.phone || '+91 90061 77968'}</p>
              </div>
            </div>

            <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
              <h3 className="text-base font-bold text-slate-900 pb-4 border-b border-slate-100 flex items-center gap-2">
                <span>💼</span>
                <span>Employee Details</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 text-sm">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    DATE OF BIRTH
                  </p>
                  <p className="text-slate-700 mt-1">—</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    JOINING DATE
                  </p>
                  <p className="text-slate-700 mt-1">—</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    DEPARTMENT
                  </p>
                  <p className="text-slate-700 mt-1">{currentUser.role}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    GENDER
                  </p>
                  <p className="text-slate-700 mt-1">—</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    REPORTING MANAGER
                  </p>
                  <p className="text-slate-700 mt-1">—</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    SHIFT
                  </p>
                  <p className="text-slate-700 mt-1">—</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    MARITAL STATUS
                  </p>
                  <p className="text-slate-700 mt-1">—</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    BLOOD GROUP
                  </p>
                  <p className="text-slate-700 mt-1">—</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    ADDRESS
                  </p>
                  <p className="text-slate-700 mt-1">—</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    EMPLOYMENT TYPE
                  </p>
                  <p className="text-slate-700 mt-1">Full-Time</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {profileSubTab === 'salary' && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Salary & Payslips
            </h3>
            <p className="text-sm text-slate-400">
              No payslips generated yet for {currentUser.name}.
            </p>
          </div>
        )}

        {profileSubTab === 'tree' && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-3">
            <h3 className="text-base font-bold text-slate-900">Employee Tree</h3>
            {members.map((m) => (
              <div
                key={m.id}
                className="border border-slate-100 rounded-xl p-3.5 flex items-center justify-between text-sm"
              >
                <span className="font-semibold text-slate-900">{m.name}</span>
                <span className="text-xs text-slate-500">{m.role}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 3. ALL EMPLOYEES VIEW
  if (activeTab === 'employees') {
    const filtered = members.filter(
      (m) =>
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.email.toLowerCase().includes(search.toLowerCase()) ||
        m.role.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">All Employees</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View and manage all employee profiles, roles, departments, and employment status
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee..."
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
              setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
            }
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer"
          >
            ≡ {sortOrder === 'newest' ? 'A–Z' : 'Z–A'}
          </button>
          <button
            type="button"
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            ⬇ Export
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-5">MEMBER</th>
                  <th className="py-3.5 px-5">DEPARTMENT</th>
                  <th className="py-3.5 px-5">ROLE</th>
                  <th className="py-3.5 px-5">SHIFT</th>
                  <th className="py-3.5 px-5">WORK MODE</th>
                  <th className="py-3.5 px-5">PHONE</th>
                  <th className="py-3.5 px-5">STATUS</th>
                  <th className="py-3.5 px-5">PROFILE STATUS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => (
                  <tr
                    key={m.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-full bg-cyan-100 text-cyan-800 font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(m.name)}
                        </span>
                        <div>
                          <p className="font-semibold text-slate-900">{m.name}</p>
                          <p className="text-xs text-slate-400">{m.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-5">{m.department}</td>
                    <td className="py-4 px-5">{m.role}</td>
                    <td className="py-4 px-5">{m.shift}</td>
                    <td className="py-4 px-5">
                      <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                        {m.workMode}
                      </span>
                    </td>
                    <td className="py-4 px-5">{m.phone}</td>
                    <td className="py-4 px-5">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {m.status}
                      </span>
                    </td>
                    <td className="py-4 px-5">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {m.profileStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <div>
              Rows per page{' '}
              <span className="border border-slate-200 rounded-lg px-2 py-1 ml-1 font-medium text-slate-700">
                20 ▾
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span>
                1–{filtered.length} of {filtered.length}
              </span>
              <span className="w-7 h-7 rounded-lg bg-cyan-600 text-white font-semibold flex items-center justify-center">
                1
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. TEAM MANAGEMENT VIEW
  if (activeTab === 'team') {
    const filteredTeam = members.filter(
      (m) =>
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.email.toLowerCase().includes(search.toLowerCase()) ||
        m.role.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Team Management</h1>
          <button
            type="button"
            className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
          >
            ⬇ Export
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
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
              setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
            }
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer"
          >
            ≡ {sortOrder === 'newest' ? 'A–Z' : 'Z–A'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">MEMBER</th>
                <th className="py-3.5 px-5">CRM</th>
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">PHONE</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {filteredTeam.map((m) => (
                <tr
                  key={m.id}
                  className="border-b last:border-b-0 text-sm text-slate-700"
                >
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-cyan-100 text-cyan-800 font-bold text-xs flex items-center justify-center shrink-0">
                        {getInitials(m.name)}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900">{m.name}</p>
                        <p className="text-xs text-slate-400">{m.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-900 text-white">
                      {m.crm}
                    </span>
                  </td>
                  <td className="py-4 px-5">{m.role}</td>
                  <td className="py-4 px-5">{m.phone}</td>
                  <td className="py-4 px-5">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                      {m.status}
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
                1–{filteredTeam.length} of {filteredTeam.length}
              </span>
              <span className="w-7 h-7 rounded-lg bg-cyan-600 text-white font-semibold flex items-center justify-center">
                1
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 5. ATTENDANCE VIEW
  if (activeTab === 'attendance') {
    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Attendance</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Today, Tuesday, 24 Nov 2026
            </p>
          </div>
          <button
            type="button"
            className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
          >
            ⬇ Export
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-800 flex items-center gap-3">
            <span>‹</span>
            <span>Nov 24, 2026 📅</span>
            <span>›</span>
          </div>
          <input
            type="text"
            placeholder="Search employee name..."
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
        </div>

        <div className="mb-5">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200">
            Everyone 0
          </span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">SHIFT</th>
                <th className="py-3.5 px-5">IN – OUT</th>
                <th className="py-3.5 px-5">HOURS</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5">NOTE</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={6} className="py-16 text-center">
                  <div className="text-5xl mb-3">🗓️</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 6. LEAVES VIEW
  if (activeTab === 'leaves') {
    const filtered = leaves.filter((l) =>
      l.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Employees on Leave
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              View and manage employee leave requests, approvals, and leave balances
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                openModalFor('leave', [currentUser.name, 'Casual Leave', '2026-11-26', '2 Days'])
              }
              className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Apply Leave
            </button>
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ⬇ Export
            </button>
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              All Time 📅
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee nam..."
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
            Start date ▾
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

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">LEAVE TYPE</th>
                <th className="py-3.5 px-5">LEAVE DATE</th>
                <th className="py-3.5 px-5">TOTAL DAYS</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5">RAISED ON</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-5xl mb-3">🗓️</div>
                    <p className="text-sm text-slate-400">
                      No leave requests match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {item.employee}
                    </td>
                    <td className="py-3.5 px-5">{item.leaveType}</td>
                    <td className="py-3.5 px-5">{item.leaveDate}</td>
                    <td className="py-3.5 px-5">{item.totalDays}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5">{item.raisedOn}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 7. WFH VIEW
  if (activeTab === 'wfh') {
    const filtered = wfhList.filter((w) =>
      w.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Employees on WFH
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              View and track today&apos;s employee attendance, check-ins, and work status
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                openModalFor('wfh', [currentUser.name, '2026-11-25', '1 Day', ''])
              }
              className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Apply WFH
            </button>
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ⬇ Export
            </button>
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              All Time 📅
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee nam..."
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
            Start date ▾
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

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">DATE</th>
                <th className="py-3.5 px-5">TOTAL DAYS</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5">RAISED ON</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center">
                    <div className="text-5xl mb-3">🗓️</div>
                    <p className="text-sm text-slate-400">
                      No WFH requests match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {item.employee}
                    </td>
                    <td className="py-3.5 px-5">{item.date}</td>
                    <td className="py-3.5 px-5">{item.totalDays}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5">{item.raisedOn}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 8. COMP-OFF VIEW
  if (activeTab === 'comp-off') {
    const filtered = compOffList.filter((c) =>
      c.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Employees Comp-off
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              View and manage employee compensatory off requests, balances, and approvals
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                openModalFor('comp-off', [currentUser.name, '1 Day', '0 Days', '1 Day'])
              }
              className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Comp-off
            </button>
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ⬇ Export
            </button>
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              All Time 📅
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee nam..."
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
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">EARNED</th>
                <th className="py-3.5 px-5">USED</th>
                <th className="py-3.5 px-5">REMAINING</th>
                <th className="py-3.5 px-5">VALID UNTIL</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center">
                    <div className="text-5xl mb-3">🗓️</div>
                    <p className="text-sm text-slate-400">
                      No comp-off has been credited yet.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {item.employee}
                    </td>
                    <td className="py-3.5 px-5">{item.earned}</td>
                    <td className="py-3.5 px-5">{item.used}</td>
                    <td className="py-3.5 px-5">{item.remaining}</td>
                    <td className="py-3.5 px-5">{item.validUntil}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 9. HOLIDAYS VIEW
  if (activeTab === 'holidays') {
    const filtered = holidays.filter(
      (h) =>
        h.year === holidayYear &&
        h.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Holidays</h1>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              Export ⬇
            </button>
            <button
              type="button"
              onClick={() => openModalFor('holiday', ['', 'Gazetted', '2026-12-25', ''])}
              className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Holiday
            </button>
            <button
              type="button"
              onClick={() => openModalFor('holiday', ['New Year Holiday', 'Gazetted', '2027-01-01', ''])}
              className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              📅 Import Holidays
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search holiday..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />

          <div className="bg-white border border-slate-200 rounded-full p-1 flex items-center text-xs font-semibold">
            <button
              type="button"
              onClick={() => setHolidayYear('this')}
              className={`px-3.5 py-1.5 rounded-full cursor-pointer ${
                holidayYear === 'this'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-700'
              }`}
            >
              This Year
            </button>
            <button
              type="button"
              onClick={() => setHolidayYear('next')}
              className={`px-3.5 py-1.5 rounded-full cursor-pointer ${
                holidayYear === 'next'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-700'
              }`}
            >
              Next Year
            </button>
          </div>

          <button
            type="button"
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
          >
            ☷ Filters
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-12 min-h-[340px] flex items-center justify-center shadow-2xs">
          {filtered.length === 0 ? (
            <div className="text-center">
              <div className="text-5xl mb-3">📁</div>
              <p className="text-sm text-slate-400">
                No holidays on the {holidayYear === 'this' ? '2026' : '2027'} calendar yet.
              </p>
            </div>
          ) : (
            <div className="w-full space-y-3">
              {filtered.map((h) => (
                <div
                  key={h.id}
                  className="border border-slate-100 rounded-xl p-4 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{h.name}</p>
                    <p className="text-xs text-slate-400">{h.type}</p>
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {h.date}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 10. REIMBURSEMENTS VIEW
  if (activeTab === 'reimbursements') {
    const filtered = reimbursements.filter((r) =>
      r.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Reimbursements</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View and manage employee reimbursement claims, approvals, and payment status
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 mb-5">
          <button
            type="button"
            onClick={() =>
              openModalFor('reimbursement', [currentUser.name, 'Travel', '₹1,500', '2026-11-24'])
            }
            className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Add Reimbursement
          </button>
          <button
            type="button"
            className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
          >
            ⬇ Export
          </button>
          <button
            type="button"
            className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
          >
            All Time 📅
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee nam..."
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
            Expense date ▾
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

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">TYPE</th>
                <th className="py-3.5 px-5">AMOUNT</th>
                <th className="py-3.5 px-5">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-16 text-center">
                    <div className="text-5xl mb-2">📒</div>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {item.employee}
                    </td>
                    <td className="py-3.5 px-5">{item.type}</td>
                    <td className="py-3.5 px-5 font-semibold">{item.amount}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                        {item.status}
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

  // 11. SALARY VIEW
  if (activeTab === 'salary') {
    const filtered = salaries.filter((s) =>
      s.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Employees Salary
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              View and manage employee salaries, payslips, and payroll status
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
              onClick={() =>
                openModalFor('salary', [currentUser.name, '₹60,000', '₹7,20,000', '2026-11-24'])
              }
              className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              ✨ Run Payroll
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee nam..."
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
              setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
            }
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer"
          >
            ≡ {sortOrder === 'newest' ? 'A–Z' : 'Z–A'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">MONTHLY SALARY</th>
                <th className="py-3.5 px-5">CTC</th>
                <th className="py-3.5 px-5">LAST PAID</th>
                <th className="py-3.5 px-5">PAYROLL STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center">
                    <div className="text-5xl mb-3">📒</div>
                    <p className="text-sm text-slate-400">
                      No salaries match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {item.employee}
                    </td>
                    <td className="py-3.5 px-5">{item.monthlySalary}</td>
                    <td className="py-3.5 px-5">{item.ctc}</td>
                    <td className="py-3.5 px-5">{item.lastPaid}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {item.payrollStatus}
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

  // 12. CONFIGURATION VIEW
  if (activeTab === 'configuration') {
    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Manage Shifts & Policies
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              View and manage employee work shifts, schedules, and attendance policies
            </p>
          </div>
          <button
            type="button"
            className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
          >
            Export ⬇
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">
                Manage Shifts
              </h2>
              <button
                type="button"
                onClick={() => openModalFor('shift', ['', '10:00 AM - 7:00 PM', '', ''])}
                className="bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
              >
                ⊞ Manage
              </button>
            </div>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-4">SHIFT NAME</th>
                  <th className="py-3 px-4">HOURS</th>
                  <th className="py-3 px-4">STATUS</th>
                </tr>
              </thead>
              <tbody>
                {shifts.map((s) => (
                  <tr
                    key={s.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {s.name}
                    </td>
                    <td className="py-3.5 px-4">{s.hours}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-bold text-slate-900">
                Attendance Policy
              </h2>
              <button
                type="button"
                onClick={() => setGeofenceEnabled((v) => !v)}
                className="bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
              >
                ⊞ Manage
              </button>
            </div>

            <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Geofence Check In
                  </h3>
                  <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                    Set the office latitude and longitude before enforcing a radius — a circle with no centre either refuses everybody or nobody
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-semibold text-slate-500">
                    {geofenceEnabled ? 'On' : 'Off'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGeofenceEnabled((v) => !v)}
                    className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                      geofenceEnabled ? 'bg-cyan-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        geofenceEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-3 pt-3 border-t border-slate-200/60">
                ⓘ Browsers only ask for location access once. If an employee denies it, no prompt will show again. They&apos;ll need to turn location on for this site manually from their browser&apos;s settings before they can check in from within the fence.
              </p>
            </div>

            <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-4 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Biometric Punch In
                </h3>
                <p className="text-xs text-amber-700 mt-0.5">Coming soon</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-semibold text-slate-700">
                  {biometricEnabled ? 'On' : 'Off'}
                </span>
                <button
                  type="button"
                  onClick={() => setBiometricEnabled((v) => !v)}
                  className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                    biometricEnabled ? 'bg-cyan-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                      biometricEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 13. POLICIES VIEW
  if (activeTab === 'policies') {
    const filtered = policies.filter((p) =>
      p.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Company Policies
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Browse and manage all company policies, guidelines, and compliance documents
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
              onClick={() => openModalFor('policy', ['', 'HR Policy', '2026-11-24', ''])}
              className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Policy
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search policy..."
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
            Effective date ▾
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

        <div className="bg-white border border-slate-200/80 rounded-2xl p-12 min-h-[340px] flex items-center justify-center shadow-2xs">
          {filtered.length === 0 ? (
            <div className="text-center">
              <div className="text-5xl mb-3">📁</div>
              <p className="text-sm text-slate-400">
                No policies have been published yet.
              </p>
            </div>
          ) : (
            <div className="w-full space-y-3">
              {filtered.map((p) => (
                <div
                  key={p.id}
                  className="border border-slate-100 rounded-xl p-4 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{p.title}</p>
                    <p className="text-xs text-slate-400">{p.category}</p>
                  </div>
                  <span className="text-xs text-slate-500">
                    {p.effectiveDate}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 14. ANNOUNCEMENTS VIEW
  if (activeTab === 'announcements') {
    const filtered = announcements.filter((a) =>
      a.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Announcements</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Create, manage, and broadcast company-wide announcements
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModalFor('announcement', ['', 'All Employees', '', ''])}
            className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Make Announcement
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search announcement..."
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
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-12 min-h-[340px] flex items-center justify-center shadow-2xs">
          {filtered.length === 0 ? (
            <div className="text-center">
              <div className="text-5xl mb-3">📁</div>
              <p className="text-sm text-slate-400">
                No announcements have been posted yet.
              </p>
            </div>
          ) : (
            <div className="w-full space-y-3">
              {filtered.map((a) => (
                <div
                  key={a.id}
                  className="border border-slate-100 rounded-xl p-4 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-500">{a.summary}</p>
                  </div>
                  <span className="text-xs text-slate-400">{a.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 15. NOTIFICATIONS VIEW
  const filteredNotifications = notifications.filter((n) =>
    n.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8">
      <div className="mb-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          ← back
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
            }
            className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
          >
            ✓ Mark all read
          </button>
          <button
            type="button"
            className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
          >
            All Time 📅
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <input
          type="text"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
        />
        <span className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-700">
          All Status ▾
        </span>
        <span className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-700">
          Newest ▾
        </span>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-10 min-h-[340px] flex items-center justify-center shadow-2xs">
        {filteredNotifications.length === 0 ? (
          <div className="text-center">
            <p className="text-base font-bold text-slate-900">
              Nothing to show
            </p>
            <p className="text-sm text-slate-400 mt-1">
              HRMS has not raised any notifications yet.
            </p>
          </div>
        ) : (
          <div className="w-full space-y-3">
            {filteredNotifications.map((n) => (
              <div
                key={n.id}
                className="border border-slate-100 rounded-xl p-4 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {n.title}
                  </p>
                  <p className="text-xs text-slate-500">{n.subtitle}</p>
                </div>
                <span className="text-xs text-slate-400">{n.time}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Shared Modal */}
      {modalType && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4 capitalize">
              Add {modalType}
            </h2>
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Title / Employee Name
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
                    Type / Category / Hours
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
                    Date / Amount / CTC
                  </label>
                  <input
                    type="text"
                    value={f3}
                    onChange={(e) => setF3(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Extra Info / Days
                </label>
                <input
                  type="text"
                  value={f4}
                  onChange={(e) => setF4(e.target.value)}
                  className="w-full border rounded-xl px-3.5 py-2 text-sm"
                />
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
                  className="px-4 py-2 text-sm font-semibold bg-cyan-600 text-white rounded-xl cursor-pointer"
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

export default function HrmsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 text-sm text-slate-400">
          Loading HRMS workspace...
        </div>
      }
    >
      <HrmsContent />
    </Suspense>
  );
}