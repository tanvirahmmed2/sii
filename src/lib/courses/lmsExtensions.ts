import crypto from 'crypto';
import { queryDb } from '@/lib/database/db';
import { invalidateCoursesCache } from '@/lib/redis/redisClient';

export function slugifyCourseCategory(name: string): string {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || 'category';
}

export function validateOptionalHttpUrl(raw: unknown): string | null {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  try {
    const u = new URL(s);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
  } catch {}
  return null;
}

export function generateCourseCertificateNo(): string {
  const yr = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CCERT-${yr}-${rand}`;
}

export function generateCourseCertificateHash(
  websiteId: string | number,
  courseId: string | number,
  enrollmentId: string | number,
  certificateNo: string
): string {
  return crypto
    .createHash('sha256')
    .update(`${websiteId}:${courseId}:${enrollmentId}:${certificateNo}:${crypto.randomBytes(12).toString('hex')}`)
    .digest('hex');
}

export async function resolveEnrolledCourseAccess(
  websiteId: string | number,
  courseId: number,
  learnerId: number | null,
  studentId: number | null
) {
  const res = await queryDb(
    `SELECT e.*, c.title AS course_title
     FROM website_course_enrollments e
     JOIN website_courses c ON c.id = e.course_id
     LEFT JOIN website_course_learners l ON l.id = e.learner_id
     WHERE e.website_id = $1 AND e.course_id = $2
       AND e.status IN ('active', 'completed')
       AND (
         ($3::bigint IS NOT NULL AND e.learner_id = $3)
         OR ($4::bigint IS NOT NULL AND (e.student_id = $4 OR l.student_id = $4))
       )
     ORDER BY e.id DESC
     LIMIT 1`,
    [websiteId, courseId, learnerId || null, studentId || null]
  );
  return res.rows[0] || null;
}

/**
 * Canonical course progress calculation:
 * `website_course_contents` -> `website_course_content_progress` -> `website_course_enrollments.progress_percent`
 */
export async function recomputeCourseEnrollmentProgress(
  executor: { query: (sql: string, params?: any[]) => Promise<any> },
  websiteId: string | number,
  courseId: number,
  learnerId: number,
  enrollmentId: number
) {
  const statsRes = await executor.query(
    `SELECT
       (SELECT COUNT(*)::int FROM website_course_contents WHERE website_id = $1 AND course_id = $2 AND is_published = TRUE) AS total_count,
       (SELECT COUNT(*)::int FROM website_course_content_progress p
        JOIN website_course_contents cc ON cc.id = p.content_id
        WHERE p.website_id = $1 AND p.course_id = $2 AND p.learner_id = $3 AND p.is_completed = TRUE AND cc.is_published = TRUE) AS done_count`,
    [websiteId, courseId, learnerId]
  );

  const totalCount = Number(statsRes.rows[0]?.total_count || 0);
  const doneCount = Number(statsRes.rows[0]?.done_count || 0);
  const progressPercent = totalCount > 0 ? Number(((doneCount / totalCount) * 100).toFixed(2)) : 0;
  const newStatus = progressPercent >= 100 && totalCount > 0 ? 'completed' : 'active';

  await executor.query(
    `UPDATE website_course_enrollments
     SET progress_percent = $1,
         status = $2,
         completed_at = CASE WHEN $2 = 'completed' THEN COALESCE(completed_at, NOW()) ELSE NULL END,
         updated_at = NOW()
     WHERE id = $3 AND website_id = $4`,
    [progressPercent, newStatus, enrollmentId, websiteId]
  );

  return { progress_percent: progressPercent, status: newStatus, completed_count: doneCount, total_count: totalCount };
}

export async function fetchCourseStudioExtensions(
  websiteId: string | number,
  courseId: number,
  opts: { includeAllReviews?: boolean } = {}
) {
  const [
    categoriesRes,
    assignmentsRes,
    submissionsRes,
    announcementsRes,
    reviewsRes,
    attendanceRes,
    certificatesRes,
  ] = await Promise.all([
    queryDb(
      `SELECT id, name, slug, description, is_active, sort_order
       FROM website_course_categories
       WHERE website_id = $1
       ORDER BY sort_order ASC, name ASC`,
      [websiteId]
    ),
    queryDb(
      `SELECT a.*, cc.title AS content_title, t.name AS teacher_name,
              (SELECT COUNT(*)::int FROM website_course_assignment_submissions s WHERE s.assignment_id = a.id AND s.website_id = a.website_id) AS submission_count
       FROM website_course_assignments a
       LEFT JOIN website_course_contents cc ON cc.id = a.content_id
       LEFT JOIN website_teachers t ON t.id = a.created_by_teacher_id
       WHERE a.website_id = $1 AND a.course_id = $2
       ORDER BY a.created_at DESC`,
      [websiteId, courseId]
    ),
    queryDb(
      `SELECT s.*, a.title AS assignment_title, a.max_marks,
              l.name AS learner_name, l.enrollment_uid
       FROM website_course_assignment_submissions s
       JOIN website_course_assignments a ON a.id = s.assignment_id
       JOIN website_course_learners l ON l.id = s.learner_id
       WHERE s.website_id = $1 AND a.course_id = $2
       ORDER BY s.submitted_at DESC`,
      [websiteId, courseId]
    ),
    queryDb(
      `SELECT * FROM website_course_announcements
       WHERE website_id = $1 AND course_id = $2
       ORDER BY is_pinned DESC, created_at DESC`,
      [websiteId, courseId]
    ),
    queryDb(
      `SELECT r.*, l.name AS learner_name, l.enrollment_uid
       FROM website_course_reviews r
       JOIN website_course_learners l ON l.id = r.learner_id
       WHERE r.website_id = $1 AND r.course_id = $2
         ${opts.includeAllReviews ? '' : 'AND r.is_approved = TRUE'}
       ORDER BY r.created_at DESC`,
      [websiteId, courseId]
    ),
    queryDb(
      `SELECT att.*, l.name AS learner_name, l.enrollment_uid,
              p.title AS period_title, lc.title AS live_class_title
       FROM website_live_class_attendance att
       JOIN website_course_learners l ON l.id = att.learner_id
       LEFT JOIN website_course_periods p ON p.id = att.period_id
       LEFT JOIN website_live_classes lc ON lc.id = att.live_class_id
       WHERE att.website_id = $1 AND att.course_id = $2
       ORDER BY att.joined_at DESC
       LIMIT 200`,
      [websiteId, courseId]
    ),
    queryDb(
      `SELECT cert.*, l.name AS learner_name, l.enrollment_uid, e.enrollment_code, e.progress_percent
       FROM website_course_certificates cert
       JOIN website_course_learners l ON l.id = cert.learner_id
       JOIN website_course_enrollments e ON e.id = cert.enrollment_id
       WHERE cert.website_id = $1 AND cert.course_id = $2
       ORDER BY cert.created_at DESC`,
      [websiteId, courseId]
    ),
  ]);

  const approvedReviews = reviewsRes.rows.filter((r: any) => r.is_approved);
  const avgRating = approvedReviews.length
    ? Number((approvedReviews.reduce((s: number, r: any) => s + Number(r.rating || 0), 0) / approvedReviews.length).toFixed(2))
    : 0;

  return {
    categories: categoriesRes.rows,
    assignments: assignmentsRes.rows,
    submissions: submissionsRes.rows,
    announcements: announcementsRes.rows,
    reviews: reviewsRes.rows,
    review_summary: { avg_rating: avgRating, review_count: approvedReviews.length },
    attendance: attendanceRes.rows,
    certificates: certificatesRes.rows,
  };
}

export async function fetchLearnerCourseExtensions(
  websiteId: string | number,
  courseId: number,
  learnerId: number
) {
  const [assignmentsRes, announcementsRes, reviewsRes, certificatesRes, attendanceRes] = await Promise.all([
    queryDb(
      `SELECT a.*, cc.title AS content_title,
              s.id AS submission_id, s.submission_text, s.file_url AS submission_file_url,
              s.marks_obtained, s.feedback, s.status AS submission_status, s.submitted_at, s.graded_at
       FROM website_course_assignments a
       LEFT JOIN website_course_contents cc ON cc.id = a.content_id
       LEFT JOIN website_course_assignment_submissions s
         ON s.assignment_id = a.id AND s.website_id = a.website_id AND s.learner_id = $3
       WHERE a.website_id = $1 AND a.course_id = $2 AND a.is_published = TRUE
       ORDER BY a.due_date ASC NULLS LAST, a.created_at DESC`,
      [websiteId, courseId, learnerId]
    ),
    queryDb(
      `SELECT id, title, message, is_pinned, created_by_type, created_at
       FROM website_course_announcements
       WHERE website_id = $1 AND course_id = $2
       ORDER BY is_pinned DESC, created_at DESC`,
      [websiteId, courseId]
    ),
    queryDb(
      `SELECT r.id, r.rating, r.review_text, r.is_approved, r.created_at, r.learner_id,
              l.name AS learner_name
       FROM website_course_reviews r
       JOIN website_course_learners l ON l.id = r.learner_id
       WHERE r.website_id = $1 AND r.course_id = $2
         AND (r.is_approved = TRUE OR r.learner_id = $3)
       ORDER BY r.created_at DESC`,
      [websiteId, courseId, learnerId]
    ),
    queryDb(
      `SELECT cert.*, c.title AS course_title
       FROM website_course_certificates cert
       JOIN website_courses c ON c.id = cert.course_id
       WHERE cert.website_id = $1 AND cert.course_id = $2 AND cert.learner_id = $3
       ORDER BY cert.created_at DESC`,
      [websiteId, courseId, learnerId]
    ),
    queryDb(
      `SELECT id, period_id, live_class_id, joined_at, left_at, duration_seconds
       FROM website_live_class_attendance
       WHERE website_id = $1 AND course_id = $2 AND learner_id = $3
       ORDER BY joined_at DESC
       LIMIT 50`,
      [websiteId, courseId, learnerId]
    ),
  ]);

  const approved = reviewsRes.rows.filter((r: any) => r.is_approved);
  const myReview = reviewsRes.rows.find((r: any) => Number(r.learner_id) === Number(learnerId)) || null;
  const avgRating = approved.length
    ? Number((approved.reduce((s: number, r: any) => s + Number(r.rating || 0), 0) / approved.length).toFixed(2))
    : 0;

  return {
    assignments: assignmentsRes.rows,
    announcements: announcementsRes.rows,
    reviews: reviewsRes.rows,
    my_review: myReview,
    review_summary: { avg_rating: avgRating, review_count: approved.length },
    certificates: certificatesRes.rows,
    attendance: attendanceRes.rows,
  };
}

export async function handleLearnerExtensionPost(params: {
  websiteId: string | number;
  learnerId: number;
  studentId: number | null;
  body: any;
}): Promise<{ status: number; payload: any }> {
  const { websiteId, learnerId, studentId, body } = params;
  const action = String(body?.action || '').trim();
  const courseId = Number(body?.course_id);
  if (!Number.isInteger(courseId) || courseId <= 0) {
    return { status: 400, payload: { error: 'Valid course_id is required.' } };
  }

  const enrollment = await resolveEnrolledCourseAccess(websiteId, courseId, learnerId, studentId);
  if (!enrollment) {
    return { status: 403, payload: { error: 'Active course enrollment required.' } };
  }

  if (action === 'submit_assignment') {
    const assignmentId = Number(body?.assignment_id);
    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return { status: 400, payload: { error: 'Valid assignment_id is required.' } };
    }
    const asgRes = await queryDb(
      `SELECT id, due_date FROM website_course_assignments
       WHERE id = $1 AND course_id = $2 AND website_id = $3 AND is_published = TRUE LIMIT 1`,
      [assignmentId, courseId, websiteId]
    );
    if (asgRes.rows.length === 0) {
      return { status: 404, payload: { error: 'Assignment not found.' } };
    }
    const submissionText = String(body?.submission_text || '').trim().slice(0, 10000) || null;
    const fileUrl = validateOptionalHttpUrl(body?.file_url);
    if (!submissionText && !fileUrl) {
      return { status: 400, payload: { error: 'Provide submission text or a valid file URL.' } };
    }
    const dueDate = asgRes.rows[0].due_date ? new Date(asgRes.rows[0].due_date) : null;
    const status = dueDate && Date.now() > dueDate.getTime() ? 'late' : 'submitted';

    const up = await queryDb(
      `INSERT INTO website_course_assignment_submissions (
         website_id, assignment_id, learner_id, student_id, submission_text, file_url, status, submitted_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       ON CONFLICT (website_id, assignment_id, learner_id)
       DO UPDATE SET submission_text = EXCLUDED.submission_text,
                     file_url = EXCLUDED.file_url,
                     status = CASE WHEN website_course_assignment_submissions.status = 'graded' THEN 'graded' ELSE EXCLUDED.status END,
                     submitted_at = NOW(),
                     updated_at = NOW()
       RETURNING *`,
      [websiteId, assignmentId, enrollment.learner_id, studentId || enrollment.student_id || null, submissionText, fileUrl, status]
    );
    return { status: 200, payload: { success: true, submission: up.rows[0] } };
  }

  if (action === 'upsert_review') {
    const rating = Number(body?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return { status: 400, payload: { error: 'Rating must be an integer between 1 and 5.' } };
    }
    const reviewText = String(body?.review_text || '').trim().slice(0, 2000) || null;
    const up = await queryDb(
      `INSERT INTO website_course_reviews (website_id, course_id, learner_id, rating, review_text, is_approved)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       ON CONFLICT (website_id, course_id, learner_id)
       DO UPDATE SET rating = EXCLUDED.rating, review_text = EXCLUDED.review_text, updated_at = NOW()
       RETURNING *`,
      [websiteId, courseId, enrollment.learner_id, rating, reviewText]
    );
    await invalidateCoursesCache(websiteId).catch(() => {});
    return { status: 200, payload: { success: true, review: up.rows[0] } };
  }

  if (action === 'ping_attendance') {
    const rawPeriodId = body?.period_id !== undefined && body?.period_id !== null && body?.period_id !== '' ? Number(body.period_id) : null;
    const rawLiveId = body?.live_class_id !== undefined && body?.live_class_id !== null && body?.live_class_id !== '' ? Number(body.live_class_id) : null;
    const periodId = rawPeriodId && Number.isInteger(rawPeriodId) && rawPeriodId > 0 ? rawPeriodId : null;
    const liveClassId = rawLiveId && Number.isInteger(rawLiveId) && rawLiveId > 0 ? rawLiveId : null;
    const attendanceId = body?.attendance_id ? Number(body.attendance_id) : null;
    const durationAdd = Math.max(0, Math.min(14400, Number(body?.duration_seconds || 0) || 0));

    if (attendanceId && Number.isInteger(attendanceId) && attendanceId > 0) {
      const upd = await queryDb(
        `UPDATE website_live_class_attendance
         SET left_at = NOW(),
             duration_seconds = GREATEST(duration_seconds, $1, EXTRACT(EPOCH FROM (NOW() - joined_at))::int),
             updated_at = NOW()
         WHERE id = $2 AND website_id = $3 AND course_id = $4 AND learner_id = $5
         RETURNING *`,
        [durationAdd, attendanceId, websiteId, courseId, enrollment.learner_id]
      );
      if (upd.rows.length > 0) {
        return { status: 200, payload: { success: true, attendance: upd.rows[0] } };
      }
    }

    if (periodId) {
      const pChk = await queryDb(`SELECT id FROM website_course_periods WHERE id = $1 AND course_id = $2 AND website_id = $3 LIMIT 1`, [periodId, courseId, websiteId]);
      if (pChk.rows.length === 0) return { status: 404, payload: { error: 'Course period not found.' } };
    }
    if (liveClassId) {
      const lcChk = await queryDb(`SELECT id FROM website_live_classes WHERE id = $1 AND course_id = $2 AND website_id = $3 LIMIT 1`, [liveClassId, courseId, websiteId]);
      if (lcChk.rows.length === 0) return { status: 404, payload: { error: 'Live class not found.' } };
    }

    const ins = await queryDb(
      `INSERT INTO website_live_class_attendance (
         website_id, course_id, period_id, live_class_id, learner_id, student_id, joined_at, duration_seconds
       ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7)
       RETURNING *`,
      [websiteId, courseId, periodId, liveClassId, enrollment.learner_id, studentId || enrollment.student_id || null, durationAdd]
    );
    return { status: 201, payload: { success: true, attendance: ins.rows[0] } };
  }

  return { status: 400, payload: { error: `Unsupported action: ${action}` } };
}
