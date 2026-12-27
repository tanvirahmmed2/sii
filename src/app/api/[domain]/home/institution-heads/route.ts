import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { resolveWebsiteFromRequest } from 'src/lib/middleware/websiteResolver';
import { fetchInstitutionCache } from 'src/lib/redis/redisClient';
import { buildHomeListResponse, parseHomeFilters, sanitizeRowMediaUrls } from 'src/lib/themes/homeApiUtils';

export async function GET(request: any, context: any) {
  try {
    const website = await resolveWebsiteFromRequest(request, context);
    if (!website) {
      return NextResponse.json({ success: false, error: 'Educational institution portal not found.' }, { status: 404 });
    }

    const parsed = parseHomeFilters(request, {
      defaultLimit: 1,
      defaultSort: 'desc',
      allowedOrderBy: {
        start_date: 'h.start_date',
        id: 'h.id',
        title: 'h.title',
        name: 't.name',
        created_at: 'h.created_at',
      },
      defaultOrderByKey: 'start_date',
    });
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    }
    const f = { ...parsed.data, limit: 1, offset: 0 };

    // Strict rule: One website can have only one active institution head.
    const cached = await fetchInstitutionCache(
      website.id,
      `public:institution-head:single`,
      async () => {
        const rowsRes = await queryDb(
          `SELECT h.id,
                  h.website_id,
                  h.teacher_id,
                  h.title,
                  h.message,
                  h.start_date,
                  h.end_date,
                  h.is_active,
                  h.created_at,
                  h.updated_at,
                  t.name,
                  t.name AS full_name,
                  t.email,
                  COALESCE(t.phone, t.number) AS phone,
                  COALESCE(NULLIF(t.username, ''), NULLIF(split_part(t.email, '@', 1), ''), t.id::text) AS username,
                  COALESCE(des.title, 'Faculty') AS designation,
                  COALESCE(NULLIF(h.photo_url, ''), t.photo_url) AS photo_url,
                  COALESCE(NULLIF(h.photo_url, ''), t.photo_url) AS image
           FROM website_institution_heads h
           JOIN website_teachers t ON t.id = h.teacher_id AND t.website_id = h.website_id
           LEFT JOIN website_teacher_designation des ON des.id = t.designation_id AND des.website_id = t.website_id
           WHERE h.website_id = $1 AND h.is_active = TRUE AND t.is_active = TRUE
           ORDER BY h.start_date DESC NULLS LAST, h.id DESC
           LIMIT 1`,
          [website.id]
        );
        const rows = (rowsRes.rows || []).map((r: any) => sanitizeRowMediaUrls(r, ['photo_url', 'image']));
        return { rows, total: rows.length };
      },
      120
    );

    const rows = (cached.rows || []).slice(0, 1);
    const total = rows.length;
    return NextResponse.json(
      buildHomeListResponse(rows, total, f, {
        head: rows[0] || null,
        heads: rows,
        payload: { head: rows[0] || null, heads: rows },
      })
    );
  } catch (err) {
    console.error('GET /api/[domain]/home/institution-heads error:', err);
    return NextResponse.json({ success: false, error: 'Failed to load institution head.' }, { status: 500 });
  }
}
