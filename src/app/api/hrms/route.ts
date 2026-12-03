import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const ALLOWED_CATEGORIES = new Set([
  'leave',
  'wfh',
  'comp-off',
  'holiday',
  'reimbursement',
  'salary',
  'shift',
  'policy',
  'announcement',
  'attendance',
]);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category')?.trim();

    const where =
      category && ALLOWED_CATEGORIES.has(category) ? { category } : undefined;

    const [records, config] = await Promise.all([
      prisma.hrmsRecord.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.hrmsConfig.findUnique({ where: { id: 'default' } }),
    ]);

    return NextResponse.json({
      records,
      config: config ?? {
        id: 'default',
        geofenceEnabled: false,
        biometricEnabled: true,
      },
    });
  } catch (err) {
    console.error('GET /api/hrms error:', err);
    return NextResponse.json(
      { error: 'Failed to load HRMS records.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body?.type === 'config') {
      const updatedConfig = await prisma.hrmsConfig.upsert({
        where: { id: 'default' },
        update: {
          geofenceEnabled:
            typeof body.geofenceEnabled === 'boolean'
              ? body.geofenceEnabled
              : false,
          biometricEnabled:
            typeof body.biometricEnabled === 'boolean'
              ? body.biometricEnabled
              : true,
        },
        create: {
          id: 'default',
          geofenceEnabled:
            typeof body.geofenceEnabled === 'boolean'
              ? body.geofenceEnabled
              : false,
          biometricEnabled:
            typeof body.biometricEnabled === 'boolean'
              ? body.biometricEnabled
              : true,
        },
      });
      return NextResponse.json({ config: updatedConfig }, { status: 200 });
    }

    const category = String(body?.category || '').trim();
    const title = String(body?.title || '').trim();

    if (!ALLOWED_CATEGORIES.has(category)) {
      return NextResponse.json(
        { error: 'Invalid HRMS category.' },
        { status: 400 }
      );
    }

    if (!title) {
      return NextResponse.json(
        { error: 'Title or name is required.' },
        { status: 400 }
      );
    }

    const created = await prisma.hrmsRecord.create({
      data: {
        category,
        title,
        status: String(body?.status || 'Pending').trim() || 'Pending',
        payload:
          body?.payload && typeof body.payload === 'object' ? body.payload : {},
      },
    });

    return NextResponse.json({ record: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/hrms error:', err);
    return NextResponse.json(
      { error: 'Failed to save HRMS record.' },
      { status: 500 }
    );
  }
}