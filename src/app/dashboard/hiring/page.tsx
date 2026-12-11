'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

type JobOpening = {
  id: string;
  role: string;
  type: string;
  location: string;
  applicants: number;
  status: string;
  applicationForm: string;
};

type CandidateItem = {
  id: string;
  name: string;
  role: string;
  stage: 'Applied' | 'Resume Screening' | 'Screening' | 'Interview';
  source: string;
  aiScore: string;
};

type TeamMemberItem = {
  id: string;
  name: string;
  email: string;
  crm: string;
  role: string;
  phone: string;
  status: string;
};

type NotificationItem = {
  id: string;
  title: string;
  subtitle: string;
  time: string;
  read: boolean;
};

type CurrentUserInfo = {
  name: string;
  email: string;
  role: string;
  phone?: string;
};

const PIPELINE_STAGES: CandidateItem['stage'][] = [
  'Applied',
  'Resume Screening',
  'Screening',
  'Interview',
];

function HiringContent() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [currentUser, setCurrentUser] = useState<CurrentUserInfo>({
    name: 'Abhay kumar singh',
    email: 'abhaysingh90061@gmail.com',
    role: 'Super Admin',
    phone: '+91 90061 77968',
  });

  const [teamMembers, setTeamMembers] = useState<TeamMemberItem[]>([]);
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [candidates, setCandidates] = useState<CandidateItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // + New Opening modal state
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [jobRole, setJobRole] = useState('');
  const [jobType, setJobType] = useState('Full-time');
  const [jobLocation, setJobLocation] = useState('Remote');
  const [jobStatus, setJobStatus] = useState('Open');

  // Sync logged-in user into teamMembers so every member who logs in shows in Team Management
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
      const savedTeam = localStorage.getItem('kyvo_team_members');
      const existingList: TeamMemberItem[] = savedTeam ? JSON.parse(savedTeam) : [];

      const alreadyExists = existingList.some(
        (m) =>
          m.email.toLowerCase() === loggedUser.email.toLowerCase() ||
          m.name.toLowerCase() === loggedUser.name.toLowerCase()
      );

      const updatedTeam = alreadyExists
        ? existingList
        : [
            {
              id: `user-${Date.now()}`,
              name: loggedUser.name,
              email: loggedUser.email,
              crm: 'All CRMs',
              role: loggedUser.role,
              phone: loggedUser.phone || '+91 90061 77968',
              status: 'Active',
            },
            ...existingList,
          ];

      setTeamMembers(updatedTeam);
      localStorage.setItem('kyvo_team_members', JSON.stringify(updatedTeam));
    } catch {
      setTeamMembers([
        {
          id: 'default-user',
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

  const firstName = currentUser.name.trim().split(/\s+/)[0] || 'User';

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobRole.trim()) return;

    const newJob: JobOpening = {
      id: Date.now().toString(),
      role: jobRole.trim(),
      type: jobType,
      location: jobLocation.trim() || 'Remote',
      applicants: 0,
      status: jobStatus,
      applicationForm: 'Standard Form',
    };

    setJobs((prev) => [newJob, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: `New opening posted: ${newJob.role}`,
        subtitle: `${newJob.type} • ${newJob.location}`,
        time: 'Just now',
        read: false,
      },
      ...prev,
    ]);

    setJobRole('');
    setIsJobModalOpen(false);
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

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

  // 1. HIRING DASHBOARD VIEW
  if (activeTab === 'dashboard') {
    return (
      <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8">
        {/* Greeting Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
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
                Digital Bros Hiring · Workspace Overview
              </p>
            </div>
          </div>

          <button
            type="button"
            className="bg-white border border-slate-200 text-slate-800 text-sm font-medium px-4 py-2 rounded-xl shadow-xs flex items-center gap-2"
          >
            <span>All Time</span>
            <span>📅</span>
          </button>
        </div>

        {/* 5 KPI Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-600 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-sm">
                  💼
                </span>
                <span>Open Positions</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {jobs.length}
            </div>
            <p className="text-xs text-slate-400">
              • Of {jobs.length} job openings · 0 on hold
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-600 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm">
                  🧑‍🤝‍🧑
                </span>
                <span>Hired Candidates</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">0</div>
            <p className="text-xs text-slate-400">
              • Of {candidates.length} candidates · 0 offers pending
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-600 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center text-sm">
                  📋
                </span>
                <span>Active Candidates</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {candidates.length}
            </div>
            <p className="text-xs text-slate-400">
              • Of {candidates.length} candidates · 0 in interview
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-600 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-sm">
                  📄
                </span>
                <span>Offer Accept Rate</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">—</div>
            <p className="text-xs text-slate-400">
              • Accepted 0 · Declined 0
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-600 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center text-sm">
                  ✨
                </span>
                <span>Average AI Score</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">—</div>
            <p className="text-xs text-slate-400">
              • 0 candidates scored
            </p>
          </div>
        </div>

        {/* Lower Split Section: Sourcing Channels & Candidate Pipeline */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs min-h-[260px] flex flex-col justify-between">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-base">
                  🌐
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Sourcing Channels
                  </h2>
                  <p className="text-xs text-slate-400">
                    Where candidates come from
                  </p>
                </div>
              </div>

              <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                All Time ▾
              </span>
            </div>

            <p className="text-xs text-slate-400 mt-10">— avg time to hire</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs min-h-[260px] flex flex-col justify-between">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-base">
                  🔀
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Candidate Pipeline
                  </h2>
                </div>
              </div>

              <span className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700">
                All Time ▾
              </span>
            </div>

            <div className="flex flex-col items-center justify-center my-4">
              <div className="w-32 h-32 rounded-full border-[12px] border-slate-100 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900">
                  {candidates.length}
                </span>
                <span className="text-[11px] text-slate-400">
                  Total Candidates
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. PIPELINE VIEW
  if (activeTab === 'pipeline') {
    const filteredCandidates = candidates.filter((c) =>
      c.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Recruitment Pipeline',
            'Track and manage candidates through Digital Bros hiring stages'
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl shadow-xs cursor-pointer"
            >
              Export ⬇
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Search candidate nam..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
            >
              ☷ Filters
            </button>
          </div>

          <button
            type="button"
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
          >
            All Time 📅
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {PIPELINE_STAGES.map((stage, idx) => {
            const dotColors = [
              'bg-blue-500',
              'bg-indigo-500',
              'bg-purple-500',
              'bg-amber-500',
            ];
            const stageItems = filteredCandidates.filter((c) => c.stage === stage);

            return (
              <div
                key={stage}
                className="bg-white/80 border border-slate-200/80 rounded-2xl p-4 min-h-[420px]"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${dotColors[idx]}`} />
                    <span className="text-sm font-semibold text-slate-800">
                      {stage}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                    {stageItems.length}
                  </span>
                </div>

                {stageItems.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                    No candidates
                  </div>
                ) : (
                  <div className="space-y-3">
                    {stageItems.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs"
                      >
                        <p className="text-sm font-semibold text-slate-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {item.role}
                        </p>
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

  // 3. ALL CANDIDATES VIEW
  if (activeTab === 'candidates') {
    const filtered = candidates
      .filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) =>
        sortOrder === 'newest'
          ? Number(b.id) - Number(a.id)
          : Number(a.id) - Number(b.id)
      );

    return (
      <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'All Candidates',
            'View and filter all Digital Bros candidates by role, stage, source, and AI score'
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl shadow-xs cursor-pointer"
            >
              ⬇ Export
            </button>
            <button
              type="button"
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl shadow-xs cursor-pointer"
            >
              All Time 📅
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search candidate nam..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="button"
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
          >
            ☷ Filters
          </button>
          <span className="text-xs text-slate-400">Sort by</span>
          <span className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700">
            Applied date ▾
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

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">CANDIDATE</th>
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">STAGE</th>
                <th className="py-3.5 px-5">SOURCE</th>
                <th className="py-3.5 px-5">AI SCORE</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center">
                    <div className="text-4xl mb-3">🗂️</div>
                    <p className="text-sm font-medium text-slate-500">
                      No candidates match the current filters.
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
                      {c.name}
                    </td>
                    <td className="py-3.5 px-5">{c.role}</td>
                    <td className="py-3.5 px-5">{c.stage}</td>
                    <td className="py-3.5 px-5">{c.source}</td>
                    <td className="py-3.5 px-5">{c.aiScore}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 4. JOB OPENINGS VIEW
  if (activeTab === 'jobs') {
    const filteredJobs = jobs
      .filter((j) => j.role.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) =>
        sortOrder === 'newest'
          ? Number(b.id) - Number(a.id)
          : Number(a.id) - Number(b.id)
      );

    return (
      <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Job Openings',
            'Browse and manage Digital Bros open positions by role, type, and location'
          )}

          <button
            type="button"
            onClick={() => setIsJobModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xs cursor-pointer"
          >
            + New Opening
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search job title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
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

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">TYPE</th>
                <th className="py-3.5 px-5">LOCATION</th>
                <th className="py-3.5 px-5">APPLICANTS</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5">APPLICATION FORM</th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-4xl mb-3">🗂️</div>
                    <p className="text-sm font-medium text-slate-500">
                      No openings match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => (
                  <tr
                    key={job.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {job.role}
                    </td>
                    <td className="py-3.5 px-5">{job.type}</td>
                    <td className="py-3.5 px-5">{job.location}</td>
                    <td className="py-3.5 px-5">{job.applicants}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {job.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-slate-500">
                      {job.applicationForm}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {isJobModalOpen && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <img
                  src="/digital-bros-logo.png"
                  alt="Digital Bros"
                  className="w-7 h-7 rounded-md object-cover shrink-0 bg-black"
                />
                <h2 className="text-lg font-bold text-slate-900">
                  + New Digital Bros Opening
                </h2>
              </div>
              <form onSubmit={handleCreateJob} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Job Role
                  </label>
                  <input
                    type="text"
                    required
                    value={jobRole}
                    onChange={(e) => setJobRole(e.target.value)}
                    placeholder="e.g. Frontend Developer"
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Type
                    </label>
                    <input
                      type="text"
                      value={jobType}
                      onChange={(e) => setJobType(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      value={jobLocation}
                      onChange={(e) => setJobLocation(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Status
                  </label>
                  <input
                    type="text"
                    value={jobStatus}
                    onChange={(e) => setJobStatus(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsJobModalOpen(false)}
                    className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-xl cursor-pointer"
                  >
                    Create
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 5. TEAM MANAGEMENT VIEW (Shows every team member who logs in)
  if (activeTab === 'team') {
    const filteredTeam = teamMembers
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
      <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Team Management',
            'Digital Bros hiring team members and access roles'
          )}

          <button
            type="button"
            className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl shadow-xs cursor-pointer"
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
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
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

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">MEMBER</th>
                <th className="py-3.5 px-5">CRM</th>
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">PHONE</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {filteredTeam.map((member) => (
                <tr
                  key={member.id}
                  className="border-b last:border-b-0 text-sm text-slate-700 hover:bg-slate-50/60"
                >
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                        {getInitials(member.name)}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900">
                          {member.name}
                        </p>
                        <p className="text-xs text-slate-400">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-900 text-white">
                      {member.crm}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-slate-700">{member.role}</td>
                  <td className="py-4 px-5 text-slate-600">{member.phone}</td>
                  <td className="py-4 px-5">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                      {member.status}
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
              <span className="w-7 h-7 rounded-lg bg-blue-600 text-white font-semibold flex items-center justify-center">
                1
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 6. NOTIFICATIONS VIEW
  const filteredNotifications = notifications.filter((n) =>
    n.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8">
      <div className="mb-3">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          ← back
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        {renderBrandHeader(
          'Notifications',
          'Latest hiring alerts across Digital Bros'
        )}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl shadow-xs cursor-pointer"
          >
            ✓ Mark all read
          </button>
          <button
            type="button"
            className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl shadow-xs cursor-pointer"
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
          className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <span className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-700">
          All Status ▾
        </span>
        <span className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-700">
          Newest ▾
        </span>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-10 min-h-[340px] flex items-center justify-center shadow-xs">
        {filteredNotifications.length === 0 ? (
          <div className="text-center">
            <p className="text-base font-bold text-slate-900">
              Nothing to show
            </p>
            <p className="text-sm text-slate-400 mt-1">
              Digital Bros Hiring has not raised any notifications yet.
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
    </div>
  );
}

export default function HiringPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8 text-sm text-slate-400">
          Loading Digital Bros hiring workspace...
        </div>
      }
    >
      <HiringContent />
    </Suspense>
  );
}