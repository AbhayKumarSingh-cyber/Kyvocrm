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
  notes: string | null;
  nextFollowUp: string | null;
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

type ProposalStatus = 'Pending' | 'Sent' | 'Accepted' | 'Rejected';

type ProposalRecord = {
  id: string;
  leadId?: string;
  leadName: string;
  mail: string;
  stage: string;
  status: ProposalStatus | string;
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

const STORAGE_KEYS = {
  partners: 'kyvo_sales_partners_v1',
  proposals: 'kyvo_sales_proposals_v1',
  campaigns: 'kyvo_sales_campaigns_v1',
  followUps: 'kyvo_sales_followups_v1',
};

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
  const found = valid.find((s) => s.toLowerCase() === stage.trim().toLowerCase());
  return found || 'New Leads';
}

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function mapRawLead(item: Record<string, unknown>): LeadItem {
  return {
    id: String(item.id),
    name: String(item.name || 'Unnamed Lead'),
    company: typeof item.company === 'string' ? item.company : null,
    email: typeof item.email === 'string' ? item.email : null,
    phone: typeof item.phone === 'string' ? item.phone : null,
    value: typeof item.value === 'number' ? item.value : Number(item.value) || 0,
    stage: normalizeLeadStage(typeof item.stage === 'string' ? item.stage : 'New Leads'),
    source: typeof item.source === 'string' ? item.source : 'Website',
    assignedTo: typeof item.assignedTo === 'string' ? item.assignedTo : null,
    notes: typeof item.notes === 'string' ? item.notes : null,
    nextFollowUp:
      typeof item.nextFollowUp === 'string' ? item.nextFollowUp : null,
    createdAt:
      typeof item.createdAt === 'string'
        ? item.createdAt
        : new Date().toISOString(),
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
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [savingLead, setSavingLead] = useState(false);
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);

  const [partners, setPartners] = useState<PartnerRecord[]>(() =>
    readStorage<PartnerRecord[]>(STORAGE_KEYS.partners, [])
  );
  const [proposals, setProposals] = useState<ProposalRecord[]>(() =>
    readStorage<ProposalRecord[]>(STORAGE_KEYS.proposals, [])
  );
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>(() =>
    readStorage<CampaignRecord[]>(STORAGE_KEYS.campaigns, [])
  );
  const [followUps, setFollowUps] = useState<FollowUpRecord[]>(() =>
    readStorage<FollowUpRecord[]>(STORAGE_KEYS.followUps, [])
  );

  useEffect(() => {
    writeStorage(STORAGE_KEYS.partners, partners);
  }, [partners]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.proposals, proposals);
  }, [proposals]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.campaigns, campaigns);
  }, [campaigns]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.followUps, followUps);
  }, [followUps]);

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
        err instanceof Error ? err.message : 'Unable to fetch leads from database.'
      );
    } finally {
      setLoadingLeads(false);
    }
  }, []);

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
    fetchLeadsFromDb();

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
  }, [activeTab, fetchLeadsFromDb]);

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
        (pl) => pl.leadName.trim().toLowerCase() === p.leadName.trim().toLowerCase()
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
      .slice(0, 2) || 'AK';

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
    setEditingProposalId(item.leadId ? `prop-${item.leadId}` : item.id);
    setF1(item.leadName);
    setF2(item.mail === '—' ? '' : item.mail);
    setF3(item.stage || 'Proposal');
    setF4(
      item.proposalFile === 'Not uploaded yet' ? 'proposal_v1.pdf' : item.proposalFile
    );
    setProposalStatusInput((item.status as ProposalStatus) || 'Sent');
    setModalType('proposal');
  };

  const handleProposalStatusInlineChange = (
    item: ProposalRecord,
    nextStatus: ProposalStatus
  ) => {
    const today = new Date().toISOString().split('T')[0];
    setProposals((prev) => {
      const idx = prev.findIndex(
        (p) =>
          p.id === item.id ||
          (item.leadId && p.leadId === item.leadId) ||
          p.leadName.trim().toLowerCase() === item.leadName.trim().toLowerCase()
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          leadId: item.leadId || copy[idx].leadId,
          leadName: item.leadName,
          mail: item.mail,
          stage: item.stage,
          status: nextStatus,
          uploadedOn: copy[idx].uploadedOn || item.uploadedOn || today,
          proposalFile:
            copy[idx].proposalFile || item.proposalFile || 'proposal_v1.pdf',
        };
        return copy;
      }
      return [
        {
          id: item.id,
          leadId: item.leadId,
          leadName: item.leadName,
          mail: item.mail,
          stage: item.stage,
          status: nextStatus,
          uploadedOn: item.uploadedOn || today,
          proposalFile:
            item.proposalFile === 'Not uploaded yet'
              ? 'proposal_v1.pdf'
              : item.proposalFile,
        },
        ...prev,
      ];
    });
  };

  const handleDeleteProposal = (item: ProposalRecord) => {
    setProposals((prev) =>
      prev.filter(
        (p) =>
          p.id !== item.id &&
          !(item.leadId && p.leadId === item.leadId) &&
          p.leadName.trim().toLowerCase() !== item.leadName.trim().toLowerCase()
      )
    );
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
            ...(editingLeadId ? {} : { assignedTo: currentUser.name || null }),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            data.error ||
              (editingLeadId ? 'Failed to update lead.' : 'Failed to save lead.')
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
      setModalType(null);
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

        const record: ProposalRecord = {
          id: editingProposalId || `prop-${Date.now()}`,
          leadId: matchedLead.id,
          leadName: cleanName,
          mail: cleanEmail || matchedLead.email || '—',
          stage: matchedLead.stage,
          status: proposalStatusInput || 'Sent',
          uploadedOn: today,
          proposalFile: f4.trim() || 'proposal_v1.pdf',
        };

        setProposals((prev) => {
          const existsIdx = prev.findIndex(
            (p) =>
              p.id === record.id ||
              (record.leadId && p.leadId === record.leadId) ||
              p.leadName.trim().toLowerCase() === record.leadName.trim().toLowerCase()
          );
          if (existsIdx >= 0) {
            const copy = [...prev];
            copy[existsIdx] = { ...copy[existsIdx], ...record };
            return copy;
          }
          return [record, ...prev];
        });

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

  const renderSharedModal = () => {
    if (!modalType) return null;

    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl border shadow-lg w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            {modalType === 'lead'
              ? editingLeadId
                ? 'Edit Lead Details'
                : 'Add New Lead'
              : modalType === 'partner'
                ? 'Add Partner'
                : modalType === 'proposal'
                  ? editingProposalId
                    ? 'Update Proposal'
                    : 'Add Proposal'
                  : modalType === 'campaign'
                    ? 'New Campaign'
                    : 'Create Follow Up'}
          </h2>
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
                      Phone / File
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
    const wonRevenue = wonLeads.reduce((sum, l) => sum + (Number(l.value) || 0), 0);
    const droppedLeadsCount = leads.filter((l) => l.stage === 'Lost').length;
    const individualCount = partners.filter((p) => p.type === 'Individual').length;
    const companyCount = partners.filter((p) => p.type === 'Company').length;

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Good evening, {firstName}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Live Sales Pipeline &amp; Lead Overview
            </p>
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
              onClick={fetchLeadsFromDb}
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

        {/* 5 Top Metric Cards */}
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

        {/* Stage Breakdown & Recent Leads */}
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
                  Live lead distribution across stages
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
                      <span className="text-slate-700 font-medium">{st.title}</span>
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
                  No leads yet. Click &ldquo;+ New Lead&rdquo; to generate your first lead.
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

  // ALL LEADS VIEW (Shows every single lead across all stages)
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
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              All Leads ({leads.length})
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Complete directory of all leads across every stage
            </p>
          </div>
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

        {/* Stage Filter Pills */}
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
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-5">LEAD</th>
                <th className="py-3.5 px-5">CONTACT</th>
                <th className="py-3.5 px-5">SOURCE</th>
                <th className="py-3.5 px-5">VALUE</th>
                <th className="py-3.5 px-5">STAGE</th>
                <th className="py-3.5 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loadingLeads ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-slate-400">
                    Loading all leads...
                  </td>
                </tr>
              ) : filteredAllLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-slate-400">
                    No leads match your current filter or search.
                  </td>
                </tr>
              ) : (
                filteredAllLeads.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 text-sm text-slate-700"
                  >
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      {item.company && (
                        <p className="text-xs text-slate-400">{item.company}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-xs">
                      <p>{item.phone || '—'}</p>
                      <p className="text-slate-400">{item.email || '—'}</p>
                    </td>
                    <td className="py-3.5 px-5 text-xs">
                      {item.source || 'Website'}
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
                ))
              )}
            </tbody>
          </table>
        </div>

        {renderSharedModal()}
      </div>
    );
  }

  // 2. PIPELINE VIEW (Database-Backed with Edit/Update)
  if (activeTab === 'pipeline') {
    const filteredLeads = leads.filter(
      (l) =>
        l.name.toLowerCase().includes(search.toLowerCase()) ||
        (l.email || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.phone || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.company || '').toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Pipeline</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Track, edit, and manage leads through your sales stages ({leads.length} total leads)
            </p>
          </div>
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
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-5">LEAD</th>
                  <th className="py-3.5 px-5">CONTACT</th>
                  <th className="py-3.5 px-5">SOURCE</th>
                  <th className="py-3.5 px-5">VALUE</th>
                  <th className="py-3.5 px-5">STAGE</th>
                  <th className="py-3.5 px-5 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-slate-400">
                      No leads found. Click &ldquo;+ New Lead&rdquo; to add one.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b last:border-b-0 text-sm text-slate-700"
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        {item.company && (
                          <p className="text-xs text-slate-400">{item.company}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-xs">
                        <p>{item.phone || '—'}</p>
                        <p className="text-slate-400">{item.email || '—'}</p>
                      </td>
                      <td className="py-3.5 px-5 text-xs">
                        {item.source || 'Website'}
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-900">
                        ₹{(item.value || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-5">
                        <select
                          disabled={updatingLeadId === item.id}
                          value={item.stage}
                          onChange={(e) =>
                            handleStageChange(item.id, normalizeLeadStage(e.target.value))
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {PIPELINE_STAGES.map((st) => {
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

  // 3. WON LEADS VIEW (Database-Backed with Edit)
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
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Won Leads</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Leads that have already been won
            </p>
          </div>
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

  // 4. PARTNERS VIEW
  if (activeTab === 'partners') {
    const filtered = partners.filter((p) =>
      p.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8">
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

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-12 min-h-[320px] flex items-center justify-center shadow-2xs">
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

        {renderSharedModal()}
      </div>
    );
  }

  // 5. PROPOSAL VIEW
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
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Proposal</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Automatically synced with leads at Proposal stage &amp; uploaded proposals
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchLeadsFromDb}
              className="bg-white border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2.5 rounded-xl cursor-pointer"
            >
              ↻ Sync Pipeline
            </button>
            <button
              type="button"
              onClick={() => openModal('proposal', ['', '', 'Proposal', 'proposal_v1.pdf'])}
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              + Add Proposal
            </button>
          </div>
        </div>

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
              {filteredProposals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="text-5xl mb-3">🗂️</div>
                    <p className="text-sm text-slate-400">
                      No proposals yet. Move a lead to Proposal stage in Pipeline or click Add Proposal.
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

  // 6. CAMPAIGNS VIEW
  if (activeTab === 'campaigns') {
    const filtered = campaigns.filter((c) =>
      c.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8">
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
              onClick={() => openModal('campaign', ['', '2026-12-06', '100', ''])}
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
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse min-w-[640px]">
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

        {renderSharedModal()}
      </div>
    );
  }

  // 7. FOLLOW-UPS VIEW
  if (activeTab === 'follow-ups') {
    const filtered = followUps.filter((f) =>
      f.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Follow - Ups</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Stay on top of all your follow-ups and never miss a touchpoint
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal('followup', ['', '', '2026-12-06', ''])}
            className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            + Create Follow Up
          </button>
        </div>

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

        {renderSharedModal()}
      </div>
    );
  }

  // 8. TEAM MANAGEMENT VIEW
  const filteredTeam = members.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 bg-[#f7f5f2] min-h-screen p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Team Management</h1>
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
            <tr className="bg-orange-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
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
            ))}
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
          Loading Sales workspace...
        </div>
      }
    >
      <SalesContent />
    </Suspense>
  );
}