'use client';
import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { getRolePolicy } from '@/lib/permissions';

type MenuItem = {
  label: string;
  href: string;
  icon: string;
  tabKey?: string;
};

type MenuSection = {
  title: string;
  items: MenuItem[];
};

const SIDEBAR_MENUS: Record<string, MenuSection[]> = {
  overview: [
    {
      title: 'MAIN',
      items: [
        { label: 'Dashboard', href: '/dashboard?tab=dashboard', icon: '⊞' },
      ],
    },
    {
      title: 'MANAGEMENT',
      items: [
        { label: 'Employees', href: '/dashboard?tab=employees', icon: '👥' },
        { label: 'Tasks', href: '/dashboard?tab=tasks', icon: '☑️' },
        { label: 'Onboarding', href: '/dashboard?tab=onboarding', icon: '🪪' },
      ],
    },
    {
      title: 'ADMINISTRATION',
      items: [
        { label: 'Permissions', href: '/dashboard?tab=permissions', icon: '🛡️' },
        { label: 'Approvals', href: '/dashboard?tab=approvals', icon: '✅' },
        { label: 'Admin Activity', href: '/dashboard?tab=admin-activity', icon: '🕒' },
      ],
    },
  ],

  hiring: [
    {
      title: 'MAIN',
      items: [{ label: 'Dashboard', href: '/dashboard/hiring', icon: '📊' }],
    },
    {
      title: 'RECRUITMENT',
      items: [
        { label: 'Pipeline', href: '/dashboard/hiring?tab=pipeline', icon: '🔀' },
        { label: 'All Candidates', href: '/dashboard/hiring?tab=candidates', icon: '🙂' },
        { label: 'Job Openings', href: '/dashboard/hiring?tab=jobs', icon: '💼' },
      ],
    },
    {
      title: 'ADMINISTRATION',
      items: [
        { label: 'Team', href: '/dashboard/hiring?tab=team', icon: '👥' },
        { label: 'Notifications', href: '/dashboard/hiring?tab=notifications', icon: '🔔' },
      ],
    },
    {
      title: 'QUICK SWITCH',
      items: [{ label: 'Back to Overview', href: '/dashboard', icon: '⬅️' }],
    },
  ],

  hrms: [
    {
      title: 'MAIN',
      items: [
        { label: 'Dashboard', href: '/dashboard/hrms', icon: '📊' },
        { label: 'My Profile', href: '/dashboard/hrms?tab=profile', icon: '👤' },
      ],
    },
    {
      title: 'PEOPLE',
      items: [
        { label: 'Employees', href: '/dashboard/hrms?tab=employees', icon: '👥' },
        { label: 'Team', href: '/dashboard/hrms?tab=team', icon: '🫂' },
      ],
    },
    {
      title: 'ATTENDANCE',
      items: [
        { label: 'Attendance', href: '/dashboard/hrms?tab=attendance', icon: '✅' },
        { label: 'Leaves', href: '/dashboard/hrms?tab=leaves', icon: '📅' },
        { label: 'WFH', href: '/dashboard/hrms?tab=wfh', icon: '🏠' },
        { label: 'Comp-off', href: '/dashboard/hrms?tab=comp-off', icon: '⏱️' },
        { label: 'Holidays', href: '/dashboard/hrms?tab=holidays', icon: '🏖️' },
      ],
    },
    {
      title: 'PAYROLL',
      items: [
        { label: 'Reimbursements', href: '/dashboard/hrms?tab=reimbursements', icon: '🧾' },
        { label: 'Salary', href: '/dashboard/hrms?tab=salary', icon: '💳' },
      ],
    },
    {
      title: 'COMPANY',
      items: [
        { label: 'Configuration', href: '/dashboard/hrms?tab=configuration', icon: '⚙️' },
        { label: 'Policies', href: '/dashboard/hrms?tab=policies', icon: '📜' },
        { label: 'Announcements', href: '/dashboard/hrms?tab=announcements', icon: '📢' },
      ],
    },
    {
      title: 'QUICK SWITCH',
      items: [{ label: 'Back to Overview', href: '/dashboard', icon: '⬅️' }],
    },
  ],

  sales: [
    {
      title: 'MAIN',
      items: [
        { label: 'Dashboard', href: '/dashboard/sales?tab=dashboard', icon: '⊞' },
      ],
    },
    {
      title: 'SALES',
      items: [
        { label: 'Pipeline', href: '/dashboard/sales?tab=pipeline', icon: '☍' },
        { label: 'Won Leads', href: '/dashboard/sales?tab=won-leads', icon: '✨' },
        { label: 'Partners', href: '/dashboard/sales?tab=partners', icon: '📞' },
        { label: 'Proposal', href: '/dashboard/sales?tab=proposal', icon: '📄' },
      ],
    },
    {
      title: 'OUTREACH',
      items: [
        { label: 'Campaigns', href: '/dashboard/sales?tab=campaigns', icon: '📣' },
        { label: 'Follow-ups', href: '/dashboard/sales?tab=follow-ups', icon: '🕒' },
      ],
    },
    {
      title: 'ADMINISTRATION',
      items: [
        { label: 'Team', href: '/dashboard/sales?tab=team', icon: '👥' },
      ],
    },
  ],

  project: [
    {
      title: 'MAIN',
      items: [
        { label: 'Dashboard', href: '/dashboard/project?tab=dashboard', icon: '⊞' },
      ],
    },
    {
      title: 'DELIVERY',
      items: [
        { label: 'Projects', href: '/dashboard/project?tab=projects', icon: '📋' },
        { label: 'Tickets', href: '/dashboard/project?tab=tickets', icon: '🎟️' },
      ],
    },
    {
      title: 'RESOURCING',
      items: [
        { label: 'Employees', href: '/dashboard/project?tab=employees', icon: '🪪' },
        { label: 'EOD Reports', href: '/dashboard/project?tab=eod-reports', icon: '📄' },
      ],
    },
  ],

  accounts: [
    {
      title: 'MAIN',
      items: [
        { label: 'Dashboard', href: '/billing/revenue?tab=dashboard', icon: '⊞', tabKey: 'dashboard' },
      ],
    },
    {
      title: 'FINANCE',
      items: [
        { label: 'Revenue', href: '/billing/revenue?tab=revenue', icon: '💰', tabKey: 'revenue' },
        { label: 'Expense', href: '/billing/revenue?tab=expense', icon: '🧾', tabKey: 'expense' },
        { label: 'Salaries', href: '/billing/revenue?tab=salaries', icon: '💵', tabKey: 'salaries' },
      ],
    },
    {
      title: 'BILLING',
      items: [
        { label: 'Clients', href: '/billing/revenue?tab=clients', icon: '👥', tabKey: 'clients' },
        { label: 'Projects', href: '/billing/revenue?tab=projects', icon: '💼', tabKey: 'projects' },
        { label: 'Products', href: '/billing/revenue?tab=products', icon: '📦', tabKey: 'products' },
        { label: 'Customers', href: '/billing/revenue?tab=customers', icon: '👤', tabKey: 'customers' },
        { label: 'Invoices', href: '/billing/revenue?tab=invoices', icon: '🧾', tabKey: 'invoices' },
        { label: 'Reports', href: '/billing/revenue?tab=reports', icon: '📄', tabKey: 'reports' },
      ],
    },
    {
      title: 'ADMINISTRATION',
      items: [
        { label: 'Team', href: '/billing/revenue?tab=team', icon: '👥', tabKey: 'team' },
      ],
    },
  ],
};

