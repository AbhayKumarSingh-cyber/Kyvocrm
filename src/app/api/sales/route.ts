import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

type SalesEntity = 'partner' | 'proposal' | 'campaign' | 'followup';

function todayIso(): string {
  return new Date().toISOString().split('T')[0];
}

function toSafeNumber(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num;
}

export async function GET() {
  try {
    const [partners, proposals, campaigns, followUps] = await Promise.all([
      prisma.partner.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.proposal.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.campaign.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.followUp.findMany({ orderBy: { createdAt: 'desc' } }),
    ]);

    return NextResponse.json({
      partners,
      proposals,
      campaigns,
      followUps,
    });
  } catch (error) {
    console.error('GET /api/sales error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `GET /api/sales failed: ${error.message}`
            : 'Failed to load sales data from PostgreSQL',
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { entity, payload } = body as {
      entity: SalesEntity;
      payload: Record<string, unknown>;
    };

    if (!entity || !payload) {
      return NextResponse.json(
        { error: 'Missing entity or payload' },
        { status: 400 }
      );
    }

    if (entity === 'partner') {
      const name = String(payload.name || '').trim();
      if (!name) {
        return NextResponse.json(
          { error: 'Partner name is required' },
          { status: 400 }
        );
      }

      const rawType = String(payload.type || 'Company').trim().toLowerCase();
      const partnerType = rawType === 'individual' ? 'Individual' : 'Company';

      const created = await prisma.partner.create({
        data: {
          name,
          type: partnerType,
          email: String(payload.email || '').trim(),
          phone: String(payload.phone || '').trim(),
          status: String(payload.status || 'Active').trim() || 'Active',
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'proposal') {
      const leadName = String(
        payload.leadName || payload.clientName || payload.title || ''
      ).trim();
      if (!leadName) {
        return NextResponse.json(
          { error: 'Proposal lead name is required' },
          { status: 400 }
        );
      }

      const uploadedOn =
        String(
          payload.uploadedOn || payload.validUntil || todayIso()
        ).trim() || todayIso();

      const created = await prisma.proposal.create({
        data: {
          leadName,
          mail: String(payload.mail || payload.email || '').trim(),
          stage: String(payload.stage || 'Proposal').trim() || 'Proposal',
          proposalFile: String(payload.proposalFile || '').trim(),
          uploadedOn,
          status: String(payload.status || 'Sent').trim() || 'Sent',
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'campaign') {
      const title = String(payload.title || payload.name || '').trim();
      if (!title) {
        return NextResponse.json(
          { error: 'Campaign title is required' },
          { status: 400 }
        );
      }

      const date = String(payload.date || todayIso()).trim() || todayIso();
      const budget = toSafeNumber(payload.budget);
      const leadsGenerated = Math.max(
        0,
        Math.round(toSafeNumber(payload.leadsGenerated))
      );
      const totalSent =
        payload.totalSent !== undefined
          ? Math.max(0, Math.round(toSafeNumber(payload.totalSent)))
          : leadsGenerated > 0
            ? leadsGenerated * 10
            : budget > 0
              ? 100
              : 120;
      const opened =
        payload.opened !== undefined
          ? Math.max(0, Math.round(toSafeNumber(payload.opened)))
          : Math.max(1, Math.round(totalSent * 0.35));
      const replied =
        payload.replied !== undefined
          ? Math.max(0, Math.round(toSafeNumber(payload.replied)))
          : leadsGenerated > 0
            ? leadsGenerated
            : Math.max(1, Math.round(totalSent * 0.1));

      const created = await prisma.campaign.create({
        data: {
          title,
          date,
          totalSent,
          opened,
          replied,
          status: String(payload.status || 'Active').trim() || 'Active',
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'followup') {
      const leadName = String(
        payload.leadName || payload.title || payload.notes || ''
      ).trim();
      if (!leadName) {
        return NextResponse.json(
          { error: 'Lead name is required for follow-up' },
          { status: 400 }
        );
      }

      const title = String(
        payload.title || payload.notes || `Follow-up: ${leadName}`
      ).trim();
      const dueDate =
        String(payload.dueDate || payload.scheduledAt || todayIso()).trim() ||
        todayIso();

      const created = await prisma.followUp.create({
        data: {
          title,
          leadName,
          dueDate,
          status: String(payload.status || 'Pending').trim() || 'Pending',
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    return NextResponse.json({ error: 'Invalid sales entity' }, { status: 400 });
  } catch (error) {
    console.error('POST /api/sales error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to create sales record in PostgreSQL',
      },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { entity, id, payload } = body as {
      entity: SalesEntity;
      id: string;
      payload: Record<string, unknown>;
    };

    if (!entity || !id || !payload) {
      return NextResponse.json(
        { error: 'Missing entity, id, or payload' },
        { status: 400 }
      );
    }

    if (entity === 'partner') {
      const updated = await prisma.partner.update({
        where: { id },
        data: {
          ...(payload.name !== undefined ? { name: String(payload.name) } : {}),
          ...(payload.type !== undefined ? { type: String(payload.type) } : {}),
          ...(payload.email !== undefined
            ? { email: String(payload.email) }
            : {}),
          ...(payload.phone !== undefined
            ? { phone: String(payload.phone) }
            : {}),
          ...(payload.status !== undefined
            ? { status: String(payload.status) }
            : {}),
        },
      });
      return NextResponse.json({ data: updated });
    }

    if (entity === 'proposal') {
      const resolvedLeadName =
        payload.leadName !== undefined ||
        payload.clientName !== undefined ||
        payload.title !== undefined
          ? String(payload.leadName ?? payload.clientName ?? payload.title)
          : undefined;

      const updated = await prisma.proposal.update({
        where: { id },
        data: {
          ...(resolvedLeadName !== undefined
            ? { leadName: resolvedLeadName }
            : {}),
          ...(payload.mail !== undefined || payload.email !== undefined
            ? { mail: String(payload.mail ?? payload.email) }
            : {}),
          ...(payload.stage !== undefined
            ? { stage: String(payload.stage) }
            : {}),
          ...(payload.proposalFile !== undefined
            ? { proposalFile: String(payload.proposalFile) }
            : {}),
          ...(payload.uploadedOn !== undefined || payload.validUntil !== undefined
            ? {
                uploadedOn: String(payload.uploadedOn ?? payload.validUntil),
              }
            : {}),
          ...(payload.status !== undefined
            ? { status: String(payload.status) }
            : {}),
        },
      });
      return NextResponse.json({ data: updated });
    }

    if (entity === 'campaign') {
      const resolvedTitle =
        payload.title !== undefined || payload.name !== undefined
          ? String(payload.title ?? payload.name)
          : undefined;

      const updated = await prisma.campaign.update({
        where: { id },
        data: {
          ...(resolvedTitle !== undefined ? { title: resolvedTitle } : {}),
          ...(payload.date !== undefined ? { date: String(payload.date) } : {}),
          ...(payload.totalSent !== undefined
            ? {
                totalSent: Math.max(
                  0,
                  Math.round(toSafeNumber(payload.totalSent))
                ),
              }
            : {}),
          ...(payload.opened !== undefined
            ? {
                opened: Math.max(0, Math.round(toSafeNumber(payload.opened))),
              }
            : {}),
          ...(payload.replied !== undefined
            ? {
                replied: Math.max(0, Math.round(toSafeNumber(payload.replied))),
              }
            : {}),
          ...(payload.status !== undefined
            ? { status: String(payload.status) }
            : {}),
        },
      });
      return NextResponse.json({ data: updated });
    }

    if (entity === 'followup') {
      const resolvedTitle =
        payload.title !== undefined || payload.notes !== undefined
          ? String(payload.title ?? payload.notes)
          : undefined;
      const resolvedDueDate =
        payload.dueDate !== undefined || payload.scheduledAt !== undefined
          ? String(payload.dueDate ?? payload.scheduledAt)
          : undefined;

      const updated = await prisma.followUp.update({
        where: { id },
        data: {
          ...(resolvedTitle !== undefined ? { title: resolvedTitle } : {}),
          ...(payload.leadName !== undefined
            ? { leadName: String(payload.leadName) }
            : {}),
          ...(resolvedDueDate !== undefined ? { dueDate: resolvedDueDate } : {}),
          ...(payload.status !== undefined
            ? { status: String(payload.status) }
            : {}),
        },
      });
      return NextResponse.json({ data: updated });
    }

    return NextResponse.json({ error: 'Invalid PATCH entity' }, { status: 400 });
  } catch (error) {
    console.error('PATCH /api/sales error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to update sales record in PostgreSQL',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const entity = searchParams.get('entity') as SalesEntity | null;
    const id = searchParams.get('id');

    if (!entity || !id) {
      return NextResponse.json(
        { error: 'Missing entity or id' },
        { status: 400 }
      );
    }

    if (entity === 'partner') await prisma.partner.delete({ where: { id } });
    else if (entity === 'proposal')
      await prisma.proposal.delete({ where: { id } });
    else if (entity === 'campaign')
      await prisma.campaign.delete({ where: { id } });
    else if (entity === 'followup')
      await prisma.followUp.delete({ where: { id } });
    else {
      return NextResponse.json({ error: 'Unknown entity' }, { status: 400 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/sales error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to delete sales record from PostgreSQL',
      },
      { status: 500 }
    );
  }
}