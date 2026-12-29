import { NextResponse } from 'next/server';
import { queryDb } from '@/lib/database/db';
import { verifyCourseAdminAccess } from '@/lib/middleware/course_auth';
import { invalidateCoursesCache } from '@/lib/redis/redisClient';
import {
  fetchCourseStudioExtensions,
  slugifyCourseCategory,
  validateOptionalHttpUrl,
  generateCourseCertificateNo,
  generateCourseCertificateHash,
} from '@/lib/courses/lmsExtensions';

export async function GET(request: any, context: any) {
  try {
    const auth = await verifyCourseAdminAccess(request, context, 'view');
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
    }
    const websiteId = auth.website.id;
    const { searchParams } = new URL(request.url);
    const courseIdRaw = searchParams.get('courseId');

    if (!courseIdRaw) {
      const catRes = await queryDb(
        `SELECT cat.*,
                (SELECT COUNT(*)::int FROM website_courses c WHERE c.category_id = cat.id AND c.website_id = cat.website_id) AS course_count
         FROM website_course_categories cat
         WHERE cat.website_id = $1
         ORDER BY cat.sort_order ASC, cat.name ASC`,
        [websiteId]
      );
      return NextResponse.json({ success: true, categories: catRes.rows });
    }

    const courseId = Number(courseIdRaw);
    if (!Number.isInteger(courseId) || courseId <= 0) {
      return NextResponse.json({ error: 'Invalid courseId parameter.' }, { status: 400 });
    }

    const exists = await queryDb(
      `SELECT id FROM website_courses WHERE id = $1 AND website_id = $2 LIMIT 1`,
      [courseId, websiteId]
    );
    if (exists.rows.length === 0) {
      return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
    }

    const data = await fetchCourseStudioExtensions(websiteId, courseId, { includeAllReviews: true });
    return NextResponse.json({ success: true, ...data });
  } catch (err: any) {
    console.error('Admin course extensions GET error:', err);
    return NextResponse.json({ error: 'Failed to load course extensions.' }, { status: 500 });
  }
}

