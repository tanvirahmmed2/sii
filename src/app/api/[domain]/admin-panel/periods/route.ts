import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { getAdminModuleActionPermissions, verifyAdminModuleAccess } from 'src/lib/middleware/admin';
import { getWebsiteAcademicConfig } from 'src/lib/modules/academicConfig';
import { fetchApiRedisCache, invalidateApiRedisNamespace } from 'src/lib/redis/apiCache';
const PERIOD_MODULES = ['routine', 'class-setup', 'settings', 'class-periods'];
async function verifyAdminAccess(request: any, context: any, action: any = 'view') {
    return verifyAdminModuleAccess(request, context, PERIOD_MODULES, action);
}
export async function GET(request: any, context: any) {
    try {
        const auth = await verifyAdminAccess(request, context, 'view');
        if (auth.error)
            return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
        const academicConfig = await getWebsiteAcademicConfig(auth.website);
        const { searchParams } = new URL(request.url);
        const dayId = searchParams.get('day_id');
        const periods = await fetchApiRedisCache(
            `api:admin_periods:${auth.website.id}:d=${dayId || 'all'}`,
            async () => {
                let queryText = `
                  SELECT p.*,
                         d.name AS day_name,
                         d.day_order,
                         d.status AS day_status,
                         COALESCE((SELECT COUNT(*) FROM website_routines wr WHERE wr.period_id = p.id), 0)::int AS routine_count
                  FROM website_periods p
                  JOIN website_days d ON d.id = p.day_id
                  WHERE p.website_id = $1
                `;
                const params: any[] = [auth.website.id];
                if (dayId) {
                    params.push(dayId);
                    queryText += ` AND p.day_id = $2`;
                }
                queryText += ` ORDER BY d.day_order ASC, p.start_time ASC, p.id ASC`;
                const result = await queryDb(queryText, params);
                return result.rows;
            },
            300
        );
        return NextResponse.json({
            success: true,
            academicConfig,
            permissions: getAdminModuleActionPermissions(auth, PERIOD_MODULES),
            periods,
            payload: { periods }
        });
    }
    catch (error: any) {
        console.error('Error in GET periods:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
export async function POST(request: any, context: any) {
    try {
        const auth = await verifyAdminAccess(request, context, 'create');
        if (auth.error)
            return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
        const body = await request.json().catch(() => ({}));
        if (body.action === 'sync_to_active_days') {
            const syncRes = await queryDb(
                `WITH templates AS (
                    SELECT DISTINCT ON (LOWER(name)) name, start_time, end_time, is_break
                    FROM website_periods
                    WHERE website_id = $1
                    ORDER BY LOWER(name), id ASC
                 ),
                 active_days AS (
                    SELECT id FROM website_days WHERE website_id = $1 AND status = 'on'
                 )
                 INSERT INTO website_periods (website_id, day_id, name, start_time, end_time, is_break)
                 SELECT $1, d.id, t.name, t.start_time, t.end_time, COALESCE(t.is_break, FALSE)
                 FROM active_days d
                 CROSS JOIN templates t
                 WHERE NOT EXISTS (
                    SELECT 1 FROM website_periods p
                    WHERE p.website_id = $1 AND p.day_id = d.id AND LOWER(p.name) = LOWER(t.name)
                 )`,
                [auth.website.id]
            );
            const createdCount = syncRes.rowCount || 0;
            const daysCountRes = await queryDb(`SELECT COUNT(*)::int AS cnt FROM website_days WHERE website_id = $1 AND status = 'on'`, [auth.website.id]);
            const daysCount = daysCountRes.rows[0]?.cnt || 0;
            await Promise.allSettled([
                invalidateApiRedisNamespace('admin_periods', auth.website.id),
                invalidateApiRedisNamespace('admin_days', auth.website.id),
                invalidateApiRedisNamespace('admin_routines', auth.website.id),
            ]);
            return NextResponse.json({
                success: true,
                createdCount,
                message: createdCount > 0
                    ? `Successfully synchronized ${createdCount} periods across ${daysCount} working days.`
                    : 'All working days already have all configured period slots.'
            });
        }
        const { day_id, name, start_time, end_time, is_break = false, apply_to_all_active_days = false } = body;
        if (!day_id || !name || !start_time || !end_time) {
            return NextResponse.json({ success: false, error: 'Day, Period Name, Start Time, and End Time are required.' }, { status: 400 });
        }
        const dayCheck = await queryDb(`SELECT id FROM website_days WHERE id = $1 AND website_id = $2 LIMIT 1`, [day_id, auth.website.id]);
        if (dayCheck.rows.length === 0) {
            return NextResponse.json({ success: false, error: 'Selected day does not exist in this portal.' }, { status: 404 });
        }
        if (apply_to_all_active_days) {
            await queryDb(
                `INSERT INTO website_periods (website_id, day_id, name, start_time, end_time, is_break)
                 SELECT $1, d.id, $2, $3, $4, $5
                 FROM website_days d
                 WHERE d.website_id = $1 AND d.status = 'on'
                   AND NOT EXISTS (
                       SELECT 1 FROM website_periods p
                       WHERE p.website_id = $1 AND p.day_id = d.id AND LOWER(p.name) = LOWER($2)
                   )`,
                [auth.website.id, String(name).trim(), String(start_time).trim(), String(end_time).trim(), Boolean(is_break)]
            );
            await Promise.allSettled([
                invalidateApiRedisNamespace('admin_periods', auth.website.id),
                invalidateApiRedisNamespace('admin_days', auth.website.id),
                invalidateApiRedisNamespace('admin_routines', auth.website.id),
            ]);
            return NextResponse.json({
                success: true,
                message: 'Period created and applied to all working days.'
            });
        }
        const insertRes = await queryDb(`INSERT INTO website_periods (website_id, day_id, name, start_time, end_time, is_break)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`, [
            auth.website.id,
            day_id,
            String(name).trim(),
            String(start_time).trim(),
            String(end_time).trim(),
            Boolean(is_break)
        ]);
        await Promise.allSettled([
            invalidateApiRedisNamespace('admin_periods', auth.website.id),
            invalidateApiRedisNamespace('admin_days', auth.website.id),
            invalidateApiRedisNamespace('admin_routines', auth.website.id),
        ]);
        return NextResponse.json({
            success: true,
            period: insertRes.rows[0],
            message: 'Period created successfully.'
        });
    }
    catch (error: any) {
        console.error('Error in POST period:', error);
        if (error.code === '23505') {
            return NextResponse.json({ success: false, error: 'A period with this name already exists for this day.' }, { status: 409 });
        }
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
export async function PUT(request: any, context: any) {
    try {
        const auth = await verifyAdminAccess(request, context, 'edit');
        if (auth.error)
            return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
        const body = await request.json().catch(() => ({}));
        const { id, day_id, name, start_time, end_time, is_break } = body;
        if (!id) {
            return NextResponse.json({ success: false, error: 'Period ID is required.' }, { status: 400 });
        }
        if (day_id !== undefined && day_id !== null && day_id !== '') {
            const dayCheck = await queryDb(`SELECT id FROM website_days WHERE id = $1 AND website_id = $2 LIMIT 1`, [day_id, auth.website.id]);
            if (dayCheck.rows.length === 0) {
                return NextResponse.json({ success: false, error: 'Selected day does not exist in this portal.' }, { status: 404 });
            }
        }
        const updateRes = await queryDb(`UPDATE website_periods
       SET day_id = COALESCE($1, day_id),
           name = COALESCE($2, name),
           start_time = COALESCE($3, start_time),
           end_time = COALESCE($4, end_time),
           is_break = COALESCE($5, is_break),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 AND website_id = $7
       RETURNING *`, [
            day_id !== undefined ? day_id : null,
            name !== undefined ? String(name).trim() : null,
            start_time !== undefined ? String(start_time).trim() : null,
            end_time !== undefined ? String(end_time).trim() : null,
            is_break !== undefined ? Boolean(is_break) : null,
            id,
            auth.website.id
        ]);
        if (updateRes.rows.length === 0) {
            return NextResponse.json({ success: false, error: 'Period not found.' }, { status: 404 });
        }
        await Promise.allSettled([
            invalidateApiRedisNamespace('admin_periods', auth.website.id),
            invalidateApiRedisNamespace('admin_routines', auth.website.id),
        ]);
        return NextResponse.json({
            success: true,
            period: updateRes.rows[0],
            message: 'Period updated successfully.'
        });
    }
    catch (error: any) {
        console.error('Error in PUT period:', error);
        if (error.code === '23505') {
            return NextResponse.json({ success: false, error: 'Another period already uses this name for this day.' }, { status: 409 });
        }
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
export async function DELETE(request: any, context: any) {
    try {
        const auth = await verifyAdminAccess(request, context, 'delete');
        if (auth.error)
            return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');
        if (!id) {
            return NextResponse.json({ success: false, error: 'Period ID query parameter required.' }, { status: 400 });
        }
        const delRes = await queryDb(`DELETE FROM website_periods WHERE id = $1 AND website_id = $2 RETURNING id`, [id, auth.website.id]);
        if (delRes.rows.length === 0) {
            return NextResponse.json({ success: false, error: 'Period not found.' }, { status: 404 });
        }
        await Promise.allSettled([
            invalidateApiRedisNamespace('admin_periods', auth.website.id),
            invalidateApiRedisNamespace('admin_days', auth.website.id),
            invalidateApiRedisNamespace('admin_routines', auth.website.id),
        ]);
        return NextResponse.json({
            success: true,
            message: 'Period and its assigned routines deleted successfully.'
        });
    }
    catch (error: any) {
        console.error('Error in DELETE period:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
