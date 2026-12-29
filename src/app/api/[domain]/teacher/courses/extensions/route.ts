import { NextResponse } from 'next/server';
import { queryDb } from '@/lib/database/db';
import { resolveWebsiteFromRequest, hasTenantModuleAllowance } from '@/lib/middleware/websiteResolver';
import { getTeacherSession } from '@/lib/middleware/teacher';
import { isTeacherAssignedToCourse } from '@/lib/middleware/course_auth';
import { getWebsiteMonthlyUsageAndLimits } from '@/lib/database/usageLimiter';
import { verifyTeacherCanManageCourseTopic } from '@/lib/courses/topicsAndPeriods';
import { fetchCourseStudioExtensions, validateOptionalHttpUrl } from '@/lib/courses/lmsExtensions';

async function authenticateTeacherForCourse(request: any, context: any, courseId: number) {
  const website = await resolveWebsiteFromRequest(request, context);
  if (!website) return { error: 'Educational institution not found.', status: 404 };

  const limits = await getWebsiteMonthlyUsageAndLimits(website.id);
  const hasAllowance =
    limits.isCourseAllowed ||
    (await hasTenantModuleAllowance(website, 'lms')) ||
    (await hasTenantModuleAllowance(website, 'courses'));
  if (!hasAllowance) return { error: 'LMS & Course module not enabled on this plan.', status: 403 };

  const teacher = await getTeacherSession(request);
  if (!teacher || (teacher.website_id && String(teacher.website_id) !== String(website.id))) {
    return { error: 'Unauthorized: Teacher login required.', status: 401 };
  }

  if (!Number.isInteger(courseId) || courseId <= 0) {
    return { error: 'Valid courseId is required.', status: 400 };
  }

  const [assignedCourse, assignedTopic] = await Promise.all([
    isTeacherAssignedToCourse(website.id, teacher.id, courseId),
    verifyTeacherCanManageCourseTopic(website.id, teacher.id, courseId),
  ]);
  if (!assignedCourse && !assignedTopic) {
    return { error: 'Forbidden: You are not assigned to this course or its topics.', status: 403 };
  }

  return { website, teacher };
}

export async function GET(request: any, context: any) {
  try {
    const { searchParams } = new URL(request.url);
    const courseId = Number(searchParams.get('courseId'));
    const auth = await authenticateTeacherForCourse(request, context, courseId);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });

    const data = await fetchCourseStudioExtensions(auth.website.id, courseId, { includeAllReviews: false });
    return NextResponse.json({ success: true, ...data });
  } catch (err: any) {
    console.error('Teacher course extensions GET error:', err);
    return NextResponse.json({ error: 'Failed to load course extensions.' }, { status: 500 });
  }
}