export async function POST(request: any, context: any) {
  try {
    const auth = await verifyCourseAdminAccess(request, context, 'create');
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
    }
    const websiteId = auth.website.id;
    const body = await request.json();
    const entity = String(body?.entity || '').trim();

    if (entity === 'category') {
      const name = String(body?.name || '').trim();
      if (!name) return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
      const baseSlug = slugifyCourseCategory(body?.slug || name);
      const dup = await queryDb(`SELECT id FROM website_course_categories WHERE website_id = $1 AND slug = $2 LIMIT 1`, [websiteId, baseSlug]);
      const finalSlug = dup.rows.length > 0 ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;
      const ins = await queryDb(
        `INSERT INTO website_course_categories (website_id, name, slug, description, is_active, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [websiteId, name, finalSlug, body?.description || null, body?.is_active !== false, Number(body?.sort_order || 0)]
      );
      await invalidateCoursesCache(websiteId).catch(() => {});
      return NextResponse.json({ success: true, category: ins.rows[0] }, { status: 201 });
    }

    const courseId = Number(body?.course_id);
    if (!Number.isInteger(courseId) || courseId <= 0) {
      return NextResponse.json({ error: 'Valid course_id is required.' }, { status: 400 });
    }
    const crsChk = await queryDb(`SELECT id FROM website_courses WHERE id = $1 AND website_id = $2 LIMIT 1`, [courseId, websiteId]);
    if (crsChk.rows.length === 0) return NextResponse.json({ error: 'Course not found.' }, { status: 404 });

    if (entity === 'assignment') {
      const title = String(body?.title || '').trim();
      if (!title) return NextResponse.json({ error: 'Assignment title is required.' }, { status: 400 });
      const contentId = body?.content_id ? Number(body.content_id) : null;
      if (contentId) {
        const cc = await queryDb(`SELECT id FROM website_course_contents WHERE id = $1 AND course_id = $2 AND website_id = $3 LIMIT 1`, [contentId, courseId, websiteId]);
        if (cc.rows.length === 0) return NextResponse.json({ error: 'Content item not found for this course.' }, { status: 400 });
      }
      const maxMarks = Math.max(1, Number(body?.max_marks || 100));
      const ins = await queryDb(
        `INSERT INTO website_course_assignments (
           website_id, course_id, content_id, title, description, due_date, max_marks, pdf_url, is_published
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          websiteId, courseId, contentId, title,
          body?.description || null,
          body?.due_date ? new Date(body.due_date).toISOString() : null,
          maxMarks,
          validateOptionalHttpUrl(body?.pdf_url),
          body?.is_published !== false,
        ]
      );
      return NextResponse.json({ success: true, assignment: ins.rows[0] }, { status: 201 });
    }

    if (entity === 'announcement') {
      const title = String(body?.title || '').trim();
      const message = String(body?.message || '').trim();
      if (!title || !message) return NextResponse.json({ error: 'Title and message are required.' }, { status: 400 });
      const actorId = auth.actor?.id && !auth.isCreator ? Number(auth.actor.id) : null;
      const ins = await queryDb(
        `INSERT INTO website_course_announcements (
           website_id, course_id, title, message, is_pinned, created_by_type, created_by_id
         ) VALUES ($1, $2, $3, $4, $5, 'admin', $6)
         RETURNING *`,
        [websiteId, courseId, title, message, Boolean(body?.is_pinned), actorId]
      );
      return NextResponse.json({ success: true, announcement: ins.rows[0] }, { status: 201 });
    }

    if (entity === 'certificate') {
      const enrollmentId = Number(body?.enrollment_id);
      if (!Number.isInteger(enrollmentId) || enrollmentId <= 0) {
        return NextResponse.json({ error: 'Valid enrollment_id is required.' }, { status: 400 });
      }
      const enrRes = await queryDb(
        `SELECT * FROM website_course_enrollments
         WHERE id = $1 AND course_id = $2 AND website_id = $3 AND status IN ('active', 'completed')
         LIMIT 1`,
        [enrollmentId, courseId, websiteId]
      );
      if (enrRes.rows.length === 0) {
        return NextResponse.json({ error: 'Active/completed enrollment not found for this course.' }, { status: 404 });
      }
      const enr = enrRes.rows[0];
      const existing = await queryDb(
        `SELECT * FROM website_course_certificates
         WHERE website_id = $1 AND enrollment_id = $2 AND status = 'issued'
         LIMIT 1`,
        [websiteId, enrollmentId]
      );
      if (existing.rows.length > 0) {
        return NextResponse.json({ success: true, certificate: existing.rows[0], duplicate: true });
      }
      const certNo = generateCourseCertificateNo();
      const vHash = generateCourseCertificateHash(websiteId, courseId, enrollmentId, certNo);
      const adminIssuerId = auth.actor?.type === 'admin' && !auth.isCreator ? Number(auth.actor.id || 0) || null : null;
      const tplId = body?.template_id ? Number(body.template_id) : null;
      const ins = await queryDb(
        `INSERT INTO website_course_certificates (
           website_id, course_id, enrollment_id, learner_id, student_id,
           certificate_no, template_id, issue_date, verification_hash, status, issued_by_admin_id
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_DATE, $8, 'issued', $9)
         RETURNING *`,
        [websiteId, courseId, enrollmentId, enr.learner_id, enr.student_id || null, certNo, tplId, vHash, adminIssuerId]
      );
      return NextResponse.json({ success: true, certificate: ins.rows[0] }, { status: 201 });
    }

    return NextResponse.json({ error: `Unsupported entity: ${entity}` }, { status: 400 });
  } catch (err: any) {
    console.error('Admin course extensions POST error:', err);
    return NextResponse.json({ error: err?.message || 'Failed to create course record.' }, { status: 500 });
  }
}

