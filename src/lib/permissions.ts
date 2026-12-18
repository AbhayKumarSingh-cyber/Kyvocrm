export type AppRole =
  | 'Super Admin'
  | 'HR Manager'
  | 'Sales Executive'
  | 'Project Manager'
  | 'Team Member'
  | 'Accounts Lead';

export type ModuleKey =
  | 'overview'
  | 'hiring'
  | 'hrms'
  | 'sales'
  | 'project'
  | 'accounts';

export type RolePolicy = {
  allowedModules: ModuleKey[];
  canManageEmployees: boolean;
  canSeeSuperAdmins: boolean;
  canManageOnboarding: boolean;
  canManagePermissions: boolean;
  canCreateOrDeleteProject: boolean;
  canUpdateProjectStatus: boolean;
  canManageJobsAndHiring: boolean;
  canViewAttendanceOnly: boolean;
  defaultHome: string;
};

const ROLE_POLICIES: Record<string, RolePolicy> = {
  'super admin': {
    allowedModules: ['overview', 'hiring', 'hrms', 'sales', 'project', 'accounts'],
    canManageEmployees: true,
    canSeeSuperAdmins: true,
    canManageOnboarding: true,
    canManagePermissions: true,
    canCreateOrDeleteProject: true,
    canUpdateProjectStatus: true,
    canManageJobsAndHiring: true,
    canViewAttendanceOnly: false,
    defaultHome: '/dashboard',
  },
  'hr manager': {
    allowedModules: ['overview', 'hiring', 'hrms'],
    canManageEmployees: true,
    canSeeSuperAdmins: false, // Super Admin list me hide rahega
    canManageOnboarding: true,
    canManagePermissions: false,
    canCreateOrDeleteProject: false,
    canUpdateProjectStatus: false,
    canManageJobsAndHiring: true,
    canViewAttendanceOnly: false,
    defaultHome: '/dashboard/hiring',
  },
  'sales executive': {
    allowedModules: ['overview', 'sales', 'hrms'],
    canManageEmployees: false,
    canSeeSuperAdmins: false,
    canManageOnboarding: false,
    canManagePermissions: false,
    canCreateOrDeleteProject: false,
    canUpdateProjectStatus: false,
    canManageJobsAndHiring: false,
    canViewAttendanceOnly: true, // HRMS me sirf Attendance view/mark
    defaultHome: '/dashboard/sales',
  },
  'project manager': {
    allowedModules: ['overview', 'project', 'hrms'],
    canManageEmployees: false,
    canSeeSuperAdmins: false,
    canManageOnboarding: false,
    canManagePermissions: false,
    canCreateOrDeleteProject: true,
    canUpdateProjectStatus: true,
    canManageJobsAndHiring: false,
    canViewAttendanceOnly: true, // HRMS me sirf Attendance view/mark
    defaultHome: '/dashboard/project',
  },
  'team member': {
    allowedModules: ['overview', 'project', 'hrms'],
    canManageEmployees: false,
    canSeeSuperAdmins: false,
    canManageOnboarding: false,
    canManagePermissions: false,
    canCreateOrDeleteProject: false, // Sirf assigned projects view/work
    canUpdateProjectStatus: false,
    canManageJobsAndHiring: false,
    canViewAttendanceOnly: true, // HRMS me sirf Attendance view/mark
    defaultHome: '/dashboard/project',
  },
  'accounts lead': {
    allowedModules: ['overview', 'accounts', 'hrms'],
    canManageEmployees: false,
    canSeeSuperAdmins: false,
    canManageOnboarding: false,
    canManagePermissions: false,
    canCreateOrDeleteProject: false,
    canUpdateProjectStatus: false,
    canManageJobsAndHiring: false,
    canViewAttendanceOnly: true, // HRMS me sirf Attendance Report
    defaultHome: '/billing/revenue',
  },
  accountant: {
    allowedModules: ['overview', 'accounts', 'hrms'],
    canManageEmployees: false,
    canSeeSuperAdmins: false,
    canManageOnboarding: false,
    canManagePermissions: false,
    canCreateOrDeleteProject: false,
    canUpdateProjectStatus: false,
    canManageJobsAndHiring: false,
    canViewAttendanceOnly: true,
    defaultHome: '/billing/revenue',
  },
};

export function getRolePolicy(role?: string | null): RolePolicy {
  const key = (role || 'team member').trim().toLowerCase();
  return ROLE_POLICIES[key] || ROLE_POLICIES['team member'];
}

export function canAccessPath(role: string | null | undefined, pathname: string): boolean {
  const policy = getRolePolicy(role);

  if (pathname.startsWith('/dashboard/hiring')) {
    return policy.allowedModules.includes('hiring');
  }
  if (pathname.startsWith('/dashboard/hrms')) {
    return policy.allowedModules.includes('hrms');
  }
  if (pathname.startsWith('/dashboard/sales')) {
    return policy.allowedModules.includes('sales');
  }
  if (pathname.startsWith('/dashboard/project')) {
    return policy.allowedModules.includes('project');
  }
  if (pathname.startsWith('/billing') || pathname.startsWith('/finance')) {
    return policy.allowedModules.includes('accounts');
  }
  if (pathname.startsWith('/administration')) {
    return policy.canManagePermissions;
  }

  return true;
}