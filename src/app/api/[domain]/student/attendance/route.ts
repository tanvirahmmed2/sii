import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { resolveWebsiteFromRequest } from 'src/lib/middleware/creator';
import { getStudentSession } from 'src/lib/middleware/students';
import { fetchApiRedisCache } from 'src/lib/redis/apiCache';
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
        const cached = await fetchApiRedisCache(
            `api:student_attendance:${website.id}:${studentId}:default`,
            async () => {
                const [historyRes, sumRes] = await Promise.all([
                    queryDb(`SELECT a.id, a.date, a.status, a.in_time, a.out_time, a.remark,
              c.name AS class_name,
              sec.name AS section_name
       FROM website_student_attendances a
       LEFT JOIN website_classes c ON c.id = a.class_id
       LEFT JOIN website_sections sec ON sec.id = a.section_id
       WHERE a.website_id = $1 AND a.student_id = $2
       ORDER BY a.date DESC
       LIMIT 100`, [website.id, studentId]),
                    queryDb(`SELECT 
         COUNT(*)::int AS total,
         COUNT(CASE WHEN status = 'present' THEN 1 END)::int AS present,
         COUNT(CASE WHEN status = 'absent' THEN 1 END)::int AS absent,
         COUNT(CASE WHEN status = 'late' THEN 1 END)::int AS late,
         COUNT(CASE WHEN status = 'leave' THEN 1 END)::int AS leave
       FROM website_student_attendances
       WHERE website_id = $1 AND student_id = $2`, [website.id, studentId]),
                ]);
                const rawSummary = sumRes.rows[0] || { total: 0, present: 0, absent: 0, late: 0, leave: 0 };
                const total = rawSummary.total || 0;
                const present = rawSummary.present || 0;
                const late = rawSummary.late || 0;
                const absent = rawSummary.absent || 0;
                const leave = rawSummary.leave || 0;
                const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 100;
                return {
                    summary: { total, present, absent, late, leave, rate },
                    history: historyRes.rows,
                };
            },
            90
        );
        return NextResponse.json({
            success: true,
            summary: cached.summary,
            history: cached.history,
            payload: cached,
            paylod: cached,
        });
    }
    catch (error: any) {
        console.error('Error fetching student attendance:', error);
        return NextResponse.json({ success: false, error: 'Internal server error.' }, { status: 500 });
    }
}
