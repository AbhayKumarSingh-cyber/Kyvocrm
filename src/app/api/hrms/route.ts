import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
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

function getUtcDayRange(dateInput?: unknown) {
  const raw = typeof dateInput === 'string' ? dateInput.trim() : '';
  const isValidDay = /^\d{4}-\d{2}-\d{2}$/.test(raw);
  const dateKey = isValidDay ? raw : new Date().toISOString().slice(0, 10);

  return {
    dateKey,
    dayStart: new Date(`${dateKey}T00:00:00.000Z`),
    dayEnd: new Date(`${dateKey}T23:59:59.999Z`),
  };
}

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

    const status = String(body?.status || 'Pending').trim() || 'Pending';
    const rawPayload =
      body?.payload && typeof body.payload === 'object'
        ? (body.payload as Record<string, unknown>)
        : {};

    // One person, one time per day + explicit attendance date
    if (category === 'attendance') {
      const { dateKey, dayStart, dayEnd } = getUtcDayRange(
        rawPayload.date ?? body?.date
      );
      const markedAt = new Date().toISOString();

      const nextPayload = {
        ...rawPayload,
        date: dateKey,
        markedDate: dateKey,
        markedAt,
      } as Prisma.InputJsonValue;

      const existing = await prisma.hrmsRecord.findFirst({
        where: {
          category: 'attendance',
          title: { equals: title, mode: 'insensitive' },
          createdAt: { gte: dayStart, lte: dayEnd },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (existing) {
        return NextResponse.json(
          {
            error: `Attendance already marked for ${title} on ${dateKey}.`,
            date: dateKey,
            existingId: existing.id,
          },
          { status: 409 }
        );
      }

      const created = await prisma.hrmsRecord.create({
        data: {
          category: 'attendance',
          title,
          status: status === 'Pending' ? 'Present' : status,
          payload: nextPayload,
        },
      });

      return NextResponse.json(
        { record: created, date: dateKey },
        { status: 201 }
      );
    }

    const created = await prisma.hrmsRecord.create({
      data: {
        category,
        title,
        status,
        payload: rawPayload as Prisma.InputJsonValue,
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