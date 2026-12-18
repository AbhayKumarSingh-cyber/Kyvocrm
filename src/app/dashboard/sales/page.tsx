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
  role: string;
  department?: string;
  phone: string;
  status: string;
  crm: string;
};

type LeadStage =
  | 'New Leads'
  | 'Qualified'
  | 'Proposal'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

type LeadItem = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  value: number;
  stage: LeadStage;
  source: string | null;
  assignedTo: string | null;
  createdByName?: string | null;
  createdByEmail?: string | null;
  notes: string | null;
  nextFollowUp: string | null;
  createdAt: string;
};

type PartnerRecord = {
  id: string;
  name: string;
  company?: string;
  type: 'Individual' | 'Company';
  email: string;
  phone: string;
  commissionPct?: number;
  status: string;
};

type ProposalStatus = 'Pending' | 'Sent' | 'Accepted' | 'Rejected';

type ProposalRecord = {
  id: string;
  leadId?: string | null;
  leadName: string;
  mail: string;
  value?: number;
  stage: string;
  status: ProposalStatus | string;
  uploadedOn: string;
  proposalFile: string;
};

type CampaignRecord = {
  id: string;
  title: string;
  channel?: string;
  budget?: number;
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
  channel?: string;
  dueDate: string;
  bucket?: 'today' | 'overdue' | 'this_week' | 'completed';
  status: string;
};

const PIPELINE_STAGES: Array<{
  title: 'New Leads' | 'Qualified' | 'Proposal' | 'Negotiation';
  dotColor: string;
}> = [
  { title: 'New Leads', dotColor: 'bg-blue-500' },
  { title: 'Qualified', dotColor: 'bg-purple-500' },
  { title: 'Proposal', dotColor: 'bg-amber-500' },
  { title: 'Negotiation', dotColor: 'bg-orange-500' },
];

const ALL_STAGE_FILTERS: Array<'All' | LeadStage> = [
  'All',
  'New Leads',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Won',
  'Lost',
];

function normalizeLeadStage(stage?: string | null): LeadStage {
  const valid: LeadStage[] = [
    'New Leads',
    'Qualified',
    'Proposal',
    'Negotiation',
    'Won',
    'Lost',
  ];
  if (!stage) return 'New Leads';
  const found = valid.find(
    (s) => s.toLowerCase() === stage.trim().toLowerCase()
  );
  return found || 'New Leads';
}

function mapRawLead(item: Record<string, unknown>): LeadItem {
  return {
    id: String(item.id),
    name: String(item.name || 'Unnamed Lead'),
    company: typeof item.company === 'string' ? item.company : null,
    email: typeof item.email === 'string' ? item.email : null,
    phone: typeof item.phone === 'string' ? item.phone : null,
    value:
      typeof item.value === 'number' ? item.value : Number(item.value) || 0,
    stage: normalizeLeadStage(
      typeof item.stage === 'string' ? item.stage : 'New Leads'
    ),
    source: typeof item.source === 'string' ? item.source : 'Website',
    assignedTo: typeof item.assignedTo === 'string' ? item.assignedTo : null,
    createdByName:
      typeof item.createdByName === 'string' ? item.createdByName : null,
    createdByEmail:
      typeof item.createdByEmail === 'string' ? item.createdByEmail : null,
    notes: typeof item.notes === 'string' ? item.notes : null,
    nextFollowUp:
      typeof item.nextFollowUp === 'string' ? item.nextFollowUp : null,
    createdAt:
      typeof item.createdAt === 'string'
        ? item.createdAt
        : new Date().toISOString(),
  };
}

function getLeadCreator(lead: LeadItem): { name: string; email: string } {
  if (lead.createdByName || lead.createdByEmail) {
    return {
      name: lead.createdByName || lead.createdByEmail || 'Unknown',
      email: lead.createdByEmail || '',
    };
  }
  const match = lead.notes?.match(/\[Created by:\s*([^\]]+)\]/i);
  if (match?.[1]) {
    return { name: match[1].trim(), email: '' };
  }
  return {
    name: lead.assignedTo || '—',
    email: '',
  };
}

function mapRawPartner(item: Record<string, unknown>): PartnerRecord {
  const rawType = String(item.type || item.company || '').toLowerCase();
  const type: 'Individual' | 'Company' =
    rawType === 'individual' ? 'Individual' : 'Company';
  return {
    id: String(item.id),
    name: String(item.name || 'Partner'),
    company: typeof item.company === 'string' ? item.company : undefined,
    type,
    email: String(item.email || 'partner@digitalbros.com'),
    phone: String(item.phone || '+91 98111 22233'),
    commissionPct: Number(item.commissionPct) || 0,
    status: String(item.status || 'Active'),
  };
}

function mapRawProposal(item: Record<string, unknown>): ProposalRecord {
  return {
    id: String(item.id),
    leadId: typeof item.leadId === 'string' ? item.leadId : null,
    leadName: String(item.leadName || item.clientName || item.title || 'Lead'),
    mail: String(item.mail || item.email || '—'),
    value: Number(item.value) || 0,
    stage: String(item.stage || 'Proposal'),
    status: String(item.status || 'Pending'),
    uploadedOn: String(
      item.uploadedOn ||
        (typeof item.createdAt === 'string'
          ? item.createdAt.split('T')[0]
          : new Date().toISOString().split('T')[0])
    ),
    proposalFile: String(item.proposalFile || 'proposal_v1.pdf'),
  };
}

function mapRawCampaign(item: Record<string, unknown>): CampaignRecord {
  const leadsCount = Number(item.leadsGenerated) || 0;
  const budgetVal = Number(item.budget) || 0;
  const fallbackSent =
    Number(item.totalSent) ||
    (leadsCount > 0 ? leadsCount * 10 : budgetVal > 0 ? 100 : 120);
  return {
    id: String(item.id),
    title: String(item.title || item.name || 'Campaign'),
    channel: typeof item.channel === 'string' ? item.channel : 'WhatsApp',
    budget: budgetVal,
    date: String(
      item.date ||
        (typeof item.createdAt === 'string'
          ? item.createdAt.split('T')[0]
          : new Date().toISOString().split('T')[0])
    ),
    totalSent: fallbackSent,
    opened: Number(item.opened) || Math.max(1, Math.round(fallbackSent * 0.35)),
    replied:
      Number(item.replied) ||
      (leadsCount > 0 ? leadsCount : Math.max(1, Math.round(fallbackSent * 0.1))),
    status: String(item.status || 'Active'),
  };
}

