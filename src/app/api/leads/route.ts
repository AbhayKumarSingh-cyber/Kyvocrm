import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const VALID_STAGES = [
  'New Leads',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Won',
  'Lost',
];

function normalizeStage(stage?: string | null): string {
  if (!stage) return 'New Leads';
  const trimmed = stage.trim();
  const matched = VALID_STAGES.find(
    (s) => s.toLowerCase() === trimmed.toLowerCase()
  );
  return matched || 'New Leads';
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
            (lead.assignedTo || '').toLowerCase().includes(searchParam)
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
    const body = await req.json();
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

    if (!name?.trim()) {
      return NextResponse.json(
        { error: 'Lead name is required.' },
        { status: 400 }
      );
    }

    const parsedValue = Number(value);
    const safeValue = Number.isFinite(parsedValue) && parsedValue >= 0 ? parsedValue : 0;

    const created = await prisma.lead.create({
      data: {
        name: name.trim(),
        company: company?.trim() ? company.trim() : null,
        email: email?.trim() ? email.trim().toLowerCase() : null,
        phone: phone?.trim() ? phone.trim() : null,
        value: safeValue,
        stage: normalizeStage(stage),
        source: source?.trim() || 'Website',
        assignedTo: assignedTo?.trim() || null,
        notes: notes?.trim() ? notes.trim() : null,
        nextFollowUp: nextFollowUp?.trim() ? nextFollowUp.trim() : null,
      },
    });

    return NextResponse.json({ lead: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/leads error:', err);
    return NextResponse.json(
      { error: 'Failed to create lead.' },
      { status: 500 }
    );
  }
}