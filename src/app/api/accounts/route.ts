import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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

function toSafeAmount(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num;
}

async function logActivity(
  adminName: string,
  action: string,
  target: string
) {
  try {
    await prisma.adminActivityLog.create({
      data: {
        adminName: adminName || 'Digital Bros Admin',
        action,
        module: 'Accounts',
        target,
      },
    });
  } catch (err) {
    console.error('AdminActivityLog write skipped:', err);
  }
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
    const actorName = String(body?.actorName || 'Digital Bros Admin').trim();

    if (body?.action === 'sync-won-leads') {
      const wonLeads = await prisma.lead.findMany({
        where: {
          stage: { in: ['Won', 'won', 'Closed Won', 'closed won'] },
        },
      });

      let synced = 0;
      const date = todayIso();

      for (const lead of wonLeads) {
        const amount = toSafeAmount(lead.value);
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

      if (synced > 0) {
        await logActivity(
          actorName,
          `Synced ${synced} won deal(s) to Revenue`,
          'Sales Pipeline'
        );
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
      const revenueType = String(payload.revenueType || '').trim();
      const client = String(payload.client || 'Direct Client').trim();
      const amount = toSafeAmount(payload.amount);

      if (!revenueType) {
        return NextResponse.json(
          { error: 'Revenue type is required' },
          { status: 400 }
        );
      }

      const created = await prisma.revenue.create({
        data: {
          date,
          revenueType,
          client,
          project: String(payload.project || 'General').trim() || 'General',
          product: String(payload.product || 'Service').trim() || 'Service',
          category: String(payload.category || 'Manual Entry').trim() || 'Manual Entry',
          amount,
          department: String(payload.department || 'Sales').trim() || 'Sales',
          sourceRef: payload.sourceRef ? String(payload.sourceRef) : null,
          leadId: payload.leadId ? String(payload.leadId) : null,
          invoiceId: payload.invoiceId ? String(payload.invoiceId) : null,
        },
      });

      await logActivity(
        actorName,
        `Added revenue (₹${amount.toLocaleString('en-IN')})`,
        `${client} — ${revenueType}`
      );

      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'expense') {
      const title = String(payload.title || '').trim();
      const vendor = String(payload.vendor || 'Vendor').trim() || 'Vendor';
      const amount = toSafeAmount(payload.amount);

      if (!title) {
        return NextResponse.json(
          { error: 'Expense title is required' },
          { status: 400 }
        );
      }

      const created = await prisma.expense.create({
        data: {
          date,
          title,
          vendor,
          categories: String(payload.categories || 'General').trim() || 'General',
          amount,
          department: String(payload.department || 'Operations').trim() || 'Operations',
        },
      });

      await logActivity(
        actorName,
        `Added expense (₹${amount.toLocaleString('en-IN')})`,
        `${vendor} — ${title}`
      );

      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'salary') {
      const employee = String(payload.employee || '').trim();
      const monthlyPay = toSafeAmount(payload.monthlyPay);
      const status = payload.status === 'Pending' ? 'Pending' : 'Paid';

      if (!employee) {
        return NextResponse.json(
          { error: 'Employee name is required' },
          { status: 400 }
        );
      }

      const created = await prisma.salary.create({
        data: {
          employee,
          role: String(payload.role || 'Team Member').trim() || 'Team Member',
          phoneNumber: String(payload.phoneNumber || '').trim(),
          month: String(payload.month || 'Dec 2026').trim() || 'Dec 2026',
          monthlyPay,
          status,
        },
      });

      await logActivity(
        actorName,
        `Recorded salary (${status}, ₹${monthlyPay.toLocaleString('en-IN')})`,
        employee
      );

      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'client') {
      const companyName = String(payload.companyName || '').trim();
      const contactPerson = String(payload.contactPerson || '').trim();
      if (!companyName || !contactPerson) {
        return NextResponse.json(
          { error: 'Company name and contact person are required' },
          { status: 400 }
        );
      }

      const created = await prisma.client.create({
        data: {
          companyName,
          contactPerson,
          phoneNumber: String(payload.phoneNumber || '').trim(),
          totalDealValue: toSafeAmount(payload.totalDealValue),
          activeProjects: Math.max(0, Math.floor(toSafeAmount(payload.activeProjects))),
          status: String(payload.status || 'Active').trim() || 'Active',
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'project') {
      const projectName = String(payload.projectName || '').trim();
      if (!projectName) {
        return NextResponse.json(
          { error: 'Project name is required' },
          { status: 400 }
        );
      }

      const created = await prisma.accountProject.create({
        data: {
          projectName,
          companyName: String(payload.companyName || 'Client Org').trim() || 'Client Org',
          budget: toSafeAmount(payload.budget),
          amountDue: toSafeAmount(payload.amountDue),
          progress: String(payload.progress || '0%').trim() || '0%',
          status: String(payload.status || 'Active').trim() || 'Active',
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'product') {
      const productName = String(payload.productName || '').trim();
      if (!productName) {
        return NextResponse.json(
          { error: 'Product name is required' },
          { status: 400 }
        );
      }

      const created = await prisma.product.create({
        data: {
          productName,
          type: String(payload.type || 'Subscription').trim() || 'Subscription',
          pricing: toSafeAmount(payload.pricing),
          customers: Math.max(0, Math.floor(toSafeAmount(payload.customers))),
          totalSales: toSafeAmount(payload.totalSales),
          status: String(payload.status || 'Active').trim() || 'Active',
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'customer') {
      const customer = String(payload.customer || '').trim();
      if (!customer) {
        return NextResponse.json(
          { error: 'Customer name is required' },
          { status: 400 }
        );
      }

      const created = await prisma.customer.create({
        data: {
          customer,
          phone: String(payload.phone || '').trim(),
          email: String(payload.email || '').trim(),
          product: String(payload.product || 'CRM Suite').trim() || 'CRM Suite',
          amount: toSafeAmount(payload.amount),
          purchased: String(payload.purchased || date).trim() || date,
        },
      });
      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'invoice') {
      const clientVendor = String(payload.clientVendor || '').trim();
      if (!clientVendor) {
        return NextResponse.json(
          { error: 'Client or vendor name is required' },
          { status: 400 }
        );
      }

      const invCode =
        String(payload.invoiceId || '').trim() ||
        `INV-${Date.now().toString().slice(-4)}`;
      const status = payload.status === 'Paid' ? 'Paid' : 'Pending';
      const amount = toSafeAmount(payload.amount);

      const created = await prisma.invoice.create({
        data: {
          clientVendor,
          invoiceId: invCode,
          amount,
          issueDate: String(payload.issueDate || date),
          dueDate: String(payload.dueDate || date),
          source: String(payload.source || 'Billing').trim() || 'Billing',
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

      await logActivity(
        actorName,
        `Created invoice ${created.invoiceId} (${status})`,
        `${clientVendor} — ₹${amount.toLocaleString('en-IN')}`
      );

      return NextResponse.json({ id: created.id, data: created }, { status: 201 });
    }

    if (entity === 'report') {
      const report = String(payload.report || '').trim();
      if (!report) {
        return NextResponse.json(
          { error: 'Report name is required' },
          { status: 400 }
        );
      }

      const created = await prisma.savedReport.create({
        data: {
          report,
          type: String(payload.type || 'Profit & Loss').trim() || 'Profit & Loss',
          period: String(payload.period || '2026-07-01 to 2026-12-10').trim(),
          generated: String(payload.generated || date).trim() || date,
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
    const actorName = String(body?.actorName || 'Digital Bros Admin').trim();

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
          amount: toSafeAmount(payload.amount),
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
          amount: toSafeAmount(payload.amount),
          department: String(payload.department ?? 'Sales'),
          ...(payload.date ? { date: String(payload.date) } : {}),
        },
      });
      return NextResponse.json({ data: updated });
    }

    if (entity === 'salary') {
      const nextStatus = payload.status === 'Pending' ? 'Pending' : 'Paid';
      const updated = await prisma.salary.update({
        where: { id },
        data: {
          ...(payload.employee !== undefined
            ? { employee: String(payload.employee) }
            : {}),
          ...(payload.role !== undefined ? { role: String(payload.role) } : {}),
          ...(payload.phoneNumber !== undefined
            ? { phoneNumber: String(payload.phoneNumber) }
            : {}),
          ...(payload.month !== undefined ? { month: String(payload.month) } : {}),
          ...(payload.monthlyPay !== undefined
            ? { monthlyPay: toSafeAmount(payload.monthlyPay) }
            : {}),
          status: nextStatus,
        },
      });
      await logActivity(
        actorName,
        `Updated salary status to ${nextStatus}`,
        updated.employee
      );
      return NextResponse.json({ data: updated });
    }

    if (entity === 'client') {
      const updated = await prisma.client.update({
        where: { id },
        data: {
          companyName: String(payload.companyName ?? ''),
          contactPerson: String(payload.contactPerson ?? ''),
          phoneNumber: String(payload.phoneNumber ?? ''),
          totalDealValue: toSafeAmount(payload.totalDealValue),
          activeProjects: Math.max(0, Math.floor(toSafeAmount(payload.activeProjects))),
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
          budget: toSafeAmount(payload.budget),
          amountDue: toSafeAmount(payload.amountDue),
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
          pricing: toSafeAmount(payload.pricing),
          customers: Math.max(0, Math.floor(toSafeAmount(payload.customers))),
          totalSales: toSafeAmount(payload.totalSales),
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
          amount: toSafeAmount(payload.amount),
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
          ...(payload.amount !== undefined
            ? { amount: toSafeAmount(payload.amount) }
            : {}),
          ...(payload.clientVendor
            ? { clientVendor: String(payload.clientVendor) }
            : {}),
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

      await logActivity(
        actorName,
        `Marked invoice ${updated.invoiceId} as ${nextStatus}`,
        updated.clientVendor
      );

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
    const actorName = String(searchParams.get('actorName') || 'Digital Bros Admin').trim();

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

    await logActivity(actorName, `Deleted ${entity}`, id);

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/accounts error:', error);
    return NextResponse.json(
      { error: 'Failed to delete record from PostgreSQL' },
      { status: 500 }
    );
  }
}