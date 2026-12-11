'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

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
  sourceRef?: string | null;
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
};

type AccountProjectRecord = {
  id: string;
  projectName: string;
  companyName: string;
  budget: number;
  amountDue: number;
  progress: string;
  status: string;
};

type ProductRecord = {
  id: string;
  productName: string;
  type: string;
  pricing: number;
  customers: number;
  totalSales: number;
  status: string;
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
  status: 'Paid' | 'Pending';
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
  | 'customer'
  | 'invoice'
  | 'report';

const SYNC_CHANNEL_NAME = 'kyvo-accounts-sync';

function notifyAccountsChanged() {
  if (typeof window === 'undefined') return;
  try {
    const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
    ch.postMessage({ type: 'accounts-updated', at: Date.now() });
    ch.close();
  } catch {}
  window.dispatchEvent(new Event('kyvo-accounts-updated'));
}

function escapeHtml(value: string) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function AccountsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [reportWindow, setReportWindow] = useState<'3m' | '6m' | '12m'>('6m');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(true);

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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingMeta, setEditingMeta] = useState<Record<string, unknown>>({});
  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');

  const fetchAllAccounts = useCallback(async () => {
    try {
      const res = await fetch('/api/accounts', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setRevenues(Array.isArray(data.revenues) ? data.revenues : []);
      setExpenses(Array.isArray(data.expenses) ? data.expenses : []);
      setSalaries(Array.isArray(data.salaries) ? data.salaries : []);
      setClients(Array.isArray(data.clients) ? data.clients : []);
      setProjects(Array.isArray(data.projects) ? data.projects : []);
      setProducts(Array.isArray(data.products) ? data.products : []);
      setCustomers(Array.isArray(data.customers) ? data.customers : []);
      setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
      setSavedReports(Array.isArray(data.reports) ? data.reports : []);
    } catch (err) {
      console.error('Failed to fetch accounts:', err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  const syncWonLeads = useCallback(
    async (showBanner = false) => {
      try {
        const res = await fetch('/api/accounts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'sync-won-leads' }),
        });
        if (!res.ok) return;
        const result = await res.json();
        await fetchAllAccounts();
        notifyAccountsChanged();
        if (showBanner) {
          setSyncMessage(
            Number(result.synced) > 0
              ? `${result.synced} Won deal(s) synced from database to Revenue.`
              : 'All Won deals are already synced.'
          );
        }
      } catch (err) {
        console.error('Sync won leads failed:', err);
      }
    },
    [fetchAllAccounts]
  );

  useEffect(() => {
    fetchAllAccounts();
    syncWonLeads(false);
  }, [fetchAllAccounts, syncWonLeads, activeTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onCustomEvent = () => {
      fetchAllAccounts();
    };
    window.addEventListener('kyvo-accounts-updated', onCustomEvent);

    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.onmessage = () => {
        fetchAllAccounts();
      };
    } catch {}

    return () => {
      window.removeEventListener('kyvo-accounts-updated', onCustomEvent);
      if (ch) ch.close();
    };
  }, [fetchAllAccounts]);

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
            email: parsed.email || 'member@digitalbros.com',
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

  const goToTab = (tab: string) => {
    setSearch('');
    setSyncMessage(null);
    router.push(`/billing/revenue?tab=${tab}`);
  };

  const getInitials = (fullName: string) =>
    fullName
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'DB';

  const closeModal = () => {
    setModalKind(null);
    setEditingId(null);
    setEditingMeta({});
  };

  const openModal = (
    kind: NonNullable<ModalKind>,
    defaults: [string, string, string, string] = ['', '', '', ''],
    recordId: string | null = null,
    meta: Record<string, unknown> = {}
  ) => {
    setEditingId(recordId);
    setEditingMeta(meta);
    setF1(defaults[0]);
    setF2(defaults[1]);
    setF3(defaults[2]);
    setF4(defaults[3]);
    setModalKind(kind);
  };

  const handleDeleteEntity = async (
    entity: NonNullable<ModalKind>,
    id: string
  ) => {
    await fetch(
      `/api/accounts?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    await fetchAllAccounts();
    notifyAccountsChanged();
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

  const handleToggleInvoiceStatus = async (inv: InvoiceRecord) => {
    const nextStatus: 'Paid' | 'Pending' =
      inv.status === 'Paid' ? 'Pending' : 'Paid';

    await fetch('/api/accounts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'invoice',
        id: inv.id,
        payload: { status: nextStatus },
      }),
    });

    await fetchAllAccounts();
    notifyAccountsChanged();
  };

  const handlePrintInvoice = (inv: InvoiceRecord) => {
    if (typeof window === 'undefined') return;
    const printWin = window.open('', '_blank', 'width=820,height=680');
    if (!printWin) return;

    const statusBg = inv.status === 'Paid' ? '#dcfce7' : '#fef3c7';
    const statusColor = inv.status === 'Paid' ? '#166534' : '#92400e';
    const logoUrl = `${window.location.origin}/digital-bros-logo.png`;

    printWin.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Digital Bros — Invoice ${escapeHtml(inv.invoiceId)}</title>
          <style>
            * { box-sizing: border-box; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 36px; color: #0f172a; margin: 0; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f59e0b; padding-bottom: 18px; margin-bottom: 24px; }
            .brand { display: flex; align-items: center; gap: 12px; }
            .logo-img { width: 38px; height: 38px; border-radius: 8px; object-fit: cover; background: #000; }
            .title { font-size: 20px; font-weight: 800; margin: 0; }
            .sub { font-size: 12px; color: #64748b; margin: 2px 0 0; }
            .badge { display: inline-block; padding: 5px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; background: ${statusBg}; color: ${statusColor}; }
            .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 24px; font-size: 13px; }
            .meta p { margin: 4px 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { border: 1px solid #e2e8f0; padding: 12px 14px; text-align: left; font-size: 14px; }
            th { background: #fffbeb; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; }
            .right { text-align: right; }
            .total-box { margin-top: 20px; display: flex; justify-content: flex-end; }
            .total-card { background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 14px 20px; min-width: 240px; text-align: right; }
            .total-label { font-size: 11px; font-weight: 700; color: #92400e; text-transform: uppercase; }
            .total-val { font-size: 22px; font-weight: 800; color: #0f172a; margin-top: 4px; }
            .footer { margin-top: 40px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; text-align: center; }
            @media print { body { padding: 20px; } }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="brand">
              <img src="${logoUrl}" alt="Digital Bros" class="logo-img" />
              <div>
                <h1 class="title">Digital Bros — TAX INVOICE</h1>
                <p class="sub">Generated by ${escapeHtml(currentUser.name)} (${escapeHtml(currentUser.email)})</p>
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:15px;font-weight:700;margin-bottom:6px;">${escapeHtml(inv.invoiceId)}</div>
              <span class="badge">${escapeHtml(inv.status)}</span>
            </div>
          </div>

          <div class="meta">
            <div>
              <p style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;">Billed To / Vendor</p>
              <p style="font-size:15px;font-weight:700;">${escapeHtml(inv.clientVendor)}</p>
              <p style="color:#64748b;">Source: ${escapeHtml(inv.source || 'Billing')}</p>
            </div>
            <div style="text-align:right;">
              <p><strong>Issue Date:</strong> ${escapeHtml(inv.issueDate)}</p>
              <p><strong>Due Date:</strong> ${escapeHtml(inv.dueDate)}</p>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Description</th>
                <th>Invoice Ref</th>
                <th class="right">Amount (INR)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1</td>
                <td>Professional Services / Billing — ${escapeHtml(inv.clientVendor)}</td>
                <td>${escapeHtml(inv.invoiceId)}</td>
                <td class="right">₹${inv.amount.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>

          <div class="total-box">
            <div class="total-card">
              <div class="total-label">Total Payable</div>
              <div class="total-val">₹${inv.amount.toLocaleString('en-IN')}</div>
            </div>
          </div>

          <div class="footer">
            This is a computer-generated invoice from Digital Bros Accounts.
          </div>

          <script>
            window.onload = function () {
              window.focus();
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f1.trim() || !modalKind) return;

    const today = new Date().toISOString().split('T')[0];

    let payload: Record<string, unknown> = {};
    if (modalKind === 'revenue') {
      payload = {
        date: (editingMeta.date as string) || today,
        revenueType: f1.trim(),
        client: f2.trim() || 'Direct Client',
        project: (editingMeta.project as string) || 'General',
        product: (editingMeta.product as string) || 'Service',
        category: (editingMeta.category as string) || 'Manual Entry',
        amount: Number(f3) || 0,
        department: f4.trim() || 'Sales',
      };
    } else if (modalKind === 'expense') {
      payload = {
        date: (editingMeta.date as string) || today,
        title: f1.trim(),
        vendor: f2.trim() || 'Vendor',
        categories: f4.trim() || 'General',
        amount: Number(f3) || 0,
        department: (editingMeta.department as string) || 'Operations',
      };
    } else if (modalKind === 'salary') {
      payload = {
        employee: f1.trim(),
        role: f2.trim() || 'Team Member',
        phoneNumber:
          (editingMeta.phoneNumber as string) ||
          currentUser.phone ||
          '+91 90061 77968',
        month: f4.trim() || 'Dec 2026',
        monthlyPay: Number(f3) || 0,
      };
    } else if (modalKind === 'client') {
      payload = {
        companyName: f1.trim(),
        contactPerson: f2.trim() || currentUser.name,
        phoneNumber: f3.trim() || '+91 90061 77968',
        totalDealValue: Number(f4) || 0,
        activeProjects: Number(editingMeta.activeProjects) || 0,
        status: (editingMeta.status as string) || 'Active',
      };
    } else if (modalKind === 'project') {
      payload = {
        projectName: f1.trim(),
        companyName: f2.trim() || 'Client Org',
        budget: Number(f3) || 0,
        amountDue: Number(f4) || 0,
        progress: (editingMeta.progress as string) || '0%',
        status: (editingMeta.status as string) || 'Active',
      };
    } else if (modalKind === 'product') {
      payload = {
        productName: f1.trim(),
        type: f2.trim() || 'Subscription',
        pricing: Number(f3) || 0,
        customers: Number(editingMeta.customers) || 0,
        totalSales: Number(editingMeta.totalSales) || 0,
        status: (editingMeta.status as string) || 'Active',
      };
    } else if (modalKind === 'customer') {
      payload = {
        customer: f1.trim(),
        phone: f2.trim() || '+91 90061 77968',
        email: (editingMeta.email as string) || 'customer@example.com',
        product: f4.trim() || 'CRM Suite',
        amount: Number(f3) || 0,
        purchased: (editingMeta.purchased as string) || today,
      };
    } else if (modalKind === 'invoice') {
      payload = {
        clientVendor: f1.trim(),
        invoiceId: f2.trim() || `INV-${Date.now().toString().slice(-4)}`,
        amount: Number(f3) || 0,
        issueDate: (editingMeta.issueDate as string) || today,
        dueDate: f4.trim() || today,
        source: (editingMeta.source as string) || 'Billing',
        status: (editingMeta.status as 'Paid' | 'Pending') || 'Pending',
      };
    } else if (modalKind === 'report') {
      payload = {
        report: f1.trim(),
        type: f2.trim() || 'Profit & Loss',
        period: f3.trim() || '2026-07-01 to 2026-12-08',
        generated: (editingMeta.generated as string) || today,
      };
    }

    if (editingId) {
      await fetch('/api/accounts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: modalKind, id: editingId, payload }),
      });
    } else {
      await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: modalKind, payload }),
      });
    }

    closeModal();
    await fetchAllAccounts();
    notifyAccountsChanged();
  };

  const getModalFieldLabels = (): [string, string, string, string] => {
    switch (modalKind) {
      case 'revenue':
        return ['Revenue Type', 'Client', 'Amount (₹)', 'Department'];
      case 'expense':
        return ['Expense Title', 'Vendor', 'Amount (₹)', 'Category'];
      case 'salary':
        return ['Employee Name', 'Role', 'Monthly Pay (₹)', 'Month'];
      case 'client':
        return [
          'Company Name',
          'Contact Person',
          'Phone Number',
          'Total Deal Value (₹)',
        ];
      case 'project':
        return ['Project Name', 'Company Name', 'Budget (₹)', 'Amount Due (₹)'];
      case 'product':
        return ['Product Name', 'Type', 'Pricing (₹)', 'Notes'];
      case 'customer':
        return ['Customer Name', 'Phone Number', 'Amount (₹)', 'Product'];
      case 'invoice':
        return [
          'Client / Vendor',
          'Invoice ID',
          'Amount (₹)',
          'Due Date (YYYY-MM-DD)',
        ];
      case 'report':
        return ['Report Title', 'Report Type', 'Period', 'Notes'];
      default:
        return ['Title / Name', 'Secondary Info', 'Amount', 'Details'];
    }
  };

  const renderSharedModal = () => {
    if (!modalKind) return null;
    const [l1, l2, l3, l4] = getModalFieldLabels();

    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center gap-2.5 mb-4">
            <img
              src="/digital-bros-logo.png"
              alt="Digital Bros"
              className="w-7 h-7 rounded-md object-cover shrink-0 bg-black"
            />
            <h2 className="text-lg font-bold text-slate-900 capitalize">
              {editingId ? `Edit ${modalKind}` : `Add ${modalKind}`}
            </h2>
          </div>
          <form onSubmit={handleModalSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {l1}
              </label>
              <input
                type="text"
                required
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                className="w-full border rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {l2}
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
                  {l3}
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
                {l4}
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
                onClick={closeModal}
                className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-xl cursor-pointer"
              >
                {editingId ? 'Update' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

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

  const totalRevenue = revenues.reduce((sum, r) => sum + r.amount, 0);
  const wonDealsRevenue = revenues
    .filter((r) => r.category === 'Won Deal')
    .reduce((sum, r) => sum + r.amount, 0);
  const paidInvoiceRevenue = revenues
    .filter((r) => r.category === 'Invoice')
    .reduce((sum, r) => sum + r.amount, 0);
  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalSalaries = salaries.reduce((sum, s) => sum + s.monthlyPay, 0);
  const totalCost = totalExpense + totalSalaries;
  const netProfit = totalRevenue - totalCost;
  const profitMargin =
    totalRevenue > 0 ? `${((netProfit / totalRevenue) * 100).toFixed(1)}%` : '—';
  const totalOutstanding = projects.reduce((sum, p) => sum + p.amountDue, 0);

  const months = [
    'Jul 2026',
    'Aug 2026',
    'Sep 2026',
    'Oct 2026',
    'Nov 2026',
    'Dec 2026',
  ];

  // 1. ACCOUNTS DASHBOARD
  if (activeTab === 'dashboard') {
    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Accounts Dashboard',
            'Live database sync · Won Deals, Paid Invoices, Expenses & Salaries'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => syncWonLeads(true)}
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-medium px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
            >
              ↻ Sync Won Leads
            </button>
            <button
              type="button"
              onClick={() =>
                openModal('revenue', ['Direct Billing', '', '0', 'Sales'])
              }
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
            >
              + Add Revenue
            </button>
            <button
              type="button"
              onClick={() => openModal('expense', ['', '', '0', 'Operations'])}
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-medium px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
            >
              + Add Expense
            </button>
          </div>
        </div>

        {loadingData && (
          <p className="text-xs text-slate-400">Syncing latest database records...</p>
        )}

        {syncMessage && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium px-4 py-2.5 rounded-xl flex items-center justify-between">
            <span>{syncMessage}</span>
            <button
              type="button"
              onClick={() => setSyncMessage(null)}
              className="text-amber-700 font-bold ml-4 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => goToTab('reports')}
            className="bg-white border border-slate-200/80 hover:border-amber-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-700 mb-3">
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                🪙
              </span>
              <span>Net Profit</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              ₹{netProfit.toLocaleString('en-IN')}
            </div>
            <p className="text-xs text-amber-600">• Revenue - Total Cost</p>
          </div>

          <div
            onClick={() => goToTab('revenue')}
            className="bg-white border border-slate-200/80 hover:border-amber-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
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
              ₹{totalRevenue.toLocaleString('en-IN')}
            </div>
            <p className="text-xs text-amber-600">
              • Won: ₹{wonDealsRevenue.toLocaleString('en-IN')} · Paid Inv: ₹
              {paidInvoiceRevenue.toLocaleString('en-IN')}
            </p>
          </div>

          <div
            onClick={() => goToTab('expense')}
            className="bg-white border border-slate-200/80 hover:border-amber-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-700 mb-3">
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                🏢
              </span>
              <span>Total Cost</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              ₹{totalCost.toLocaleString('en-IN')}
            </div>
            <p className="text-xs text-amber-600">• Expenses + Salaries</p>
          </div>

          <div
            onClick={() => goToTab('reports')}
            className="bg-white border border-slate-200/80 hover:border-amber-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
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
              <div
                onClick={() => goToTab('projects')}
                className="border border-slate-100 hover:border-amber-300 rounded-xl p-4 cursor-pointer transition"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>📊 Total Projects</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">
                  {projects.length}
                </div>
                <p className="text-[11px] text-amber-600">• Click to view</p>
              </div>

              <div
                onClick={() => goToTab('clients')}
                className="border border-slate-100 hover:border-amber-300 rounded-xl p-4 cursor-pointer transition"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>👥 Total Clients</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">
                  {clients.length}
                </div>
                <p className="text-[11px] text-amber-600">• All time</p>
              </div>

              <div
                onClick={() => goToTab('customers')}
                className="border border-slate-100 hover:border-amber-300 rounded-xl p-4 cursor-pointer transition"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>👤 Total Customers</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {customers.length}
                </div>
              </div>

              <div
                onClick={() => goToTab('products')}
                className="border border-slate-100 hover:border-amber-300 rounded-xl p-4 cursor-pointer transition"
              >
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
              <div
                onClick={() => goToTab('expense')}
                className="border border-slate-100 hover:border-amber-300 rounded-xl p-4 cursor-pointer transition"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>👛 Total Expense</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">
                  ₹{totalExpense.toLocaleString('en-IN')}
                </div>
                <p className="text-[11px] text-amber-600">• All time</p>
              </div>

              <div
                onClick={() => goToTab('salaries')}
                className="border border-slate-100 hover:border-amber-300 rounded-xl p-4 cursor-pointer transition"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>💌 Salaries</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">
                  ₹{totalSalaries.toLocaleString('en-IN')}
                </div>
                <p className="text-[11px] text-amber-600">
                  • {salaries.length} salaries
                </p>
              </div>

              <div
                onClick={() => goToTab('projects')}
                className="border border-slate-100 hover:border-amber-300 rounded-xl p-4 cursor-pointer transition"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>🕒 Total Outstanding</span>
                  <span className="text-slate-400">↗</span>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  ₹{totalOutstanding.toLocaleString('en-IN')}
                </div>
              </div>

              <div
                onClick={() => goToTab('invoices')}
                className="border border-slate-100 hover:border-amber-300 rounded-xl p-4 cursor-pointer transition"
              >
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
          <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-5 overflow-x-auto">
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

            <div className="space-y-6 pt-2 min-w-[420px]">
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="w-10">₹{Math.round(totalRevenue / 1000)}K</span>
                <div className="flex-1 border-t border-slate-100" />
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="w-10">₹0</span>
                <div className="flex-1 grid grid-cols-6 gap-3 items-center">
                  {months.map((m) => (
                    <div key={m} className="flex items-center gap-1">
                      <span className="flex-1 h-1.5 bg-amber-400/80 rounded" />
                      <span className="flex-1 h-1.5 bg-orange-400/80 rounded" />
                      <span className="flex-1 h-1.5 bg-emerald-400/80 rounded" />
                      <span className="flex-1 h-1.5 bg-purple-400/80 rounded" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="w-10" />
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
              <div className="flex items-center justify-between gap-2">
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
                <button
                  type="button"
                  onClick={() => goToTab('expense')}
                  className="border border-slate-200 hover:bg-slate-50 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  View all →
                </button>
              </div>
            </div>

            {expenses.length === 0 ? (
              <div className="mt-6 border border-dashed border-slate-200 rounded-xl flex items-center justify-center p-8 text-center">
                <p className="text-xs text-slate-400">
                  No expenses booked yet.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-2 text-xs">
                {expenses.slice(0, 3).map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between border border-slate-100 rounded-xl p-2.5"
                  >
                    <span className="font-semibold text-slate-800">
                      {exp.title}
                    </span>
                    <span className="font-bold text-rose-600">
                      ₹{exp.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  👥
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Revenue by Client
                  </h2>
                  <p className="text-xs text-slate-400">
                    {clients.length} active client(s)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => goToTab('clients')}
                className="border border-slate-200 hover:bg-slate-50 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
              >
                View all →
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  📦
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Revenue by Product
                  </h2>
                  <p className="text-xs text-slate-400">
                    {products.length} product(s) listed
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => goToTab('products')}
                className="border border-slate-200 hover:bg-slate-50 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
              >
                View all →
              </button>
            </div>
          </div>
        </div>

        {renderSharedModal()}
      </div>
    );
  }

  // 2. REVENUE VIEW
  if (activeTab === 'revenue') {
    const filtered = revenues
      .filter(
        (r) =>
          r.revenueType.toLowerCase().includes(search.toLowerCase()) ||
          r.client.toLowerCase().includes(search.toLowerCase()) ||
          r.category.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) =>
        sortOrder === 'newest'
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date)
      );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Revenue',
            'Synced from Won Deals & Paid Invoices, plus manual entries'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => syncWonLeads(true)}
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ↻ Sync Won Leads
            </button>
            <button
              type="button"
              onClick={() =>
                handleExportCsv('digital-bros-revenue.csv', [
                  ['Date', 'Type', 'Client', 'Category', 'Amount', 'Department'],
                  ...filtered.map((r) => [
                    r.date,
                    r.revenueType,
                    r.client,
                    r.category,
                    String(r.amount),
                    r.department,
                  ]),
                ])
              }
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ⬇ Export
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

        {syncMessage && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium px-4 py-2.5 rounded-xl flex items-center justify-between">
            <span>{syncMessage}</span>
            <button
              type="button"
              onClick={() => setSyncMessage(null)}
              className="text-amber-700 font-bold ml-4 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search record..."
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
            ≡ {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              TOTAL REVENUE
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-600">
                ₹{totalRevenue.toLocaleString('en-IN')}
              </span>
              <span className="text-xs text-slate-400">
                {revenues.length} entries
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              WON DEALS REVENUE
            </p>
            <div className="mt-2">
              <span className="text-2xl font-bold text-slate-900">
                ₹{wonDealsRevenue.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              PAID INVOICES REVENUE
            </p>
            <div className="mt-2">
              <span className="text-2xl font-bold text-slate-900">
                ₹{paidInvoiceRevenue.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[820px]">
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
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center">
                    <div className="text-5xl mb-3">📒</div>
                    <p className="text-sm text-slate-400">
                      No revenue records yet. Won leads &amp; paid invoices sync
                      automatically, or click &ldquo;+ Add Revenue&rdquo;.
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
                      ₹{item.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5">{item.department}</td>
                    <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          openModal(
                            'revenue',
                            [
                              item.revenueType,
                              item.client,
                              String(item.amount),
                              item.department,
                            ],
                            item.id,
                            {
                              date: item.date,
                              project: item.project,
                              product: item.product,
                              category: item.category,
                            }
                          )
                        }
                        className="px-2.5 py-1 text-xs font-medium border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntity('revenue', item.id)}
                        className="px-2.5 py-1 text-xs font-medium border border-rose-200 hover:bg-rose-50 rounded-lg text-rose-600 cursor-pointer"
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

  // 3. EXPENSE VIEW
  if (activeTab === 'expense') {
    const filtered = expenses
      .filter(
        (e) =>
          e.title.toLowerCase().includes(search.toLowerCase()) ||
          e.vendor.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) =>
        sortOrder === 'newest'
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date)
      );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Expenses',
            'Track and manage Digital Bros operating expenses'
          )}
          <button
            type="button"
            onClick={() => openModal('expense', ['', '', '0', 'General'])}
            className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Add Expense
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search record..."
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
            ≡ {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 w-full max-w-xs shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            TOTAL EXPENSES
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-600">
              ₹{totalExpense.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-slate-400">
              {expenses.length} entries
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">DATE</th>
                <th className="py-3.5 px-5">TITLE</th>
                <th className="py-3.5 px-5">VENDOR</th>
                <th className="py-3.5 px-5">CATEGORIES</th>
                <th className="py-3.5 px-5">AMOUNT</th>
                <th className="py-3.5 px-5">DEPARTMENT</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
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
                      ₹{item.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5">{item.department}</td>
                    <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          openModal(
                            'expense',
                            [
                              item.title,
                              item.vendor,
                              String(item.amount),
                              item.categories,
                            ],
                            item.id,
                            {
                              date: item.date,
                              department: item.department,
                            }
                          )
                        }
                        className="px-2.5 py-1 text-xs font-medium border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntity('expense', item.id)}
                        className="px-2.5 py-1 text-xs font-medium border border-rose-200 hover:bg-rose-50 rounded-lg text-rose-600 cursor-pointer"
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

  // 4. SALARIES VIEW
  if (activeTab === 'salaries') {
    const filtered = salaries.filter((s) =>
      s.employee.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Salary Ledger',
            'View and manage employee salary records and payment history'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                handleExportCsv('digital-bros-salaries.csv', [
                  ['Employee', 'Role', 'Phone', 'Month', 'Monthly Pay'],
                  ...filtered.map((s) => [
                    s.employee,
                    s.role,
                    s.phoneNumber,
                    s.month,
                    String(s.monthlyPay),
                  ]),
                ])
              }
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ⬇ Export
            </button>
            <button
              type="button"
              onClick={() => openModal('salary', ['', '', '0', 'Dec 2026'])}
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Salary
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search record..."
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
            ≡ {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 w-full max-w-xs shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            TOTAL SALARIES
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-600">
              ₹{totalSalaries.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-slate-400">
              {salaries.length} entries
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">EMPLOYEE</th>
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">PHONE NUMBER</th>
                <th className="py-3.5 px-5">MONTH</th>
                <th className="py-3.5 px-5">MONTHLY PAY</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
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
                      ₹{item.monthlyPay.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          openModal(
                            'salary',
                            [
                              item.employee,
                              item.role,
                              String(item.monthlyPay),
                              item.month,
                            ],
                            item.id,
                            { phoneNumber: item.phoneNumber }
                          )
                        }
                        className="px-2.5 py-1 text-xs font-medium border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntity('salary', item.id)}
                        className="px-2.5 py-1 text-xs font-medium border border-rose-200 hover:bg-rose-50 rounded-lg text-rose-600 cursor-pointer"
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

  // 5. CLIENTS VIEW
  if (activeTab === 'clients') {
    const filtered = clients.filter((c) =>
      c.companyName.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Clients',
            'Create, manage, and monitor all Digital Bros clients in one place'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                handleExportCsv('digital-bros-clients.csv', [
                  ['Company', 'Contact', 'Phone', 'Deal Value', 'Status'],
                  ...filtered.map((c) => [
                    c.companyName,
                    c.contactPerson,
                    c.phoneNumber,
                    String(c.totalDealValue),
                    c.status,
                  ]),
                ])
              }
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
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-full sm:w-64"
          />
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
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">COMPANY NAME</th>
                <th className="py-3.5 px-5">CONTACT PERSON</th>
                <th className="py-3.5 px-5">PHONE NUMBER</th>
                <th className="py-3.5 px-5">TOTAL DEAL VALUE</th>
                <th className="py-3.5 px-5">ACTIVE PROJECTS</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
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
                    <td className="py-3.5 px-5">
                      ₹{c.totalDealValue.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5">{c.activeProjects}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          openModal(
                            'client',
                            [
                              c.companyName,
                              c.contactPerson,
                              c.phoneNumber,
                              String(c.totalDealValue),
                            ],
                            c.id,
                            {
                              activeProjects: c.activeProjects,
                              status: c.status,
                            }
                          )
                        }
                        className="px-2.5 py-1 text-xs font-medium border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntity('client', c.id)}
                        className="px-2.5 py-1 text-xs font-medium border border-rose-200 hover:bg-rose-50 rounded-lg text-rose-600 cursor-pointer"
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

  // 6. PROJECTS VIEW
  if (activeTab === 'projects') {
    const filtered = projects.filter((p) =>
      p.projectName.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Projects',
            'Every project on the books, and what is still to bill on each'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                handleExportCsv('digital-bros-projects.csv', [
                  ['Project', 'Company', 'Budget', 'Amount Due', 'Status'],
                  ...filtered.map((p) => [
                    p.projectName,
                    p.companyName,
                    String(p.budget),
                    String(p.amountDue),
                    p.status,
                  ]),
                ])
              }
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
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-full sm:w-64"
          />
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
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">PROJECT NAME</th>
                <th className="py-3.5 px-5">COMPANY NAME</th>
                <th className="py-3.5 px-5">BUDGET</th>
                <th className="py-3.5 px-5">AMOUNT DUE</th>
                <th className="py-3.5 px-5">PROGRESS</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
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
                    <td className="py-3.5 px-5">
                      ₹{p.budget.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5">
                      ₹{p.amountDue.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5">{p.progress}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          openModal(
                            'project',
                            [
                              p.projectName,
                              p.companyName,
                              String(p.budget),
                              String(p.amountDue),
                            ],
                            p.id,
                            {
                              progress: p.progress,
                              status: p.status,
                            }
                          )
                        }
                        className="px-2.5 py-1 text-xs font-medium border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntity('project', p.id)}
                        className="px-2.5 py-1 text-xs font-medium border border-rose-200 hover:bg-rose-50 rounded-lg text-rose-600 cursor-pointer"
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

  // 7. PRODUCTS VIEW
  if (activeTab === 'products') {
    const filtered = products.filter((p) =>
      p.productName.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Products',
            'Everything the Digital Bros catalogue sells, and what each has sold'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                handleExportCsv('digital-bros-products.csv', [
                  ['Product', 'Type', 'Pricing', 'Customers', 'Total Sales'],
                  ...filtered.map((p) => [
                    p.productName,
                    p.type,
                    String(p.pricing),
                    String(p.customers),
                    String(p.totalSales),
                  ]),
                ])
              }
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
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-full sm:w-64"
          />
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
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">PRODUCT NAME</th>
                <th className="py-3.5 px-5">TYPE</th>
                <th className="py-3.5 px-5">PRICING</th>
                <th className="py-3.5 px-5">CUSTOMERS</th>
                <th className="py-3.5 px-5">TOTAL SALES</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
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
                    <td className="py-3.5 px-5">
                      ₹{p.pricing.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5">{p.customers}</td>
                    <td className="py-3.5 px-5">
                      ₹{p.totalSales.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          openModal(
                            'product',
                            [p.productName, p.type, String(p.pricing), ''],
                            p.id,
                            {
                              customers: p.customers,
                              totalSales: p.totalSales,
                              status: p.status,
                            }
                          )
                        }
                        className="px-2.5 py-1 text-xs font-medium border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntity('product', p.id)}
                        className="px-2.5 py-1 text-xs font-medium border border-rose-200 hover:bg-rose-50 rounded-lg text-rose-600 cursor-pointer"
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

  // 8. CUSTOMERS VIEW
  if (activeTab === 'customers') {
    const filtered = customers.filter((c) =>
      c.customer.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Customers',
            'Everyone who has bought a product, and what they bought'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                handleExportCsv('digital-bros-customers.csv', [
                  ['Customer', 'Phone', 'Email', 'Product', 'Amount', 'Purchased'],
                  ...filtered.map((c) => [
                    c.customer,
                    c.phone,
                    c.email,
                    c.product,
                    String(c.amount),
                    c.purchased,
                  ]),
                ])
              }
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ⬇ Export
            </button>
            <button
              type="button"
              onClick={() =>
                openModal('customer', [
                  '',
                  '+91 90061 77968',
                  '0',
                  'Digital Bros Suite',
                ])
              }
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Customer
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search customer..."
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
            ≡ {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">CUSTOMER</th>
                <th className="py-3.5 px-5">PHONE</th>
                <th className="py-3.5 px-5">EMAIL</th>
                <th className="py-3.5 px-5">PRODUCT</th>
                <th className="py-3.5 px-5">AMOUNT</th>
                <th className="py-3.5 px-5">PURCHASED</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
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
                    <td className="py-3.5 px-5">
                      ₹{c.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5">{c.purchased}</td>
                    <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          openModal(
                            'customer',
                            [c.customer, c.phone, String(c.amount), c.product],
                            c.id,
                            {
                              email: c.email,
                              purchased: c.purchased,
                            }
                          )
                        }
                        className="px-2.5 py-1 text-xs font-medium border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntity('customer', c.id)}
                        className="px-2.5 py-1 text-xs font-medium border border-rose-200 hover:bg-rose-50 rounded-lg text-rose-600 cursor-pointer"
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

  // 9. INVOICES VIEW
  if (activeTab === 'invoices') {
    const filtered = invoices
      .filter(
        (i) =>
          i.clientVendor.toLowerCase().includes(search.toLowerCase()) ||
          i.invoiceId.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) =>
        sortOrder === 'newest'
          ? b.issueDate.localeCompare(a.issueDate)
          : a.issueDate.localeCompare(b.issueDate)
      );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Invoices',
            'Mark invoices as Paid to automatically book revenue, or print & edit invoices'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                handleExportCsv('digital-bros-invoices.csv', [
                  [
                    'Client/Vendor',
                    'Invoice ID',
                    'Amount',
                    'Issue Date',
                    'Due Date',
                    'Status',
                  ],
                  ...filtered.map((inv) => [
                    inv.clientVendor,
                    inv.invoiceId,
                    String(inv.amount),
                    inv.issueDate,
                    inv.dueDate,
                    inv.status,
                  ]),
                ])
              }
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ⬇ Export
            </button>
            <button
              type="button"
              onClick={() =>
                openModal('invoice', [
                  '',
                  `INV-${Date.now().toString().slice(-4)}`,
                  '0',
                  new Date().toISOString().split('T')[0],
                ])
              }
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Create Invoice
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search record..."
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
            ≡ {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">CLIENT/VENDOR</th>
                <th className="py-3.5 px-5">INVOICE ID</th>
                <th className="py-3.5 px-5">AMOUNT</th>
                <th className="py-3.5 px-5">ISSUE DATE</th>
                <th className="py-3.5 px-5">DUE DATE</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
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
                    <td className="py-3.5 px-5">
                      ₹{inv.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5">{inv.issueDate}</td>
                    <td className="py-3.5 px-5">{inv.dueDate}</td>
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => handleToggleInvoiceStatus(inv)}
                        title="Click to toggle Paid / Pending"
                        className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                          inv.status === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {inv.status}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handlePrintInvoice(inv)}
                        className="px-2.5 py-1 text-xs font-medium border border-amber-300 bg-amber-50/70 hover:bg-amber-100 rounded-lg text-amber-950 cursor-pointer"
                      >
                        🖨️ Print
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openModal(
                            'invoice',
                            [
                              inv.clientVendor,
                              inv.invoiceId,
                              String(inv.amount),
                              inv.dueDate,
                            ],
                            inv.id,
                            {
                              issueDate: inv.issueDate,
                              source: inv.source,
                              status: inv.status,
                            }
                          )
                        }
                        className="px-2.5 py-1 text-xs font-medium border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntity('invoice', inv.id)}
                        className="px-2.5 py-1 text-xs font-medium border border-rose-200 hover:bg-rose-50 rounded-lg text-rose-600 cursor-pointer"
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

  // 10. REPORTS VIEW
  if (activeTab === 'reports') {
    const filteredReports = savedReports.filter(
      (r) =>
        r.report.toLowerCase().includes(search.toLowerCase()) ||
        r.type.toLowerCase().includes(search.toLowerCase())
    );

    const periodLabel =
      reportWindow === '3m'
        ? 'Last 3 months · 2026-09-01 to 2026-12-08, against the 3 months before'
        : reportWindow === '12m'
          ? 'Last 12 months · 2025-12-01 to 2026-12-08, against the 12 months before'
          : 'Last 6 months · 2026-06-01 to 2026-12-08, against the 6 months before';

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Reports',
            'Live performance, and financial reports generated from Digital Bros books'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                handleExportCsv('digital-bros-financial-reports.csv', [
                  ['Report', 'Type', 'Period', 'Generated'],
                  ...filteredReports.map((r) => [
                    r.report,
                    r.type,
                    r.period,
                    r.generated,
                  ]),
                ])
              }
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
                  '2026-06-01 to 2026-12-08',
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
              ₹{totalRevenue.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              TOTAL COSTS
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              ₹{totalCost.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              NET PROFIT
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              ₹{netProfit.toLocaleString('en-IN')}
            </p>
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

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-5">
          <h2 className="text-base font-bold text-slate-900">Saved Reports</h2>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Search reports..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-full sm:w-64"
            />
          </div>

          <div className="border border-slate-200/80 rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-5">REPORT</th>
                  <th className="py-3.5 px-5">TYPE</th>
                  <th className="py-3.5 px-5">PERIOD</th>
                  <th className="py-3.5 px-5">GENERATED</th>
                  <th className="py-3.5 px-5 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-14 text-center">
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
                      <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            openModal(
                              'report',
                              [rep.report, rep.type, rep.period, ''],
                              rep.id,
                              { generated: rep.generated }
                            )
                          }
                          className="px-2.5 py-1 text-xs font-medium border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntity('report', rep.id)}
                          className="px-2.5 py-1 text-xs font-medium border border-rose-200 hover:bg-rose-50 rounded-lg text-rose-600 cursor-pointer"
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
        </div>

        {renderSharedModal()}
      </div>
    );
  }

  // 11. TEAM MANAGEMENT VIEW
  const filteredMembers = teamMembers
    .filter(
      (m) =>
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.email.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) =>
      sortOrder === 'newest'
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name)
    );

  return (
    <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {renderBrandHeader(
          'Team Management',
          'Digital Bros accounts team members and access roles'
        )}
        <button
          type="button"
          onClick={() =>
            handleExportCsv('digital-bros-accounts-team.csv', [
              ['Name', 'Email', 'CRM', 'Role', 'Phone', 'Status'],
              ...filteredMembers.map((m) => [
                m.name,
                m.email,
                m.crm,
                m.role,
                m.phone,
                m.status,
              ]),
            ])
          }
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
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="bg-amber-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <th className="py-3.5 px-5">MEMBER</th>
              <th className="py-3.5 px-5">CRM</th>
              <th className="py-3.5 px-5">ROLE</th>
              <th className="py-3.5 px-5">PHONE</th>
              <th className="py-3.5 px-5">STATUS</th>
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
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {renderSharedModal()}
    </div>
  );
}

export default function AccountsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 text-sm text-slate-400">
          Loading Digital Bros Accounts workspace...
        </div>
      }
    >
      <AccountsContent />
    </Suspense>
  );
}