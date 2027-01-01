import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { resolveWebsiteFromRequest } from 'src/lib/middleware/creator';
import { getTeacherSession } from 'src/lib/middleware/teacher';
import { getWebsiteAcademicConfig } from 'src/lib/modules/academicConfig';
import { fetchApiRedisCache } from 'src/lib/redis/apiCache';

export async function GET(request: any, context: any) {
    try {
        const website = await resolveWebsiteFromRequest(request, context);
        if (!website) {
            return NextResponse.json({ success: false, error: 'Educational institution portal not found.' }, { status: 404 });
        }
        const session = await getTeacherSession(request);
        if (!session || !session.id) {
            return NextResponse.json({ success: false, error: 'Teacher authentication required.' }, { status: 401 });
        }
        if (session.website_id && String(session.website_id) !== String(website.id)) {
            return NextResponse.json({ success: false, error: 'Forbidden: Cross-tenant access denied.' }, { status: 403 });
        }

        const cached = await fetchApiRedisCache(
            `api:teacher_subjects:${website.id}:${session.id}:default`,
            async () => {
                const [academicConfig, res] = await Promise.all([
                    getWebsiteAcademicConfig(website),
                    queryDb(
                        `SELECT wta.id,
                    wta.department_id,
                    wta.session_id,
                    wta.semester_id,
                    wta.class_id,
                    wta.section_id,
                    wta.subject_id,
                    wta.academic_subject_id,
                    wta.role,
                    wta.is_primary,
                    wta.remarks,
                    COALESCE(ws.name, wta.role, 'Academic Scope') AS subject_name,
                    ws.code AS subject_code,
                    ws.type AS subject_type,
                    wd.name AS department_name,
                    wses.name AS session_name,
                    wsem.name AS semester_name,
                    wc.name AS class_name,
                    wc.code AS class_code,
                    wsec.name AS section_name
             FROM website_teacher_academics wta
             LEFT JOIN website_subjects ws ON ws.id = wta.subject_id
             LEFT JOIN website_departments wd ON wd.id = wta.department_id
             LEFT JOIN website_sessions wses ON wses.id = wta.session_id
             LEFT JOIN website_semesters wsem ON wsem.id = wta.semester_id
             LEFT JOIN website_classes wc ON wc.id = wta.class_id
             LEFT JOIN website_sections wsec ON wsec.id = wta.section_id
             WHERE wta.website_id = $1 AND wta.teacher_id = $2
             ORDER BY wta.is_primary DESC, ws.name ASC NULLS LAST, wc.name ASC NULLS FIRST, wd.name ASC NULLS FIRST`,
                        [website.id, session.id]
                    ),
                ]);
                return { academicConfig, rows: res.rows };
            },
            120
        );

        return NextResponse.json({
            success: true,
            academicConfig: cached.academicConfig,
            subjects: cached.rows,
            academics: cached.rows,
            payload: { subjects: cached.rows, academics: cached.rows, academicConfig: cached.academicConfig },
            paylod: { subjects: cached.rows, academics: cached.rows, academicConfig: cached.academicConfig },
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message || 'Failed to fetch teacher assignments.' }, { status: 500 });
    }
}
