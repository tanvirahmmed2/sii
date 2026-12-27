import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { fetchMarketingHomeCache } from 'src/lib/redis/redisClient';

export async function GET() {
    try {
        const tutorials = await fetchMarketingHomeCache(
            'tutorials',
            'list',
            async () => {
                const res = await queryDb(`
                  SELECT
                    id,
                    title,
                    description,
                    youtube_link,
                    COALESCE(is_published, true) AS is_published,
                    created_at,
                    updated_at
                  FROM tutorials
                  WHERE COALESCE(is_published, true) = TRUE
                  ORDER BY created_at DESC
                `).catch((err: any) => {
                    console.warn('Home tutorials query error:', err.message);
                    return { rows: [] };
                });
                return res.rows || [];
            },
            300
        );
        return NextResponse.json({
            success: true,
            tutorials,
        });
    } catch (error: any) {
        console.error('Home tutorials GET error:', error);
        return NextResponse.json({ success: false, error: error.message, tutorials: [] }, { status: 500 });
    }
}
