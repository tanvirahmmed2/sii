import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { resolveWebsiteFromRequest } from 'src/lib/middleware/websiteResolver';
import { fetchTeacherDesignationsCache } from 'src/lib/redis/redisClient';

export async function GET(request: any, context: any) {
    try {
        const website = await resolveWebsiteFromRequest(request, context);
        if (!website) {
            return NextResponse.json({ success: false, error: 'Educational institution portal not found.' }, { status: 404 });
        }
        const rows = await fetchTeacherDesignationsCache(
            website.id,
            async () => {
                const result = await queryDb(
                    `SELECT id, title, description, display_order, is_active, created_at, updated_at
                     FROM website_teacher_designation
                     WHERE website_id = $1 AND is_active = true
                     ORDER BY display_order ASC, title ASC`,
                    [website.id]
                );
                return result.rows || [];
            },
            300
        );
        return NextResponse.json({
            success: true,
            designations: rows,
            payload: { designations: rows },
            paylod: { designations: rows },
            total: rows.length,
        });
    }
    catch (error: any) {
        console.error('Error fetching designations in home/designations:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
