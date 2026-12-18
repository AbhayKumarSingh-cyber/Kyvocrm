'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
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

type AttendanceRecord = {
  id: string;
  employee: string;
  date: string;
  shift: string;
  inOut: string;
  hours: string;
  status: string;
  note: string;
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

type HrmsDbRecord = {
  id: string;
  category: string;
  title: string;
  status: string;
  payload: Record<string, unknown> | null;
  createdAt: string;
};

const ELEVATED_ROLES = new Set(['super admin', 'hr', 'hr manager']);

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

const DEFAULT_SHIFTS: ShiftItem[] = [
  { id: 'default-s1', name: 'Early Shift', hours: '7:00 AM - 4:00 PM', status: 'Active' },
  { id: 'default-s2', name: 'General Shift', hours: '9:00 AM - 6:00 PM', status: 'Active' },
  { id: 'default-s3', name: 'Morning Shift', hours: '9:00 AM - 6:00 PM', status: 'Active' },
];

function strField(payload: Record<string, unknown> | null, key: string, fallback = ''): string {
  const val = payload?.[key];
  return typeof val === 'string' ? val : fallback;
}

function getLocalIsoDate(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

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
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [wfhList, setWfhList] = useState<WfhRecord[]>([]);
  const [compOffList, setCompOffList] = useState<CompOffRecord[]>([]);
  const [holidays, setHolidays] = useState<HolidayRecord[]>([]);
  const [attendanceList, setAttendanceList] = useState<AttendanceRecord[]>([]);
  const [reimbursements, setReimbursements] = useState<ReimbursementRecord[]>([]);
  const [salaries, setSalaries] = useState<SalaryRecord[]>([]);
  const [shifts, setShifts] = useState<ShiftItem[]>(DEFAULT_SHIFTS);
  const [geofenceEnabled, setGeofenceEnabled] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [policies, setPolicies] = useState<PolicyRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Add Employee form state
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [empName, setEmpName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empDepartment, setEmpDepartment] = useState('Engineering');
  const [empRole, setEmpRole] = useState('Team Member');
  const [empWorkMode, setEmpWorkMode] = useState('Onsite');
  const [empPassword, setEmpPassword] = useState('');

  // Shared Modal states for HRMS items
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
    | 'attendance'
  >(null);

  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');
  const [modalDate, setModalDate] = useState(getLocalIsoDate());

  const isElevatedUser = ELEVATED_ROLES.has(
    currentUser.role.trim().toLowerCase()
  );

  const pushNotification = useCallback((title: string, subtitle: string) => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        subtitle,
        time: 'Just now',
        read: false,
      },
      ...prev,
    ]);
  }, []);

  const loadAllHrmsData = useCallback(async () => {
    setLoadingMembers(true);
    setErrorMessage(null);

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
            email: parsed.email || 'member@digitalbros.com',
            role: parsed.role || 'Team Member',
            phone: parsed.phone || '+91 90061 77968',
          };
        }
      }
    } catch {}

    setCurrentUser(loggedUser);

    try {
      const [empRes, hrmsRes] = await Promise.all([
        fetch('/api/employees', { cache: 'no-store' }),
        fetch('/api/hrms', { cache: 'no-store' }),
      ]);

      const empData = await empRes.json();
      const dbEmployees: Array<Record<string, unknown>> = Array.isArray(
        empData?.employees
      )
        ? empData.employees
        : [];

      const mappedMembers: MemberRecord[] = dbEmployees.map((u) => ({
        id: String(u.id),
        name: String(u.name || 'Member'),
        email: String(u.email || ''),
        department: String(u.department || 'Engineering'),
        role: String(u.role || 'Team Member'),
        shift: String(u.shift || 'General Shift'),
        workMode: String(u.workMode || 'Onsite'),
        phone: String(u.phone || '+91 90061 77968'),
        status: 'Active',
        profileStatus: 'Complete',
        crm: 'All CRMs',
      }));

      const hasLoggedUser = mappedMembers.some(
        (m) =>
          m.email.toLowerCase() === loggedUser.email.toLowerCase() ||
          m.name.toLowerCase() === loggedUser.name.toLowerCase()
      );

      const finalMembers = hasLoggedUser
        ? mappedMembers
        : [
            {
              id: 'current-session-user',
              name: loggedUser.name,
              email: loggedUser.email,
              department: 'Engineering',
              role: loggedUser.role,
              shift: 'General Shift',
              workMode: 'Onsite',
              phone: loggedUser.phone || '+91 90061 77968',
              status: 'Active',
              profileStatus: 'Complete',
              crm: 'All CRMs',
            },
            ...mappedMembers,
          ];

      setMembers(finalMembers);

      if (hrmsRes.ok) {
        const hrmsData = await hrmsRes.json();
        const records: HrmsDbRecord[] = Array.isArray(hrmsData?.records)
          ? hrmsData.records
          : [];

        if (hrmsData?.config) {
          setGeofenceEnabled(Boolean(hrmsData.config.geofenceEnabled));
          setBiometricEnabled(Boolean(hrmsData.config.biometricEnabled));
        }

        const nextLeaves: LeaveRecord[] = [];
        const nextWfh: WfhRecord[] = [];
        const nextCompOff: CompOffRecord[] = [];
        const nextHolidays: HolidayRecord[] = [];
        const nextAttendance: AttendanceRecord[] = [];
        const nextReimbursements: ReimbursementRecord[] = [];
        const nextSalaries: SalaryRecord[] = [];
        const nextShifts: ShiftItem[] = [];
        const nextPolicies: PolicyRecord[] = [];
        const nextAnnouncements: AnnouncementRecord[] = [];

        for (const rec of records) {
          const p =
            rec.payload && typeof rec.payload === 'object' ? rec.payload : null;
          const dateStr =
            typeof rec.createdAt === 'string'
              ? rec.createdAt.split('T')[0]
              : getLocalIsoDate();

          if (rec.category === 'leave') {
            nextLeaves.push({
              id: rec.id,
              employee: rec.title,
              leaveType: strField(p, 'leaveType', 'Casual Leave'),
              leaveDate: strField(p, 'leaveDate', dateStr),
              totalDays: strField(p, 'totalDays', '1 Day'),
              status: rec.status || 'Pending',
              raisedOn: strField(p, 'raisedOn', dateStr),
            });
          } else if (rec.category === 'wfh') {
            nextWfh.push({
              id: rec.id,
              employee: rec.title,
              date: strField(p, 'date', dateStr),
              totalDays: strField(p, 'totalDays', '1 Day'),
              status: rec.status || 'Pending',
              raisedOn: strField(p, 'raisedOn', dateStr),
            });
          } else if (rec.category === 'comp-off') {
            nextCompOff.push({
              id: rec.id,
              employee: rec.title,
              earned: strField(p, 'earned', '1 Day'),
              used: strField(p, 'used', '0 Days'),
              remaining: strField(p, 'remaining', '1 Day'),
              validUntil: strField(p, 'validUntil', '2026-12-31'),
            });
          } else if (rec.category === 'holiday') {
            nextHolidays.push({
              id: rec.id,
              name: rec.title,
              type: strField(p, 'type', 'Gazetted'),
              date: strField(p, 'date', dateStr),
              year: strField(p, 'year') === 'next' ? 'next' : 'this',
            });
          } else if (rec.category === 'attendance') {
            const attDate =
              strField(p, 'date') || strField(p, 'markedDate') || dateStr;
            nextAttendance.push({
              id: rec.id,
              employee: rec.title,
              date: attDate,
              shift: strField(p, 'shift', 'General Shift'),
              inOut: strField(p, 'inOut', '09:15 AM – 06:15 PM'),
              hours: strField(p, 'hours', '9.0 hrs'),
              status: rec.status || 'Present',
              note: strField(p, 'note', ''),
            });
          } else if (rec.category === 'reimbursement') {
            nextReimbursements.push({
              id: rec.id,
              employee: rec.title,
              type: strField(p, 'type', 'Travel'),
              amount: strField(p, 'amount', '₹1,000'),
              status: rec.status || 'Pending',
              expenseDate: strField(p, 'expenseDate', dateStr),
            });
          } else if (rec.category === 'salary') {
            nextSalaries.push({
              id: rec.id,
              employee: rec.title,
              monthlySalary: strField(p, 'monthlySalary', '₹50,000'),
              ctc: strField(p, 'ctc', '₹6,00,000'),
              lastPaid: strField(p, 'lastPaid', dateStr),
              payrollStatus: rec.status || 'Processed',
            });
          } else if (rec.category === 'shift') {
            nextShifts.push({
              id: rec.id,
              name: rec.title,
              hours: strField(p, 'hours', '9:30 AM - 6:30 PM'),
              status: rec.status || 'Active',
            });
          } else if (rec.category === 'policy') {
            nextPolicies.push({
              id: rec.id,
              title: rec.title,
              category: strField(p, 'policyCategory', 'General HR'),
              effectiveDate: strField(p, 'effectiveDate', dateStr),
              status: rec.status || 'Active',
            });
          } else if (rec.category === 'announcement') {
            nextAnnouncements.push({
              id: rec.id,
              title: rec.title,
              audience: strField(p, 'audience', 'All Employees'),
              summary: strField(p, 'summary', 'Company-wide update'),
              date: strField(p, 'date', dateStr),
            });
          }
        }

        setLeaves(nextLeaves);
        setWfhList(nextWfh);
        setCompOffList(nextCompOff);
        setHolidays(nextHolidays);
        setAttendanceList(nextAttendance);
        setReimbursements(nextReimbursements);
        setSalaries(nextSalaries);
        setShifts(
          nextShifts.length > 0 ? [...nextShifts, ...DEFAULT_SHIFTS] : DEFAULT_SHIFTS
        );
        setPolicies(nextPolicies);
        setAnnouncements(nextAnnouncements);
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to sync HRMS data.'
      );
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  useEffect(() => {
    loadAllHrmsData();
  }, [activeTab, loadAllHrmsData]);

  const firstName = currentUser.name.trim().split(/\s+/)[0] || 'User';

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

  const openModalFor = (
    type: NonNullable<typeof modalType>,
    defaults: [string, string, string, string] = ['', '', '', ''],
    dateValue = getLocalIsoDate()
  ) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setF1(defaults[0]);
    setF2(defaults[1]);
    setF3(defaults[2]);
    setF4(defaults[3]);
    setModalDate(dateValue);
    setModalType(type);
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim() || !empEmail.trim()) return;
    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: empName.trim(),
          email: empEmail.trim(),
          phone: empPhone.trim() || null,
          department: empDepartment || 'Engineering',
          role: empRole.trim() || 'Team Member',
          password: empPassword.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to add employee.');
      }

      const created = data.employee;
      const newMember: MemberRecord = {
        id: String(created.id),
        name: String(created.name),
        email: String(created.email),
        department: String(created.department || empDepartment || 'Engineering'),
        role: String(created.role || empRole),
        shift: 'General Shift',
        workMode: empWorkMode || 'Onsite',
        phone: String(created.phone || empPhone || '+91 90061 77968'),
        status: 'Active',
        profileStatus: 'Complete',
        crm: 'All CRMs',
      };

      setMembers((prev) => [newMember, ...prev]);
      setEmpName('');
      setEmpEmail('');
      setEmpPhone('');
      setEmpPassword('');
      setShowAddEmployee(false);
      setStatusMessage(
        `Digital Bros employee "${newMember.name}" added to database.`
      );
      pushNotification(`New Employee Added: ${newMember.name}`, newMember.role);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to add employee.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleConfig = async (
    nextGeofence: boolean,
    nextBiometric: boolean
  ) => {
    setGeofenceEnabled(nextGeofence);
    setBiometricEnabled(nextBiometric);
    try {
      await fetch('/api/hrms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'config',
          geofenceEnabled: nextGeofence,
          biometricEnabled: nextBiometric,
        }),
      });
    } catch {}
  };

  const handleUpdateRecordStatus = async (id: string, nextStatus: string) => {
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/hrms/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Failed to update status.');
      }
      setLeaves((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
      setWfhList((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
      setReimbursements((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
      setStatusMessage(`Status updated to ${nextStatus}.`);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to update status.'
      );
    }
  };

  const handleDeleteHrmsRecord = async (id: string, category: string) => {
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/hrms/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Failed to delete record.');
      }
      if (category === 'leave') setLeaves((p) => p.filter((x) => x.id !== id));
      if (category === 'wfh') setWfhList((p) => p.filter((x) => x.id !== id));
      if (category === 'comp-off') setCompOffList((p) => p.filter((x) => x.id !== id));
      if (category === 'holiday') setHolidays((p) => p.filter((x) => x.id !== id));
      if (category === 'attendance')
        setAttendanceList((p) => p.filter((x) => x.id !== id));
      if (category === 'reimbursement')
        setReimbursements((p) => p.filter((x) => x.id !== id));
      if (category === 'salary') setSalaries((p) => p.filter((x) => x.id !== id));
      if (category === 'shift') setShifts((p) => p.filter((x) => x.id !== id));
      if (category === 'policy') setPolicies((p) => p.filter((x) => x.id !== id));
      if (category === 'announcement')
        setAnnouncements((p) => p.filter((x) => x.id !== id));
      setStatusMessage('Record deleted.');
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to delete record.'
      );
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f1.trim() || !modalType) return;
    setSubmitting(true);
    setErrorMessage(null);

    const today = getLocalIsoDate();
    const effectiveDate =
      modalType === 'attendance' && !isElevatedUser
        ? today
        : modalDate || today;
    const titleVal =
      modalType === 'attendance' && !isElevatedUser
        ? currentUser.name
        : f1.trim();

    let payload: Record<string, unknown> = {};
    let defaultStatus = 'Pending';

    if (modalType === 'leave') {
      payload = {
        leaveType: f2.trim() || 'Casual Leave',
        leaveDate: f3.trim() || today,
        totalDays: f4.trim() || '1 Day',
        raisedOn: today,
      };
    } else if (modalType === 'wfh') {
      payload = {
        date: f2.trim() || today,
        totalDays: f3.trim() || '1 Day',
        raisedOn: today,
      };
    } else if (modalType === 'comp-off') {
      defaultStatus = 'Approved';
      payload = {
        earned: f2.trim() || '1 Day',
        used: f3.trim() || '0 Days',
        remaining: f4.trim() || '1 Day',
        validUntil: '2026-12-31',
      };
    } else if (modalType === 'holiday') {
      defaultStatus = 'Active';
      payload = {
        type: f2.trim() || 'Gazetted',
        date: f3.trim() || today,
        year: holidayYear,
      };
    } else if (modalType === 'attendance') {
      defaultStatus = f3.trim() || 'Present';
      payload = {
        date: effectiveDate,
        markedDate: effectiveDate,
        shift: f2.trim() || 'General Shift',
        inOut: f4.trim() || '09:15 AM – 06:15 PM',
        hours: '9.0 hrs',
        note: '',
      };
    } else if (modalType === 'reimbursement') {
      payload = {
        type: f2.trim() || 'Travel',
        amount: f3.trim() || '₹1,000',
        expenseDate: f4.trim() || today,
      };
    } else if (modalType === 'salary') {
      defaultStatus = 'Processed';
      payload = {
        monthlySalary: f2.trim() || '₹50,000',
        ctc: f3.trim() || '₹6,00,000',
        lastPaid: f4.trim() || today,
      };
    } else if (modalType === 'shift') {
      defaultStatus = 'Active';
      payload = {
        hours: f2.trim() || '9:30 AM - 6:30 PM',
      };
    } else if (modalType === 'policy') {
      defaultStatus = 'Active';
      payload = {
        policyCategory: f2.trim() || 'General HR',
        effectiveDate: f3.trim() || today,
      };
    } else if (modalType === 'announcement') {
      defaultStatus = 'Published';
      payload = {
        audience: f2.trim() || 'All Employees',
        summary: f3.trim() || 'Company-wide update',
        date: today,
      };
    }

    try {
      const res = await fetch('/api/hrms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: modalType,
          title: titleVal,
          status: defaultStatus,
          date: effectiveDate,
          payload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save record.');
      }

      const createdId = String(data.record?.id || Date.now());

      if (modalType === 'leave') {
        setLeaves((prev) => [
          {
            id: createdId,
            employee: titleVal,
            leaveType: String(payload.leaveType),
            leaveDate: String(payload.leaveDate),
            totalDays: String(payload.totalDays),
            status: defaultStatus,
            raisedOn: today,
          },
          ...prev,
        ]);
        pushNotification(`Leave applied by ${titleVal}`, String(payload.leaveType));
      } else if (modalType === 'wfh') {
        setWfhList((prev) => [
          {
            id: createdId,
            employee: titleVal,
            date: String(payload.date),
            totalDays: String(payload.totalDays),
            status: defaultStatus,
            raisedOn: today,
          },
          ...prev,
        ]);
        pushNotification(`WFH request by ${titleVal}`, String(payload.date));
      } else if (modalType === 'comp-off') {
        setCompOffList((prev) => [
          {
            id: createdId,
            employee: titleVal,
            earned: String(payload.earned),
            used: String(payload.used),
            remaining: String(payload.remaining),
            validUntil: String(payload.validUntil),
          },
          ...prev,
        ]);
      } else if (modalType === 'holiday') {
        setHolidays((prev) => [
          {
            id: createdId,
            name: titleVal,
            type: String(payload.type),
            date: String(payload.date),
            year: holidayYear,
          },
          ...prev,
        ]);
      } else if (modalType === 'attendance') {
        setAttendanceList((prev) => [
          {
            id: createdId,
            employee: titleVal,
            date: String(payload.date || effectiveDate),
            shift: String(payload.shift),
            inOut: String(payload.inOut),
            hours: String(payload.hours),
            status: defaultStatus,
            note: '',
          },
          ...prev,
        ]);
      } else if (modalType === 'reimbursement') {
        setReimbursements((prev) => [
          {
            id: createdId,
            employee: titleVal,
            type: String(payload.type),
            amount: String(payload.amount),
            status: defaultStatus,
            expenseDate: String(payload.expenseDate),
          },
          ...prev,
        ]);
        pushNotification(
          `Reimbursement claim: ${titleVal}`,
          `${payload.type} • ${payload.amount}`
        );
      } else if (modalType === 'salary') {
        setSalaries((prev) => [
          {
            id: createdId,
            employee: titleVal,
            monthlySalary: String(payload.monthlySalary),
            ctc: String(payload.ctc),
            lastPaid: String(payload.lastPaid),
            payrollStatus: defaultStatus,
          },
          ...prev,
        ]);
      } else if (modalType === 'shift') {
        setShifts((prev) => [
          {
            id: createdId,
            name: titleVal,
            hours: String(payload.hours),
            status: defaultStatus,
          },
          ...prev,
        ]);
      } else if (modalType === 'policy') {
        setPolicies((prev) => [
          {
            id: createdId,
            title: titleVal,
            category: String(payload.policyCategory),
            effectiveDate: String(payload.effectiveDate),
            status: defaultStatus,
          },
          ...prev,
        ]);
      } else if (modalType === 'announcement') {
        setAnnouncements((prev) => [
          {
            id: createdId,
            title: titleVal,
            audience: String(payload.audience),
            summary: String(payload.summary),
            date: today,
          },
          ...prev,
        ]);
        pushNotification(`Announcement: ${titleVal}`, String(payload.audience));
      }

      setStatusMessage(
        modalType === 'attendance'
          ? `Attendance marked for ${titleVal} on ${effectiveDate}.`
          : 'Saved to Digital Bros HRMS database.'
      );
      setModalType(null);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to save record.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderSharedModal = () => {
    if (!modalType) return null;

    const lockAttendanceName = modalType === 'attendance' && !isElevatedUser;

    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <img
              src="/digital-bros-logo.png"
              alt="Digital Bros"
              className="w-7 h-7 rounded-md object-cover shrink-0 bg-black"
            />
            <h2 className="text-lg font-bold text-slate-900 capitalize">
              Digital Bros · Add {modalType.replace('-', ' ')}
            </h2>
          </div>
          <form onSubmit={handleModalSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {modalType === 'holiday' ||
                modalType === 'shift' ||
                modalType === 'policy' ||
                modalType === 'announcement'
                  ? 'Title / Name'
                  : 'Employee Name'}
              </label>
              <input
                type="text"
                required
                value={f1}
                readOnly={lockAttendanceName}
                onChange={(e) => setF1(e.target.value)}
                className={`w-full border rounded-xl px-3.5 py-2 text-sm ${
                  lockAttendanceName ? 'bg-slate-50 text-slate-600' : ''
                }`}
              />
            </div>

            {modalType === 'attendance' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Attendance Date
                </label>
                <input
                  type="date"
                  required
                  value={modalDate}
                  readOnly={!isElevatedUser}
                  onChange={(e) => setModalDate(e.target.value)}
                  className={`w-full border rounded-xl px-3.5 py-2 text-sm ${
                    !isElevatedUser ? 'bg-slate-50 text-slate-600' : ''
                  }`}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  Date / Amount / CTC / Status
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
                Days / Remaining / Timing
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
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const renderAddEmployeeModal = () => {
    if (!showAddEmployee) return null;

    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <img
              src="/digital-bros-logo.png"
              alt="Digital Bros"
              className="w-7 h-7 rounded-md object-cover shrink-0 bg-black"
            />
            <h2 className="text-lg font-bold text-slate-900">
              Digital Bros · Add New Employee
            </h2>
          </div>
          <form onSubmit={handleCreateEmployee} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Priya Sharma"
                value={empName}
                onChange={(e) => setEmpName(e.target.value)}
                className="w-full border rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Work Email *
              </label>
              <input
                type="email"
                required
                placeholder="priya@digitalbros.com"
                value={empEmail}
                onChange={(e) => setEmpEmail(e.target.value)}
                className="w-full border rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={empPhone}
                  onChange={(e) => setEmpPhone(e.target.value)}
                  className="w-full border rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Department
                </label>
                <select
                  value={empDepartment}
                  onChange={(e) => setEmpDepartment(e.target.value)}
                  className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                >
                  {DEPARTMENTS_LIST.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Role
                </label>
                <select
                  value={empRole}
                  onChange={(e) => setEmpRole(e.target.value)}
                  className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                >
                  <option value="Team Member">Team Member</option>
                  <option value="HR Manager">HR Manager</option>
                  <option value="Sales Executive">Sales Executive</option>
                  <option value="Project Manager">Project Manager</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Work Mode
                </label>
                <select
                  value={empWorkMode}
                  onChange={(e) => setEmpWorkMode(e.target.value)}
                  className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                >
                  <option value="Onsite">Onsite</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Initial Password (optional)
              </label>
              <input
                type="password"
                placeholder="Auto-generated if left blank"
                value={empPassword}
                onChange={(e) => setEmpPassword(e.target.value)}
                className="w-full border rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddEmployee(false)}
                className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Adding...' : 'Add Employee'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const renderBanners = () => (
    <>
      {errorMessage && (
        <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-3 rounded-xl">
          {errorMessage}
        </div>
      )}
      {statusMessage && (
        <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium px-4 py-3 rounded-xl">
          {statusMessage}
        </div>
      )}
    </>
  );

  // 1. DASHBOARD VIEW
  if (activeTab === 'dashboard') {
    const totalEmpCount = Math.max(members.length, 1);
    const todayIso = getLocalIsoDate();
    const presentTodayCount = attendanceList.filter(
      (a) => a.status.toLowerCase() === 'present' && a.date === todayIso
    ).length;
    const approvedLeavesCount = leaves.filter(
      (l) => l.status.toLowerCase() === 'approved'
    ).length;
    const pendingLeavesCount = leaves.filter(
      (l) => l.status.toLowerCase() === 'pending'
    ).length;
    const rejectedLeavesCount = leaves.filter(
      (l) => l.status.toLowerCase() === 'rejected'
    ).length;
    const attendanceRate =
      totalEmpCount > 0
        ? Math.min(100, Math.round((presentTodayCount / totalEmpCount) * 100))
        : 0;
    const headerDateText = new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8 space-y-6">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/digital-bros-logo.png"
              alt="Digital Bros"
              className="w-10 h-10 rounded-xl object-cover shrink-0 bg-black"
            />
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Good evening, {firstName}
              </h1>
              <p className="text-sm text-slate-500 mt-0.5">
                Digital Bros HRMS · {headerDateText}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddEmployee(true)}
              className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
            >
              + Add Employee
            </button>
            <button
              type="button"
              onClick={loadAllHrmsData}
              className="bg-white border border-slate-200 text-slate-800 text-sm font-medium px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
            >
              ↻ Refresh
            </button>
          </div>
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
              Of {totalEmpCount} Digital Bros employees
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
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {presentTodayCount}
            </div>
            <p className="text-xs text-slate-400">
              Of {totalEmpCount} employees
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
              {approvedLeavesCount} approved · {pendingLeavesCount} pending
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
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {attendanceRate}%
            </div>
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
                  <p className="text-xs text-slate-400">
                    How the Digital Bros team showed up
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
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
              <span className="text-2xl font-bold text-slate-900">
                {attendanceList.length > 0 ? '9.0 hrs' : '0.0 hrs'}
              </span>{' '}
              <span className="text-xs text-slate-400">avg working hours</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600 font-medium">Present</span>
                  <span className="font-semibold text-slate-800">
                    {attendanceRate}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-cyan-600 rounded-full"
                    style={{ width: `${attendanceRate}%` }}
                  />
                </div>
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
                  <p className="text-xs text-slate-400">
                    {approvedLeavesCount + rejectedLeavesCount} of {leaves.length}{' '}
                    settled
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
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
                  <span className="font-semibold">{pendingLeavesCount}</span>
                </div>
                <div className="flex items-center justify-between gap-6">
                  <span>• Approved</span>
                  <span className="font-semibold">{approvedLeavesCount}</span>
                </div>
                <div className="flex items-center justify-between gap-6">
                  <span className="text-rose-500">• Rejected</span>
                  <span className="font-semibold">{rejectedLeavesCount}</span>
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
                  <p className="text-xs text-slate-400">
                    Attendance rate by Digital Bros team
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
              {DEPARTMENTS_LIST.map((dept) => {
                const count = members.filter((m) => m.department === dept).length;
                const widthPct =
                  totalEmpCount > 0
                    ? Math.min(100, Math.round((count / totalEmpCount) * 100))
                    : 0;
                return (
                  <div key={dept}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-600 font-medium">{dept}</span>
                      <span className="font-semibold text-slate-800">
                        {count} member(s)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-cyan-600 rounded-full"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-3">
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
              <button
                type="button"
                onClick={() => router.push('/dashboard/hrms?tab=holidays')}
                className="border border-slate-200 rounded-xl px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                + Add
              </button>
            </div>

            {holidays.length === 0 ? (
              <div className="flex-1 border border-dashed border-slate-200 rounded-xl flex items-center justify-center p-6 text-center">
                <p className="text-xs text-slate-400">
                  No holidays scheduled yet.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {holidays.slice(0, 5).map((h) => (
                  <div
                    key={h.id}
                    className="border border-slate-100 rounded-xl p-3 flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-slate-900">{h.name}</span>
                    <span className="text-slate-500">{h.date}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {renderAddEmployeeModal()}
        {renderSharedModal()}
      </div>
    );
  }

  // 2. MY PROFILE VIEW
  if (activeTab === 'profile') {
    const codePart = firstName.toUpperCase().slice(0, 8) || 'USER';

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8 space-y-6">
        {renderBrandHeader(
          'My Profile',
          'Digital Bros employee profile, payroll & organization tree'
        )}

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
            Salary &amp; Payslips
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
              <div className="w-28 h-28 rounded-full border-4 border-cyan-500 bg-cyan-50 text-cyan-700 font-bold text-3xl flex items-center justify-center mb-5">
                {getInitials(currentUser.name)}
              </div>

              <h2 className="text-xl font-bold text-slate-900">
                {currentUser.name}
              </h2>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-3">
                EMPLOYEE ID
              </p>
              <p className="text-sm font-bold text-cyan-600 mt-0.5">
                DB-{codePart}-0001
              </p>

              <div className="w-full bg-cyan-50/70 rounded-2xl p-4 mt-6 space-y-2 text-xs text-slate-700">
                <p className="break-all">✉️ {currentUser.email}</p>
                <p>📞 {currentUser.phone || '+91 90061 77968'}</p>
              </div>
            </div>

            <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
              <h3 className="text-base font-bold text-slate-900 pb-4 border-b border-slate-100 flex items-center gap-2">
                <span>💼</span>
                <span>Digital Bros Employee Details</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 text-sm">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    ROLE
                  </p>
                  <p className="text-slate-700 mt-1">{currentUser.role}</p>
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
              Salary &amp; Payslips
            </h3>
            <p className="text-sm text-slate-400">
              {salaries.length === 0
                ? `No payslips generated yet for ${currentUser.name}.`
                : `${salaries.length} payroll record(s) found.`}
            </p>
          </div>
        )}

        {profileSubTab === 'tree' && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              Digital Bros Employee Tree
            </h3>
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

  // 3. ALL EMPLOYEES VIEW (with + Add Employee)
  if (activeTab === 'employees') {
    const filtered = members
      .filter(
        (m) =>
          m.name.toLowerCase().includes(search.toLowerCase()) ||
          m.email.toLowerCase().includes(search.toLowerCase()) ||
          m.role.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) =>
        sortOrder === 'newest'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name)
      );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'All Employees',
            'View and manage all Digital Bros employee profiles, roles, departments, and employment status'
          )}
          <button
            type="button"
            onClick={() => setShowAddEmployee(true)}
            className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Add Employee
          </button>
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
            onClick={() =>
              setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
            }
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer"
          >
            ≡ {sortOrder === 'newest' ? 'A–Z' : 'Z–A'}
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
                {loadingMembers ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                      Loading Digital Bros employees...
                    </td>
                  </tr>
                ) : (
                  filtered.map((m) => (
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {renderAddEmployeeModal()}
        {renderSharedModal()}
      </div>
    );
  }

  // 4. TEAM MANAGEMENT VIEW (with + Add Employee)
  if (activeTab === 'team') {
    const filteredTeam = members.filter(
      (m) =>
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.email.toLowerCase().includes(search.toLowerCase()) ||
        m.role.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Team Management',
            'Digital Bros team members and role permissions'
          )}
          <button
            type="button"
            onClick={() => setShowAddEmployee(true)}
            className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Add Employee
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
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">MEMBER</th>
                <th className="py-3.5 px-5">CRM</th>
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">PHONE</th>
                <th className="py-3.5 px-5">STATUS</th>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {renderAddEmployeeModal()}
        {renderSharedModal()}
      </div>
    );
  }

  // 5. ATTENDANCE VIEW
  if (activeTab === 'attendance') {
    const todayIso = getLocalIsoDate();
    const todayHeaderLabel = new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const hasMarkedToday = attendanceList.some(
      (a) =>
        a.employee.trim().toLowerCase() === currentUser.name.trim().toLowerCase() &&
        a.date === todayIso
    );

    const filteredAtt = attendanceList.filter((a) =>
      a.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader('Attendance', todayHeaderLabel)}
          <button
            type="button"
            disabled={!isElevatedUser && hasMarkedToday}
            onClick={() =>
              openModalFor(
                'attendance',
                [
                  currentUser.name,
                  'General Shift',
                  'Present',
                  '09:15 AM – 06:15 PM',
                ],
                todayIso
              )
            }
            className="bg-cyan-600 hover:bg-cyan-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            {!isElevatedUser && hasMarkedToday
              ? '✓ Attendance Marked'
              : '+ Mark Attendance'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
          <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200">
            Everyone {filteredAtt.length}
          </span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">DATE</th>
                <th className="py-3.5 px-5">SHIFT</th>
                <th className="py-3.5 px-5">IN – OUT</th>
                <th className="py-3.5 px-5">HOURS</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filteredAtt.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-xs text-slate-400">
                    No attendance marked yet. Click &ldquo;+ Mark Attendance&rdquo;.
                  </td>
                </tr>
              ) : (
                filteredAtt.map((a) => (
                  <tr
                    key={a.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {a.employee}
                    </td>
                    <td className="py-3.5 px-5">{a.date}</td>
                    <td className="py-3.5 px-5">{a.shift}</td>
                    <td className="py-3.5 px-5">{a.inOut}</td>
                    <td className="py-3.5 px-5">{a.hours}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {a.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {isElevatedUser ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteHrmsRecord(a.id, 'attendance')}
                          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Self</span>
                      )}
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

  // 6. LEAVES VIEW
  if (activeTab === 'leaves') {
    const filtered = leaves.filter((l) =>
      l.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Employees on Leave',
            'View and manage Digital Bros employee leave requests, approvals, and leave balances'
          )}
          <button
            type="button"
            onClick={() =>
              openModalFor('leave', [
                currentUser.name,
                'Casual Leave',
                '2026-12-05',
                '2 Days',
              ])
            }
            className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Apply Leave
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">LEAVE TYPE</th>
                <th className="py-3.5 px-5">LEAVE DATE</th>
                <th className="py-3.5 px-5">TOTAL DAYS</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-xs text-slate-400">
                    No leave requests match the current filters.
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
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          item.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : item.status === 'Rejected'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateRecordStatus(item.id, 'Approved')}
                        className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateRecordStatus(item.id, 'Rejected')}
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHrmsRecord(item.id, 'leave')}
                        className="text-xs text-slate-500 hover:underline cursor-pointer"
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

        {renderSharedModal()}
      </div>
    );
  }

  // 7. WFH VIEW
  if (activeTab === 'wfh') {
    const filtered = wfhList.filter((w) =>
      w.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Employees on WFH',
            'View and track Digital Bros work-from-home requests and approvals'
          )}
          <button
            type="button"
            onClick={() =>
              openModalFor('wfh', [currentUser.name, '2026-12-04', '1 Day', ''])
            }
            className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Apply WFH
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">DATE</th>
                <th className="py-3.5 px-5">TOTAL DAYS</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-xs text-slate-400">
                    No WFH requests match the current filters.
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
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          item.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateRecordStatus(item.id, 'Approved')}
                        className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHrmsRecord(item.id, 'wfh')}
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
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

        {renderSharedModal()}
      </div>
    );
  }

  // 8. COMP-OFF VIEW
  if (activeTab === 'comp-off') {
    const filtered = compOffList.filter((c) =>
      c.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Employees Comp-off',
            'View and manage Digital Bros employee compensatory off requests and balances'
          )}
          <button
            type="button"
            onClick={() =>
              openModalFor('comp-off', [currentUser.name, '1 Day', '0 Days', '1 Day'])
            }
            className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Add Comp-off
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">EARNED</th>
                <th className="py-3.5 px-5">USED</th>
                <th className="py-3.5 px-5">REMAINING</th>
                <th className="py-3.5 px-5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-xs text-slate-400">
                    No comp-off has been credited yet.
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
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteHrmsRecord(item.id, 'comp-off')}
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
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

        {renderSharedModal()}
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
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Holidays',
            'Digital Bros annual holiday schedule'
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                openModalFor('holiday', ['', 'Gazetted', '2026-12-25', ''])
              }
              className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Holiday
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
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-10 min-h-[300px] shadow-2xs">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No holidays on the {holidayYear === 'this' ? '2026' : '2027'} calendar yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((h) => (
                <div
                  key={h.id}
                  className="border border-slate-100 rounded-xl p-4 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{h.name}</p>
                    <p className="text-xs text-slate-400">
                      {h.type} · {h.date}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteHrmsRecord(h.id, 'holiday')}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {renderSharedModal()}
      </div>
    );
  }

  // 10. REIMBURSEMENTS VIEW
  if (activeTab === 'reimbursements') {
    const filtered = reimbursements.filter((r) =>
      r.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Reimbursements',
            'View and manage Digital Bros employee reimbursement claims, approvals, and payment status'
          )}
          <button
            type="button"
            onClick={() =>
              openModalFor('reimbursement', [
                currentUser.name,
                'Travel',
                '₹1,500',
                '2026-12-03',
              ])
            }
            className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Add Reimbursement
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">TYPE</th>
                <th className="py-3.5 px-5">AMOUNT</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-xs text-slate-400">
                    No reimbursement claims filed yet.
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
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          item.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateRecordStatus(item.id, 'Approved')}
                        className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteHrmsRecord(item.id, 'reimbursement')
                        }
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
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

        {renderSharedModal()}
      </div>
    );
  }

  // 11. SALARY VIEW
  if (activeTab === 'salary') {
    const filtered = salaries.filter((s) =>
      s.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Employees Salary',
            'View and manage Digital Bros employee salaries, payslips, and payroll status'
          )}
          <button
            type="button"
            onClick={() =>
              openModalFor('salary', [
                currentUser.name,
                '₹60,000',
                '₹7,20,000',
                '2026-12-03',
              ])
            }
            className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            ✨ Run Payroll
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search employee name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-cyan-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">MONTHLY SALARY</th>
                <th className="py-3.5 px-5">CTC</th>
                <th className="py-3.5 px-5">LAST PAID</th>
                <th className="py-3.5 px-5">PAYROLL STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-xs text-slate-400">
                    No salaries match the current filters.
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
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteHrmsRecord(item.id, 'salary')}
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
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

        {renderSharedModal()}
      </div>
    );
  }

  // 12. CONFIGURATION VIEW
  if (activeTab === 'configuration') {
    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Manage Shifts & Policies',
            'View and manage Digital Bros employee work shifts, schedules, and attendance policies'
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">
                Manage Shifts
              </h2>
              <button
                type="button"
                onClick={() =>
                  openModalFor('shift', ['', '10:00 AM - 7:00 PM', '', ''])
                }
                className="bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
              >
                + Add Shift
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
            <h2 className="text-lg font-bold text-slate-900">
              Attendance Policy
            </h2>

            <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Geofence Check In
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Restrict attendance check-ins to Digital Bros office location radius.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleToggleConfig(!geofenceEnabled, biometricEnabled)
                }
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  geofenceEnabled
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {geofenceEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-4 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Biometric Punch In
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enable biometric punch sync for attendance logs.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleToggleConfig(geofenceEnabled, !biometricEnabled)
                }
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  biometricEnabled
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {biometricEnabled ? 'On' : 'Off'}
              </button>
            </div>
          </div>
        </div>

        {renderSharedModal()}
      </div>
    );
  }

  // 13. POLICIES VIEW
  if (activeTab === 'policies') {
    const filtered = policies.filter((p) =>
      p.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Company Policies',
            'Browse and manage all Digital Bros policies, guidelines, and compliance documents'
          )}
          <button
            type="button"
            onClick={() =>
              openModalFor('policy', ['', 'HR Policy', '2026-12-03', ''])
            }
            className="bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Add Policy
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search policy..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-10 min-h-[300px] shadow-2xs">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No Digital Bros policies have been published yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((p) => (
                <div
                  key={p.id}
                  className="border border-slate-100 rounded-xl p-4 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{p.title}</p>
                    <p className="text-xs text-slate-400">
                      {p.category} · Effective {p.effectiveDate}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteHrmsRecord(p.id, 'policy')}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {renderSharedModal()}
      </div>
    );
  }

  // 14. ANNOUNCEMENTS VIEW
  if (activeTab === 'announcements') {
    const filtered = announcements.filter((a) =>
      a.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
        {renderBanners()}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Announcements',
            'Create, manage, and broadcast Digital Bros company-wide announcements'
          )}
          <button
            type="button"
            onClick={() =>
              openModalFor('announcement', ['', 'All Employees', '', ''])
            }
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
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-10 min-h-[300px] shadow-2xs">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No Digital Bros announcements have been posted yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((a) => (
                <div
                  key={a.id}
                  className="border border-slate-100 rounded-xl p-4 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-500">{a.summary}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">{a.date}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteHrmsRecord(a.id, 'announcement')
                      }
                      className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {renderSharedModal()}
      </div>
    );
  }

  // 15. NOTIFICATIONS VIEW
  const filteredNotifications = notifications.filter((n) =>
    n.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 bg-[#f4f7fb] min-h-screen p-4 sm:p-8">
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
        {renderBrandHeader(
          'Notifications',
          'Latest HR & attendance alerts across Digital Bros'
        )}
        <button
          type="button"
          onClick={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
        >
          ✓ Mark all read
        </button>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-10 min-h-[300px] shadow-2xs">
        {filteredNotifications.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-base font-bold text-slate-900">
              Nothing to show
            </p>
            <p className="text-sm text-slate-400 mt-1">
              Digital Bros HRMS has not raised any notifications yet.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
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

      {renderAddEmployeeModal()}
      {renderSharedModal()}
    </div>
  );
}

export default function HrmsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 bg-[#f4f7fb] min-h-screen p-8 text-sm text-slate-400">
          Loading Digital Bros HRMS workspace...
        </div>
      }
    >
      <HrmsContent />
    </Suspense>
  );
}