'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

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
  role: string;
  phone: string;
  status: string;
  crm: string;
};

type LeadItem = {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: string;
  stage: 'New Leads' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Dropped';
  priority: 'High' | 'Medium' | 'Low';
  temperature: 'Hot' | 'Warm' | 'Cold';
  createdAt: string;
};

type PartnerRecord = {
  id: string;
  name: string;
  type: 'Individual' | 'Company';
  email: string;
  phone: string;
  status: string;
};

type ProposalRecord = {
  id: string;
  leadName: string;
  mail: string;
  stage: string;
  status: string;
  uploadedOn: string;
  proposalFile: string;
};

type CampaignRecord = {
  id: string;
  title: string;
  date: string;
  totalSent: number;
  opened: number;
  replied: number;
  status: string;
};

type FollowUpRecord = {
  id: string;
  title: string;
  leadName: string;
  dueDate: string;
  bucket: 'today' | 'overdue' | 'this_week' | 'completed';
  status: string;
};

function SalesContent() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');

  const [currentUser, setCurrentUser] = useState<CurrentUserInfo>({
    name: 'Abhay kumar singh',
    email: 'abhaysingh90061@gmail.com',
    role: 'Super Admin',
    phone: '+91 90061 77968',
  });

  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [partners, setPartners] = useState<PartnerRecord[]>([]);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpRecord[]>([]);

  const [modalType, setModalType] = useState<
    null | 'lead' | 'partner' | 'proposal' | 'campaign' | 'followup'
  >(null);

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
              role: loggedUser.role,
              phone: loggedUser.phone || '+91 90061 77968',
              status: 'Active',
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
          role: loggedUser.role,
          phone: loggedUser.phone || '+91 90061 77968',
          status: 'Active',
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

  const openModal = (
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

    if (modalType === 'lead') {
      const stageVal = (
        ['New Leads', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Dropped'].includes(f3)
          ? f3
          : 'New Leads'
      ) as LeadItem['stage'];

      setLeads((prev) => [
        {
          id: Date.now().toString(),
          name: f1.trim(),
          email: f2.trim() || 'lead@example.com',
          phone: f4.trim() || '+91 98000 00000',
          source: 'Inbound',
          stage: stageVal,
          priority: 'High',
          temperature: 'Hot',
          createdAt: today,
        },
        ...prev,
      ]);
    } else if (modalType === 'partner') {
      setPartners((prev) => [
        {
          id: Date.now().toString(),
          name: f1.trim(),
          type: f2 === 'Individual' ? 'Individual' : 'Company',
          email: f3.trim() || 'partner@example.com',
          phone: f4.trim() || '+91 98111 22233',
          status: 'Active',
        },
        ...prev,
      ]);
    } else if (modalType === 'proposal') {
      setProposals((prev) => [
        {
          id: Date.now().toString(),
          leadName: f1.trim(),
          mail: f2.trim() || 'client@company.com',
          stage: f3.trim() || 'Proposal',
          status: 'Sent',
          uploadedOn: today,
          proposalFile: f4.trim() || 'proposal_v1.pdf',
        },
        ...prev,
      ]);
    } else if (modalType === 'campaign') {
      setCampaigns((prev) => [
        {
          id: Date.now().toString(),
          title: f1.trim(),
          date: f2.trim() || today,
          totalSent: Number(f3) || 120,
          opened: 45,
          replied: 12,
          status: 'Active',
        },
        ...prev,
      ]);
    } else if (modalType === 'followup') {
      setFollowUps((prev) => [
        {
          id: Date.now().toString(),
          title: f1.trim(),
          leadName: f2.trim() || 'General Lead',
          dueDate: f3.trim() || today,
          bucket: 'today',
          status: 'Pending',
        },
        ...prev,
      ]);
    }

    setModalType(null);
  };

  // 1. SALES DASHBOARD
  if (activeTab === 'dashboard') {
    const activeLeadsCount = leads.filter(
      (l) => l.stage !== 'Won' && l.stage !== 'Dropped'
    ).length;
    const wonLeadsCount = leads.filter((l) => l.stage === 'Won').length;
    const droppedLeadsCount = leads.filter((l) => l.stage === 'Dropped').length;
    const individualCount = partners.filter((p) => p.type === 'Individual').length;
    const companyCount = partners.filter((p) => p.type === 'Company').length;

    const highCount = leads.filter((l) => l.priority === 'High').length;
    const mediumCount = leads.filter((l) => l.priority === 'Medium').length;
    const lowCount = leads.filter((l) => l.priority === 'Low').length;

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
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

        {/* 5 Top Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center">
                  🎯
                </span>
                <span>Active Leads</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {activeLeadsCount}
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center">
                  ✨
                </span>
                <span>Won Leads</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {wonLeadsCount}
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center">
                  🔽
                </span>
                <span>Dropped Leads</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {droppedLeadsCount}
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center">
                  🤝
                </span>
                <span>Partners</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {partners.length}
            </div>
            <p className="text-xs text-slate-400">
              • Individual {individualCount} · Company {companyCount}
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center">
                  📣
                </span>
                <span>Active Campaigns</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {campaigns.length}
            </div>
            <p className="text-xs text-slate-400">
              of {campaigns.length} total
            </p>
          </div>
        </div>

        {/* Leads by Priority & Leads by Temperature */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center">
                  📈
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Leads by Priority
                  </h2>
                  <p className="text-xs text-slate-400">
                    How urgent the pipeline is
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  All Time ▾
                </span>
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  Pipeline →
                </span>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between mb-1.5">
                  <span className="text-slate-600 font-medium">High</span>
                  <span className="font-semibold text-slate-800">
                    {highCount}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100" />
              </div>
              <div>
                <div className="flex justify-between mb-1.5">
                  <span className="text-slate-600 font-medium">Medium</span>
                  <span className="font-semibold text-slate-800">
                    {mediumCount}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100" />
              </div>
              <div>
                <div className="flex justify-between mb-1.5">
                  <span className="text-slate-600 font-medium">Low</span>
                  <span className="font-semibold text-slate-800">
                    {lowCount}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100" />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center">
                  🌡️
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Leads by Temperature
                  </h2>
                  <p className="text-xs text-slate-400">Hot, warm and cold</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  All Time ▾
                </span>
                <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                  Pipeline →
                </span>
              </div>
            </div>

            <div className="flex-1 border border-dashed border-slate-200 rounded-xl flex items-center justify-center p-8 text-center">
              <p className="text-xs text-slate-400">
                {leads.length === 0
                  ? 'No leads yet.'
                  : `${leads.length} lead(s) in pipeline.`}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. PIPELINE VIEW
  if (activeTab === 'pipeline') {
    const stages: Array<{
      title: 'New Leads' | 'Qualified' | 'Proposal' | 'Negotiation';
      dotColor: string;
    }> = [
      { title: 'New Leads', dotColor: 'bg-blue-500' },
      { title: 'Qualified', dotColor: 'bg-purple-500' },
      { title: 'Proposal', dotColor: 'bg-amber-500' },
      { title: 'Negotiation', dotColor: 'bg-orange-500' },
    ];

    const filteredLeads = leads.filter(
      (l) =>
        l.name.toLowerCase().includes(search.toLowerCase()) ||
        l.email.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Pipeline</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track and manage leads through your sales stages
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              placeholder="Search leads..."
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
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
            >
              All Time 📅
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-white border border-slate-200 rounded-xl p-1 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-2.5 py-1 rounded-lg text-xs cursor-pointer ${
                  viewMode === 'list' ? 'bg-slate-100 font-bold' : 'text-slate-500'
                }`}
              >
                ☰
              </button>
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={`px-2.5 py-1 rounded-lg text-xs cursor-pointer ${
                  viewMode === 'board'
                    ? 'bg-orange-500 text-white font-bold'
                    : 'text-slate-500'
                }`}
              >
                ⊞
              </button>
            </div>

            <button
              type="button"
              onClick={() => openModal('lead', ['', '', 'New Leads', ''])}
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ☁️ Import From File
            </button>
            <button
              type="button"
              onClick={() => openModal('lead', ['', '', 'New Leads', ''])}
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + New Lead
            </button>
            <button
              type="button"
              className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-700 cursor-pointer"
            >
              ⊞
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {stages.map((st) => {
            const stageItems = filteredLeads.filter((l) => l.stage === st.title);
            return (
              <div
                key={st.title}
                className="bg-white/90 border border-slate-200/80 rounded-2xl p-4 min-h-[380px] flex flex-col shadow-2xs"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${st.dotColor}`} />
                    <h3 className="text-sm font-bold text-slate-800">
                      {st.title}
                    </h3>
                  </div>
                  <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold flex items-center justify-center">
                    {stageItems.length}
                  </span>
                </div>

                {stageItems.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                    No leads
                  </div>
                ) : (
                  <div className="space-y-3">
                    {stageItems.map((item) => (
                      <div
                        key={item.id}
                        className="border border-slate-100 bg-slate-50/70 rounded-xl p-3"
                      >
                        <p className="text-sm font-semibold text-slate-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500">{item.email}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. WON LEADS VIEW
  if (activeTab === 'won-leads') {
    const wonList = leads.filter(
      (l) =>
        l.stage === 'Won' &&
        l.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Won Leads</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Leads that have already been won
            </p>
          </div>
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
            placeholder="Search leads..."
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
            Won date ▾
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
              <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">NAME</th>
                <th className="py-3.5 px-5">EMAIL</th>
                <th className="py-3.5 px-5">SOURCE</th>
                <th className="py-3.5 px-5">PHONE NUMBER</th>
                <th className="py-3.5 px-5">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {wonList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center">
                    <div className="text-5xl mb-3">🌪️</div>
                    <p className="text-sm text-slate-400">
                      No won leads match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                wonList.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {item.name}
                    </td>
                    <td className="py-3.5 px-5">{item.email}</td>
                    <td className="py-3.5 px-5">{item.source}</td>
                    <td className="py-3.5 px-5">{item.phone}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        Won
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

  // 4. PARTNERS VIEW
  if (activeTab === 'partners') {
    const filtered = partners.filter((p) =>
      p.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Partners</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage channel partners, agencies, and referral affiliates
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal('partner', ['', 'Company', '', ''])}
            className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Add Partner
          </button>
        </div>

        <div className="mb-6">
          <input
            type="text"
            placeholder="Search partners..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-12 min-h-[320px] flex items-center justify-center shadow-2xs">
          {filtered.length === 0 ? (
            <p className="text-sm text-slate-400">
              No partners added yet. Click &ldquo;+ Add Partner&rdquo; to create one.
            </p>
          ) : (
            <div className="w-full space-y-3">
              {filtered.map((p) => (
                <div
                  key={p.id}
                  className="border border-slate-100 rounded-xl p-4 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">
                      {p.type} • {p.email}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5. PROPOSAL VIEW
  if (activeTab === 'proposal') {
    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Proposal</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Upload and keep track of the proposals sent to each lead
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal('proposal', ['', '', 'Proposal', 'proposal_v1.pdf'])}
            className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Add Proposal
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">LEAD NAME</th>
                <th className="py-3.5 px-5">MAIL</th>
                <th className="py-3.5 px-5">STAGE</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5">UPLOADED ON</th>
                <th className="py-3.5 px-5">PROPOSAL</th>
              </tr>
            </thead>
            <tbody>
              {proposals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-5xl mb-3">🗂️</div>
                    <p className="text-sm text-slate-400">
                      No proposals yet. Use Add Proposal to upload one for a lead.
                    </p>
                  </td>
                </tr>
              ) : (
                proposals.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {item.leadName}
                    </td>
                    <td className="py-3.5 px-5">{item.mail}</td>
                    <td className="py-3.5 px-5">{item.stage}</td>
                    <td className="py-3.5 px-5">{item.status}</td>
                    <td className="py-3.5 px-5">{item.uploadedOn}</td>
                    <td className="py-3.5 px-5 text-orange-600 font-medium">
                      {item.proposalFile}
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

  // 6. CAMPAIGNS VIEW
  if (activeTab === 'campaigns') {
    const filtered = campaigns.filter((c) =>
      c.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Campaigns</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Create, manage, and monitor all your campaigns in one place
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
              onClick={() => openModal('campaign', ['', '2026-11-24', '100', ''])}
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + New Campaign
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search campaign..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
          <span className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-700">
            All Status ▾
          </span>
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
              <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">CAMPAIGN TITLE</th>
                <th className="py-3.5 px-5">DATE</th>
                <th className="py-3.5 px-5">TOTAL SENT</th>
                <th className="py-3.5 px-5">OPENED</th>
                <th className="py-3.5 px-5">REPLIED</th>
                <th className="py-3.5 px-5">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-5xl mb-3">🗂️</div>
                    <p className="text-sm text-slate-400">
                      No campaigns match the current filters.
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
                      {item.title}
                    </td>
                    <td className="py-3.5 px-5">{item.date}</td>
                    <td className="py-3.5 px-5">{item.totalSent}</td>
                    <td className="py-3.5 px-5">{item.opened}</td>
                    <td className="py-3.5 px-5">{item.replied}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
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

  // 7. FOLLOW-UPS VIEW
  if (activeTab === 'follow-ups') {
    const filtered = followUps.filter((f) =>
      f.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Follow - Ups</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Stay on top of all your follow-ups and never miss a touchpoint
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
              onClick={() => openModal('followup', ['', '', '2026-11-24', ''])}
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Create Follow Up
            </button>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span>TODAY</span>
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-3">
              {followUps.filter((f) => f.bucket === 'today').length}
            </p>
            <p className="text-xs text-slate-400 mt-2">Follow-ups</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>OVERDUE</span>
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-3">
              {followUps.filter((f) => f.bucket === 'overdue').length}
            </p>
            <p className="text-xs text-slate-400 mt-2">Follow-ups</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>THIS WEEK</span>
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-3">
              {followUps.filter((f) => f.bucket === 'this_week').length}
            </p>
            <p className="text-xs text-slate-400 mt-2">Follow-ups</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>COMPLETED</span>
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-3">
              {followUps.filter((f) => f.bucket === 'completed').length}
            </p>
            <p className="text-xs text-slate-400 mt-2">Follow-ups</p>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            Today&apos;s Follow-ups
          </h2>
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <input
              type="text"
              placeholder="Search follow-ups..."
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

          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No follow-ups match the current filters.
            </div>
          ) : (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="border border-slate-100 rounded-xl p-3.5 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">{item.leadName}</p>
                  </div>
                  <span className="text-xs text-slate-500">{item.dueDate}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 8. TEAM MANAGEMENT VIEW (Administration -> Team)
  const filteredTeam = members.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8">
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
            <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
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
                    <span className="w-9 h-9 rounded-full bg-orange-100 text-orange-800 font-bold text-xs flex items-center justify-center shrink-0">
                      {getInitials(m.name)}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{m.name}</p>
                      <p className="text-xs text-slate-400">{m.email}</p>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-5">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-950 text-white">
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
            <span className="w-7 h-7 rounded-lg bg-orange-500 text-white font-semibold flex items-center justify-center">
              1
            </span>
          </div>
        </div>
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
                  Name / Title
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
                    Email / Type / Date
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
                    Stage / Sent / Due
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
                  Phone / File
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
                  className="px-4 py-2 text-sm font-semibold bg-orange-500 text-white rounded-xl cursor-pointer"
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

export default function SalesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 text-sm text-slate-400">
          Loading Sales workspace...
        </div>
      }
    >
      <SalesContent />
    </Suspense>
  );
}