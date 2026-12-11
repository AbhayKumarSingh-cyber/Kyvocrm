// src/app/api/expenses/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const expenses = await prisma.expense.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ expenses });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch expenses' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.paidTo || body.amount === undefined) {
      return NextResponse.json(
        { error: 'Paid To and Amount are required' },
        { status: 400 }
      );
    }

    const expense = await prisma.expense.create({
      data: {
        date: body.date || new Date().toISOString().split('T')[0],
        category: body.category || 'General',
        paidTo: String(body.paidTo).trim(),
        amount: Math.max(0, Number(body.amount) || 0),
        department: body.department || 'General',
      },
    });

    return NextResponse.json({ expense }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create expense' },
      { status: 500 }
    );
  }
}