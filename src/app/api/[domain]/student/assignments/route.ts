import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { resolveWebsiteFromRequest } from 'src/lib/middleware/creator';
import { getStudentSession } from 'src/lib/middleware/students';
import { fetchApiRedisCache, invalidateApiRedisNamespace } from 'src/lib/redis/apiCache';
export async function GET(request: any, context: any) {
    try {
        const website = await resolveWebsiteFromRequest(request, context);
        if (!website) {
            return NextResponse.json({ success: false, error: 'Institution portal not found.' }, { status: 404 });
        }
        const session = await getStudentSession(request);
        if (!session || !session.isActive || !session.isVerified) {
            return NextResponse.json({ success: false, error: 'Unauthorized: Active verified student session required.' }, { status: 401 });
        }
        if (session.website_id && String(session.website_id) !== String(website.id)) {
            return NextResponse.json({ success: false, error: 'Forbidden: Access denied to foreign institution resources.' }, { status: 403 });
        }
        const studentId = session.id;
        const assignments = await fetchApiRedisCache(
            `api:student_assignments:${website.id}:${studentId}:default`,
            async () => {
                const studentRes = await queryDb(`SELECT department_id, session_id, semester_id, class_id, section_id FROM website_students WHERE id = $1 AND website_id = $2 LIMIT 1`, [studentId, website.id]);
                if (studentRes.rows.length === 0) return [];
                const st = studentRes.rows[0];
                if (!st.department_id && !st.session_id && !st.semester_id && !st.class_id && !st.section_id) return [];
                const assignmentsRes = await queryDb(`SELECT a.*,
              COALESCE(a.topic_name, 'Assignment') AS title,
              s.name AS subject_name, s.code AS subject_code,
              t.name AS teacher_name,
              c.name AS class_name,
              subm.id AS submission_id,
              subm.submission_text,
              subm.file_url AS submission_file_url,
              subm.marks_obtained,
              subm.feedback,
              subm.status AS submission_status,
              subm.submitted_at
       FROM website_classroom_assignments a
       JOIN website_subjects s ON s.id = a.subject_id
       LEFT JOIN website_classes c ON c.id = a.class_id
       LEFT JOIN website_classrooms cr ON cr.id = a.classroom_id AND cr.website_id = a.website_id
       LEFT JOIN website_teachers t ON t.id = a.created_by_teacher_id
       LEFT JOIN website_classroom_assignment_submissions subm 
         ON subm.assignment_id = a.id AND subm.student_id = $1 AND subm.website_id = a.website_id
       WHERE a.website_id = $2
         AND (a.department_id IS NULL OR $3::bigint IS NULL OR a.department_id = $3)
         AND (a.session_id IS NULL OR $4::bigint IS NULL OR a.session_id = $4)
         AND (a.semester_id IS NULL OR $5::bigint IS NULL OR a.semester_id = $5)
         AND (a.class_id IS NULL OR $6::bigint IS NULL OR a.class_id = $6)
         AND (cr.section_id IS NULL OR $7::bigint IS NULL OR cr.section_id = $7)
       ORDER BY a.submission_date ASC, a.id DESC`, [studentId, website.id, st.department_id || null, st.session_id || null, st.semester_id || null, st.class_id || null, st.section_id || null]);
                return assignmentsRes.rows.map((item: any) => ({
                    ...item,
                    is_submitted: Boolean(item.submission_id),
                    status: item.submission_status || (new Date(item.submission_date) < new Date() ? 'overdue' : 'pending')
                }));
            },
            90
        );
        return NextResponse.json({
            success: true,
            assignments,
            payload: { assignments },
            paylod: { assignments }
        });
    }
    catch (error: any) {
        console.error('Error fetching student assignments:', error);
        return NextResponse.json({ success: false, error: 'Internal server error.' }, { status: 500 });
    }
}
export async function POST(request: any, context: any) {
    try {
        const website = await resolveWebsiteFromRequest(request, context);
        if (!website) {
            return NextResponse.json({ success: false, error: 'Institution portal not found.' }, { status: 404 });
        }
        const session = await getStudentSession(request);
        if (!session || !session.isActive || !session.isVerified) {
            return NextResponse.json({ success: false, error: 'Unauthorized: Active verified student session required.' }, { status: 401 });
        }
        if (session.website_id && String(session.website_id) !== String(website.id)) {
            return NextResponse.json({ success: false, error: 'Forbidden: Access denied to foreign institution resources.' }, { status: 403 });
        }
        const body = await request.json().catch(() => ({}));
        const { assignment_id, submission_text, file_url } = body;
        if (!assignment_id) {
            return NextResponse.json({ success: false, error: 'Assignment ID is required.' }, { status: 400 });
        }
        if (!submission_text && !file_url) {
            return NextResponse.json({ success: false, error: 'Please provide submission answer text or attachment URL.' }, { status: 400 });
        }
        const [stuRes, assignCheck] = await Promise.all([
            queryDb(`SELECT department_id, session_id, semester_id, class_id, section_id FROM website_students WHERE id = $1 AND website_id = $2 LIMIT 1`, [session.id, website.id]),
            queryDb(`SELECT a.id, a.submission_date, a.department_id, a.session_id, a.semester_id, a.class_id, cr.section_id
                     FROM website_classroom_assignments a
                     LEFT JOIN website_classrooms cr ON cr.id = a.classroom_id AND cr.website_id = a.website_id
                     WHERE a.id = $1 AND a.website_id = $2 LIMIT 1`, [assignment_id, website.id]),
        ]);
        if (assignCheck.rows.length === 0) {
            return NextResponse.json({ success: false, error: 'Assignment not found.' }, { status: 404 });
        }
        const st = stuRes.rows[0];
        const aRow = assignCheck.rows[0];
        if (
            !st ||
            (aRow.department_id && st.department_id && String(aRow.department_id) !== String(st.department_id)) ||
            (aRow.session_id && st.session_id && String(aRow.session_id) !== String(st.session_id)) ||
            (aRow.semester_id && st.semester_id && String(aRow.semester_id) !== String(st.semester_id)) ||
            (aRow.class_id && st.class_id && String(aRow.class_id) !== String(st.class_id)) ||
            (aRow.section_id && st.section_id && String(aRow.section_id) !== String(st.section_id))
        ) {
            return NextResponse.json({ success: false, error: 'Forbidden: This assignment is not assigned to your class.' }, { status: 403 });
        }
        const isLate = new Date() > new Date(assignCheck.rows[0].submission_date);
        const status = isLate ? 'late' : 'submitted';
        const submRes = await queryDb(`INSERT INTO website_classroom_assignment_submissions (
         website_id, assignment_id, student_id, submission_text, file_url, status, submitted_at
       ) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
       ON CONFLICT (website_id, assignment_id, student_id) DO UPDATE
       SET submission_text = EXCLUDED.submission_text,
           file_url = COALESCE(EXCLUDED.file_url, website_classroom_assignment_submissions.file_url),
           status = EXCLUDED.status,
           submitted_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       RETURNING *`, [website.id, assignment_id, session.id, submission_text || null, file_url || null, status]);
        await invalidateApiRedisNamespace('student_assignments', `${website.id}:${session.id}`);
        return NextResponse.json({
            success: true,
            message: 'Assignment submitted successfully!',
            submission: submRes.rows[0]
        });
    }
    catch (error: any) {
        console.error('Error submitting assignment:', error);
        return NextResponse.json({ success: false, error: 'Internal server error.' }, { status: 500 });
    }
}