const clearClientAuth = () => {
  try {
    localStorage.removeItem('kyvo_current_user');
    sessionStorage.clear();
  } catch {
    // ignore storage errors
  }
  document.cookie = 'kyvo_auth=; path=/; max-age=0; SameSite=Lax';
};

function SidebarContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentTab = searchParams.get('tab');
  const isOverview = pathname === '/dashboard';
  const isSales = pathname.startsWith('/dashboard/sales');
  const isProject = pathname.startsWith('/dashboard/project');

  const currentFullUrl = currentTab
    ? `${pathname}?tab=${currentTab}`
    : isOverview || isSales || isProject
      ? `${pathname}?tab=dashboard`
      : pathname;

  const [loggingOut, setLoggingOut] = useState(false);
  const [currentUser, setCurrentUser] = useState({
    name: '',
    role: 'Team Member',
  });

  useEffect(() => {
    const syncUser = () => {
      const saved = localStorage.getItem('kyvo_current_user');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed?.name) {
            setCurrentUser({
              name: parsed.name,
              role: parsed.role || 'Team Member',
            });
          }
        } catch {}
      }
    };

    syncUser();
    window.addEventListener('storage', syncUser);
    return () => window.removeEventListener('storage', syncUser);
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // still clear client state and redirect
    } finally {
      clearClientAuth();
      window.location.assign('/login');
    }
  };

  const initials = currentUser.name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  let activeSectionKey = 'overview';
  if (pathname.startsWith('/dashboard/hiring')) {
    activeSectionKey = 'hiring';
  } else if (pathname.startsWith('/dashboard/hrms')) {
    activeSectionKey = 'hrms';
  } else if (pathname.startsWith('/dashboard/sales')) {
    activeSectionKey = 'sales';
  } else if (pathname.startsWith('/dashboard/project')) {
    activeSectionKey = 'project';
  } else if (
    pathname.startsWith('/billing') ||
    pathname.startsWith('/finance')
  ) {
    activeSectionKey = 'accounts';
  }

  const policy = getRolePolicy(currentUser.role);
  const rawSections = SIDEBAR_MENUS[activeSectionKey] || SIDEBAR_MENUS.overview;

  const sections = rawSections
    .map((section) => {
      const filteredItems = section.items.filter((item) => {
        if (activeSectionKey === 'overview') {
          if (item.label === 'Employees') return policy.canManageEmployees;
          if (item.label === 'Onboarding') return policy.canManageOnboarding;
          if (
            item.label === 'Permissions' ||
            item.label === 'Approvals' ||
            item.label === 'Admin Activity'
          ) {
            return policy.canManagePermissions;
          }
        }

        if (activeSectionKey === 'hrms' && policy.canViewAttendanceOnly) {
          return (
            item.label === 'Attendance' || item.label === 'Back to Overview'
          );
        }

        return true;
      });

      return { ...section, items: filteredItems };
    })
    .filter((section) => section.items.length > 0);

  const getActiveClasses = () => {
    if (activeSectionKey === 'overview') {
      return 'bg-blue-700 text-white font-semibold shadow-2xs';
    }
    if (activeSectionKey === 'accounts') {
      return 'bg-amber-400 text-slate-950 font-semibold shadow-2xs';
    }
    return 'bg-[#fdfbf0] text-[#b45309] font-semibold';
  };

  const isMenuItemActive = (item: MenuItem) => {
    if (activeSectionKey === 'accounts' && item.tabKey) {
      if (pathname !== '/billing/revenue') return false;
      const effectiveTab = currentTab || 'dashboard';
      return effectiveTab === item.tabKey;
    }
    return currentFullUrl === item.href || pathname === item.href;
  };

  return (
    <aside className="w-60 bg-white border-r border-gray-200 flex flex-col justify-between min-h-screen select-none shrink-0">
      <div>
        <div className="h-16 px-4 flex items-center justify-between border-b border-gray-100">
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/digital-bros-logo.png"
              alt="Digital Bros"
              className="w-8 h-8 rounded-lg object-cover shrink-0 bg-black"
            />
            <span className="font-extrabold text-gray-900 text-base tracking-tight truncate">
              Digital Bros
            </span>
          </Link>
          <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full shrink-0">
            v1.0
          </span>
        </div>

        <nav className="p-4 space-y-6">
          {sections.map((section) => (
            <div key={section.title}>
              <p className="px-3 mb-2 text-[11px] font-bold text-gray-400 tracking-wider uppercase">
                {section.title}
              </p>
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const isActive = isMenuItemActive(item);
                  return (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                          isActive
                            ? getActiveClasses()
                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                        }`}
                      >
                        <span className="text-base leading-none">{item.icon}</span>
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-gray-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-amber-400 text-black font-bold text-xs flex items-center justify-center shrink-0">
            {initials || 'DB'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">
              {currentUser.name || 'Loading...'}
            </p>
            <p className="text-xs text-gray-500 truncate">{currentUser.role}</p>
          </div>
        </div>

        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          title="Logout"
          className="text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 px-2 py-1 rounded-md transition-colors cursor-pointer shrink-0"
        >
          {loggingOut ? '...' : 'Logout'}
        </button>
      </div>
    </aside>
  );
}

export default function Sidebar() {
  return (
    <Suspense
      fallback={
        <aside className="w-60 bg-white border-r border-gray-200 min-h-screen shrink-0" />
      }
    >
      <SidebarContent />
    </Suspense>
  );
}