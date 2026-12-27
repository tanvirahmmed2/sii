import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { fetchMarketingHomeCache } from 'src/lib/redis/redisClient';

export async function GET(request: any, { params }: any) {
    try {
        const { slug } = await params;
        if (!slug) {
            return NextResponse.json({ success: false, error: 'Slug parameter is required.' }, { status: 400 });
        }
        const cleanSlug = decodeURIComponent(slug || '').trim();
        const payload = await fetchMarketingHomeCache(
            'updates',
            `detail:${cleanSlug.toLowerCase()}`,
            async () => {
                const res = await queryDb(
                    `SELECT id, version, title, description, changelog, release_date, slug, is_published, created_at, updated_at
                     FROM updates
                     WHERE (slug = $1 OR id::text = $1) AND COALESCE(is_published, TRUE) = TRUE
                     LIMIT 1`,
                    [cleanSlug]
                ).catch(() => ({ rows: [] }));
                if (res.rows.length === 0) return null;
                const current = res.rows[0];
                const recentRes = await queryDb(
                    `SELECT id, version, title, slug, release_date, created_at
                     FROM updates
                     WHERE id != $1 AND COALESCE(is_published, TRUE) = TRUE
                     ORDER BY COALESCE(release_date, created_at::date) DESC, created_at DESC
                     LIMIT 3`,
                    [current.id]
                ).catch(() => ({ rows: [] }));
                return { update: current, recentUpdates: recentRes.rows || [] };
            },
            300
        );
        if (!payload) {
            return NextResponse.json({ success: false, error: 'Update not found.' }, { status: 404 });
        }
        return NextResponse.json({ success: true, ...payload });
    } catch (error: any) {
        console.error('Home update by slug GET error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
