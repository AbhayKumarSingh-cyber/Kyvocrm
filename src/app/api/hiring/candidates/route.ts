import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

function resolveOnboardingPassword(
  candidateName: string,
  customPassword?: unknown
): string {
  if (typeof customPassword === 'string' && customPassword.trim().length > 0) {
    return customPassword.trim();
  }

  const firstName =
    candidateName
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'user';

  return `${firstName}@123`;
}

export async function GET() {
  try {
    const candidates = await prisma.candidate.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        evaluations: { orderBy: { createdAt: 'desc' } },
      },
    });
    return NextResponse.json({ candidates });
  } catch (error) {
    console.error('GET /api/hiring/candidates error:', error);
    return NextResponse.json(
      { error: 'Failed to load candidates' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      email,
      phone,
      role,
      stage,
      source,
      resumeScore,
      interviewScore,
      notes,
      jobId,
      reviewer,
    } = body;

    if (!name?.trim() || !role?.trim()) {
      return NextResponse.json(
        { error: 'Candidate name and role are required' },
        { status: 400 }
      );
    }

    const parsedResume =
      resumeScore !== undefined && resumeScore !== '' && resumeScore !== null
        ? Math.min(100, Math.max(0, Number(resumeScore)))
        : null;
    const parsedInterview =
      interviewScore !== undefined &&
      interviewScore !== '' &&
      interviewScore !== null
        ? Math.min(100, Math.max(0, Number(interviewScore)))
        : null;

    const initialStage = stage || 'Applied';
    const normalizedEmail = (email?.trim() || 'candidate@example.com').toLowerCase();

    const candidate = await prisma.candidate.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        phone: phone?.trim() || null,
        role: role.trim(),
        stage: initialStage,
        source: source || 'LinkedIn',
        resumeScore: parsedResume,
        interviewScore: parsedInterview,
        notes: notes?.trim() || null,
        jobId: jobId || null,
        evaluations: {
          create: {
            stage: initialStage,
            score:
              initialStage === 'Interview' ? parsedInterview : parsedResume,
            feedback: notes?.trim() || 'Candidate added to pipeline',
            reviewer: reviewer || 'System',
          },
        },
      },
      include: { evaluations: { orderBy: { createdAt: 'desc' } } },
    });

    return NextResponse.json({ candidate }, { status: 201 });
  } catch (error) {
    console.error('POST /api/hiring/candidates error:', error);
    return NextResponse.json(
      { error: 'Failed to create candidate' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      id,
      name,
      email,
      phone,
      role,
      stage,
      source,
      resumeScore,
      interviewScore,
      notes,
      evaluationNote,
      reviewer,
      initialPassword,
    } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'Candidate ID is required' },
        { status: 400 }
      );
    }

    const parsedResume =
      resumeScore === undefined
        ? undefined
        : resumeScore === '' || resumeScore === null
        ? null
        : Math.min(100, Math.max(0, Number(resumeScore)));

    const parsedInterview =
      interviewScore === undefined
        ? undefined
        : interviewScore === '' || interviewScore === null
        ? null
        : Math.min(100, Math.max(0, Number(interviewScore)));

    const existing = await prisma.candidate.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Candidate not found' },
        { status: 404 }
      );
    }

    const nextStage = stage ?? existing.stage;
    const shouldLogEvaluation =
      stage !== undefined ||
      parsedResume !== undefined ||
      parsedInterview !== undefined ||
      Boolean(evaluationNote?.trim());

    const logScore =
      nextStage === 'Interview'
        ? parsedInterview ?? existing.interviewScore
        : nextStage === 'Resume Screening' || nextStage === 'Screening'
        ? parsedResume ?? existing.resumeScore
        : parsedInterview ?? parsedResume ?? null;

    const candidate = await prisma.candidate.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: name.trim() } : {}),
        ...(email !== undefined ? { email: email.trim().toLowerCase() } : {}),
        ...(phone !== undefined ? { phone: phone?.trim() || null } : {}),
        ...(role !== undefined ? { role: role.trim() } : {}),
        ...(stage !== undefined ? { stage } : {}),
        ...(source !== undefined ? { source } : {}),
        ...(parsedResume !== undefined ? { resumeScore: parsedResume } : {}),
        ...(parsedInterview !== undefined
          ? { interviewScore: parsedInterview }
          : {}),
        ...(notes !== undefined ? { notes: notes?.trim() || null } : {}),
        ...(shouldLogEvaluation
          ? {
              evaluations: {
                create: {
                  stage: nextStage,
                  score: logScore,
                  feedback:
                    evaluationNote?.trim() || `Stage updated to ${nextStage}`,
                  reviewer: reviewer || 'Admin',
                },
              },
            }
          : {}),
      },
      include: { evaluations: { orderBy: { createdAt: 'desc' } } },
    });

    let onboardingCredentials: {
      email: string;
      password: string;
    } | null = null;

    if (nextStage === 'Hired') {
      const normalizedEmail = candidate.email.trim().toLowerCase();
      const plainPassword = resolveOnboardingPassword(
        candidate.name,
        initialPassword
      );
      const hashedPassword = await bcrypt.hash(plainPassword, 10);

      await prisma.user.upsert({
        where: { email: normalizedEmail },
        update: {
          name: candidate.name,
          phone: candidate.phone ?? null,
          department: candidate.role || 'General',
          role: 'Team Member',
          status: 'Active',
          password: hashedPassword,
        },
        create: {
          name: candidate.name,
          email: normalizedEmail,
          phone: candidate.phone ?? null,
          department: candidate.role || 'General',
          role: 'Team Member',
          status: 'Active',
          crmAccess: 'All CRMs',
          password: hashedPassword,
        },
      });

      onboardingCredentials = {
        email: normalizedEmail,
        password: plainPassword,
      };
    }

    return NextResponse.json({ candidate, onboardingCredentials });
  } catch (error) {
    console.error('PATCH /api/hiring/candidates error:', error);
    return NextResponse.json(
      { error: 'Failed to update candidate' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Candidate ID is required' },
        { status: 400 }
      );
    }

    await prisma.candidate.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/hiring/candidates error:', error);
    return NextResponse.json(
      { error: 'Failed to delete candidate' },
      { status: 500 }
    );
  }
}