'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

type JobOpening = {
  id: string;
  role: string;
  type: string;
  location: string;
  applicants: number;
  status: 'Open' | 'On Hold' | 'Closed';
  applicationForm: string;
  createdAt?: string;
};

type CandidateStage =
  | 'Applied'
  | 'Resume Screening'
  | 'Screening'
  | 'Interview'
  | 'Hired'
  | 'Declined';

type EvaluationLog = {
  id: string;
  stage: string;
  score: number | null;
  feedback: string | null;
  reviewer: string | null;
  createdAt: string;
};

type CandidateItem = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  stage: CandidateStage;
  source: string;
  resumeScore: number | null;
  interviewScore: number | null;
  notes?: string | null;
  jobId?: string | null;
  evaluations?: EvaluationLog[];
  createdAt?: string;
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

const PIPELINE_STAGES: CandidateStage[] = [
  'Applied',
  'Resume Screening',
  'Screening',
  'Interview',
  'Hired',
];

function getCompositeScore(c: CandidateItem): number | null {
  const scores: number[] = [];
  if (typeof c.resumeScore === 'number') scores.push(c.resumeScore);
  if (typeof c.interviewScore === 'number') scores.push(c.interviewScore);
  if (scores.length === 0) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

function getDefaultOnboardingPassword(fullName: string): string {
  const first =
    fullName
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'user';
  return `${first}@123`;
}

function normalizeTeamMembers(payload: unknown): TeamMemberItem[] {
  const data = (payload || {}) as {
    members?: Array<{
      id: string;
      name: string;
      email: string;
      crm?: string;
      role?: string;
      phone?: string | null;
      status?: string;
    }>;
    users?: Array<{
      id: string;
      name: string;
      email: string;
      crmAccess?: string;
      role?: string;
      department?: string;
      phone?: string | null;
      status?: string;
    }>;
  };

  if (Array.isArray(data.members)) {
    return data.members.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      crm: m.crm || 'All CRMs',
      role: m.role || 'Team Member',
      phone: m.phone || '—',
      status: m.status || 'Active',
    }));
  }

  if (Array.isArray(data.users)) {
    return data.users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      crm: u.crmAccess || 'All CRMs',
      role: u.role || u.department || 'Team Member',
      phone: u.phone || '—',
      status: u.status || 'Active',
    }));
  }

  return [];
}

function HiringContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
  const [jobStatus, setJobStatus] = useState<'Open' | 'On Hold' | 'Closed'>('Open');

  // Add / Edit Candidate modal state
  const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);
  const [editingCandidateId, setEditingCandidateId] = useState<string | null>(null);
  const [candName, setCandName] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candPhone, setCandPhone] = useState('');
  const [candRole, setCandRole] = useState('');
  const [candJobId, setCandJobId] = useState<string>('');
  const [candStage, setCandStage] = useState<CandidateStage>('Applied');
  const [candSource, setCandSource] = useState('LinkedIn');
  const [candResumeScore, setCandResumeScore] = useState('');
  const [candInterviewScore, setCandInterviewScore] = useState('');
  const [candNotes, setCandNotes] = useState('');
  const [candHiredPassword, setCandHiredPassword] = useState('');

  // Stage Move / Evaluation modal state
  const [stageModalCandidate, setStageModalCandidate] =
    useState<CandidateItem | null>(null);
  const [targetStage, setTargetStage] =
    useState<CandidateStage>('Resume Screening');
  const [stageScoreInput, setStageScoreInput] = useState('');
  const [stageFeedbackInput, setStageFeedbackInput] = useState('');
  const [hiredPasswordInput, setHiredPasswordInput] = useState('');

  // Onboarding credentials popup after moving to Hired
  const [onboardingModalData, setOnboardingModalData] = useState<{
    name: string;
    email: string;
    password: string;
    role: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Candidate Profile / History Drawer state
  const [selectedCandidate, setSelectedCandidate] =
    useState<CandidateItem | null>(null);

  // Sirf HR aur Super Admin hi Team section dekh sakte hain
  const canViewTeam = ['super admin', 'hr'].includes(
    currentUser.role.trim().toLowerCase()
  );

  // PostgreSQL User table ke emails ka lookup set (Onboarded badge ke liye)
  const onboardedEmailSet = new Set(
    teamMembers.map((m) => m.email.trim().toLowerCase())
  );

  const loadHiringData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [jobsRes, candRes, meRes] = await Promise.all([
        fetch('/api/hiring/jobs', { cache: 'no-store' }),
        fetch('/api/hiring/candidates', { cache: 'no-store' }),
        fetch('/api/auth/me', { cache: 'no-store' }),
      ]);

      if (!jobsRes.ok || !candRes.ok) {
        throw new Error('Failed to load hiring data from database');
      }

      let resolvedUser: CurrentUserInfo | null = null;
      if (meRes.ok) {
        const meData = await meRes.json();
        const u = meData?.user || meData;
        if (u?.name || u?.email || u?.role) {
          resolvedUser = {
            name: u.name || 'User',
            email: u.email || '',
            role: u.role || 'Team Member',
            phone: u.phone || undefined,
          };
          setCurrentUser(resolvedUser);
        }
      }

      const activeRole = (resolvedUser?.role || currentUser.role || '')
        .trim()
        .toLowerCase();
      const allowedForTeam = ['super admin', 'hr'].includes(activeRole);

      const [jobsData, candData] = await Promise.all([
        jobsRes.json(),
        candRes.json(),
      ]);

      setJobs(Array.isArray(jobsData.jobs) ? jobsData.jobs : []);
      const list: CandidateItem[] = Array.isArray(candData.candidates)
        ? candData.candidates
        : [];
      setCandidates(list);

      if (allowedForTeam) {
        const teamRes = await fetch('/api/team', { cache: 'no-store' });
        if (teamRes.ok) {
          const teamData = await teamRes.json();
          setTeamMembers(normalizeTeamMembers(teamData));
        } else if (teamRes.status === 403) {
          setTeamMembers([]);
        }
      } else {
        setTeamMembers([]);
      }

      setSelectedCandidate((prev) =>
        prev ? list.find((item) => item.id === prev.id) || null : null
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to fetch hiring records'
      );
    } finally {
      setLoading(false);
    }
  }, [currentUser.role]);

  useEffect(() => {
    loadHiringData();
  }, [loadHiringData]);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('kyvo_current_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (parsed?.name || parsed?.role) {
          setCurrentUser((prev) => ({
            name: parsed.name || prev.name,
            email: parsed.email || prev.email,
            role: parsed.role || prev.role,
            phone: parsed.phone || prev.phone,
          }));
        }
      }
    } catch {}
  }, [activeTab]);

  const firstName = currentUser.name.trim().split(/\s+/)[0] || 'User';

  const resetCandidateForm = () => {
    setEditingCandidateId(null);
    setCandName('');
    setCandEmail('');
    setCandPhone('');
    setCandRole(jobs[0]?.role || '');
    setCandJobId(jobs[0]?.id || '');
    setCandStage('Applied');
    setCandSource('LinkedIn');
    setCandResumeScore('');
    setCandInterviewScore('');
    setCandNotes('');
    setCandHiredPassword('');
  };

  const openAddCandidateModal = () => {
    resetCandidateForm();
    setIsCandidateModalOpen(true);
  };

  const openEditCandidateModal = (candidate: CandidateItem) => {
    setEditingCandidateId(candidate.id);
    setCandName(candidate.name);
    setCandEmail(candidate.email);
    setCandPhone(candidate.phone || '');
    setCandRole(candidate.role);
    setCandJobId(candidate.jobId || '');
    setCandStage(candidate.stage);
    setCandSource(candidate.source);
    setCandResumeScore(
      typeof candidate.resumeScore === 'number'
        ? String(candidate.resumeScore)
        : ''
    );
    setCandInterviewScore(
      typeof candidate.interviewScore === 'number'
        ? String(candidate.interviewScore)
        : ''
    );
    setCandNotes(candidate.notes || '');
    setCandHiredPassword('');
    setIsCandidateModalOpen(true);
  };

  const openStageEvaluationModal = (
    candidate: CandidateItem,
    nextStage: CandidateStage
  ) => {
    setStageModalCandidate(candidate);
    setTargetStage(nextStage);
    setHiredPasswordInput('');
    if (nextStage === 'Interview') {
      setStageScoreInput(
        typeof candidate.interviewScore === 'number'
          ? String(candidate.interviewScore)
          : ''
      );
    } else if (nextStage === 'Resume Screening' || nextStage === 'Screening') {
      setStageScoreInput(
        typeof candidate.resumeScore === 'number'
          ? String(candidate.resumeScore)
          : ''
      );
    } else {
      setStageScoreInput('');
    }
    setStageFeedbackInput('');
  };

  const handleConfirmStageMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stageModalCandidate) return;

    setSaving(true);
    setErrorMsg(null);

    const parsedScore =
      stageScoreInput.trim() === ''
        ? undefined
        : Math.min(100, Math.max(0, Number(stageScoreInput)));

    const resolvedPassword =
      targetStage === 'Hired'
        ? hiredPasswordInput.trim() ||
          getDefaultOnboardingPassword(stageModalCandidate.name)
        : undefined;

    const payload: Record<string, unknown> = {
      id: stageModalCandidate.id,
      stage: targetStage,
      evaluationNote:
        stageFeedbackInput.trim() || `Moved to ${targetStage}`,
      reviewer: currentUser.name,
      ...(targetStage === 'Hired' ? { initialPassword: resolvedPassword } : {}),
    };

    if (targetStage === 'Interview' && parsedScore !== undefined) {
      payload.interviewScore = parsedScore;
    } else if (
      (targetStage === 'Resume Screening' || targetStage === 'Screening') &&
      parsedScore !== undefined
    ) {
      payload.resumeScore = parsedScore;
    }

    try {
      const res = await fetch('/api/hiring/candidates', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to update candidate stage');
      const data = await res.json();
      const updated: CandidateItem = data.candidate;

      setCandidates((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      if (selectedCandidate?.id === updated.id) {
        setSelectedCandidate(updated);
      }

      if (updated.stage === 'Hired') {
        await loadHiringData();
        const creds = data.onboardingCredentials || {
          email: updated.email.toLowerCase(),
          password:
            resolvedPassword || getDefaultOnboardingPassword(updated.name),
        };
        setCopiedCreds(false);
        setOnboardingModalData({
          name: updated.name,
          email: creds.email,
          password: creds.password,
          role: updated.role,
        });
      }

      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: `${updated.name} moved to ${targetStage}`,
          subtitle:
            updated.stage === 'Hired'
              ? `App login enabled (${updated.email})`
              : parsedScore !== undefined
              ? `Score logged: ${parsedScore}% • ${updated.role}`
              : `${updated.role}`,
          time: 'Just now',
          read: false,
        },
        ...prev,
      ]);
      setStageModalCandidate(null);
      setHiredPasswordInput('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error updating stage'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobRole.trim()) return;

    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/hiring/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: jobRole.trim(),
          type: jobType,
          location: jobLocation.trim() || 'Remote',
          status: jobStatus,
        }),
      });
      if (!res.ok) throw new Error('Failed to create job opening');
      const data = await res.json();
      setJobs((prev) => [data.job, ...prev]);
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: `New opening posted: ${data.job.role}`,
          subtitle: `${data.job.type} • ${data.job.location}`,
          time: 'Just now',
          read: false,
        },
        ...prev,
      ]);
      setJobRole('');
      setIsJobModalOpen(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error creating job opening'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleJobStatus = async (job: JobOpening) => {
    const nextStatus = job.status === 'Open' ? 'On Hold' : 'Open';
    setSaving(true);
    try {
      const res = await fetch('/api/hiring/jobs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: job.id, status: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update opening status');
      const data = await res.json();
      setJobs((prev) => prev.map((j) => (j.id === job.id ? data.job : j)));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error updating job status'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candName.trim()) return;

    const matchedJob = jobs.find((j) => j.id === candJobId);
    const selectedRole =
      candRole.trim() || matchedJob?.role || jobs[0]?.role || 'General Applicant';

    const resolvedPassword =
      candStage === 'Hired'
        ? candHiredPassword.trim() || getDefaultOnboardingPassword(candName)
        : undefined;

    setSaving(true);
    setErrorMsg(null);

    try {
      if (editingCandidateId) {
        const res = await fetch('/api/hiring/candidates', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingCandidateId,
            name: candName.trim(),
            email: candEmail.trim() || 'candidate@example.com',
            phone: candPhone.trim() || null,
            role: selectedRole,
            jobId: matchedJob?.id || candJobId || null,
            stage: candStage,
            source: candSource,
            resumeScore:
              candResumeScore === '' ? null : Number(candResumeScore),
            interviewScore:
              candInterviewScore === '' ? null : Number(candInterviewScore),
            notes: candNotes.trim() || null,
            evaluationNote: 'Candidate profile & stage scores updated',
            reviewer: currentUser.name,
            ...(candStage === 'Hired'
              ? { initialPassword: resolvedPassword }
              : {}),
          }),
        });
        if (!res.ok) throw new Error('Failed to update candidate');
        const data = await res.json();
        const updated: CandidateItem = data.candidate;
        setCandidates((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c))
        );
        if (selectedCandidate?.id === updated.id) {
          setSelectedCandidate(updated);
        }
        if (updated.stage === 'Hired') {
          await loadHiringData();
          if (data.onboardingCredentials) {
            setCopiedCreds(false);
            setOnboardingModalData({
              name: updated.name,
              email: data.onboardingCredentials.email,
              password: data.onboardingCredentials.password,
              role: updated.role,
            });
          }
        }
        setNotifications((prev) => [
          {
            id: `notif-${Date.now()}`,
            title: `Candidate updated: ${updated.name}`,
            subtitle: `${updated.role} • Stage: ${updated.stage}`,
            time: 'Just now',
            read: false,
          },
          ...prev,
        ]);
      } else {
        const res = await fetch('/api/hiring/candidates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: candName.trim(),
            email: candEmail.trim() || 'candidate@example.com',
            phone: candPhone.trim() || null,
            role: selectedRole,
            jobId: matchedJob?.id || jobs[0]?.id || null,
            stage: candStage,
            source: candSource,
            resumeScore:
              candResumeScore === '' ? null : Number(candResumeScore),
            interviewScore:
              candInterviewScore === '' ? null : Number(candInterviewScore),
            notes: candNotes.trim() || null,
            reviewer: currentUser.name,
          }),
        });
        if (!res.ok) throw new Error('Failed to add candidate');
        const data = await res.json();
        const created: CandidateItem = data.candidate;
        setCandidates((prev) => [created, ...prev]);
        setJobs((prev) =>
          prev.map((j) =>
            j.id === created.jobId ||
            j.role.toLowerCase() === created.role.toLowerCase()
              ? { ...j, applicants: j.applicants + 1 }
              : j
          )
        );
        setNotifications((prev) => [
          {
            id: `notif-${Date.now()}`,
            title: `New candidate added: ${created.name}`,
            subtitle: `${created.role} • Stage: ${created.stage}`,
            time: 'Just now',
            read: false,
          },
          ...prev,
        ]);
      }

      setIsCandidateModalOpen(false);
      resetCandidateForm();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error saving candidate'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveCandidate = async (candidate: CandidateItem) => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/hiring/candidates?id=${encodeURIComponent(candidate.id)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) throw new Error('Failed to remove candidate');

      setCandidates((prev) => prev.filter((c) => c.id !== candidate.id));
      if (selectedCandidate?.id === candidate.id) {
        setSelectedCandidate(null);
      }
      setJobs((prev) =>
        prev.map((j) =>
          j.id === candidate.jobId ||
          j.role.toLowerCase() === candidate.role.toLowerCase()
            ? { ...j, applicants: Math.max(0, j.applicants - 1) }
            : j
        )
      );
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: `Candidate removed: ${candidate.name}`,
          subtitle: `${candidate.role} • ${candidate.stage}`,
          time: 'Just now',
          read: false,
        },
        ...prev,
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error removing candidate'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleExportCSV = (
    filename: string,
    rows: Record<string, unknown>[]
  ) => {
    if (rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((r) =>
        headers
          .map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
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

  const openJobsCount = jobs.filter((j) => j.status === 'Open').length;
  const onHoldJobsCount = jobs.filter((j) => j.status === 'On Hold').length;
  const hiredCount = candidates.filter((c) => c.stage === 'Hired').length;
  const declinedCount = candidates.filter((c) => c.stage === 'Declined').length;
  const interviewCount = candidates.filter(
    (c) => c.stage === 'Interview'
  ).length;
  const activeCandidatesCount = candidates.filter(
    (c) => c.stage !== 'Hired' && c.stage !== 'Declined'
  ).length;
  const offerTotal = hiredCount + declinedCount;
  const offerAcceptRate =
    offerTotal > 0 ? `${Math.round((hiredCount / offerTotal) * 100)}%` : '—';

  const compositeScores = candidates
    .map(getCompositeScore)
    .filter((s): s is number => typeof s === 'number');
  const avgAiScore =
    compositeScores.length > 0
      ? `${Math.round(
          compositeScores.reduce((a, b) => a + b, 0) / compositeScores.length
        )}%`
      : '—';

  const sourceCounts = candidates.reduce<Record<string, number>>((acc, c) => {
    acc[c.source] = (acc[c.source] || 0) + 1;
    return acc;
  }, {});

  const renderBanner = () => (
    <>
      {errorMsg && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
      {loading && (
        <p className="mb-4 text-xs text-slate-400">
          Syncing hiring records with database...
        </p>
      )}
    </>
  );

  function renderOnboardingCredentialsModal() {
    if (!onboardingModalData) return null;
    const shareText = `Welcome to Digital Bros (${onboardingModalData.role})!\nApp Login Email: ${onboardingModalData.email}\nInitial Password: ${onboardingModalData.password}`;

    const handleCopy = async () => {
      try {
        await navigator.clipboard.writeText(shareText);
        setCopiedCreds(true);
      } catch {}
    };

    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl border shadow-xl w-full max-w-md p-6">
          <div className="flex items-center gap-2.5 mb-2">
            <span className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-base font-bold">
              ✓
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Candidate Hired & Login Ready
              </h2>
              <p className="text-xs text-slate-500">
                {onboardingModalData.name} · {onboardingModalData.role}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-600 mt-3 mb-4">
            Candidate ko Team Member list mein add kar diya gaya hai aur neeche diye gaye credentials se wo app mein sign in kar sakte hain:
          </p>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Login Email:</span>
              <span className="font-mono font-semibold text-slate-900">
                {onboardingModalData.email}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">
                Onboarding Password:
              </span>
              <span className="font-mono font-bold text-emerald-700">
                {onboardingModalData.password}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 mt-5">
            <button
              type="button"
              onClick={handleCopy}
              className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-xl text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              {copiedCreds ? 'Copied ✓' : 'Copy Credentials'}
            </button>
            <button
              type="button"
              onClick={() => setOnboardingModalData(null)}
              className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-xl cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  function renderCandidateDrawer() {
    if (!selectedCandidate) return null;
    const composite = getCompositeScore(selectedCandidate);
    const isSelectedOnboarded =
      selectedCandidate.stage === 'Hired' &&
      onboardedEmailSet.has(selectedCandidate.email.trim().toLowerCase());

    return (
      <div className="fixed inset-0 bg-black/40 flex justify-end z-50">
        <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-6 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-slate-900">
                    {selectedCandidate.name}
                  </h2>
                  {selectedCandidate.stage === 'Hired' && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        isSelectedOnboarded
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {isSelectedOnboarded ? 'Onboarded ✓' : 'Login Pending'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedCandidate.email}
                  {selectedCandidate.phone
                    ? ` · ${selectedCandidate.phone}`
                    : ''}
                </p>
                <p className="text-xs font-medium text-blue-700 mt-1">
                  {selectedCandidate.role} · Stage: {selectedCandidate.stage} ·
                  Source: {selectedCandidate.source}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCandidate(null)}
                className="text-sm text-slate-500 hover:text-slate-900 px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 my-5">
              <div className="rounded-xl border border-slate-200 p-3.5 bg-slate-50/60">
                <p className="text-[11px] font-semibold text-slate-500">
                  RESUME SCORE
                </p>
                <p className="text-xl font-bold text-slate-900 mt-1">
                  {typeof selectedCandidate.resumeScore === 'number'
                    ? `${selectedCandidate.resumeScore}%`
                    : '—'}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Screening round
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5 bg-slate-50/60">
                <p className="text-[11px] font-semibold text-slate-500">
                  INTERVIEW MARKS
                </p>
                <p className="text-xl font-bold text-slate-900 mt-1">
                  {typeof selectedCandidate.interviewScore === 'number'
                    ? `${selectedCandidate.interviewScore}%`
                    : '—'}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Interview round
                </p>
              </div>

              <div className="rounded-xl border border-purple-200 p-3.5 bg-purple-50/60">
                <p className="text-[11px] font-semibold text-purple-700">
                  COMPOSITE SCORE
                </p>
                <p className="text-xl font-bold text-purple-900 mt-1">
                  {composite !== null ? `${composite}%` : '—'}
                </p>
                <p className="text-[10px] text-purple-600 mt-0.5">
                  Stage average
                </p>
              </div>
            </div>

            {selectedCandidate.notes && (
              <div className="mb-5 rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs font-semibold text-slate-700 mb-1">
                  Recruiter Notes
                </p>
                <p className="text-xs text-slate-600 whitespace-pre-line">
                  {selectedCandidate.notes}
                </p>
              </div>
            )}

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Stage & Evaluation History
              </h3>
              {!selectedCandidate.evaluations ||
              selectedCandidate.evaluations.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No stage evaluation logs recorded yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedCandidate.evaluations.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-800">
                        <span>{ev.stage}</span>
                        <span>
                          {typeof ev.score === 'number'
                            ? `Score: ${ev.score}%`
                            : ''}
                        </span>
                      </div>
                      {ev.feedback && (
                        <p className="text-slate-600 mt-1">{ev.feedback}</p>
                      )}
                      <p className="text-[11px] text-slate-400 mt-1">
                        {ev.reviewer ? `By ${ev.reviewer} · ` : ''}
                        {new Date(ev.createdAt).toLocaleString('en-IN')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 mt-6">
            <button
              type="button"
              onClick={() => {
                const target = selectedCandidate;
                setSelectedCandidate(null);
                openEditCandidateModal(target);
              }}
              className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-xl text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              Edit Scores & Profile
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleRemoveCandidate(selectedCandidate)}
              className="px-4 py-2 text-xs font-semibold border border-red-200 rounded-xl text-red-600 hover:bg-red-50 cursor-pointer"
            >
              Remove Candidate
            </button>
          </div>
        </div>
      </div>
    );
  }

  function renderStageMoveModal() {
    if (!stageModalCandidate) return null;
    const isInterview = targetStage === 'Interview';
    const isResumeStage =
      targetStage === 'Resume Screening' || targetStage === 'Screening';
    const isHiredStage = targetStage === 'Hired';
    const fallbackPwd = getDefaultOnboardingPassword(stageModalCandidate.name);

    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Move to {targetStage}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Candidate:{' '}
            <span className="font-semibold">{stageModalCandidate.name}</span> ·{' '}
            {stageModalCandidate.role}
          </p>

          <form onSubmit={handleConfirmStageMove} className="space-y-4">
            {(isResumeStage || isInterview) && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isInterview
                    ? 'Interview Marks (0–100)'
                    : 'Resume Score (0–100)'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={stageScoreInput}
                  onChange={(e) => setStageScoreInput(e.target.value)}
                  placeholder={isInterview ? 'e.g. 89' : 'e.g. 70'}
                  className="w-full border rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
            )}

            {isHiredStage && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                <label className="block text-xs font-semibold text-emerald-900 mb-1">
                  App Login Password (Optional)
                </label>
                <input
                  type="text"
                  value={hiredPasswordInput}
                  onChange={(e) => setHiredPasswordInput(e.target.value)}
                  placeholder={`Default: ${fallbackPwd}`}
                  className="w-full border border-emerald-200 bg-white rounded-xl px-3.5 py-2 text-sm"
                />
                <p className="text-[11px] text-emerald-700 mt-1.5">
                  Khali chhodne par password automatically{' '}
                  <span className="font-semibold">{fallbackPwd}</span> set ho jayega (Login Email:{' '}
                  <span className="font-semibold">
                    {stageModalCandidate.email.toLowerCase()}
                  </span>
                  ).
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Stage Evaluation Note / Feedback
              </label>
              <textarea
                rows={3}
                value={stageFeedbackInput}
                onChange={(e) => setStageFeedbackInput(e.target.value)}
                placeholder={
                  isHiredStage
                    ? 'Offer details, joining date, onboarding notes...'
                    : isInterview
                    ? 'Interviewer feedback, technical round remarks...'
                    : 'Resume screening notes, key skills match...'
                }
                className="w-full border rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStageModalCandidate(null)}
                className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-xl cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : `Move to ${targetStage}`}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  function renderCandidateModal() {
    if (!isCandidateModalOpen) return null;
    const fallbackPwd = getDefaultOnboardingPassword(candName || 'user');

    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl border shadow-lg w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            {editingCandidateId ? 'Edit Candidate & Scores' : '+ Add Candidate'}
          </h2>
          <form onSubmit={handleSaveCandidate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Candidate Name
                </label>
                <input
                  type="text"
                  required
                  value={candName}
                  onChange={(e) => setCandName(e.target.value)}
                  placeholder="e.g. Priya Verma"
                  className="w-full border rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={candEmail}
                  onChange={(e) => setCandEmail(e.target.value)}
                  placeholder="priya@example.com"
                  className="w-full border rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Phone (Optional)
                </label>
                <input
                  type="text"
                  value={candPhone}
                  onChange={(e) => setCandPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full border rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Applied Role
                </label>
                {jobs.length > 0 ? (
                  <select
                    value={candRole || jobs[0].role}
                    onChange={(e) => {
                      const chosenRole = e.target.value;
                      setCandRole(chosenRole);
                      const found = jobs.find((j) => j.role === chosenRole);
                      setCandJobId(found?.id || '');
                    }}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                  >
                    {jobs.map((j) => (
                      <option key={j.id} value={j.role}>
                        {j.role}
                      </option>
                    ))}
                    {candRole &&
                      !jobs.some(
                        (j) => j.role.toLowerCase() === candRole.toLowerCase()
                      ) && <option value={candRole}>{candRole}</option>}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={candRole}
                    onChange={(e) => setCandRole(e.target.value)}
                    placeholder="e.g. Frontend Developer"
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Current Stage
                </label>
                <select
                  value={candStage}
                  onChange={(e) =>
                    setCandStage(e.target.value as CandidateStage)
                  }
                  className="w-full border rounded-xl px-3 py-2 text-xs bg-white"
                >
                  {[...PIPELINE_STAGES, 'Declined'].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Source
                </label>
                <select
                  value={candSource}
                  onChange={(e) => setCandSource(e.target.value)}
                  className="w-full border rounded-xl px-3 py-2 text-xs bg-white"
                >
                  <option value="LinkedIn">LinkedIn</option>
                  <option value="Naukri">Naukri</option>
                  <option value="Referral">Referral</option>
                  <option value="Website">Website</option>
                </select>
              </div>
            </div>

            {candStage === 'Hired' && editingCandidateId && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                <label className="block text-xs font-semibold text-emerald-900 mb-1">
                  App Login Password (Optional)
                </label>
                <input
                  type="text"
                  value={candHiredPassword}
                  onChange={(e) => setCandHiredPassword(e.target.value)}
                  placeholder={`Default: ${fallbackPwd}`}
                  className="w-full border border-emerald-200 bg-white rounded-xl px-3 py-1.5 text-sm"
                />
                <p className="text-[11px] text-emerald-700 mt-1">
                  Blank chhodne par <span className="font-semibold">{fallbackPwd}</span> set hoga.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Resume Score (0–100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={candResumeScore}
                  onChange={(e) => setCandResumeScore(e.target.value)}
                  placeholder="e.g. 70"
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Interview Marks (0–100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={candInterviewScore}
                  onChange={(e) => setCandInterviewScore(e.target.value)}
                  placeholder="e.g. 89"
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Recruiter Notes
              </label>
              <textarea
                rows={2}
                value={candNotes}
                onChange={(e) => setCandNotes(e.target.value)}
                placeholder="Notes from resume review or interview..."
                className="w-full border rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsCandidateModalOpen(false);
                  resetCandidateForm();
                }}
                className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-xl cursor-pointer disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : editingCandidateId
                  ? 'Update Candidate'
                  : 'Save Candidate'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // 1. HIRING DASHBOARD VIEW
  if (activeTab === 'dashboard') {
    return (
      <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8">
        {renderBanner()}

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

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => router.push('/dashboard/hiring?tab=jobs')}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-xs cursor-pointer"
            >
              + Post Opening
            </button>
            <button
              type="button"
              onClick={openAddCandidateModal}
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-medium px-4 py-2 rounded-xl shadow-xs cursor-pointer"
            >
              + Add Candidate
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <div
            onClick={() => router.push('/dashboard/hiring?tab=jobs')}
            className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs cursor-pointer hover:border-blue-300 transition-colors"
          >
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
              {openJobsCount}
            </div>
            <p className="text-xs text-slate-400">
              Of {jobs.length} job openings · {onHoldJobsCount} on hold
            </p>
          </div>

          <div
            onClick={() => router.push('/dashboard/hiring?tab=candidates')}
            className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs cursor-pointer hover:border-indigo-300 transition-colors"
          >
            <div className="flex items-center justify-between text-slate-600 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm">
                  🧑‍🤝‍🧑
                </span>
                <span>Hired Candidates</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {hiredCount}
            </div>
            <p className="text-xs text-slate-400">
              Of {candidates.length} candidates · {interviewCount} in interview
            </p>
          </div>

          <div
            onClick={() => router.push('/dashboard/hiring?tab=pipeline')}
            className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs cursor-pointer hover:border-sky-300 transition-colors"
          >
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
              {activeCandidatesCount}
            </div>
            <p className="text-xs text-slate-400">
              Of {candidates.length} candidates · {interviewCount} in interview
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
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {offerAcceptRate}
            </div>
            <p className="text-xs text-slate-400">
              Accepted {hiredCount} · Declined {declinedCount}
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-600 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center text-sm">
                  ✨
                </span>
                <span>Avg Evaluation Score</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {avgAiScore}
            </div>
            <p className="text-xs text-slate-400">
              {compositeScores.length} candidates scored
            </p>
          </div>
        </div>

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
            </div>

            {Object.keys(sourceCounts).length === 0 ? (
              <p className="text-xs text-slate-400 my-8">
                No candidate sources yet. Add candidates to see channel breakdown.
              </p>
            ) : (
              <div className="space-y-3 my-4">
                {Object.entries(sourceCounts).map(([source, count]) => {
                  const pct = Math.round((count / candidates.length) * 100);
                  return (
                    <div key={source}>
                      <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                        <span>{source}</span>
                        <span>
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="text-xs text-slate-400">
              {candidates.length} total applicants tracked
            </p>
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

              <button
                type="button"
                onClick={() => router.push('/dashboard/hiring?tab=pipeline')}
                className="border border-slate-200 hover:bg-slate-50 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Open Board →
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-around gap-4 my-4">
              <div className="w-32 h-32 rounded-full border-[12px] border-blue-100 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900">
                  {candidates.length}
                </span>
                <span className="text-[11px] text-slate-400">
                  Total Candidates
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600">
                {PIPELINE_STAGES.map((stage) => {
                  const stageCount = candidates.filter(
                    (c) => c.stage === stage
                  ).length;
                  return (
                    <div
                      key={stage}
                      className="flex items-center justify-between gap-6"
                    >
                      <span>{stage}</span>
                      <span className="font-bold text-slate-900">
                        {stageCount}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {renderCandidateModal()}
        {renderStageMoveModal()}
        {renderOnboardingCredentialsModal()}
        {renderCandidateDrawer()}
      </div>
    );
  }

  // 2. PIPELINE VIEW
  if (activeTab === 'pipeline') {
    const filteredCandidates = candidates.filter(
      (c) =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.role.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8">
        {renderBanner()}

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Recruitment Pipeline',
            'Move candidates across stages with stage-specific Resume Score & Interview Marks'
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                handleExportCSV(
                  'digital-bros-pipeline.csv',
                  filteredCandidates.map((c) => ({
                    name: c.name,
                    email: c.email,
                    role: c.role,
                    stage: c.stage,
                    source: c.source,
                    resumeScore: c.resumeScore ?? '',
                    interviewScore: c.interviewScore ?? '',
                  }))
                )
              }
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl shadow-xs cursor-pointer"
            >
              Export ⬇
            </button>
            <button
              type="button"
              onClick={openAddCandidateModal}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-xs cursor-pointer"
            >
              + Add Candidate
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <input
            type="text"
            placeholder="Search candidate or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {PIPELINE_STAGES.map((stage, idx) => {
            const dotColors = [
              'bg-blue-500',
              'bg-indigo-500',
              'bg-purple-500',
              'bg-amber-500',
              'bg-emerald-500',
            ];
            const stageItems = filteredCandidates.filter(
              (c) => c.stage === stage
            );
            const nextStage = PIPELINE_STAGES[idx + 1];

            return (
              <div
                key={stage}
                className="bg-white/80 border border-slate-200/80 rounded-2xl p-4 min-h-[420px]"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${dotColors[idx]}`}
                    />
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
                    {stageItems.map((item) => {
                      const composite = getCompositeScore(item);
                      const isOnboarded =
                        item.stage === 'Hired' &&
                        onboardedEmailSet.has(item.email.trim().toLowerCase());

                      return (
                        <div
                          key={item.id}
                          className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedCandidate(item)}
                              className="text-left text-sm font-semibold text-slate-900 hover:text-blue-600 cursor-pointer"
                            >
                              {item.name}
                            </button>
                            {composite !== null && (
                              <span className="text-[11px] font-semibold bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">
                                {composite}%
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {item.role}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                            {item.stage === 'Hired' && (
                              <span
                                className={`px-2 py-0.5 rounded-md font-semibold ${
                                  isOnboarded
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {isOnboarded
                                  ? 'Onboarded ✓'
                                  : 'Login Pending'}
                              </span>
                            )}
                            {typeof item.resumeScore === 'number' && (
                              <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                                Resume: {item.resumeScore}%
                              </span>
                            )}
                            {typeof item.interviewScore === 'number' && (
                              <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md">
                                Interview: {item.interviewScore}%
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1.5">
                            Via {item.source}
                          </p>

                          <div className="flex items-center gap-2 mt-3">
                            <button
                              type="button"
                              onClick={() => openEditCandidateModal(item)}
                              className="flex-1 text-xs font-medium text-slate-700 hover:bg-slate-50 border border-slate-200 rounded-lg py-1 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleRemoveCandidate(item)}
                              className="flex-1 text-xs font-medium text-red-600 hover:bg-red-50 border border-red-200 rounded-lg py-1 cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>

                          {nextStage && (
                            <button
                              type="button"
                              onClick={() =>
                                openStageEvaluationModal(item, nextStage)
                              }
                              className="mt-2 w-full text-xs font-semibold text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-lg py-1.5 cursor-pointer"
                            >
                              Move to {nextStage} →
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {renderCandidateModal()}
        {renderStageMoveModal()}
        {renderOnboardingCredentialsModal()}
        {renderCandidateDrawer()}
      </div>
    );
  }

  // 3. ALL CANDIDATES VIEW
  if (activeTab === 'candidates') {
    const filtered = candidates
      .filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.role.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) =>
        sortOrder === 'newest'
          ? new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
          : new Date(a.createdAt || 0).getTime() -
            new Date(b.createdAt || 0).getTime()
      );

    return (
      <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8">
        {renderBanner()}

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'All Candidates',
            'Track stage-wise Resume Score, Interview Marks, evaluations, and history'
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                handleExportCSV(
                  'digital-bros-candidates.csv',
                  filtered.map((c) => ({
                    name: c.name,
                    email: c.email,
                    role: c.role,
                    stage: c.stage,
                    source: c.source,
                    resumeScore: c.resumeScore ?? '',
                    interviewScore: c.interviewScore ?? '',
                  }))
                )
              }
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl shadow-xs cursor-pointer"
            >
              ⬇ Export
            </button>
            <button
              type="button"
              onClick={openAddCandidateModal}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-xs cursor-pointer"
            >
              + Add Candidate
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search candidate or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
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

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">CANDIDATE</th>
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">STAGE</th>
                <th className="py-3.5 px-5">RESUME SCORE</th>
                <th className="py-3.5 px-5">INTERVIEW MARKS</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-4xl mb-3">🗂️</div>
                    <p className="text-sm font-medium text-slate-500">
                      No candidates in database yet. Click &ldquo;+ Add Candidate&rdquo; to add one.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const isOnboarded =
                    c.stage === 'Hired' &&
                    onboardedEmailSet.has(c.email.trim().toLowerCase());

                  return (
                    <tr
                      key={c.id}
                      className="border-b last:border-b-0 text-sm text-slate-700"
                    >
                      <td className="py-3.5 px-5">
                        <button
                          type="button"
                          onClick={() => setSelectedCandidate(c)}
                          className="text-left font-semibold text-slate-900 hover:text-blue-600 cursor-pointer"
                        >
                          {c.name}
                        </button>
                        <p className="text-xs text-slate-400">
                          {c.email} · {c.source}
                        </p>
                      </td>
                      <td className="py-3.5 px-5">{c.role}</td>
                      <td className="py-3.5 px-5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                            {c.stage}
                          </span>
                          {c.stage === 'Hired' && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                isOnboarded
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {isOnboarded ? 'Onboarded ✓' : 'Login Pending'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-800">
                        {typeof c.resumeScore === 'number'
                          ? `${c.resumeScore}%`
                          : '—'}
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-indigo-700">
                        {typeof c.interviewScore === 'number'
                          ? `${c.interviewScore}%`
                          : '—'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedCandidate(c)}
                            className="px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-lg cursor-pointer"
                          >
                            Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditCandidateModal(c)}
                            className="px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleRemoveCandidate(c)}
                            className="px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 rounded-lg cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {renderCandidateModal()}
        {renderStageMoveModal()}
        {renderOnboardingCredentialsModal()}
        {renderCandidateDrawer()}
      </div>
    );
  }

  // 4. JOB OPENINGS VIEW
  if (activeTab === 'jobs') {
    const filteredJobs = jobs
      .filter((j) => j.role.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) =>
        sortOrder === 'newest'
          ? new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
          : new Date(a.createdAt || 0).getTime() -
            new Date(b.createdAt || 0).getTime()
      );

    return (
      <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8">
        {renderBanner()}

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Job Openings',
            'Browse and manage Digital Bros open positions in PostgreSQL'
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
                <th className="py-3.5 px-5">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="text-4xl mb-3">🗂️</div>
                    <p className="text-sm font-medium text-slate-500">
                      No job openings yet. Click &ldquo;+ New Opening&rdquo; to post one.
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
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          job.status === 'Open'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleToggleJobStatus(job)}
                        className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        {job.status === 'Open' ? 'Put On Hold' : 'Reopen'}
                      </button>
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
                    <select
                      value={jobType}
                      onChange={(e) => setJobType(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                    >
                      <option value="Full-time">Full-time</option>
                      <option value="Part-time">Part-time</option>
                      <option value="Internship">Internship</option>
                      <option value="Contract">Contract</option>
                    </select>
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
                  <select
                    value={jobStatus}
                    onChange={(e) =>
                      setJobStatus(
                        e.target.value as 'Open' | 'On Hold' | 'Closed'
                      )
                    }
                    className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                  >
                    <option value="Open">Open</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Closed">Closed</option>
                  </select>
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
                    disabled={saving}
                    className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    {saving ? 'Creating...' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 5. TEAM MANAGEMENT VIEW (Sirf HR aur Super Admin ke liye)
  if (activeTab === 'team') {
    if (!canViewTeam) {
      return (
        <div className="flex-1 bg-[#f5f7fb] min-h-screen p-8 flex items-center justify-center">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md text-center shadow-xs">
            <div className="text-3xl mb-3">🔒</div>
            <h2 className="text-lg font-bold text-slate-900">
              Access Restricted
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Total team members sirf{' '}
              <span className="font-semibold text-slate-800">HR</span> aur{' '}
              <span className="font-semibold text-slate-800">Super Admin</span>{' '}
              hi dekh sakte hain.
            </p>
            <button
              type="button"
              onClick={() => router.push('/dashboard/hiring')}
              className="mt-5 px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-xl cursor-pointer"
            >
              Back to Hiring Dashboard
            </button>
          </div>
        </div>
      );
    }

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
        {renderBanner()}

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Team Management',
            'Digital Bros team members from PostgreSQL (Visible only to HR & Super Admin)'
          )}

          <button
            type="button"
            onClick={() =>
              handleExportCSV('digital-bros-hiring-team.csv', filteredTeam)
            }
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
              </tr>
            </thead>
            <tbody>
              {filteredTeam.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm text-slate-400">
                    No team members found in database.
                  </td>
                </tr>
              ) : (
                filteredTeam.map((member) => (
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
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
          onClick={() => router.push('/dashboard/hiring')}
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

        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl shadow-xs cursor-pointer"
        >
          ✓ Mark all read
        </button>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 min-h-[340px] flex items-center justify-center shadow-xs">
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
                className={`border rounded-xl p-4 flex items-center justify-between ${
                  n.read
                    ? 'border-slate-100 bg-white'
                    : 'border-blue-200 bg-blue-50/40'
                }`}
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