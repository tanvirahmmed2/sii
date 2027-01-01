import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { getAdminModuleActionPermissions, verifyAdminModuleAccess } from 'src/lib/middleware/admin';
import { getWebsiteAcademicConfig } from 'src/lib/modules/academicConfig';
import { fetchApiRedisCache, invalidateApiRedisNamespace } from 'src/lib/redis/apiCache';
const DAY_MODULES = ['routine', 'class-setup', 'settings', 'class-days'];
async function verifyAdminAccess(request: any, context: any, action: any = 'view') {
    return verifyAdminModuleAccess(request, context, DAY_MODULES, action);
}
const DEFAULT_DAYS = [
    { name: 'Sunday', order: 1, status: 'on' },
    { name: 'Monday', order: 2, status: 'on' },
    { name: 'Tuesday', order: 3, status: 'on' },
    { name: 'Wednesday', order: 4, status: 'on' },
    { name: 'Thursday', order: 5, status: 'on' },
    { name: 'Friday', order: 6, status: 'off' },
    { name: 'Saturday', order: 7, status: 'off' }
];
async function upsertDefaultDays(websiteId: any, updateExisting: boolean) {
    const vals: any[] = [];
    const rowsSql = DEFAULT_DAYS.map((d, i) => {
        const o = i * 3;
        vals.push(d.name, d.order, d.status);
        return `($${o + 1}::varchar, $${o + 2}::int, $${o + 3}::varchar)`;
    }).join(', ');
    const pBase = vals.length;
    const conflictClause = updateExisting
        ? `DO UPDATE SET day_order = EXCLUDED.day_order, status = EXCLUDED.status, updated_at = CURRENT_TIMESTAMP`
        : `DO NOTHING`;
    await queryDb(
        `INSERT INTO website_days (website_id, name, day_order, status)
         SELECT $${pBase + 1}, v.name, v.day_order, v.status
         FROM (VALUES ${rowsSql}) AS v(name, day_order, status)
         ON CONFLICT (website_id, name) ${conflictClause}`,
        [...vals, websiteId]
    );
}
export async function GET(request: any, context: any) {
    try {
        const auth = await verifyAdminAccess(request, context, 'view');
        if (auth.error)
            return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
        const academicConfig = await getWebsiteAcademicConfig(auth.website);
        const days = await fetchApiRedisCache(
            `api:admin_days:${auth.website.id}:list`,
            async () => {
                let result = await queryDb(`SELECT d.*,
                      COALESCE((SELECT COUNT(*) FROM website_periods p WHERE p.day_id = d.id), 0)::int AS period_count
               FROM website_days d
               WHERE d.website_id = $1
               ORDER BY d.day_order ASC, d.id ASC`, [auth.website.id]);
                if (result.rows.length === 0) {
                    await upsertDefaultDays(auth.website.id, false);
                    result = await queryDb(`SELECT d.*,
                        COALESCE((SELECT COUNT(*) FROM website_periods p WHERE p.day_id = d.id), 0)::int AS period_count
                 FROM website_days d
                 WHERE d.website_id = $1
                 ORDER BY d.day_order ASC, d.id ASC`, [auth.website.id]);
                }
                return result.rows;
            },
            300
        );
        return NextResponse.json({
            success: true,
            academicConfig,
            permissions: getAdminModuleActionPermissions(auth, DAY_MODULES),
            days,
            payload: { days }
        });
    }
    catch (error: any) {
        console.error('Error in GET days:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
export async function POST(request: any, context: any) {
    try {
        const auth = await verifyAdminAccess(request, context, 'create');
        if (auth.error)
            return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
        const body = await request.json().catch(() => ({}));
        const { name, day_order = 1, status = 'on', action } = body;
        if (action === 'reset_standard') {
            await upsertDefaultDays(auth.website.id, true);
            await Promise.allSettled([
                invalidateApiRedisNamespace('admin_days', auth.website.id),
                invalidateApiRedisNamespace('admin_periods', auth.website.id),
                invalidateApiRedisNamespace('admin_routines', auth.website.id),
            ]);
            return NextResponse.json({ success: true, message: 'Standard 7 days reset successfully.' });
        }
        if (!name || !String(name).trim()) {
            return NextResponse.json({ success: false, error: 'Day name is required.' }, { status: 400 });
        }
        const parsedOrder = Math.min(7, Math.max(1, parseInt(day_order, 10) || 1));
        const insertRes = await queryDb(`INSERT INTO website_days (website_id, name, day_order, status)
       VALUES ($1, $2, $3, $4)
       RETURNING *`, [
            auth.website.id,
            String(name).trim(),
            parsedOrder,
            status === 'off' ? 'off' : 'on'
        ]);
        await Promise.allSettled([
            invalidateApiRedisNamespace('admin_days', auth.website.id),
            invalidateApiRedisNamespace('admin_routines', auth.website.id),
        ]);
        return NextResponse.json({
            success: true,
            day: insertRes.rows[0],
            message: 'Day added successfully.'
        });
    }
    catch (error: any) {
        console.error('Error in POST day:', error);
        if (error.code === '23505') {
            return NextResponse.json({ success: false, error: 'A day with this name already exists.' }, { status: 409 });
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
        const { id, name, day_order, status } = body;
        if (!id) {
            return NextResponse.json({ success: false, error: 'Day ID is required.' }, { status: 400 });
        }
        const parsedOrder = day_order !== undefined ? Math.min(7, Math.max(1, parseInt(day_order, 10) || 1)) : null;
        const updateRes = await queryDb(`UPDATE website_days
       SET name = COALESCE($1, name),
           day_order = COALESCE($2, day_order),
           status = COALESCE($3, status),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND website_id = $5
       RETURNING *`, [
            name !== undefined ? String(name).trim() : null,
            parsedOrder,
            status !== undefined ? (status === 'off' ? 'off' : 'on') : null,
            id,
            auth.website.id
        ]);
        if (updateRes.rows.length === 0) {
            return NextResponse.json({ success: false, error: 'Day not found.' }, { status: 404 });
        }
        await Promise.allSettled([
            invalidateApiRedisNamespace('admin_days', auth.website.id),
            invalidateApiRedisNamespace('admin_periods', auth.website.id),
            invalidateApiRedisNamespace('admin_routines', auth.website.id),
        ]);
        return NextResponse.json({
            success: true,
            day: updateRes.rows[0],
            message: 'Day configuration updated.'
        });
    }
    catch (error: any) {
        console.error('Error in PUT day:', error);
        if (error.code === '23505') {
            return NextResponse.json({ success: false, error: 'A day with this name already exists.' }, { status: 409 });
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
            return NextResponse.json({ success: false, error: 'Day ID query parameter required.' }, { status: 400 });
        }
        const delRes = await queryDb(`DELETE FROM website_days WHERE id = $1 AND website_id = $2 RETURNING id`, [id, auth.website.id]);
        if (delRes.rows.length === 0) {
            return NextResponse.json({ success: false, error: 'Day not found.' }, { status: 404 });
        }
        await Promise.allSettled([
            invalidateApiRedisNamespace('admin_days', auth.website.id),
            invalidateApiRedisNamespace('admin_periods', auth.website.id),
            invalidateApiRedisNamespace('admin_routines', auth.website.id),
        ]);
        return NextResponse.json({
            success: true,
            message: 'Day and its scheduled periods deleted successfully.'
        });
    }
    catch (error: any) {
        console.error('Error in DELETE day:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
