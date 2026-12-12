import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const jobs = await prisma.jobOpening.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { candidates: true } },
      },
    });

    const formatted = jobs.map((j) => ({
      id: j.id,
      role: j.role,
      type: j.type,
      location: j.location,
      status: j.status,
      applicationForm: j.applicationForm,
      applicants: j._count.candidates,
      createdAt: j.createdAt,
    }));

    return NextResponse.json({ jobs: formatted });
  } catch (error) {
    console.error('GET /api/hiring/jobs error:', error);
    return NextResponse.json({ error: 'Failed to load job openings' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { role, type, location, status } = body;

    if (!role?.trim()) {
      return NextResponse.json({ error: 'Job role is required' }, { status: 400 });
    }

    const job = await prisma.jobOpening.create({
      data: {
        role: role.trim(),
        type: type || 'Full-time',
        location: location?.trim() || 'Remote',
        status: status || 'Open',
      },
    });

    return NextResponse.json({ job: { ...job, applicants: 0 } }, { status: 201 });
  } catch (error) {
    console.error('POST /api/hiring/jobs error:', error);
    return NextResponse.json({ error: 'Failed to create job opening' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, role, type, location, status } = body;

    if (!id) {
      return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
    }

    const job = await prisma.jobOpening.update({
      where: { id },
      data: {
        ...(role !== undefined ? { role: role.trim() } : {}),
        ...(type !== undefined ? { type } : {}),
        ...(location !== undefined ? { location: location.trim() } : {}),
        ...(status !== undefined ? { status } : {}),
      },
      include: { _count: { select: { candidates: true } } },
    });

    return NextResponse.json({
      job: { ...job, applicants: job._count.candidates },
    });
  } catch (error) {
    console.error('PATCH /api/hiring/jobs error:', error);
    return NextResponse.json({ error: 'Failed to update job opening' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
    }

    await prisma.jobOpening.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/hiring/jobs error:', error);
    return NextResponse.json({ error: 'Failed to delete job opening' }, { status: 500 });
  }
}