function mapRawFollowUp(item: Record<string, unknown>): FollowUpRecord {
  const rawDue = String(
    item.dueDate ||
      item.scheduledAt ||
      new Date().toISOString().split('T')[0]
  );
  const statusVal = String(item.status || 'Pending');
  const todayStr = new Date().toISOString().split('T')[0];

  let bucket: FollowUpRecord['bucket'] = 'today';
  if (
    statusVal.toLowerCase() === 'completed' ||
    statusVal.toLowerCase() === 'done'
  ) {
    bucket = 'completed';
  } else if (rawDue < todayStr) {
    bucket = 'overdue';
  } else if (rawDue === todayStr) {
    bucket = 'today';
  } else {
    bucket = 'this_week';
  }

  return {
    id: String(item.id),
    title: String(item.title || item.notes || 'Follow-up touchpoint'),
    leadName: String(item.leadName || 'General Lead'),
    channel: typeof item.channel === 'string' ? item.channel : 'Call',
    dueDate: rawDue,
    bucket,
    status: statusVal,
  };
}

function mapRawTeamMember(item: Record<string, unknown>): MemberRecord {
  return {
    id: String(item.id),
    name: String(item.name || 'Team Member'),
    email: String(item.email || '—'),
    role: String(item.role || 'Team Member'),
    department:
      typeof item.department === 'string' ? item.department : undefined,
    phone:
      typeof item.phone === 'string' && item.phone.trim()
        ? item.phone.trim()
        : '—',
    status: String(item.status || 'Active'),
    crm: String(item.crmAccess || item.crm || 'All CRMs'),
  };
}

function getStageBadgeClass(stage: LeadStage): string {
  switch (stage) {
    case 'Won':
      return 'bg-emerald-50 text-emerald-700';
    case 'Lost':
      return 'bg-rose-50 text-rose-700';
    case 'Proposal':
      return 'bg-amber-50 text-amber-700';
    case 'Qualified':
      return 'bg-purple-50 text-purple-700';
    case 'Negotiation':
      return 'bg-orange-50 text-orange-700';
    default:
      return 'bg-blue-50 text-blue-700';
  }
}

function SalesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | LeadStage>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');

  const [currentUser, setCurrentUser] = useState<CurrentUserInfo>({
    name: 'Abhay kumar singh',
    email: 'abhaysingh90061@gmail.com',
    role: 'Super Admin',
    phone: '+91 90061 77968',
  });

  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [loadingSalesTabs, setLoadingSalesTabs] = useState(false);
  const [salesError, setSalesError] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [savingLead, setSavingLead] = useState(false);
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);

  const [partners, setPartners] = useState<PartnerRecord[]>([]);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpRecord[]>([]);

  const [modalType, setModalType] = useState<
    null | 'lead' | 'partner' | 'proposal' | 'campaign' | 'followup'
  >(null);
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [editingProposalId, setEditingProposalId] = useState<string | null>(null);
  const [proposalStatusInput, setProposalStatusInput] =
    useState<ProposalStatus>('Sent');

  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');
  const [leadCompany, setLeadCompany] = useState('');
  const [leadValue, setLeadValue] = useState('');
  const [leadSource, setLeadSource] = useState('Website');
  const [leadNotes, setLeadNotes] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const fetchLeadsFromDb = useCallback(async () => {
    setLoadingLeads(true);
    setLeadError(null);
    try {
      const res = await fetch('/api/leads', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load leads.');
      }

      const rawList: Array<Record<string, unknown>> = Array.isArray(data.leads)
        ? data.leads
        : [];

      setLeads(rawList.map(mapRawLead));
    } catch (err: unknown) {
      setLeadError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch leads from database.'
      );
    } finally {
      setLoadingLeads(false);
    }
  }, []);

  const fetchSalesCollectionsFromDb = useCallback(async () => {
    setLoadingSalesTabs(true);
    setSalesError(null);
    try {
      const res = await fetch('/api/sales', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load sales records.');
      }

      const rawPartners = Array.isArray(data.partners) ? data.partners : [];
      const rawProposals = Array.isArray(data.proposals) ? data.proposals : [];
      const rawCampaigns = Array.isArray(data.campaigns) ? data.campaigns : [];
      const rawFollowUps = Array.isArray(data.followUps) ? data.followUps : [];

      setPartners(rawPartners.map(mapRawPartner));
      setProposals(rawProposals.map(mapRawProposal));
      setCampaigns(rawCampaigns.map(mapRawCampaign));
      setFollowUps(rawFollowUps.map(mapRawFollowUp));
    } catch (err: unknown) {
      setSalesError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch sales records from PostgreSQL.'
      );
    } finally {
      setLoadingSalesTabs(false);
    }
  }, []);

  const fetchTeamFromDb = useCallback(async (queryText = '') => {
    setLoadingTeam(true);
    setTeamError(null);
    try {
      const trimmed = queryText.trim();
      const url = trimmed
        ? `/api/team?q=${encodeURIComponent(trimmed)}`
        : '/api/team';
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load team members.');
      }

      const rawUsers: Array<Record<string, unknown>> = Array.isArray(data.users)
        ? data.users
        : [];
      setMembers(rawUsers.map(mapRawTeamMember));
    } catch (err: unknown) {
      setTeamError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch team members from PostgreSQL.'
      );
    } finally {
      setLoadingTeam(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('kyvo_current_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (parsed?.name) {
          setCurrentUser({
            name: parsed.name,
            email: parsed.email || 'member@digitalbros.com',
            role: parsed.role || 'Team Member',
            phone: parsed.phone || '+91 90061 77968',
          });
        }
      }
    } catch {}

    fetchLeadsFromDb();
    fetchSalesCollectionsFromDb();
  }, [fetchLeadsFromDb, fetchSalesCollectionsFromDb]);

  useEffect(() => {
    if (activeTab !== 'team') return;
    fetchTeamFromDb(search);
  }, [activeTab, search, fetchTeamFromDb]);

  const syncedProposals: ProposalRecord[] = React.useMemo(() => {
    const today = new Date().toISOString().split('T')[0];

    const fromPipelineLeads: ProposalRecord[] = leads
      .filter((l) => l.stage === 'Proposal')
      .map((lead) => {
        const existingMatch = proposals.find(
          (p) =>
            p.leadId === lead.id ||
            p.leadName.trim().toLowerCase() === lead.name.trim().toLowerCase()
        );

        return {
          id: existingMatch?.id || `lead-prop-${lead.id}`,
          leadId: lead.id,
          leadName: lead.name,
          mail: lead.email || '—',
          value: lead.value || existingMatch?.value || 0,
          stage: lead.stage,
          status: existingMatch?.status || 'Pending',
          uploadedOn:
            existingMatch?.uploadedOn ||
            (lead.createdAt ? lead.createdAt.split('T')[0] : today),
          proposalFile: existingMatch?.proposalFile || 'Not uploaded yet',
        };
      });

    const extraManualProposals = proposals.filter((p) => {
      if (p.leadId) {
        const matchedLead = leads.find((l) => l.id === p.leadId);
        if (matchedLead && matchedLead.stage === 'Proposal') {
          return false;
        }
      }
      const alreadyInPipeline = fromPipelineLeads.some(
        (pl) =>
          pl.leadName.trim().toLowerCase() === p.leadName.trim().toLowerCase()
      );
      return !alreadyInPipeline;
    });

    return [...fromPipelineLeads, ...extraManualProposals];
  }, [leads, proposals]);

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

  const goToTab = (tab: string) => {
    setSearch('');
    router.push(`/dashboard/sales?tab=${tab}`);
  };

  const openModal = (
    type: NonNullable<typeof modalType>,
    defaults: [string, string, string, string] = ['', '', '', '']
  ) => {
    setModalError(null);
    setEditingLeadId(null);
    setEditingProposalId(null);
    setProposalStatusInput('Sent');
    setF1(defaults[0]);
    setF2(defaults[1]);
    setF3(defaults[2]);
    setF4(defaults[3]);
    setLeadCompany('');
    setLeadValue('');
    setLeadSource('Website');
    setLeadNotes('');
    setModalType(type);
  };

  const openEditLeadModal = (lead: LeadItem) => {
    setModalError(null);
    setEditingLeadId(lead.id);
    setEditingProposalId(null);
    setF1(lead.name);
    setF2(lead.email || '');
    setF3(lead.stage);
    setF4(lead.phone || '');
    setLeadCompany(lead.company || '');
    setLeadValue(lead.value ? String(lead.value) : '');
    setLeadSource(lead.source || 'Website');
    setLeadNotes(lead.notes || '');
    setModalType('lead');
  };

  const openEditProposalModal = (item: ProposalRecord) => {
    setModalError(null);
    setEditingLeadId(null);
    setEditingProposalId(item.id.startsWith('lead-prop-') ? null : item.id);
    setF1(item.leadName);
    setF2(item.mail === '—' ? '' : item.mail);
    setF3(item.stage || 'Proposal');
    setF4(
      item.proposalFile === 'Not uploaded yet'
        ? 'proposal_v1.pdf'
        : item.proposalFile
    );
    setProposalStatusInput((item.status as ProposalStatus) || 'Sent');
    setModalType('proposal');
  };

  const handleProposalStatusInlineChange = async (
    item: ProposalRecord,
    nextStatus: ProposalStatus
  ) => {
    const today = new Date().toISOString().split('T')[0];
    setSalesError(null);
    try {
      const existingInDb = proposals.find(
        (p) =>
          p.id === item.id ||
          (item.leadId && p.leadId === item.leadId) ||
          p.leadName.trim().toLowerCase() === item.leadName.trim().toLowerCase()
      );

      if (existingInDb && !existingInDb.id.startsWith('lead-prop-')) {
        const res = await fetch('/api/sales', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entity: 'proposal',
            id: existingInDb.id,
            payload: { status: nextStatus },
          }),
        });
        if (!res.ok) throw new Error('Failed to update proposal status.');
      } else {
        const res = await fetch('/api/sales', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entity: 'proposal',
            payload: {
              leadId: item.leadId || null,
              leadName: item.leadName,
              mail: item.mail,
              value: item.value || 0,
              stage: item.stage,
              status: nextStatus,
              uploadedOn: item.uploadedOn || today,
              proposalFile:
                item.proposalFile === 'Not uploaded yet'
                  ? 'proposal_v1.pdf'
                  : item.proposalFile,
            },
          }),
        });
        if (!res.ok) throw new Error('Failed to save proposal status.');
      }

      await fetchSalesCollectionsFromDb();
    } catch (err: unknown) {
      setSalesError(
        err instanceof Error ? err.message : 'Unable to update proposal status.'
      );
    }
  };

  const handleDeleteProposal = async (item: ProposalRecord) => {
    setSalesError(null);
    try {
      const existingInDb = proposals.find(
        (p) =>
          p.id === item.id ||
          (item.leadId && p.leadId === item.leadId) ||
          p.leadName.trim().toLowerCase() === item.leadName.trim().toLowerCase()
      );
      if (existingInDb && !existingInDb.id.startsWith('lead-prop-')) {
        const res = await fetch(
          `/api/sales?entity=proposal&id=${encodeURIComponent(existingInDb.id)}`,
          { method: 'DELETE' }
        );
        if (!res.ok) throw new Error('Failed to delete proposal.');
      }

      const linkedLead = leads.find(
        (l) =>
          (item.leadId && l.id === item.leadId) ||
          (l.stage === 'Proposal' &&
            l.name.trim().toLowerCase() === item.leadName.trim().toLowerCase())
      );

      if (linkedLead && linkedLead.stage === 'Proposal') {
        const leadRes = await fetch(`/api/leads/${linkedLead.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stage: 'Qualified' }),
        });
        if (leadRes.ok) {
          setLeads((prev) =>
            prev.map((l) =>
              l.id === linkedLead.id ? { ...l, stage: 'Qualified' } : l
            )
          );
        }
      }

      await fetchSalesCollectionsFromDb();
    } catch (err: unknown) {
      setSalesError(
        err instanceof Error ? err.message : 'Unable to delete proposal.'
      );
    }
  };

  const handleDeletePartner = async (id: string) => {
    setSalesError(null);
    try {
      const res = await fetch(
        `/api/sales?entity=partner&id=${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) throw new Error('Failed to delete partner.');
      await fetchSalesCollectionsFromDb();
    } catch (err: unknown) {
      setSalesError(
        err instanceof Error ? err.message : 'Unable to delete partner.'
      );
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    setSalesError(null);
    try {
      const res = await fetch(
        `/api/sales?entity=campaign&id=${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) throw new Error('Failed to delete campaign.');
      await fetchSalesCollectionsFromDb();
    } catch (err: unknown) {
      setSalesError(
        err instanceof Error ? err.message : 'Unable to delete campaign.'
      );
    }
  };

  const handleToggleFollowUpStatus = async (item: FollowUpRecord) => {
    const nextStatus =
      item.status.toLowerCase() === 'completed' ? 'Pending' : 'Completed';
    setSalesError(null);
    try {
      const res = await fetch('/api/sales', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'followup',
          id: item.id,
          payload: { status: nextStatus },
        }),
      });
      if (!res.ok) throw new Error('Failed to update follow-up status.');
      await fetchSalesCollectionsFromDb();
    } catch (err: unknown) {
      setSalesError(
        err instanceof Error ? err.message : 'Unable to update follow-up.'
      );
    }
  };

  const handleDeleteFollowUp = async (id: string) => {
    setSalesError(null);
    try {
      const res = await fetch(
        `/api/sales?entity=followup&id=${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) throw new Error('Failed to delete follow-up.');
      await fetchSalesCollectionsFromDb();
    } catch (err: unknown) {
      setSalesError(
        err instanceof Error ? err.message : 'Unable to delete follow-up.'
      );
    }
  };

  const handleStageChange = async (leadId: string, nextStage: LeadStage) => {
    setUpdatingLeadId(leadId);
    setLeadError(null);
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: nextStage }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update lead stage.');
      }

      const updatedStage = normalizeLeadStage(data.lead?.stage || nextStage);
      setLeads((prev) =>
        prev.map((item) =>
          item.id === leadId ? { ...item, stage: updatedStage } : item
        )
      );
    } catch (err: unknown) {
      setLeadError(
        err instanceof Error ? err.message : 'Unable to update lead stage.'
      );
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    setUpdatingLeadId(leadId);
    setLeadError(null);
    try {
      const res = await fetch(`/api/leads/${leadId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete lead.');
      }
      setLeads((prev) => prev.filter((item) => item.id !== leadId));
    } catch (err: unknown) {
      setLeadError(
        err instanceof Error ? err.message : 'Unable to delete lead.'
      );
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f1.trim() || !modalType) return;
    setModalError(null);

    const today = new Date().toISOString().split('T')[0];

    if (modalType === 'lead') {
      const stageVal = normalizeLeadStage(f3 || 'New Leads');
      setSavingLead(true);
      try {
        const endpoint = editingLeadId
          ? `/api/leads/${editingLeadId}`
          : '/api/leads';
        const method = editingLeadId ? 'PATCH' : 'POST';

        const res = await fetch(endpoint, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: f1.trim(),
            company: leadCompany.trim() || null,
            email: f2.trim() || null,
            phone: f4.trim() || null,
            value: Number(leadValue) || 0,
            stage: stageVal,
            source: leadSource.trim() || 'Website',
            notes: leadNotes.trim() || null,
            ...(editingLeadId
              ? {}
              : {
                  assignedTo: currentUser.name || null,
                  createdByName: currentUser.name || null,
                  createdByEmail: currentUser.email || null,
                }),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            data.error ||
              (editingLeadId
                ? 'Failed to update lead.'
                : 'Failed to save lead.')
          );
        }

        const formattedLead = mapRawLead(data.lead || {});

        if (editingLeadId) {
          setLeads((prev) =>
            prev.map((item) =>
              item.id === editingLeadId ? formattedLead : item
            )
          );
        } else {
          setLeads((prev) => [formattedLead, ...prev]);
        }

        setEditingLeadId(null);
        setModalType(null);
      } catch (err: unknown) {
        setModalError(
          err instanceof Error
            ? err.message
            : editingLeadId
              ? 'Failed to update lead.'
              : 'Failed to create lead.'
        );
      } finally {
        setSavingLead(false);
      }
      return;
    }

    if (modalType === 'partner') {
      setSavingLead(true);
      try {
        const res = await fetch('/api/sales', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entity: 'partner',
            payload: {
              name: f1.trim(),
              company: f2 === 'Individual' ? 'Individual Partner' : f1.trim(),
              type: f2 === 'Individual' ? 'Individual' : 'Company',
              email: f3.trim() || 'partner@digitalbros.com',
              phone: f4.trim() || '+91 98111 22233',
              commissionPct: 10,
              status: 'Active',
            },
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to save partner.');
        }
        await fetchSalesCollectionsFromDb();
        setModalType(null);
      } catch (err: unknown) {
        setModalError(
          err instanceof Error ? err.message : 'Unable to save partner.'
        );
      } finally {
        setSavingLead(false);
      }
      return;
    }

    if (modalType === 'proposal') {
      const cleanName = f1.trim();
      const cleanEmail = f2.trim();
      const targetStage: LeadStage =
        f3.trim().toLowerCase() === 'won' ? 'Won' : 'Proposal';

      setSavingLead(true);
      try {
        let matchedLead = leads.find(
          (l) =>
            l.name.trim().toLowerCase() === cleanName.toLowerCase() ||
            (cleanEmail &&
              (l.email || '').trim().toLowerCase() === cleanEmail.toLowerCase())
        );

        if (!matchedLead) {
          const createRes = await fetch('/api/leads', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: cleanName,
              email: cleanEmail || null,
              stage: targetStage,
              source: 'Proposal',
              assignedTo: currentUser.name || null,
              createdByName: currentUser.name || null,
              createdByEmail: currentUser.email || null,
              notes: `Created from Proposal tab (${f4.trim() || 'proposal_v1.pdf'})`,
            }),
          });
          const createData = await createRes.json();
          if (!createRes.ok) {
            throw new Error(
              createData.error || 'Failed to sync lead into Pipeline.'
            );
          }
          matchedLead = mapRawLead(createData.lead || {});
          setLeads((prev) => [matchedLead!, ...prev]);
        } else if (matchedLead.stage !== targetStage) {
          const patchRes = await fetch(`/api/leads/${matchedLead.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              stage: targetStage,
              ...(cleanEmail && !matchedLead.email ? { email: cleanEmail } : {}),
            }),
          });
          const patchData = await patchRes.json();
          if (patchRes.ok && patchData.lead) {
            matchedLead = mapRawLead(patchData.lead);
            setLeads((prev) =>
              prev.map((item) =>
                item.id === matchedLead!.id ? matchedLead! : item
              )
            );
          } else {
            matchedLead = { ...matchedLead, stage: targetStage };
            setLeads((prev) =>
              prev.map((item) =>
                item.id === matchedLead!.id ? matchedLead! : item
              )
            );
          }
        }

        const proposalPayload = {
          leadId: matchedLead.id,
          leadName: cleanName,
          clientName: cleanName,
          mail: cleanEmail || matchedLead.email || '—',
          value: matchedLead.value || 0,
          stage: matchedLead.stage,
          status: proposalStatusInput || 'Sent',
          uploadedOn: today,
          proposalFile: f4.trim() || 'proposal_v1.pdf',
        };

        const salesRes = await fetch('/api/sales', {
          method: editingProposalId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            editingProposalId
              ? {
                  entity: 'proposal',
                  id: editingProposalId,
                  payload: proposalPayload,
                }
              : {
                  entity: 'proposal',
                  payload: proposalPayload,
                }
          ),
        });
        const salesData = await salesRes.json();
        if (!salesRes.ok) {
          throw new Error(salesData.error || 'Failed to save proposal.');
        }

        await fetchSalesCollectionsFromDb();
        setEditingProposalId(null);
        setModalType(null);
      } catch (err: unknown) {
        setModalError(
          err instanceof Error
            ? err.message
            : 'Unable to save and sync proposal.'
        );
      } finally {
        setSavingLead(false);
      }
      return;
    }

    if (modalType === 'campaign') {
      setSavingLead(true);
      try {
        const sentCount = Number(f3) || 120;
        const res = await fetch('/api/sales', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entity: 'campaign',
            payload: {
              title: f1.trim(),
              name: f1.trim(),
              channel: 'WhatsApp',
              budget: sentCount * 10,
              leadsGenerated: 12,
              date: f2.trim() || today,
              totalSent: sentCount,
              opened: Math.max(1, Math.round(sentCount * 0.35)),
              replied: Math.max(1, Math.round(sentCount * 0.1)),
              status: 'Active',
            },
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to create campaign.');
        }
        await fetchSalesCollectionsFromDb();
        setModalType(null);
      } catch (err: unknown) {
        setModalError(
          err instanceof Error ? err.message : 'Unable to save campaign.'
        );
      } finally {
        setSavingLead(false);
      }
      return;
    }

    if (modalType === 'followup') {
      setSavingLead(true);
      try {
        const res = await fetch('/api/sales', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entity: 'followup',
            payload: {
              title: f1.trim(),
              notes: f1.trim(),
              leadName: f2.trim() || 'General Lead',
              channel: f4.trim() || 'Call',
              dueDate: f3.trim() || today,
              scheduledAt: f3.trim() || today,
              status: 'Pending',
            },
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to create follow-up.');
        }
        await fetchSalesCollectionsFromDb();
        setModalType(null);
      } catch (err: unknown) {
        setModalError(
          err instanceof Error ? err.message : 'Unable to save follow-up.'
        );
      } finally {
        setSavingLead(false);
      }
    }
  };

  const renderSharedModal = () => {
    if (!modalType) return null;

    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center gap-2.5 mb-4">
            <img
              src="/digital-bros-logo.png"
              alt="Digital Bros"
              className="w-7 h-7 rounded-md object-cover shrink-0 bg-black"
            />
            <h2 className="text-lg font-bold text-slate-900">
              {modalType === 'lead'
                ? editingLeadId
                  ? 'Digital Bros · Edit Lead Details'
                  : 'Digital Bros · Add New Lead'
                : modalType === 'partner'
                  ? 'Digital Bros · Add Partner'
                  : modalType === 'proposal'
                    ? editingProposalId
                      ? 'Digital Bros · Update Proposal'
                      : 'Digital Bros · Add Proposal'
                    : modalType === 'campaign'
                      ? 'Digital Bros · New Campaign'
                      : 'Digital Bros · Create Follow Up'}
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
                {modalType === 'lead' ? 'Lead Name' : 'Name / Title'}
              </label>
              <input
                type="text"
                required
                placeholder={modalType === 'lead' ? 'e.g. Rahul Sharma' : ''}
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                className="w-full border rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            {modalType === 'lead' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      placeholder="rahul@company.com"
                      value={f2}
                      onChange={(e) => setF2(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      placeholder="+91 98765 43210"
                      value={f4}
                      onChange={(e) => setF4(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Company
                    </label>
                    <input
                      type="text"
                      placeholder="Optional"
                      value={leadCompany}
                      onChange={(e) => setLeadCompany(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Deal Value (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="50000"
                      value={leadValue}
                      onChange={(e) => setLeadValue(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Pipeline Stage
                    </label>
                    <select
                      value={f3 || 'New Leads'}
                      onChange={(e) => setF3(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                    >
                      <option value="New Leads">New Leads</option>
                      <option value="Qualified">Qualified</option>
                      <option value="Proposal">Proposal</option>
                      <option value="Negotiation">Negotiation</option>
                      <option value="Won">Won</option>
                      <option value="Lost">Lost</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Lead Source
                    </label>
                    <select
                      value={leadSource}
                      onChange={(e) => setLeadSource(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                    >
                      <option value="Website">Website</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Referral">Referral</option>
                      <option value="Cold Outreach">Cold Outreach</option>
                      <option value="Campaign">Campaign</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Notes / Requirements
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Add lead notes or requirements..."
                    value={leadNotes}
                    onChange={(e) => setLeadNotes(e.target.value)}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </>
            ) : (
              <>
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Phone / File / Channel
                    </label>
                    <input
                      type="text"
                      value={f4}
                      onChange={(e) => setF4(e.target.value)}
                      className="w-full border rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                  {modalType === 'proposal' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Proposal Status
                      </label>
                      <select
                        value={proposalStatusInput}
                        onChange={(e) =>
                          setProposalStatusInput(e.target.value as ProposalStatus)
                        }
                        className="w-full border rounded-xl px-3.5 py-2 text-sm bg-white"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Sent">Sent</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setModalType(null);
                  setEditingLeadId(null);
                  setEditingProposalId(null);
                  setModalError(null);
                }}
                className="px-4 py-2 text-sm border rounded-xl text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingLead}
                className="px-4 py-2 text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white rounded-xl cursor-pointer disabled:opacity-50"
              >
                {savingLead
                  ? 'Saving...'
                  : modalType === 'lead' && editingLeadId
                    ? 'Update Lead'
                    : 'Save'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // 1. SALES DASHBOARD
  if (activeTab === 'dashboard') {
    const activeLeadsCount = leads.filter(
      (l) => l.stage !== 'Won' && l.stage !== 'Lost'
    ).length;
    const wonLeads = leads.filter((l) => l.stage === 'Won');
    const wonLeadsCount = wonLeads.length;
    const wonRevenue = wonLeads.reduce(
      (sum, l) => sum + (Number(l.value) || 0),
      0
    );
    const droppedLeadsCount = leads.filter((l) => l.stage === 'Lost').length;
    const individualCount = partners.filter(
      (p) => p.type === 'Individual'
    ).length;
    const companyCount = partners.filter((p) => p.type === 'Company').length;

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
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
                Digital Bros Live Sales Pipeline &amp; Lead Overview
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => goToTab('all-leads')}
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-semibold px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
            >
              All Leads ({leads.length})
            </button>
            <button
              type="button"
              onClick={() => {
                fetchLeadsFromDb();
                fetchSalesCollectionsFromDb();
              }}
              className="bg-white border border-slate-200 text-slate-800 text-sm font-medium px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
            >
              ↻ Refresh
            </button>
            <button
              type="button"
              onClick={() => openModal('lead', ['', '', 'New Leads', ''])}
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
            >
              + New Lead
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div
            onClick={() => goToTab('pipeline')}
            className="bg-white border border-slate-200/80 hover:border-orange-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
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

          <div
            onClick={() => goToTab('won-leads')}
            className="bg-white border border-slate-200/80 hover:border-orange-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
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
            <p className="text-xs text-emerald-700 font-semibold mt-2">
              ₹{wonRevenue.toLocaleString('en-IN')} won value
            </p>
          </div>

          <div
            onClick={() => {
              setStageFilter('Lost');
              goToTab('all-leads');
            }}
            className="bg-white border border-slate-200/80 hover:border-orange-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center">
                  🔽
                </span>
                <span>Lost / Dropped</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {droppedLeadsCount}
            </div>
          </div>

          <div
            onClick={() => goToTab('partners')}
            className="bg-white border border-slate-200/80 hover:border-orange-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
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
              Individual {individualCount} · Company {companyCount}
            </p>
          </div>

          <div
            onClick={() => {
              setStageFilter('All');
              goToTab('all-leads');
            }}
            className="bg-white border border-slate-200/80 hover:border-orange-300 rounded-2xl p-5 shadow-2xs cursor-pointer transition"
          >
            <div className="flex items-center justify-between text-slate-700 text-sm font-semibold mb-3">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center">
                  📣
                </span>
                <span>Total Leads</span>
              </span>
              <span className="text-slate-400 text-xs">↗</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 mb-2">
              {leads.length}
            </div>
            <p className="text-xs text-orange-600 font-medium">
              Click to view all {leads.length} leads →
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center">
                📈
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pipeline Stage Summary
                </h2>
                <p className="text-xs text-slate-400">
                  Digital Bros live lead distribution across stages
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              {PIPELINE_STAGES.map((st) => {
                const count = leads.filter((l) => l.stage === st.title).length;
                const pct =
                  leads.length > 0
                    ? Math.min(100, Math.round((count / leads.length) * 100))
                    : 0;
                return (
                  <div key={st.title}>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-700 font-medium">
                        {st.title}
                      </span>
                      <span className="font-bold text-slate-900">{count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center">
                  ⚡
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Recent Leads
                  </h2>
                  <p className="text-xs text-slate-400">
                    Showing latest 4 of {leads.length} leads
                  </p>
                </div>
              </div>
              {leads.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setStageFilter('All');
                    goToTab('all-leads');
                  }}
                  className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                >
                  View All ({leads.length}) →
                </button>
              )}
            </div>

            {leads.length === 0 ? (
              <div className="flex-1 border border-dashed border-slate-200 rounded-xl flex items-center justify-center p-8 text-center">
                <p className="text-xs text-slate-400">
                  No leads yet. Click &ldquo;+ New Lead&rdquo; to generate your
                  first lead.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {leads.slice(0, 4).map((l) => (
                  <div
                    key={l.id}
                    className="border border-slate-100 rounded-xl p-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">
                        {l.name}
                      </p>
                      <p className="text-slate-500">
                        {l.company ? `${l.company} · ` : ''}
                        {l.phone || l.email || l.source || 'Lead'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <span
                          className={`px-2.5 py-1 rounded-full font-semibold ${getStageBadgeClass(l.stage)}`}
                        >
                          {l.stage}
                        </span>
                        {l.value > 0 && (
                          <p className="font-bold text-slate-800 mt-1">
                            ₹{l.value.toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditLeadModal(l)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {renderSharedModal()}
      </div>
    );
  }

  // ALL LEADS VIEW
  if (activeTab === 'all-leads') {
    const filteredAllLeads = leads
      .filter((l) => {
        const stageMatch = stageFilter === 'All' || l.stage === stageFilter;
        const q = search.trim().toLowerCase();
        const searchMatch =
          !q ||
          l.name.toLowerCase().includes(q) ||
          (l.email || '').toLowerCase().includes(q) ||
          (l.phone || '').toLowerCase().includes(q) ||
          (l.company || '').toLowerCase().includes(q) ||
          (l.createdByName || '').toLowerCase().includes(q) ||
          (l.createdByEmail || '').toLowerCase().includes(q) ||
          (l.assignedTo || '').toLowerCase().includes(q) ||
          l.stage.toLowerCase().includes(q);
        return stageMatch && searchMatch;
      })
      .sort((a, b) =>
        sortOrder === 'newest'
          ? b.createdAt.localeCompare(a.createdAt)
          : a.createdAt.localeCompare(b.createdAt)
      );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            `All Leads (${leads.length})`,
            'Digital Bros complete directory of leads across every stage'
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => goToTab('dashboard')}
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ← Dashboard
            </button>
            <button
              type="button"
              onClick={fetchLeadsFromDb}
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
            >
              ↻ Refresh
            </button>
            <button
              type="button"
              onClick={() => openModal('lead', ['', '', 'New Leads', ''])}
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-xl cursor-pointer"
            >
              + New Lead
            </button>
          </div>
        </div>

        {leadError && (
          <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-3 rounded-xl">
            {leadError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 mb-4">
          {ALL_STAGE_FILTERS.map((st) => {
            const count =
              st === 'All'
                ? leads.length
                : leads.filter((l) => l.stage === st).length;
            const active = stageFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                  active
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search by name, email, phone, company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-full sm:w-72"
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
              <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">LEAD</th>
                <th className="py-3.5 px-5">CONTACT</th>
                <th className="py-3.5 px-5">SOURCE</th>
                <th className="py-3.5 px-5">CREATED BY</th>
                <th className="py-3.5 px-5">VALUE</th>
                <th className="py-3.5 px-5">STAGE</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loadingLeads ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-xs text-slate-400"
                  >
                    Loading all leads...
                  </td>
                </tr>
              ) : filteredAllLeads.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-xs text-slate-400"
                  >
                    No leads match your current filter or search.
                  </td>
                </tr>
              ) : (
                filteredAllLeads.map((item) => {
                  const creator = getLeadCreator(item);
                  return (
                    <tr
                      key={item.id}
                      className="border-b last:border-b-0 text-sm text-slate-700"
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-900">
                          {item.name}
                        </p>
                        {item.company && (
                          <p className="text-xs text-slate-400">
                            {item.company}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-xs">
                        <p>{item.phone || '—'}</p>
                        <p className="text-slate-400">{item.email || '—'}</p>
                      </td>
                      <td className="py-3.5 px-5 text-xs">
                        {item.source || 'Website'}
                      </td>
                      <td className="py-3.5 px-5 text-xs">
                        <p className="font-medium text-slate-900">
                          {creator.name}
                        </p>
                        {creator.email && (
                          <p className="text-slate-400">{creator.email}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-900">
                        ₹{(item.value || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-5">
                        <select
                          disabled={updatingLeadId === item.id}
                          value={item.stage}
                          onChange={(e) =>
                            handleStageChange(
                              item.id,
                              normalizeLeadStage(e.target.value)
                            )
                          }
                          className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium bg-white"
                        >
                          <option value="New Leads">New Leads</option>
                          <option value="Qualified">Qualified</option>
                          <option value="Proposal">Proposal</option>
                          <option value="Negotiation">Negotiation</option>
                          <option value="Won">Won</option>
                          <option value="Lost">Lost</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-5 text-right space-x-3">
                        <button
                          type="button"
                          onClick={() => openEditLeadModal(item)}
                          className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={updatingLeadId === item.id}
                          onClick={() => handleDeleteLead(item.id)}
                          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {renderSharedModal()}
      </div>
    );
  }

  // 2. PIPELINE VIEW
  if (activeTab === 'pipeline') {
    const filteredLeads = leads.filter(
      (l) =>
        l.name.toLowerCase().includes(search.toLowerCase()) ||
        (l.email || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.phone || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.company || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.createdByName || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.createdByEmail || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.assignedTo || '').toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          {renderBrandHeader(
            'Pipeline',
            `Track, edit, and manage Digital Bros leads through sales stages (${leads.length} total leads)`
          )}
          <button
            type="button"
            onClick={() => {
              setStageFilter('All');
              goToTab('all-leads');
            }}
            className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
          >
            View All Leads ({leads.length}) →
          </button>
        </div>

        {leadError && (
          <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-3 rounded-xl">
            {leadError}
          </div>
        )}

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
              onClick={fetchLeadsFromDb}
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
            >
              ↻ Refresh
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-white border border-slate-200 rounded-xl p-1 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-2.5 py-1 rounded-lg text-xs cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-slate-100 font-bold'
                    : 'text-slate-500'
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
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + New Lead
            </button>
          </div>
        </div>

        {loadingLeads ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center text-xs text-slate-400">
            Loading leads from database...
          </div>
        ) : viewMode === 'list' ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-5">LEAD</th>
                  <th className="py-3.5 px-5">CONTACT</th>
                  <th className="py-3.5 px-5">SOURCE</th>
                  <th className="py-3.5 px-5">CREATED BY</th>
                  <th className="py-3.5 px-5">VALUE</th>
                  <th className="py-3.5 px-5">STAGE</th>
                  <th className="py-3.5 px-5 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-12 text-center text-xs text-slate-400"
                    >
                      No leads found. Click &ldquo;+ New Lead&rdquo; to add one.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((item) => {
                    const creator = getLeadCreator(item);
                    return (
                      <tr
                        key={item.id}
                        className="border-b last:border-b-0 text-sm text-slate-700"
                      >
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-slate-900">
                            {item.name}
                          </p>
                          {item.company && (
                            <p className="text-xs text-slate-400">
                              {item.company}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-xs">
                          <p>{item.phone || '—'}</p>
                          <p className="text-slate-400">{item.email || '—'}</p>
                        </td>
                        <td className="py-3.5 px-5 text-xs">
                          {item.source || 'Website'}
                        </td>
                        <td className="py-3.5 px-5 text-xs">
                          <p className="font-medium text-slate-900">
                            {creator.name}
                          </p>
                          {creator.email && (
                            <p className="text-slate-400">{creator.email}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-5 font-semibold text-slate-900">
                          ₹{(item.value || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-5">
                          <select
                            disabled={updatingLeadId === item.id}
                            value={item.stage}
                            onChange={(e) =>
                              handleStageChange(
                                item.id,
                                normalizeLeadStage(e.target.value)
                              )
                            }
                            className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium bg-white"
                          >
                            <option value="New Leads">New Leads</option>
                            <option value="Qualified">Qualified</option>
                            <option value="Proposal">Proposal</option>
                            <option value="Negotiation">Negotiation</option>
                            <option value="Won">Won</option>
                            <option value="Lost">Lost</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-5 text-right space-x-3">
                          <button
                            type="button"
                            onClick={() => openEditLeadModal(item)}
                            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={updatingLeadId === item.id}
                            onClick={() => handleDeleteLead(item.id)}
                            className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {PIPELINE_STAGES.map((st) => {
              const stageItems = filteredLeads.filter(
                (l) => l.stage === st.title
              );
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
                          className="border border-slate-200/80 bg-white rounded-xl p-3.5 space-y-2 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-slate-900">
                                {item.name}
                              </p>
                              {item.company && (
                                <p className="text-xs text-slate-500">
                                  {item.company}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              {item.value > 0 && (
                                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                                  ₹{item.value.toLocaleString('en-IN')}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditLeadModal(item)}
                                className="text-[11px] font-semibold px-2 py-0.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                Edit
                              </button>
                            </div>
                          </div>

                          <div className="text-xs text-slate-500 space-y-0.5">
                            {item.phone && <p>📞 {item.phone}</p>}
                            {item.email && <p>✉️ {item.email}</p>}
                            {item.notes && (
                              <p className="text-[11px] text-slate-400 line-clamp-2 pt-0.5">
                                {item.notes}
                              </p>
                            )}
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                            <select
                              disabled={updatingLeadId === item.id}
                              value={item.stage}
                              onChange={(e) =>
                                handleStageChange(
                                  item.id,
                                  normalizeLeadStage(e.target.value)
                                )
                              }
                              className="border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 cursor-pointer"
                            >
                              <option value="New Leads">New Leads</option>
                              <option value="Qualified">Qualified</option>
                              <option value="Proposal">Proposal</option>
                              <option value="Negotiation">Negotiation</option>
                              <option value="Won">Won</option>
                              <option value="Lost">Lost</option>
                            </select>

                            <button
                              type="button"
                              disabled={updatingLeadId === item.id}
                              onClick={() => handleStageChange(item.id, 'Won')}
                              className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            >
                              Mark Won
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {renderSharedModal()}
      </div>
    );
  }

  // 3. WON LEADS VIEW
  if (activeTab === 'won-leads') {
    const wonList = leads
      .filter(
        (l) =>
          l.stage === 'Won' &&
          (l.name.toLowerCase().includes(search.toLowerCase()) ||
            (l.email || '').toLowerCase().includes(search.toLowerCase()) ||
            (l.phone || '').toLowerCase().includes(search.toLowerCase()))
      )
      .sort((a, b) =>
        sortOrder === 'newest'
          ? b.createdAt.localeCompare(a.createdAt)
          : a.createdAt.localeCompare(b.createdAt)
      );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Won Leads',
            'Digital Bros leads that have already been won'
          )}
          <button
            type="button"
            onClick={fetchLeadsFromDb}
            className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
          >
            ↻ Refresh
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
            onClick={() =>
              setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
            }
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer"
          >
            ≡ {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">NAME</th>
                <th className="py-3.5 px-5">EMAIL</th>
                <th className="py-3.5 px-5">SOURCE</th>
                <th className="py-3.5 px-5">PHONE NUMBER</th>
                <th className="py-3.5 px-5">VALUE</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {wonList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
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
                    <td className="py-3.5 px-5">{item.email || '—'}</td>
                    <td className="py-3.5 px-5">{item.source || 'Website'}</td>
                    <td className="py-3.5 px-5">{item.phone || '—'}</td>
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      ₹{(item.value || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        Won
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditLeadModal(item)}
                        className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                      >
                        Edit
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

  // 4. PARTNERS VIEW (PostgreSQL via /api/sales)
  if (activeTab === 'partners') {
    const filtered = partners.filter(
      (p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.email.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Partners',
            'Manage Digital Bros channel partners, agencies, and referral affiliates in PostgreSQL'
          )}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchSalesCollectionsFromDb}
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2.5 rounded-xl cursor-pointer"
            >
              ↻ Refresh
            </button>
            <button
              type="button"
              onClick={() => openModal('partner', ['', 'Company', '', ''])}
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Partner
            </button>
          </div>
        </div>

        {salesError && (
          <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-3 rounded-xl">
            {salesError}
          </div>
        )}

        <div className="mb-6">
          <input
            type="text"
            placeholder="Search partners..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-10 min-h-[320px] flex items-center justify-center shadow-2xs">
          {loadingSalesTabs ? (
            <p className="text-xs text-slate-400">
              Loading partners from PostgreSQL...
            </p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-slate-400">
              No partners added yet. Click &ldquo;+ Add Partner&rdquo; to create
              one.
            </p>
          ) : (
            <div className="w-full space-y-3">
              {filtered.map((p) => (
                <div
                  key={p.id}
                  className="border border-slate-100 rounded-xl p-4 flex items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">
                      {p.type} • {p.email} • {p.phone}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                      {p.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeletePartner(p.id)}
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

  // 5. PROPOSAL VIEW (PostgreSQL via /api/sales + /api/leads sync)
  if (activeTab === 'proposal') {
    const filteredProposals = syncedProposals.filter(
      (item) =>
        item.leadName.toLowerCase().includes(search.toLowerCase()) ||
        item.mail.toLowerCase().includes(search.toLowerCase()) ||
        item.proposalFile.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Proposal',
            'Digital Bros proposals synced with pipeline leads and stored in PostgreSQL'
          )}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                fetchLeadsFromDb();
                fetchSalesCollectionsFromDb();
              }}
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2.5 rounded-xl cursor-pointer"
            >
              ↻ Sync Pipeline
            </button>
            <button
              type="button"
              onClick={() =>
                openModal('proposal', ['', '', 'Proposal', 'proposal_v1.pdf'])
              }
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Proposal
            </button>
          </div>
        </div>

        {salesError && (
          <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-3 rounded-xl">
            {salesError}
          </div>
        )}

        <div className="mb-6">
          <input
            type="text"
            placeholder="Search lead or proposal..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">LEAD NAME</th>
                <th className="py-3.5 px-5">MAIL</th>
                <th className="py-3.5 px-5">STAGE</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5">UPLOADED ON</th>
                <th className="py-3.5 px-5">PROPOSAL</th>
                <th className="py-3.5 px-5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {loadingSalesTabs ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-xs text-slate-400"
                  >
                    Loading proposals from PostgreSQL...
                  </td>
                </tr>
              ) : filteredProposals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="text-5xl mb-3">🗂️</div>
                    <p className="text-sm text-slate-400">
                      No proposals yet. Move a lead to Proposal stage in Pipeline
                      or click Add Proposal.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredProposals.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {item.leadName}
                    </td>
                    <td className="py-3.5 px-5">{item.mail}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                        {item.stage}
                      </span>
                    </td>
                    <td className="py-3.5 px-5">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          handleProposalStatusInlineChange(
                            item,
                            e.target.value as ProposalStatus
                          )
                        }
                        className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold bg-white text-slate-800 cursor-pointer"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Sent">Sent</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-5">{item.uploadedOn}</td>
                    <td className="py-3.5 px-5 text-orange-600 font-medium">
                      {item.proposalFile}
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-3">
                      <button
                        type="button"
                        onClick={() => openEditProposalModal(item)}
                        className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                      >
                        Update
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProposal(item)}
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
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

  // 6. CAMPAIGNS VIEW (PostgreSQL via /api/sales)
  if (activeTab === 'campaigns') {
    const filtered = campaigns.filter((c) =>
      c.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {renderBrandHeader(
            'Campaigns',
            'Create, manage, and monitor all Digital Bros campaigns in PostgreSQL'
          )}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchSalesCollectionsFromDb}
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2.5 rounded-xl cursor-pointer"
            >
              ↻ Refresh
            </button>
            <button
              type="button"
              onClick={() => openModal('campaign', ['', '2026-12-10', '100', ''])}
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + New Campaign
            </button>
          </div>
        </div>

        {salesError && (
          <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-3 rounded-xl">
            {salesError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="Search campaign..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">CAMPAIGN TITLE</th>
                <th className="py-3.5 px-5">DATE</th>
                <th className="py-3.5 px-5">TOTAL SENT</th>
                <th className="py-3.5 px-5">OPENED</th>
                <th className="py-3.5 px-5">REPLIED</th>
                <th className="py-3.5 px-5">STATUS</th>
                <th className="py-3.5 px-5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {loadingSalesTabs ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-xs text-slate-400"
                  >
                    Loading campaigns from PostgreSQL...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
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
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteCampaign(item.id)}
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

  // 7. FOLLOW-UPS VIEW (PostgreSQL via /api/sales)
  if (activeTab === 'follow-ups') {
    const filtered = followUps.filter(
      (f) =>
        f.title.toLowerCase().includes(search.toLowerCase()) ||
        f.leadName.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {renderBrandHeader(
            'Follow - Ups',
            'Stay on top of Digital Bros follow-ups in PostgreSQL and never miss a touchpoint'
          )}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchSalesCollectionsFromDb}
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2.5 rounded-xl cursor-pointer"
            >
              ↻ Refresh
            </button>
            <button
              type="button"
              onClick={() =>
                openModal('followup', ['', '', '2026-12-10', 'Call'])
              }
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Create Follow Up
            </button>
          </div>
        </div>

        {salesError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-3 rounded-xl">
            {salesError}
          </div>
        )}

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
            Scheduled Follow-ups
          </h2>
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <input
              type="text"
              placeholder="Search follow-ups..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm w-64"
            />
          </div>

          {loadingSalesTabs ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Loading follow-ups from PostgreSQL...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No follow-ups match the current filters.
            </div>
          ) : (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="border border-slate-100 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">
                      {item.leadName} • {item.channel || 'Call'} • {item.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500">
                      {item.dueDate}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleFollowUpStatus(item)}
                      className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      {item.status.toLowerCase() === 'completed'
                        ? 'Reopen'
                        : 'Complete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFollowUp(item.id)}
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

  // 8. TEAM MANAGEMENT VIEW (PostgreSQL via /api/team)
  return (
    <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        {renderBrandHeader(
          'Team Management',
          'Digital Bros sales team members and CRM access from PostgreSQL'
        )}
        <button
          type="button"
          onClick={() => fetchTeamFromDb(search)}
          className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
        >
          ↻ Refresh
        </button>
      </div>

      {teamError && (
        <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-3 rounded-xl">
          {teamError}
        </div>
      )}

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
            <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <th className="py-3.5 px-5">MEMBER</th>
              <th className="py-3.5 px-5">CRM</th>
              <th className="py-3.5 px-5">ROLE</th>
              <th className="py-3.5 px-5">PHONE</th>
              <th className="py-3.5 px-5">STATUS</th>
            </tr>
          </thead>
          <tbody>
            {loadingTeam ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-12 text-center text-xs text-slate-400"
                >
                  Loading team members from PostgreSQL...
                </td>
              </tr>
            ) : members.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-12 text-center text-xs text-slate-400"
                >
                  No team members match your search.
                </td>
              </tr>
            ) : (
              members.map((m) => (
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

export default function SalesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 bg-[#f7f5f2] min-h-screen p-8 text-sm text-slate-400">
          Loading Digital Bros Sales workspace...
        </div>
      }
    >
      <SalesContent />
    </Suspense>
  );
}