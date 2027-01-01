import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { resolveAdminActorId, verifyAdmissionAdminAccess } from 'src/lib/middleware/admission-auth';
import { invalidateAdmissionsCache } from 'src/lib/redis/redisClient';

export async function POST(request: any, context: any) {
    try {
        const auth = await verifyAdmissionAdminAccess(request, context, 'edit');
        if (auth.error) {
            return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
        }
        const body = await request.json().catch(() => ({}));
        const { admission_id, mark_unselected_as = 'rejected', admit_count, limit } = body;
        if (!admission_id) {
            return NextResponse.json({ success: false, error: 'admission_id is required.' }, { status: 400 });
        }
        const admId = parseInt(admission_id, 10);
        const circularRes = await queryDb(`
      SELECT a.id, a.title, a.capacity, a.selection_method, a.is_result_published,
             c.id AS class_id, c.name AS class_name, c.max_seats AS class_max_seats
      FROM website_admissions a
      LEFT JOIN website_classes c ON c.id = a.class_id
      WHERE a.id = $1 AND a.website_id = $2
    `, [admId, auth.website.id]);
        if (circularRes.rows.length === 0) {
            return NextResponse.json({ success: false, error: 'Admission circular not found.' }, { status: 404 });
        }
        const circular = circularRes.rows[0];
        const circCapacity = parseInt(circular.capacity, 10) || 50;
        const classMaxSeats = circular.class_max_seats ? parseInt(circular.class_max_seats, 10) : circCapacity;
        const defaultSeats = Math.min(circCapacity, classMaxSeats);
        const requestedSeats = parseInt(String(admit_count || limit || 0), 10);
        const effectiveSeats = requestedSeats > 0 ? requestedSeats : defaultSeats;
        let applicantsRes;
        if (circular.selection_method === 'merit') {
            applicantsRes = await queryDb(`
        SELECT a.id, a.application_no, a.exam_roll, a.applicant_name,
               COALESCE(
                 CASE WHEN COALESCE(inf.data->>'last_class_grade', inf.data->>'previous_gpa', '') ~ '^[0-9]+(\\.[0-9]+)?$'
                      THEN COALESCE(inf.data->>'last_class_grade', inf.data->>'previous_gpa')::numeric
                      ELSE NULL END,
                 a.score,
                 0.00
               ) AS score
        FROM website_admission_applicants a
        LEFT JOIN website_admission_applicant_info inf ON inf.applicant_id = a.id
        WHERE a.admission_id = $1 AND a.website_id = $2
          AND a.status IN ('completed', 'submitted', 'selected', 'accepted', 'rejected')
        ORDER BY score DESC NULLS LAST, a.created_at ASC
      `, [admId, auth.website.id]);
        }
        else {
            await queryDb(`
        UPDATE website_admission_applicants a
        SET score = COALESCE((
          SELECT SUM(m.marks_obtained)
          FROM website_admission_exam_marks m
          WHERE m.applicant_id = a.id AND m.admission_id = $1
        ), 0),
        updated_at = CURRENT_TIMESTAMP
        WHERE a.admission_id = $1 AND a.website_id = $2 AND a.status IN ('completed', 'submitted', 'selected', 'accepted', 'rejected')
      `, [admId, auth.website.id]);
            applicantsRes = await queryDb(`
        SELECT a.id, a.application_no, a.exam_roll, a.applicant_name, a.score
        FROM website_admission_applicants a
        WHERE a.admission_id = $1 AND a.website_id = $2
          AND a.status IN ('completed', 'submitted', 'selected', 'accepted', 'rejected')
        ORDER BY a.score DESC NULLS LAST, a.created_at ASC
      `, [admId, auth.website.id]);
        }
        const allApplicants = applicantsRes.rows;
        if (allApplicants.length === 0) {
            return NextResponse.json({ success: false, error: 'No completed/qualified applicants found for this admission circular.' }, { status: 400 });
        }
        const adminId = resolveAdminActorId(auth);
        const selectedRows = allApplicants.slice(0, effectiveSeats);
        const rejectedRows = allApplicants.slice(effectiveSeats);
        const selectedCount = selectedRows.length;
        const rejectedCount = rejectedRows.length;

        if (selectedRows.length > 0) {
            const selVals: any[] = [];
            const selSql = selectedRows.map((app: any, idx: number) => {
                const rank = idx + 1;
                const o = idx * 4;
                selVals.push(app.id, rank, `Selected on merit (Rank #${rank}, Score: ${app.score || 0})`, `Selected on merit (Rank #${rank})`);
                return `($${o + 1}::bigint, $${o + 2}::int, $${o + 3}::text, $${o + 4}::text)`;
            }).join(', ');
            const pBase = selVals.length;
            await queryDb(
                `UPDATE website_admission_applicants a
                 SET status = 'selected',
                     merit_position = v.rank,
                     selected_at = CURRENT_TIMESTAMP,
                     selected_by_admin_id = $${pBase + 1},
                     selection_notes = v.note,
                     updated_at = CURRENT_TIMESTAMP
                 FROM (VALUES ${selSql}) AS v(id, rank, note, short_note)
                 WHERE a.id = v.id AND a.website_id = $${pBase + 2} AND a.admission_id = $${pBase + 3}`,
                [...selVals, adminId, auth.website.id, admId]
            );

            const resVals: any[] = [];
            const resSql = selectedRows.map((app: any, idx: number) => {
                const rank = idx + 1;
                const o = idx * 5;
                resVals.push(app.id, app.exam_roll || `ROL-${app.id}`, app.applicant_name || 'Applicant', app.score || 0, rank);
                return `($${o + 1}::bigint, $${o + 2}::varchar, $${o + 3}::varchar, $${o + 4}::numeric, $${o + 5}::int)`;
            }).join(', ');
            const rBase = resVals.length;
            await queryDb(
                `INSERT INTO website_admission_results (
                   website_id, admission_id, applicant_id, roll_no, applicant_name,
                   score, merit_position, selection_status, remarks, is_published, published_by_admin_id
                 )
                 SELECT $${rBase + 1}, $${rBase + 2}, v.applicant_id, v.roll_no, v.applicant_name,
                        v.score, v.rank, 'selected', 'Selected on merit (Rank #' || v.rank::text || ')', $${rBase + 3}, $${rBase + 4}
                 FROM (VALUES ${resSql}) AS v(applicant_id, roll_no, applicant_name, score, rank)
                 ON CONFLICT (admission_id, applicant_id) DO UPDATE SET
                   roll_no = EXCLUDED.roll_no,
                   applicant_name = EXCLUDED.applicant_name,
                   score = EXCLUDED.score,
                   merit_position = EXCLUDED.merit_position,
                   selection_status = 'selected',
                   remarks = EXCLUDED.remarks,
                   is_published = EXCLUDED.is_published,
                   updated_at = CURRENT_TIMESTAMP`,
                [...resVals, auth.website.id, admId, Boolean(circular.is_result_published), adminId]
            );
        }

        if (rejectedRows.length > 0) {
            const fallbackStatus = mark_unselected_as === 'waiting' ? 'pending' : 'rejected';
            const rejVals: any[] = [];
            const rejSql = rejectedRows.map((app: any, idx: number) => {
                const rank = selectedCount + idx + 1;
                const o = idx * 2;
                rejVals.push(app.id, rank);
                return `($${o + 1}::bigint, $${o + 2}::int)`;
            }).join(', ');
            const pBase = rejVals.length;
            await queryDb(
                `UPDATE website_admission_applicants a
                 SET status = $${pBase + 1},
                     merit_position = v.rank,
                     selection_notes = $${pBase + 2},
                     updated_at = CURRENT_TIMESTAMP
                 FROM (VALUES ${rejSql}) AS v(id, rank)
                 WHERE a.id = v.id AND a.website_id = $${pBase + 3} AND a.admission_id = $${pBase + 4}`,
                [...rejVals, fallbackStatus, `Beyond available intake capacity (${effectiveSeats} seats)`, auth.website.id, admId]
            );
            const rejectedIds = rejectedRows.map((a: any) => a.id);
            await queryDb(
                `DELETE FROM website_admission_results
                 WHERE website_id = $1 AND admission_id = $2 AND applicant_id = ANY($3::bigint[])`,
                [auth.website.id, admId, rejectedIds]
            );
        }
        await invalidateAdmissionsCache(auth.website.id);
        return NextResponse.json({
            success: true,
            message: `Exam calculation complete! Top ${selectedCount} candidates selected according to class seat capacity of ${effectiveSeats}. ${rejectedCount} candidates marked as ${mark_unselected_as}.`,
            effective_seats: effectiveSeats,
            total_applicants: allApplicants.length,
            selected_count: selectedCount,
            rejected_count: rejectedCount
        });
    }
    catch (error: any) {
        console.error('Error in exam-marks process route:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
