import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { fetchMarketingHomeCache } from 'src/lib/redis/redisClient';

export async function GET() {
    try {
        const faqs = await fetchMarketingHomeCache(
            'faqs',
            'list',
            async () => {
                const res = await queryDb(`
                  SELECT id, question, answer, created_at, updated_at
                  FROM faq
                  ORDER BY id ASC
                `);
                return res.rows || [];
            },
            300
        );
        return NextResponse.json({ success: true, faqs });
    } catch (error: any) {
        console.error('Home faqs GET error:', error);
        return NextResponse.json({ success: false, error: 'Failed to load FAQs.', faqs: [] }, { status: 500 });
    }
}
