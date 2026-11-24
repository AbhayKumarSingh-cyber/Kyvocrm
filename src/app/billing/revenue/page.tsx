'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

type CurrentUserInfo = {
  name: string;
  email: string;
  role: string;
  phone?: string;
};

type RevenueRecord = {
  id: string;
  date: string;
  revenueType: string;
  client: string;
  project: string;
  product: string;
  category: string;
  amount: number;
  department: string;
};

type ExpenseRecord = {
  id: string;
  date: string;
  title: string;
  vendor: string;
  categories: string;
  amount: number;
  department: string;
};

type SalaryRecord = {
  id: string;
  employee: string;
  role: string;
  phoneNumber: string;
  month: string;
  monthlyPay: number;
};

type ClientRecord = {
  id: string;
  companyName: string;
  contactPerson: string;
  phoneNumber: string;
  totalDealValue: number;
  activeProjects: number;
  status: string;
  createdAt: string;
};

type AccountProjectRecord = {
  id: string;
  projectName: string;
  companyName: string;
  budget: number;
  amountDue: number;
  progress: string;
  status: string;
  createdAt: string;
};

type ProductRecord = {
  id: string;
  productName: string;
  type: string;
  pricing: number;
  customers: number;
  totalSales: number;
  status: string;
  createdAt: string;
};

type CustomerRecord = {
  id: string;
  customer: string;
  phone: string;
  email: string;
  product: string;
  amount: number;
  purchased: string;
};

type InvoiceRecord = {
  id: string;
  clientVendor: string;
  invoiceId: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  source: string;
};

type SavedReportRecord = {
  id: string;
  report: string;
  type: string;
  period: string;
  generated: string;
};

type TeamMemberRecord = {
  id: string;
  name: string;
  email: string;
  crm: string;
  role: string;
  phone: string;
  status: string;
};

type ModalKind =
  | null
  | 'revenue'
  | 'expense'
  | 'salary'
  | 'client'
  | 'project'
  | 'product'
  | 'report';

