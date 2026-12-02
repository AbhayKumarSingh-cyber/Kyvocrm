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

function normalizeStage(stage?: string | null): string | undefined {
  if (!stage || !stage.trim()) return undefined;
  const trimmed = stage.trim();
  const matched = VALID_STAGES.find(
    (s) => s.toLowerCase() === trimmed.toLowerCase()
  );
  return matched || 'New Leads';
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id?.trim()) {
      return NextResponse.json({ error: 'Invalid lead ID.' }, { status: 400 });
    }

    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Lead not found.' }, { status: 404 });
    }

    const body = await req.json();
    const updateData: {
      name?: string;
      company?: string | null;
      email?: string | null;
      phone?: string | null;
      value?: number;
      stage?: string;
      source?: string | null;
      assignedTo?: string | null;
      notes?: string | null;
      nextFollowUp?: string | null;
    } = {};

    if (typeof body.name === 'string' && body.name.trim()) {
      updateData.name = body.name.trim();
    }
    if (body.company !== undefined) {
      updateData.company =
        typeof body.company === 'string' && body.company.trim()
          ? body.company.trim()
          : null;
    }
    if (body.email !== undefined) {
      updateData.email =
        typeof body.email === 'string' && body.email.trim()
          ? body.email.trim().toLowerCase()
          : null;
    }
    if (body.phone !== undefined) {
      updateData.phone =
        typeof body.phone === 'string' && body.phone.trim()
          ? body.phone.trim()
          : null;
    }
    if (body.value !== undefined) {
      const parsedValue = Number(body.value);
      if (Number.isFinite(parsedValue) && parsedValue >= 0) {
        updateData.value = parsedValue;
      }
    }
    if (body.stage !== undefined) {
      const nextStage = normalizeStage(body.stage);
      if (nextStage) updateData.stage = nextStage;
    }
    if (body.source !== undefined) {
      updateData.source =
        typeof body.source === 'string' && body.source.trim()
          ? body.source.trim()
          : 'Website';
    }
    if (body.assignedTo !== undefined) {
      updateData.assignedTo =
        typeof body.assignedTo === 'string' && body.assignedTo.trim()
          ? body.assignedTo.trim()
          : null;
    }
    if (body.notes !== undefined) {
      updateData.notes =
        typeof body.notes === 'string' && body.notes.trim()
          ? body.notes.trim()
          : null;
    }
    if (body.nextFollowUp !== undefined) {
      updateData.nextFollowUp =
        typeof body.nextFollowUp === 'string' && body.nextFollowUp.trim()
          ? body.nextFollowUp.trim()
          : null;
    }

    const updated = await prisma.lead.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ lead: updated });
  } catch (err) {
    console.error('PATCH /api/leads/[id] error:', err);
    return NextResponse.json(
      { error: 'Failed to update lead.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id?.trim()) {
      return NextResponse.json({ error: 'Invalid lead ID.' }, { status: 400 });
    }

    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Lead not found.' }, { status: 404 });
    }

    await prisma.lead.delete({ where: { id } });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error('DELETE /api/leads/[id] error:', err);
    return NextResponse.json(
      { error: 'Failed to delete lead.' },
      { status: 500 }
    );
  }
}