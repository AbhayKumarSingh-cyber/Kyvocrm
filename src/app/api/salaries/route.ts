// src/app/api/salaries/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

const FINANCE_ROLES = ['Super Admin', 'Admin', 'Finance', 'HR'];

export async function GET() {
  const { errorResponse } = await requireRole(FINANCE_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const salaries = await prisma.salary.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ salaries });
  } catch (error) {
    console.error('GET /api/salaries error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch salary records' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const { errorResponse } = await requireRole(FINANCE_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const employee = String(
      body.employee || body.employeeName || body.name || ''
    ).trim();
    const monthlyPay = Number(
      body.monthlyPay ?? body.baseSalary ?? body.amount ?? body.salary
    );

    if (!employee || Number.isNaN(monthlyPay) || monthlyPay < 0) {
      return NextResponse.json(
        { error: 'Employee name and valid monthly pay are required' },
        { status: 400 }
      );
    }

    const salary = await prisma.salary.create({
      data: {
        employee,
        role: String(body.role || 'Team Member').trim() || 'Team Member',
        phoneNumber: String(body.phoneNumber || body.phone || '').trim(),
        month: String(body.month || new Date().toISOString().slice(0, 7)),
        monthlyPay,
        status: String(body.status || 'Paid').trim() || 'Paid',
      },
    });

    return NextResponse.json({ id: salary.id, salary }, { status: 201 });
  } catch (error) {
    console.error('POST /api/salaries error:', error);
    return NextResponse.json(
      { error: 'Failed to create salary record' },
      { status: 500 }
    );
  }
}