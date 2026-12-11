// src/app/api/expenses/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

const FINANCE_ROLES = ['Super Admin', 'Admin', 'Finance', 'HR'];

export async function GET() {
  const { errorResponse } = await requireRole(FINANCE_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const expenses = await prisma.expense.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ expenses });
  } catch (error) {
    console.error('GET /api/expenses error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch expenses' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const { errorResponse } = await requireRole(FINANCE_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const title = String(body.title || body.paidTo || '').trim();
    const vendor = String(body.vendor || body.paidTo || 'Vendor').trim();
    const categories = String(
      body.categories || body.category || 'General'
    ).trim();

    if (!title || body.amount === undefined || body.amount === '') {
      return NextResponse.json(
        { error: 'Title / Paid To and Amount are required' },
        { status: 400 }
      );
    }

    const expense = await prisma.expense.create({
      data: {
        date: String(body.date || new Date().toISOString().split('T')[0]),
        title,
        vendor: vendor || 'Vendor',
        categories: categories || 'General',
        amount: Math.max(0, Number(body.amount) || 0),
        department: String(body.department || 'Operations').trim() || 'Operations',
      },
    });

    return NextResponse.json({ expense }, { status: 201 });
  } catch (error) {
    console.error('POST /api/expenses error:', error);
    return NextResponse.json(
      { error: 'Failed to create expense' },
      { status: 500 }
    );
  }
}