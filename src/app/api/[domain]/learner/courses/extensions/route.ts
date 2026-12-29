import { NextResponse } from 'next/server';
import { queryDb } from '@/lib/database/db';
import { resolveWebsiteFromRequest } from '@/lib/middleware/websiteResolver';
import { getLearnerSession } from '@/lib/middleware/learners';
import { getStudentSession } from '@/lib/middleware/students';
import {
  resolveEnrolledCourseAccess,
  fetchLearnerCourseExtensions,
  handleLearnerExtensionPost,
} from '@/lib/courses/lmsExtensions';

async function resolveViewer(request: any, context: any) {
  const website = await resolveWebsiteFromRequest(request, context);
  if (!website) return { error: 'Educational institution not found.', status: 404 };

  const [learnerSession, studentSession] = await Promise.all([
    getLearnerSession(request),
    getStudentSession(request),
  ]);
  const validStudent =
    studentSession && studentSession.isActive && studentSession.isVerified &&
    (!studentSession.website_id || String(studentSession.website_id) === String(website.id))
      ? studentSession : null;
  const validLearner =
    learnerSession && (!learnerSession.website_id || String(learnerSession.website_id) === String(website.id))
      ? learnerSession : null;

  if (!validLearner && !validStudent) {
    return { error: 'Unauthorized: Learner or Student login required.', status: 401 };
  }

  let learnerId: number | null = validLearner?.id ? Number(validLearner.id) : null;
  if (!learnerId && validStudent) {
    const lRes = await queryDb(
      `SELECT id FROM website_course_learners
       WHERE website_id = $1 AND (student_id = $2 OR LOWER(email) = LOWER($3))
       ORDER BY CASE WHEN student_id = $2 THEN 1 ELSE 2 END LIMIT 1`,
      [website.id, validStudent.id, validStudent.email || '']
    );
    learnerId = lRes.rows[0]?.id ? Number(lRes.rows[0].id) : null;
  }

  return { website, learnerId, studentId: validStudent?.id ? Number(validStudent.id) : null };
}

export async function GET(request: any, context: any) {
  try {
    const auth = await resolveViewer(request, context);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });

    const { searchParams } = new URL(request.url);
    const courseId = Number(searchParams.get('courseId'));
    if (!Number.isInteger(courseId) || courseId <= 0) {
      return NextResponse.json({ error: 'Valid courseId is required.' }, { status: 400 });
    }

    const enrollment = await resolveEnrolledCourseAccess(auth.website.id, courseId, auth.learnerId ?? null, auth.studentId ?? null);
    if (!enrollment) {
      return NextResponse.json({ error: 'Active course enrollment required.' }, { status: 403 });
    }

    const data = await fetchLearnerCourseExtensions(auth.website.id, courseId, Number(enrollment.learner_id));
    return NextResponse.json({ success: true, ...data });
  } catch (err: any) {
    console.error('Learner course extensions GET error:', err);
    return NextResponse.json({ error: 'Failed to load course details.' }, { status: 500 });
  }
}

export async function POST(request: any, context: any) {
  try {
    const auth = await resolveViewer(request, context);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
    const body = await request.json();
    const res = await handleLearnerExtensionPost({
      websiteId: auth.website.id,
      learnerId: auth.learnerId || 0,
      studentId: auth.studentId ?? null,
      body,
    });
    return NextResponse.json(res.payload, { status: res.status });
  } catch (err: any) {
    console.error('Learner course extensions POST error:', err);
    return NextResponse.json({ error: 'Failed to submit action.' }, { status: 500 });
  }
}
