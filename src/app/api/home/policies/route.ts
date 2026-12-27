import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { fetchMarketingHomeCache } from 'src/lib/redis/redisClient';

export async function GET(request: any) {
    try {
        const { searchParams } = new URL(request.url);
        const slug = searchParams.get('slug');
        const search = searchParams.get('search');
        if (slug) {
            const cleanSlug = slug.trim().toLowerCase();
            const policy = await fetchMarketingHomeCache(
                'policies',
                `slug:${cleanSlug}`,
                async () => {
                    const res = await queryDb(
                        `SELECT id, title, slug, description, is_active, created_at, updated_at
                         FROM policies
                         WHERE LOWER(slug) = $1 AND COALESCE(is_active, TRUE) = TRUE
                         LIMIT 1`,
                        [cleanSlug]
                    ).catch(() => ({ rows: [] }));
                    return res.rows[0] || null;
                },
                300
            );
            if (!policy) {
                return NextResponse.json({ success: false, error: 'Policy not found.' }, { status: 404 });
            }
            return NextResponse.json({ success: true, policy });
        }
        const cleanSearch = (search || '').trim().toLowerCase();
        const policies = await fetchMarketingHomeCache(
            'policies',
            cleanSearch ? `search:${cleanSearch}` : 'list',
            async () => {
                const conditions = ['COALESCE(is_active, TRUE) = TRUE'];
                const params: any[] = [];
                if (cleanSearch) {
                    params.push(`%${cleanSearch}%`);
                    const idx = params.length;
                    conditions.push(`(LOWER(title) LIKE $${idx} OR LOWER(description) LIKE $${idx})`);
                }
                const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
                const res = await queryDb(
                    `SELECT id, title, slug, description, is_active, created_at, updated_at
                     FROM policies
                     ${whereClause}
                     ORDER BY id ASC`,
                    params
                ).catch(() => ({ rows: [] }));
                return res.rows || [];
            },
            300
        );
        return NextResponse.json({ success: true, policies });
    } catch (error: any) {
        console.error('Home policies API error:', error);
        return NextResponse.json({ success: false, error: error.message || 'Failed to fetch policies.' }, { status: 500 });
    }
}
