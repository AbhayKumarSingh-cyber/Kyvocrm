import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import * as authModule from '@/lib/auth';

const VALID_STAGES = [
  'New Leads',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Won',
  'Lost',
];

type SessionActor = {
  id?: string | null;
  name?: string | null;
  email?: string | null;
  role?: string | null;
};

function normalizeStage(stage?: string | null): string {
  if (!stage) return 'New Leads';
  const trimmed = stage.trim();
  const matched = VALID_STAGES.find(
    (s) => s.toLowerCase() === trimmed.toLowerCase()
  );
  return matched || 'New Leads';
}

function decodeBase64Url(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    '='
  );
  return Buffer.from(padded, 'base64').toString('utf8');
}

async function resolveActor(
  req: Request,
  body: Record<string, unknown>
): Promise<{
  id: string | null;
  name: string | null;
  email: string | null;
  label: string | null;
}> {
  const authRecord = authModule as Record<string, unknown>;
  const authFn =
    (typeof authRecord.getCurrentUser === 'function' && authRecord.getCurrentUser) ||
    (typeof authRecord.getSessionUser === 'function' && authRecord.getSessionUser) ||
    null;

  let actor: SessionActor | null = null;

  if (authFn) {
    try {
      const res = await (authFn as (r?: Request) => Promise<SessionActor | null>)(req);
      if (res?.email || res?.name || res?.id) actor = res;
    } catch {
      try {
        const res = await (authFn as () => Promise<SessionActor | null>)();
        if (res?.email || res?.name || res?.id) actor = res;
      } catch {
        // Fallback to cookie/headers below
      }
    }
  }

  if (!actor) {
    try {
      const cookieStore = await cookies();
      const rawAuth = cookieStore.get('kyvo_auth')?.value;
      if (rawAuth) {
        if (rawAuth.trim().startsWith('{')) {
          actor = JSON.parse(rawAuth) as SessionActor;
        } else {
          const parts = rawAuth.split('.');
          if (parts.length >= 2) {
            actor = JSON.parse(decodeBase64Url(parts[1])) as SessionActor;
          }
        }
      }
    } catch {
      // Ignore malformed cookie
    }
  }

  const headerId = req.headers.get('x-user-id')?.trim() || null;
  const headerName = req.headers.get('x-user-name')?.trim() || null;
  const headerEmail = req.headers.get('x-user-email')?.trim().toLowerCase() || null;

  const bodyCreatedBy =
    typeof body.createdBy === 'string' && body.createdBy.trim()
      ? body.createdBy.trim()
      : null;
  const bodyCreatedByName =
    typeof body.createdByName === 'string' && body.createdByName.trim()
      ? body.createdByName.trim()
      : null;
  const bodyCreatedByEmail =
    typeof body.createdByEmail === 'string' && body.createdByEmail.trim()
      ? body.createdByEmail.trim().toLowerCase()
      : null;

  let id = actor?.id?.trim() || headerId || null;
  let name =
    actor?.name?.trim() || headerName || bodyCreatedByName || bodyCreatedBy || null;
  const email =
    actor?.email?.trim().toLowerCase() || headerEmail || bodyCreatedByEmail || null;

  if ((!id || !name) && email) {
    try {
      const dbUser = await prisma.user.findUnique({
        where: { email },
        select: { id: true, name: true },
      });
      if (dbUser) {
        id = id || dbUser.id;
        name = name || dbUser.name;
      }
    } catch {
      // Ignore lookup fallback errors
    }
  }

  const label =
    name && email
      ? `${name} (${email})`
      : name || email || null;

  return { id, name, email, label };
}

function attachCreatorNote(
  notes: string | null,
  creatorLabel: string | null
): string | null {
  if (!creatorLabel) return notes;
  const marker = `[Created by: ${creatorLabel}]`;
  if (!notes) return marker;
  if (notes.includes('[Created by:')) return notes;
  return `${notes}\n${marker}`;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const stageParam = searchParams.get('stage');
    const searchParam = searchParams.get('search')?.trim().toLowerCase() || '';

    const whereClause: {
      stage?: string;
    } = {};

    if (stageParam && stageParam.toLowerCase() !== 'all') {
      whereClause.stage = normalizeStage(stageParam);
    }

    const leads = await prisma.lead.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });

    const filteredLeads = searchParam
      ? leads.filter(
          (lead) =>
            lead.name.toLowerCase().includes(searchParam) ||
            (lead.company || '').toLowerCase().includes(searchParam) ||
            (lead.email || '').toLowerCase().includes(searchParam) ||
            (lead.phone || '').toLowerCase().includes(searchParam) ||
            (lead.source || '').toLowerCase().includes(searchParam) ||
            (lead.assignedTo || '').toLowerCase().includes(searchParam) ||
            (lead.createdByName || '').toLowerCase().includes(searchParam) ||
            (lead.createdByEmail || '').toLowerCase().includes(searchParam) ||
            (lead.notes || '').toLowerCase().includes(searchParam)
        )
      : leads;

    return NextResponse.json({ leads: filteredLeads });
  } catch (err) {
    console.error('GET /api/leads error:', err);
    return NextResponse.json(
      { error: 'Failed to load leads.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const {
      name,
      company,
      email,
      phone,
      value,
      stage,
      source,
      assignedTo,
      notes,
      nextFollowUp,
    } = body;

    const leadName = typeof name === 'string' ? name.trim() : '';
    if (!leadName) {
      return NextResponse.json(
        { error: 'Lead name is required.' },
        { status: 400 }
      );
    }

    const actor = await resolveActor(req, body);
    const cleanNotes =
      typeof notes === 'string' && notes.trim() ? notes.trim() : null;
    const cleanAssignedTo =
      typeof assignedTo === 'string' && assignedTo.trim()
        ? assignedTo.trim()
        : actor.label;

    const parsedValue = Number(value);
    const safeValue =
      Number.isFinite(parsedValue) && parsedValue >= 0 ? parsedValue : 0;

    const created = await prisma.lead.create({
      data: {
        name: leadName,
        company:
          typeof company === 'string' && company.trim() ? company.trim() : null,
        email:
          typeof email === 'string' && email.trim()
            ? email.trim().toLowerCase()
            : null,
        phone:
          typeof phone === 'string' && phone.trim() ? phone.trim() : null,
        value: safeValue,
        stage: normalizeStage(typeof stage === 'string' ? stage : null),
        source:
          typeof source === 'string' && source.trim()
            ? source.trim()
            : 'Website',
        assignedTo: cleanAssignedTo,
        createdById: actor.id,
        createdByName: actor.name,
        createdByEmail: actor.email,
        notes: attachCreatorNote(cleanNotes, actor.label),
        nextFollowUp:
          typeof nextFollowUp === 'string' && nextFollowUp.trim()
            ? nextFollowUp.trim()
            : null,
      },
    });

    return NextResponse.json(
      {
        lead: created,
        createdBy: actor.label,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/leads error:', err);
    return NextResponse.json(
      { error: 'Failed to create lead.' },
      { status: 500 }
    );
  }
}