export async function POST(request: any, context: any) {
  try {
    const body = await request.json();
    const courseId = Number(body?.course_id);
    const auth = await authenticateTeacherForCourse(request, context, courseId);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });

    const websiteId = auth.website.id;
    const teacherId = Number(auth.teacher.id);
    const entity = String(body?.entity || '').trim();

    if (entity === 'assignment') {
      const title = String(body?.title || '').trim();
      if (!title) return NextResponse.json({ error: 'Assignment title is required.' }, { status: 400 });
      const contentId = body?.content_id ? Number(body.content_id) : null;
      if (contentId) {
        const cc = await queryDb(`SELECT id FROM website_course_contents WHERE id = $1 AND course_id = $2 AND website_id = $3 LIMIT 1`, [contentId, courseId, websiteId]);
        if (cc.rows.length === 0) return NextResponse.json({ error: 'Content item not found for this course.' }, { status: 400 });
      }
      const ins = await queryDb(
        `INSERT INTO website_course_assignments (
           website_id, course_id, content_id, title, description, due_date, max_marks, pdf_url, is_published, created_by_teacher_id
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
          websiteId, courseId, contentId, title,
          body?.description || null,
          body?.due_date ? new Date(body.due_date).toISOString() : null,
          Math.max(1, Number(body?.max_marks || 100)),
          validateOptionalHttpUrl(body?.pdf_url),
          body?.is_published !== false,
          teacherId,
        ]
      );
      return NextResponse.json({ success: true, assignment: ins.rows[0] }, { status: 201 });
    }

    if (entity === 'announcement') {
      const title = String(body?.title || '').trim();
      const message = String(body?.message || '').trim();
      if (!title || !message) return NextResponse.json({ error: 'Title and message are required.' }, { status: 400 });
      const ins = await queryDb(
        `INSERT INTO website_course_announcements (
           website_id, course_id, title, message, is_pinned, created_by_type, created_by_id
         ) VALUES ($1, $2, $3, $4, $5, 'teacher', $6)
         RETURNING *`,
        [websiteId, courseId, title, message, Boolean(body?.is_pinned), teacherId]
      );
      return NextResponse.json({ success: true, announcement: ins.rows[0] }, { status: 201 });
    }

    return NextResponse.json({ error: `Unsupported entity: ${entity}` }, { status: 400 });
  } catch (err: any) {
    console.error('Teacher course extensions POST error:', err);
    return NextResponse.json({ error: 'Failed to save record.' }, { status: 500 });
  }
}

export async function PUT(request: any, context: any) {
  try {
    const body = await request.json();
    const courseId = Number(body?.course_id);
    const auth = await authenticateTeacherForCourse(request, context, courseId);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });

    const websiteId = auth.website.id;
    const entity = String(body?.entity || '').trim();
    const id = Number(body?.id);
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: 'Valid id required.' }, { status: 400 });

    if (entity === 'grade_submission') {
      const marks = body?.marks_obtained !== undefined && body?.marks_obtained !== '' ? Number(body.marks_obtained) : null;
      if (marks !== null && (Number.isNaN(marks) || marks < 0)) {
        return NextResponse.json({ error: 'Invalid marks_obtained value.' }, { status: 400 });
      }
      const allowedStatus = ['submitted', 'graded', 'late', 'resubmit'].includes(body?.status) ? body.status : 'graded';
      const upd = await queryDb(
        `UPDATE website_course_assignment_submissions s
         SET marks_obtained = $1, feedback = $2, status = $3,
             graded_at = CASE WHEN $3 = 'graded' THEN NOW() ELSE graded_at END,
             updated_at = NOW()
         FROM website_course_assignments a
         WHERE s.id = $4 AND s.website_id = $5 AND s.assignment_id = a.id AND a.course_id = $6
         RETURNING s.*`,
        [marks, body?.feedback || null, allowedStatus, id, websiteId, courseId]
      );
      if (upd.rows.length === 0) return NextResponse.json({ error: 'Submission not found for this course.' }, { status: 404 });
      return NextResponse.json({ success: true, submission: upd.rows[0] });
    }

    if (entity === 'announcement') {
      const upd = await queryDb(
        `UPDATE website_course_announcements
         SET title = COALESCE(NULLIF($1, ''), title),
             message = COALESCE(NULLIF($2, ''), message),
             is_pinned = COALESCE($3, is_pinned),
             updated_at = NOW()
         WHERE id = $4 AND course_id = $5 AND website_id = $6
         RETURNING *`,
        [String(body?.title || '').trim(), String(body?.message || '').trim(), body?.is_pinned, id, courseId, websiteId]
      );
      if (upd.rows.length === 0) return NextResponse.json({ error: 'Announcement not found.' }, { status: 404 });
      return NextResponse.json({ success: true, announcement: upd.rows[0] });
    }

    return NextResponse.json({ error: `Unsupported entity: ${entity}` }, { status: 400 });
  } catch (err: any) {
    console.error('Teacher course extensions PUT error:', err);
    return NextResponse.json({ error: 'Failed to update record.' }, { status: 500 });
  }
}

export async function DELETE(request: any, context: any) {
  try {
    const { searchParams } = new URL(request.url);
    const courseId = Number(searchParams.get('courseId'));
    const entity = searchParams.get('entity') || '';
    const id = Number(searchParams.get('id'));
    const auth = await authenticateTeacherForCourse(request, context, courseId);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });

    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: 'Valid id required.' }, { status: 400 });

    const table = entity === 'assignment'
      ? 'website_course_assignments'
      : entity === 'announcement'
        ? 'website_course_announcements'
        : null;
    if (!table) return NextResponse.json({ error: `Unsupported entity: ${entity}` }, { status: 400 });

    const del = await queryDb(
      `DELETE FROM ${table} WHERE id = $1 AND course_id = $2 AND website_id = $3 RETURNING id`,
      [id, courseId, auth.website.id]
    );
    if (del.rows.length === 0) return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
    return NextResponse.json({ success: true, deletedId: id });
  } catch (err: any) {
    console.error('Teacher course extensions DELETE error:', err);
    return NextResponse.json({ error: 'Failed to delete record.' }, { status: 500 });
  }
}
