import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

type EntityKind =
  | 'revenue'
  | 'expense'
  | 'salary'
  | 'client'
  | 'project'
  | 'product'
  | 'customer'
  | 'invoice'
  | 'report';

function todayIso(): string {
  return new Date().toISOString().split('T')[0];
}

export async function GET() {
  try {
    const [
      revenues,
      expenses,
      salaries,
      clients,
      projects,
      products,
      customers,
      invoices,
      reports,
      wonLeads,
    ] = await Promise.all([
      prisma.revenue.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.expense.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.salary.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.client.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.accountProject.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.product.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.customer.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.invoice.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.savedReport.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.lead.findMany({
        where: {
          stage: { in: ['Won', 'won', 'Closed Won', 'closed won'] },
        },
      }),
    ]);

    return NextResponse.json({
      revenues,
      expenses,
      salaries,
      clients,
      projects,
      products,
      customers,
      invoices,
      reports,
      wonLeadsCount: wonLeads.length,
    });
  } catch (error) {
    console.error('GET /api/accounts error:', error);
    return NextResponse.json(
      { error: 'Failed to load accounts data from PostgreSQL' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (body?.action === 'sync-won-leads') {
      const wonLeads = await prisma.lead.findMany({
        where: {
          stage: { in: ['Won', 'won', 'Closed Won', 'closed won'] },
        },
      });

      let synced = 0;
      const date = todayIso();

      for (const lead of wonLeads) {
        const amount = Number(lead.value) || 0;
        if (amount <= 0) continue;

        const sourceRef = `won-lead:${lead.id}`;
        const existing = await prisma.revenue.findUnique({
          where: { sourceRef },
        });
        if (existing) continue;

        await prisma.revenue.create({
          data: {
            date,
            revenueType: `Won Deal: ${lead.name}`,
            client: lead.company || lead.name,
            project: 'Sales Pipeline',
            product: lead.source || 'CRM Deal',
            category: 'Won Deal',
            amount,
            department: 'Sales',
            sourceRef,
            leadId: lead.id,
          },
        });
        synced += 1;
      }

      return NextResponse.json({ synced, totalWonLeads: wonLeads.length });
    }

    const { entity, payload } = body as {
      entity: EntityKind;
      payload: Record<string, unknown>;
    };

    if (!entity || !payload) {
      return NextResponse.json(
        { error: 'Missing entity or payload' },
        { status: 400 }
      );
    }

    const date = String(payload.date || todayIso());

    if (entity === 'revenue') {
      const created = await prisma.revenue.create({
        data: {
          date,
          revenueType: String(payload.revenueType || ''),
          client: String(payload.client || 'Direct Client'),
          project: String(payload.project || 'General'),
          product: String(payload.product || 'Service'),
          category: String(payload.category || 'Manual Entry'),
          amount: Number(payload.amount) || 0,
          department: String(payload.department || 'Sales'),
          sourceRef: payload.sourceRef ? String(payload.sourceRef) : null,
          leadId: payload.leadId ? String(payload.leadId) : null,
          invoiceId: payload.invoiceId ? String(payload.invoiceId) : null,
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'expense') {
      const created = await prisma.expense.create({
        data: {
          date,
          title: String(payload.title || ''),
          vendor: String(payload.vendor || 'Vendor'),
          categories: String(payload.categories || 'General'),
          amount: Number(payload.amount) || 0,
          department: String(payload.department || 'Operations'),
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'salary') {
      const created = await prisma.salary.create({
        data: {
          employee: String(payload.employee || ''),
          role: String(payload.role || 'Team Member'),
          phoneNumber: String(payload.phoneNumber || ''),
          month: String(payload.month || 'Dec 2026'),
          monthlyPay: Number(payload.monthlyPay) || 0,
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'client') {
      const created = await prisma.client.create({
        data: {
          companyName: String(payload.companyName || ''),
          contactPerson: String(payload.contactPerson || ''),
          phoneNumber: String(payload.phoneNumber || ''),
          totalDealValue: Number(payload.totalDealValue) || 0,
          activeProjects: Number(payload.activeProjects) || 0,
          status: String(payload.status || 'Active'),
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'project') {
      const created = await prisma.accountProject.create({
        data: {
          projectName: String(payload.projectName || ''),
          companyName: String(payload.companyName || 'Client Org'),
          budget: Number(payload.budget) || 0,
          amountDue: Number(payload.amountDue) || 0,
          progress: String(payload.progress || '0%'),
          status: String(payload.status || 'Active'),
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'product') {
      const created = await prisma.product.create({
        data: {
          productName: String(payload.productName || ''),
          type: String(payload.type || 'Subscription'),
          pricing: Number(payload.pricing) || 0,
          customers: Number(payload.customers) || 0,
          totalSales: Number(payload.totalSales) || 0,
          status: String(payload.status || 'Active'),
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'customer') {
      const created = await prisma.customer.create({
        data: {
          customer: String(payload.customer || ''),
          phone: String(payload.phone || ''),
          email: String(payload.email || ''),
          product: String(payload.product || 'CRM Suite'),
          amount: Number(payload.amount) || 0,
          purchased: String(payload.purchased || date),
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'invoice') {
      const invCode =
        String(payload.invoiceId || '').trim() ||
        `INV-${Date.now().toString().slice(-4)}`;
      const status = payload.status === 'Paid' ? 'Paid' : 'Pending';
      const amount = Number(payload.amount) || 0;

      const created = await prisma.invoice.create({
        data: {
          clientVendor: String(payload.clientVendor || ''),
          invoiceId: invCode,
          amount,
          issueDate: String(payload.issueDate || date),
          dueDate: String(payload.dueDate || date),
          source: String(payload.source || 'Billing'),
          status,
        },
      });

      if (status === 'Paid' && amount > 0) {
        const sourceRef = `invoice:${created.id}`;
        await prisma.revenue.upsert({
          where: { sourceRef },
          update: { amount, client: created.clientVendor },
          create: {
            date,
            revenueType: `Invoice Paid (${created.invoiceId})`,
            client: created.clientVendor,
            project: 'Billing',
            product: 'Invoice Settlement',
            category: 'Invoice',
            amount,
            department: 'Accounts',
            sourceRef,
            invoiceId: created.id,
          },
        });
      }

      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'report') {
      const created = await prisma.savedReport.create({
        data: {
          report: String(payload.report || ''),
          type: String(payload.type || 'Profit & Loss'),
          period: String(payload.period || '2026-07-01 to 2026-12-08'),
          generated: String(payload.generated || date),
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    return NextResponse.json({ error: 'Unknown entity type' }, { status: 400 });
  } catch (error) {
    console.error('POST /api/accounts error:', error);
    return NextResponse.json(
      { error: 'Failed to create record in PostgreSQL' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { entity, id, payload } = body as {
      entity: EntityKind;
      id: string;
      payload: Record<string, unknown>;
    };

    if (!entity || !id || !payload) {
      return NextResponse.json(
        { error: 'Missing entity, id, or payload' },
        { status: 400 }
      );
    }

    if (entity === 'expense') {
      const updated = await prisma.expense.update({
        where: { id },
        data: {
          title: String(payload.title ?? ''),
          vendor: String(payload.vendor ?? 'Vendor'),
          categories: String(payload.categories ?? 'General'),
          amount: Number(payload.amount) || 0,
          department: String(payload.department ?? 'Operations'),
          ...(payload.date ? { date: String(payload.date) } : {}),
        },
      });
      return NextResponse.json({ data: updated });
    }

    if (entity === 'revenue') {
      const updated = await prisma.revenue.update({
        where: { id },
        data: {
          revenueType: String(payload.revenueType ?? ''),
          client: String(payload.client ?? 'Direct Client'),
          project: String(payload.project ?? 'General'),
          product: String(payload.product ?? 'Service'),
          category: String(payload.category ?? 'Manual Entry'),
          amount: Number(payload.amount) || 0,
          department: String(payload.department ?? 'Sales'),
          ...(payload.date ? { date: String(payload.date) } : {}),
        },
      });
      return NextResponse.json({ data: updated });
    }

    if (entity === 'salary') {
      const updated = await prisma.salary.update({
        where: { id },
        data: {
          employee: String(payload.employee ?? ''),
          role: String(payload.role ?? 'Team Member'),
          phoneNumber: String(payload.phoneNumber ?? ''),
          month: String(payload.month ?? 'Dec 2026'),
          monthlyPay: Number(payload.monthlyPay) || 0,
        },
      });
      return NextResponse.json({ data: updated });
    }

    if (entity === 'client') {
      const updated = await prisma.client.update({
        where: { id },
        data: {
          companyName: String(payload.companyName ?? ''),
          contactPerson: String(payload.contactPerson ?? ''),
          phoneNumber: String(payload.phoneNumber ?? ''),
          totalDealValue: Number(payload.totalDealValue) || 0,
          activeProjects: Number(payload.activeProjects) || 0,
          status: String(payload.status ?? 'Active'),
        },
      });
      return NextResponse.json({ data: updated });
    }

    if (entity === 'project') {
      const updated = await prisma.accountProject.update({
        where: { id },
        data: {
          projectName: String(payload.projectName ?? ''),
          companyName: String(payload.companyName ?? 'Client Org'),
          budget: Number(payload.budget) || 0,
          amountDue: Number(payload.amountDue) || 0,
          progress: String(payload.progress ?? '0%'),
          status: String(payload.status ?? 'Active'),
        },
      });
      return NextResponse.json({ data: updated });
    }

    if (entity === 'product') {
      const updated = await prisma.product.update({
        where: { id },
        data: {
          productName: String(payload.productName ?? ''),
          type: String(payload.type ?? 'Subscription'),
          pricing: Number(payload.pricing) || 0,
          customers: Number(payload.customers) || 0,
          totalSales: Number(payload.totalSales) || 0,
          status: String(payload.status ?? 'Active'),
        },
      });
      return NextResponse.json({ data: updated });
    }

    if (entity === 'customer') {
      const updated = await prisma.customer.update({
        where: { id },
        data: {
          customer: String(payload.customer ?? ''),
          phone: String(payload.phone ?? ''),
          email: String(payload.email ?? ''),
          product: String(payload.product ?? 'CRM Suite'),
          amount: Number(payload.amount) || 0,
          purchased: String(payload.purchased ?? todayIso()),
        },
      });
      return NextResponse.json({ data: updated });
    }

    if (entity === 'invoice') {
      const nextStatus = payload.status === 'Paid' ? 'Paid' : 'Pending';
      const updated = await prisma.invoice.update({
        where: { id },
        data: {
          status: nextStatus,
          ...(payload.amount !== undefined ? { amount: Number(payload.amount) || 0 } : {}),
          ...(payload.clientVendor ? { clientVendor: String(payload.clientVendor) } : {}),
        },
      });

      const sourceRef = `invoice:${updated.id}`;
      if (updated.status === 'Paid' && updated.amount > 0) {
        await prisma.revenue.upsert({
          where: { sourceRef },
          update: { amount: updated.amount, client: updated.clientVendor },
          create: {
            date: todayIso(),
            revenueType: `Invoice Paid (${updated.invoiceId})`,
            client: updated.clientVendor,
            project: 'Billing',
            product: 'Invoice Settlement',
            category: 'Invoice',
            amount: updated.amount,
            department: 'Accounts',
            sourceRef,
            invoiceId: updated.id,
          },
        });
      } else {
        await prisma.revenue.deleteMany({ where: { sourceRef } });
      }

      return NextResponse.json({ data: updated });
    }

    return NextResponse.json({ error: 'Invalid PATCH entity' }, { status: 400 });
  } catch (error) {
    console.error('PATCH /api/accounts error:', error);
    return NextResponse.json(
      { error: 'Failed to update record in PostgreSQL' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const entity = searchParams.get('entity') as EntityKind | null;
    const id = searchParams.get('id');

    if (!entity || !id) {
      return NextResponse.json(
        { error: 'Missing entity or id' },
        { status: 400 }
      );
    }

    if (entity === 'revenue') await prisma.revenue.delete({ where: { id } });
    else if (entity === 'expense') await prisma.expense.delete({ where: { id } });
    else if (entity === 'salary') await prisma.salary.delete({ where: { id } });
    else if (entity === 'client') await prisma.client.delete({ where: { id } });
    else if (entity === 'project')
      await prisma.accountProject.delete({ where: { id } });
    else if (entity === 'product') await prisma.product.delete({ where: { id } });
    else if (entity === 'customer')
      await prisma.customer.delete({ where: { id } });
    else if (entity === 'invoice') {
      await prisma.revenue.deleteMany({ where: { sourceRef: `invoice:${id}` } });
      await prisma.invoice.delete({ where: { id } });
    } else if (entity === 'report')
      await prisma.savedReport.delete({ where: { id } });
    else {
      return NextResponse.json({ error: 'Unknown entity' }, { status: 400 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/accounts error:', error);
    return NextResponse.json(
      { error: 'Failed to delete record from PostgreSQL' },
      { status: 500 }
    );
  }
}