export async function PUT(request: any, context: any) {
  try {
    const auth = await verifyCourseAdminAccess(request, context, 'edit');
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
    }
    const websiteId = auth.website.id;
    const body = await request.json();
    const entity = String(body?.entity || '').trim();
    const id = Number(body?.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'Valid record id is required.' }, { status: 400 });
    }

    if (entity === 'category') {
      const name = String(body?.name || '').trim();
      if (!name) return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
      const upd = await queryDb(
        `UPDATE website_course_categories
         SET name = $1, description = $2, is_active = $3, sort_order = $4, updated_at = NOW()
         WHERE id = $5 AND website_id = $6
         RETURNING *`,
        [name, body?.description || null, body?.is_active !== false, Number(body?.sort_order || 0), id, websiteId]
      );
      if (upd.rows.length === 0) return NextResponse.json({ error: 'Category not found.' }, { status: 404 });
      await invalidateCoursesCache(websiteId).catch(() => {});
      return NextResponse.json({ success: true, category: upd.rows[0] });
    }

    if (entity === 'course_category') {
      const catId = body?.category_id ? Number(body.category_id) : null;
      if (catId) {
        const chk = await queryDb(`SELECT id FROM website_course_categories WHERE id = $1 AND website_id = $2 LIMIT 1`, [catId, websiteId]);
        if (chk.rows.length === 0) return NextResponse.json({ error: 'Category not found.' }, { status: 400 });
      }
      const upd = await queryDb(
        `UPDATE website_courses SET category_id = $1, updated_at = NOW() WHERE id = $2 AND website_id = $3 RETURNING id, category_id`,
        [catId, id, websiteId]
      );
      if (upd.rows.length === 0) return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
      await invalidateCoursesCache(websiteId).catch(() => {});
      return NextResponse.json({ success: true, course: upd.rows[0] });
    }

    if (entity === 'grade_submission') {
      const marks = body?.marks_obtained !== undefined && body?.marks_obtained !== '' ? Number(body.marks_obtained) : null;
      if (marks !== null && (Number.isNaN(marks) || marks < 0)) {
        return NextResponse.json({ error: 'Invalid marks_obtained value.' }, { status: 400 });
      }
      const allowedStatus = ['submitted', 'graded', 'late', 'resubmit'].includes(body?.status) ? body.status : 'graded';
      const upd = await queryDb(
        `UPDATE website_course_assignment_submissions
         SET marks_obtained = $1, feedback = $2, status = $3,
             graded_at = CASE WHEN $3 = 'graded' THEN NOW() ELSE graded_at END,
             updated_at = NOW()
         WHERE id = $4 AND website_id = $5
         RETURNING *`,
        [marks, body?.feedback || null, allowedStatus, id, websiteId]
      );
      if (upd.rows.length === 0) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
      return NextResponse.json({ success: true, submission: upd.rows[0] });
    }

    if (entity === 'review') {
      const upd = await queryDb(
        `UPDATE website_course_reviews SET is_approved = $1, updated_at = NOW()
         WHERE id = $2 AND website_id = $3 RETURNING *`,
        [Boolean(body?.is_approved), id, websiteId]
      );
      if (upd.rows.length === 0) return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
      await invalidateCoursesCache(websiteId).catch(() => {});
      return NextResponse.json({ success: true, review: upd.rows[0] });
    }

    if (entity === 'announcement') {
      const upd = await queryDb(
        `UPDATE website_course_announcements
         SET title = COALESCE(NULLIF($1, ''), title),
             message = COALESCE(NULLIF($2, ''), message),
             is_pinned = COALESCE($3, is_pinned),
             updated_at = NOW()
         WHERE id = $4 AND website_id = $5
         RETURNING *`,
        [String(body?.title || '').trim(), String(body?.message || '').trim(), body?.is_pinned, id, websiteId]
      );
      if (upd.rows.length === 0) return NextResponse.json({ error: 'Announcement not found.' }, { status: 404 });
      return NextResponse.json({ success: true, announcement: upd.rows[0] });
    }

    if (entity === 'certificate') {
      const status = body?.status === 'revoked' ? 'revoked' : 'issued';
      const upd = await queryDb(
        `UPDATE website_course_certificates SET status = $1, updated_at = NOW()
         WHERE id = $2 AND website_id = $3 RETURNING *`,
        [status, id, websiteId]
      );
      if (upd.rows.length === 0) return NextResponse.json({ error: 'Certificate not found.' }, { status: 404 });
      return NextResponse.json({ success: true, certificate: upd.rows[0] });
    }

    return NextResponse.json({ error: `Unsupported entity: ${entity}` }, { status: 400 });
  } catch (err: any) {
    console.error('Admin course extensions PUT error:', err);
    return NextResponse.json({ error: err?.message || 'Failed to update course record.' }, { status: 500 });
  }
}

export async function DELETE(request: any, context: any) {
  try {
    const auth = await verifyCourseAdminAccess(request, context, 'delete');
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
    }
    const websiteId = auth.website.id;
    const { searchParams } = new URL(request.url);
    const entity = searchParams.get('entity') || '';
    const id = Number(searchParams.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'Valid id is required.' }, { status: 400 });
    }

    const tableMap: Record<string, string> = {
      category: 'website_course_categories',
      assignment: 'website_course_assignments',
      announcement: 'website_course_announcements',
      review: 'website_course_reviews',
      certificate: 'website_course_certificates',
      attendance: 'website_live_class_attendance',
    };
    const table = tableMap[entity];
    if (!table) {
      return NextResponse.json({ error: `Unsupported entity: ${entity}` }, { status: 400 });
    }

    const del = await queryDb(`DELETE FROM ${table} WHERE id = $1 AND website_id = $2 RETURNING id`, [id, websiteId]);
    if (del.rows.length === 0) {
      return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
    }
    if (entity === 'category' || entity === 'review') {
      await invalidateCoursesCache(websiteId).catch(() => {});
    }
    return NextResponse.json({ success: true, deletedId: id });
  } catch (err: any) {
    console.error('Admin course extensions DELETE error:', err);
    return NextResponse.json({ error: 'Failed to delete record.' }, { status: 500 });
  }
}