function AccountsContent() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [reportWindow, setReportWindow] = useState<'3m' | '6m' | '12m'>('6m');

  const [currentUser, setCurrentUser] = useState<CurrentUserInfo>({
    name: 'Abhay kumar singh',
    email: 'abhaysingh90061@gmail.com',
    role: 'Super Admin',
    phone: '+91 90061 77968',
  });

  const [teamMembers, setTeamMembers] = useState<TeamMemberRecord[]>([]);
  const [revenues, setRevenues] = useState<RevenueRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [salaries, setSalaries] = useState<SalaryRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [projects, setProjects] = useState<AccountProjectRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [savedReports, setSavedReports] = useState<SavedReportRecord[]>([]);

  const [modalKind, setModalKind] = useState<ModalKind>(null);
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

      setTeamMembers(
        merged.map((m, idx) => ({
          id: m.id || `acc-mem-${idx}`,
          name: m.name,
          email: m.email,
          crm: m.crm || 'All CRMs',
          role: m.role || 'Team Member',
          phone: m.phone || '+91 90061 77968',
          status: m.status || 'Active',
        }))
      );
    } catch {
      setTeamMembers([
        {
          id: 'default-acc-member',
          name: loggedUser.name,
          email: loggedUser.email,
          crm: 'All CRMs',
          role: loggedUser.role,
          phone: loggedUser.phone || '+91 90061 77968',
          status: 'Active',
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
    kind: NonNullable<ModalKind>,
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

    const today = new Date().toISOString().split('T')[0];

    if (modalKind === 'revenue') {
      setRevenues((prev) => [
        {
          id: Date.now().toString(),
          date: today,
          revenueType: f1.trim(),
          client: f2.trim() || 'Direct Client',
          project: 'General',
          product: 'Service',
          category: 'Operations',
          amount: Number(f3) || 0,
          department: f4.trim() || 'Sales',
        },
        ...prev,
      ]);
    } else if (modalKind === 'expense') {
      setExpenses((prev) => [
        {
          id: Date.now().toString(),
          date: today,
          title: f1.trim(),
          vendor: f2.trim() || 'Vendor',
          categories: f4.trim() || 'General',
          amount: Number(f3) || 0,
          department: 'Operations',
        },
        ...prev,
      ]);
    } else if (modalKind === 'salary') {
      setSalaries((prev) => [
        {
          id: Date.now().toString(),
          employee: f1.trim(),
          role: f2.trim() || 'Team Member',
          phoneNumber: currentUser.phone || '+91 90061 77968',
          month: f4.trim() || 'Nov 2026',
          monthlyPay: Number(f3) || 0,
        },
        ...prev,
      ]);
    } else if (modalKind === 'client') {
      setClients((prev) => [
        {
          id: Date.now().toString(),
          companyName: f1.trim(),
          contactPerson: f2.trim() || currentUser.name,
          phoneNumber: f3.trim() || '+91 90061 77968',
          totalDealValue: Number(f4) || 0,
          activeProjects: 0,
          status: 'Active',
          createdAt: today,
        },
        ...prev,
      ]);
    } else if (modalKind === 'project') {
      setProjects((prev) => [
        {
          id: Date.now().toString(),
          projectName: f1.trim(),
          companyName: f2.trim() || 'Client Org',
          budget: Number(f3) || 0,
          amountDue: Number(f4) || 0,
          progress: '0%',
          status: 'Active',
          createdAt: today,
        },
        ...prev,
      ]);
    } else if (modalKind === 'product') {
      setProducts((prev) => [
        {
          id: Date.now().toString(),
          productName: f1.trim(),
          type: f2.trim() || 'Subscription',
          pricing: Number(f3) || 0,
          customers: 0,
          totalSales: 0,
          status: 'Active',
          createdAt: today,
        },
        ...prev,
      ]);
    } else if (modalKind === 'report') {
      setSavedReports((prev) => [
        {
          id: Date.now().toString(),
          report: f1.trim(),
          type: f2.trim() || 'Profit & Loss',
          period: f3.trim() || '2026-06-01 to 2026-11-24',
          generated: today,
        },
        ...prev,
      ]);
    }

    setModalKind(null);
  };

  const totalRevenue = revenues.reduce((sum, r) => sum + r.amount, 0);
  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalSalaries = salaries.reduce((sum, s) => sum + s.monthlyPay, 0);
  const totalCost = totalExpense + totalSalaries;
  const netProfit = totalRevenue - totalCost;
  const profitMargin =
    totalRevenue > 0 ? `${((netProfit / totalRevenue) * 100).toFixed(1)}%` : '—';

  const months = [
    'Jun 2026',
    'Jul 2026',
    'Aug 2026',
    'Sep 2026',
    'Oct 2026',
    'Nov 2026',
  ];

  // 1. ACCOUNTS DASHBOARD
  if (activeTab === 'dashboard') {
    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Accounts Dashboard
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-700 mb-3">
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                🪙
              </span>
              <span>Net Profit</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              ₹{netProfit}
            </div>
            <p className="text-xs text-amber-600">• Revenue - Total Cost</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-sm font-semibold text-slate-700 mb-3">
              <span className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  📈
                </span>
                <span>Revenue</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              ₹{totalRevenue}
            </div>
            <p className="text-xs text-amber-600">• All time</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-700 mb-3">
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                🏢
              </span>
              <span>Total Cost</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              ₹{totalCost}
            </div>
            <p className="text-xs text-amber-600">• Ledger expenses + Salaries</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-700 mb-3">
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                🥧
              </span>
              <span>Profit Margin</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {profitMargin}
            </div>
            <p className="text-xs text-amber-600">• Net Profit ÷ Revenue</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4">
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-2">
              <span>📁</span>
              <span>VOLUME</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-slate-100 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>📊 Total Projects</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">
                  {projects.length}
                </div>
                <p className="text-[11px] text-amber-600">
                  • No budget on record
                </p>
              </div>

              <div className="border border-slate-100 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>👥 Total Clients</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">
                  {clients.length}
                </div>
                <p className="text-[11px] text-amber-600">• All time</p>
              </div>

              <div className="border border-slate-100 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>👤 Total Customers</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {customers.length}
                </div>
              </div>

              <div className="border border-slate-100 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>📦 Total Products</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {products.length}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4">
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-2">
              <span>🎛️</span>
              <span>OPERATIONS</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-slate-100 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>👛 Total Expense</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">
                  ₹{totalExpense}
                </div>
                <p className="text-[11px] text-amber-600">• All time</p>
              </div>

              <div className="border border-slate-100 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>💌 Salaries</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">
                  ₹{totalSalaries}
                </div>
                <p className="text-[11px] text-amber-600">
                  • All time · {salaries.length} salaries
                </p>
              </div>

              <div className="border border-slate-100 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>🕒 Total Outstanding</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900">₹0</div>
              </div>

              <div className="border border-slate-100 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>🧾 Total Invoices</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {invoices.length}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                📊
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Monthly P&amp;L
                </h2>
                <p className="text-xs text-slate-400">
                  Revenue versus operating costs by month
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" />
                <span>Revenue</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-orange-500" />
                <span>Expenses</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                <span>Salaries</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-purple-700" />
                <span>Net Profit</span>
              </span>
            </div>

            <div className="space-y-6 pt-2">
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="w-8">₹0L</span>
                <div className="flex-1 border-t border-slate-100" />
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="w-8">₹0L</span>
                <div className="flex-1 grid grid-cols-6 gap-3 items-center">
                  {months.map((m) => (
                    <div key={m} className="flex items-center gap-1">
                      <span className="flex-1 h-1 bg-amber-400/70 rounded" />
                      <span className="flex-1 h-1 bg-orange-400/70 rounded" />
                      <span className="flex-1 h-1 bg-emerald-400/70 rounded" />
                      <span className="flex-1 h-1 bg-purple-400/70 rounded" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="w-8">-₹0L</span>
                <div className="flex-1 grid grid-cols-6 text-center text-slate-500">
                  {months.map((m) => (
                    <span key={m}>{m}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  ◔
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Expense Categories
                  </h2>
                  <p className="text-xs text-slate-400">Share of spend</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  All Time ▾
                </span>
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  View all →
                </span>
              </div>
            </div>

            <div className="mt-6 border border-dashed border-slate-200 rounded-xl flex items-center justify-center p-8 text-center">
              <p className="text-xs text-slate-400">
                No expenses booked in this window yet.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  👥
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Revenue by Client
                  </h2>
                  <p className="text-xs text-slate-400">
                    Top 10 by amount booked
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  All Time ▾
                </span>
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  View all →
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  📦
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Revenue by Product
                  </h2>
                  <p className="text-xs text-slate-400">
                    Top 10 by amount booked
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  All Time ▾
                </span>
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  View all →
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. REVENUE VIEW
  if (activeTab === 'revenue') {
    const filtered = revenues.filter(
      (r) =>
        r.revenueType.toLowerCase().includes(search.toLowerCase()) ||
        r.client.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Revenue</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Track and manage all your revenue streams in one place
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
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              All Time 📅
            </button>
            <button
              type="button"
              onClick={() => openModal('revenue', ['', '', '0', 'Sales'])}
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Revenue
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search record..."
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
            Transaction date ▾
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

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 w-full max-w-xs shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            TOTAL REVENUE
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600">
              ₹{totalRevenue}
            </span>
            <span className="text-xs text-slate-400">
              {revenues.length} entries
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">DATE</th>
                <th className="py-3.5 px-5">REVENUE TYPE</th>
                <th className="py-3.5 px-5">CLIENT</th>
                <th className="py-3.5 px-5">PROJECT</th>
                <th className="py-3.5 px-5">PRODUCT</th>
                <th className="py-3.5 px-5">CATEGORY</th>
                <th className="py-3.5 px-5">AMOUNT</th>
                <th className="py-3.5 px-5">DEPARTMENT</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <div className="text-5xl mb-3">📒</div>
                    <p className="text-sm text-slate-400">
                      No revenue records match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5">{item.date}</td>
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {item.revenueType}
                    </td>
                    <td className="py-3.5 px-5">{item.client}</td>
                    <td className="py-3.5 px-5">{item.project}</td>
                    <td className="py-3.5 px-5">{item.product}</td>
                    <td className="py-3.5 px-5">{item.category}</td>
                    <td className="py-3.5 px-5 font-semibold text-emerald-600">
                      ₹{item.amount}
                    </td>
                    <td className="py-3.5 px-5">{item.department}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 3. EXPENSE VIEW
  if (activeTab === 'expense') {
    const filtered = expenses.filter(
      (e) =>
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.vendor.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Search record..."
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
              Transaction date ▾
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

          <button
            type="button"
            onClick={() => openModal('expense', ['', '', '0', 'General'])}
            className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Add Expense
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 w-full max-w-xs shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            TOTAL EXPENSES
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-600">
              ₹{totalExpense}
            </span>
            <span className="text-xs text-slate-400">
              {expenses.length} entries
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">DATE</th>
                <th className="py-3.5 px-5">TITLE</th>
                <th className="py-3.5 px-5">VENDOR</th>
                <th className="py-3.5 px-5">CATEGORIES</th>
                <th className="py-3.5 px-5">AMOUNT</th>
                <th className="py-3.5 px-5">DEPARTMENT</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-5xl mb-3">📒</div>
                    <p className="text-sm text-slate-400">
                      No expense records match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5">{item.date}</td>
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {item.title}
                    </td>
                    <td className="py-3.5 px-5">{item.vendor}</td>
                    <td className="py-3.5 px-5">{item.categories}</td>
                    <td className="py-3.5 px-5 font-semibold text-rose-600">
                      ₹{item.amount}
                    </td>
                    <td className="py-3.5 px-5">{item.department}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 4. SALARIES VIEW
  if (activeTab === 'salaries') {
    const filtered = salaries.filter((s) =>
      s.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Salary Ledger</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View and manage employee salary records and payment history
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
          <button
            type="button"
            onClick={() => openModal('salary', ['', '', '0', 'Nov 2026'])}
            className="bg-amber-50/90 border border-amber-300 text-amber-800 text-sm font-semibold px-4 py-2 rounded-xl cursor-pointer"
          >
            ⬆ Import Salaries
          </button>
          <button
            type="button"
            onClick={() => openModal('salary', ['', '', '0', 'Nov 2026'])}
            className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Add Salary
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search record..."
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
            Salary month ▾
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

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 w-full max-w-xs shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            TOTAL SALARIES
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-600">
              ₹{totalSalaries}
            </span>
            <span className="text-xs text-slate-400">
              {salaries.length} entries
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">PHONE NUMBER</th>
                <th className="py-3.5 px-5">MONTH</th>
                <th className="py-3.5 px-5">MONTHLY PAY</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center">
                    <div className="text-5xl mb-3">📒</div>
                    <p className="text-sm text-slate-400">
                      No salary records match the current filters.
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
                    <td className="py-3.5 px-5">{item.role}</td>
                    <td className="py-3.5 px-5">{item.phoneNumber}</td>
                    <td className="py-3.5 px-5">{item.month}</td>
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      ₹{item.monthlyPay}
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

  // 5. CLIENTS VIEW
  if (activeTab === 'clients') {
    const filtered = clients.filter((c) =>
      c.companyName.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Clients</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Create, manage, and monitor all your clients in one place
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
              onClick={() => openModal('client', ['', '', '', '0'])}
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Client
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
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
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">COMPANY NAME</th>
                <th className="py-3.5 px-5">CONTACT PERSON</th>
                <th className="py-3.5 px-5">PHONE NUMBER</th>
                <th className="py-3.5 px-5">TOTAL DEAL VALUE</th>
                <th className="py-3.5 px-5">ACTIVE PROJECTS</th>
                <th className="py-3.5 px-5">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-5xl mb-3">📇</div>
                    <p className="text-sm text-slate-400">
                      No clients match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {c.companyName}
                    </td>
                    <td className="py-3.5 px-5">{c.contactPerson}</td>
                    <td className="py-3.5 px-5">{c.phoneNumber}</td>
                    <td className="py-3.5 px-5">₹{c.totalDealValue}</td>
                    <td className="py-3.5 px-5">{c.activeProjects}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {c.status}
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

  // 6. PROJECTS VIEW
  if (activeTab === 'projects') {
    const filtered = projects.filter((p) =>
      p.projectName.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Every project on the books, and what is still to bill on each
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
              onClick={() => openModal('project', ['', '', '0', '0'])}
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Project
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search project..."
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
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">PROJECT NAME</th>
                <th className="py-3.5 px-5">COMPANY NAME</th>
                <th className="py-3.5 px-5">BUDGET</th>
                <th className="py-3.5 px-5">AMOUNT DUE</th>
                <th className="py-3.5 px-5">PROGRESS</th>
                <th className="py-3.5 px-5">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-5xl mb-3">🗂️</div>
                    <p className="text-sm text-slate-400">
                      No projects match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {p.projectName}
                    </td>
                    <td className="py-3.5 px-5">{p.companyName}</td>
                    <td className="py-3.5 px-5">₹{p.budget}</td>
                    <td className="py-3.5 px-5">₹{p.amountDue}</td>
                    <td className="py-3.5 px-5">{p.progress}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {p.status}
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

  // 7. PRODUCTS VIEW
  if (activeTab === 'products') {
    const filtered = products.filter((p) =>
      p.productName.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Products</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Everything the catalogue sells, and what each has sold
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
              onClick={() => openModal('product', ['', 'SaaS', '0', ''])}
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Product
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search product..."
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
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">PRODUCT NAME</th>
                <th className="py-3.5 px-5">TYPE</th>
                <th className="py-3.5 px-5">PRICING</th>
                <th className="py-3.5 px-5">CUSTOMERS</th>
                <th className="py-3.5 px-5">TOTAL SALES</th>
                <th className="py-3.5 px-5">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-5xl mb-3">🗂️</div>
                    <p className="text-sm text-slate-400">
                      No products match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {p.productName}
                    </td>
                    <td className="py-3.5 px-5">{p.type}</td>
                    <td className="py-3.5 px-5">₹{p.pricing}</td>
                    <td className="py-3.5 px-5">{p.customers}</td>
                    <td className="py-3.5 px-5">₹{p.totalSales}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {p.status}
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

  // 8. CUSTOMERS VIEW
  if (activeTab === 'customers') {
    const filtered = customers.filter((c) =>
      c.customer.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Everyone who has bought a product, and what they bought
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
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              All Time 📅
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search customer..."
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
            Purchase date ▾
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
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">CUSTOMER</th>
                <th className="py-3.5 px-5">PHONE</th>
                <th className="py-3.5 px-5">EMAIL</th>
                <th className="py-3.5 px-5">PRODUCT</th>
                <th className="py-3.5 px-5">AMOUNT</th>
                <th className="py-3.5 px-5">PURCHASED</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-5xl mb-3">📇</div>
                    <p className="text-sm text-slate-400">
                      No customers match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {c.customer}
                    </td>
                    <td className="py-3.5 px-5">{c.phone}</td>
                    <td className="py-3.5 px-5">{c.email}</td>
                    <td className="py-3.5 px-5">{c.product}</td>
                    <td className="py-3.5 px-5">₹{c.amount}</td>
                    <td className="py-3.5 px-5">{c.purchased}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 9. INVOICES VIEW
  if (activeTab === 'invoices') {
    const filtered = invoices.filter(
      (i) =>
        i.clientVendor.toLowerCase().includes(search.toLowerCase()) ||
        i.invoiceId.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Invoices</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              View and manage all your invoices and payment records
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
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              All Time 📅
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search record..."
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
            Issue date ▾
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
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">CLIENT/VENDOR</th>
                <th className="py-3.5 px-5">INVOICE ID</th>
                <th className="py-3.5 px-5">AMOUNT</th>
                <th className="py-3.5 px-5">ISSUE DATE</th>
                <th className="py-3.5 px-5">DUE DATE</th>
                <th className="py-3.5 px-5">SOURCE</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-5xl mb-3">📒</div>
                    <p className="text-sm text-slate-400">
                      No invoices match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr
                    key={inv.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {inv.clientVendor}
                    </td>
                    <td className="py-3.5 px-5">{inv.invoiceId}</td>
                    <td className="py-3.5 px-5">₹{inv.amount}</td>
                    <td className="py-3.5 px-5">{inv.issueDate}</td>
                    <td className="py-3.5 px-5">{inv.dueDate}</td>
                    <td className="py-3.5 px-5">{inv.source}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 10. REPORTS VIEW
  if (activeTab === 'reports') {
    const filteredReports = savedReports.filter(
      (r) =>
        r.report.toLowerCase().includes(search.toLowerCase()) ||
        r.type.toLowerCase().includes(search.toLowerCase())
    );

    const periodLabel =
      reportWindow === '3m'
        ? 'Last 3 months · 2026-09-01 to 2026-11-24, against the 3 months before'
        : reportWindow === '12m'
          ? 'Last 12 months · 2025-12-01 to 2026-11-24, against the 12 months before'
          : 'Last 6 months · 2026-06-01 to 2026-11-24, against the 6 months before';

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Live performance, and financial reports generated from your books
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
                openModal('report', [
                  'Monthly P&L Statement',
                  'Profit & Loss',
                  '2026-06-01 to 2026-11-24',
                  '',
                ])
              }
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Generate Report
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">{periodLabel}</p>
          <div className="flex items-center gap-1.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setReportWindow('3m')}
              className={`px-3.5 py-1.5 rounded-full cursor-pointer ${
                reportWindow === '3m'
                  ? 'bg-white border border-slate-200 text-slate-900 font-semibold'
                  : 'text-slate-500'
              }`}
            >
              3 months
            </button>
            <button
              type="button"
              onClick={() => setReportWindow('6m')}
              className={`px-3.5 py-1.5 rounded-full cursor-pointer ${
                reportWindow === '6m'
                  ? 'bg-white border border-slate-200 text-slate-900 font-semibold'
                  : 'text-slate-500'
              }`}
            >
              6 months
            </button>
            <button
              type="button"
              onClick={() => setReportWindow('12m')}
              className={`px-3.5 py-1.5 rounded-full cursor-pointer ${
                reportWindow === '12m'
                  ? 'bg-white border border-slate-200 text-slate-900 font-semibold'
                  : 'text-slate-500'
              }`}
            >
              12 months
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              REVENUE
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              ₹{totalRevenue}
            </p>
            <p className="text-xs text-slate-400 mt-2">-</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              TOTAL COSTS
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              ₹{totalCost}
            </p>
            <p className="text-xs text-slate-400 mt-2">- expenses + salaries</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              NET PROFIT
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              ₹{netProfit}
            </p>
            <p className="text-xs text-slate-400 mt-2">-</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              NET MARGIN
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              {profitMargin}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Revenue vs Costs
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Money in against expenses and salaries, month by month
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" />
                <span>Revenue</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" />
                <span>Expenses</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-purple-600" />
                <span>Salaries</span>
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-5">
          <h2 className="text-base font-bold text-slate-900">Saved Reports</h2>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Search reports..."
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
            <button
              type="button"
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
            >
              All Time 📅
            </button>
          </div>

          <div className="border border-slate-200/80 rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-5">REPORT</th>
                  <th className="py-3.5 px-5">TYPE</th>
                  <th className="py-3.5 px-5">PERIOD</th>
                  <th className="py-3.5 px-5">GENERATED</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-14 text-center">
                      <div className="text-5xl mb-3">🗂️</div>
                      <p className="text-sm text-slate-400 max-w-md mx-auto">
                        No reports yet. Generate one to see your profit &amp; loss,
                        balance sheet and more.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredReports.map((rep) => (
                    <tr
                      key={rep.id}
                      className="border-b last:border-b-0 text-sm text-slate-700"
                    >
                      <td className="py-3.5 px-5 font-semibold text-slate-900">
                        {rep.report}
                      </td>
                      <td className="py-3.5 px-5">{rep.type}</td>
                      <td className="py-3.5 px-5">{rep.period}</td>
                      <td className="py-3.5 px-5">{rep.generated}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 11. TEAM MANAGEMENT VIEW
  const filteredMembers = teamMembers.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Team Management</h1>
        <button
          type="button"
          className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
        >
          ⬇ Export
        </button>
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
            <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <th className="py-3.5 px-5">MEMBER</th>
              <th className="py-3.5 px-5">CRM</th>
              <th className="py-3.5 px-5">ROLE</th>
              <th className="py-3.5 px-5">PHONE</th>
              <th className="py-3.5 px-5">STATUS</th>
              <th className="py-3.5 px-5 text-right"></th>
            </tr>
          </thead>
          <tbody>
            {filteredMembers.map((m) => (
              <tr
                key={m.id}
                className="border-b last:border-b-0 text-sm text-slate-700"
              >
                <td className="py-4 px-5">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-amber-100 text-amber-900 font-bold text-xs flex items-center justify-center shrink-0">
                      {getInitials(m.name)}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{m.name}</p>
                      <p className="text-xs text-slate-400">{m.email}</p>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-5">
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-950 text-white">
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
              1–{filteredMembers.length} of {filteredMembers.length}
            </span>
            <span className="w-7 h-7 rounded-lg bg-amber-400 text-slate-950 font-bold flex items-center justify-center">
              1
            </span>
          </div>
        </div>
      </div>

      {modalKind && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4 capitalize">
              Add {modalKind}
            </h2>
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Title / Name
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
                    Client / Vendor / Type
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
                    Amount / Budget / Period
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
                  Department / Month / Due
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
                  onClick={() => setModalKind(null)}
                  className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-amber-400 text-slate-950 rounded-xl cursor-pointer"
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

export default function AccountsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 text-sm text-slate-400">
          Loading Accounts workspace...
        </div>
      }
    >
      <AccountsContent />
    </Suspense>
  );
}