import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { resolveWebsiteFromRequest } from 'src/lib/middleware/websiteResolver';
import { fetchInstitutionCache } from 'src/lib/redis/redisClient';
import { sanitizeSafeUrl } from 'src/lib/themes/validation';
import { LOGO_URL, SCHOOL_NAME } from 'src/lib/database/secret';

export async function GET(request: any, context: any) {
  try {
    const website = await resolveWebsiteFromRequest(request, context);
    if (!website) {
      return NextResponse.json(
        { success: false, error: 'Educational institution portal not found.' },
        { status: 404 }
      );
    }

    const websiteId = Number(website.id);

    const payload = await fetchInstitutionCache(
      websiteId,
      'public:institution-info',
      async () => {
        const [siteRes, headRes] = await Promise.all([
          queryDb(
            `SELECT id, name, slug, institution_type, eiin_number, is_verified,
                    primary_color, secondary_color, font_family, heading_font,
                    logo, favicon, contact_email, contact_phone, address,
                    facebook_url, twitter_url, instagram_url, youtube_url, linkedin_url,
                    currency, default_language, updated_at
             FROM websites
             WHERE id = $1
             LIMIT 1`,
            [websiteId]
          ),
          queryDb(
            `SELECT h.id, h.teacher_id, h.title, h.message, h.start_date, h.end_date, h.is_active,
                    t.name, t.name AS full_name, t.email,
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
            [websiteId]
          ).catch(() => ({ rows: [] as any[] })),
        ]);

        const site = siteRes.rows[0] || website;
        const rawHead = headRes.rows[0] || null;
        const cleanUrl = (v: any) => (v ? sanitizeSafeUrl(String(v), '', { allowDataImage: true }) : '');

        const institutionHead = rawHead
          ? {
              ...rawHead,
              photo_url: cleanUrl(rawHead.photo_url) || null,
              image: cleanUrl(rawHead.image) || null,
            }
          : null;

        const name = site.name || website.name || SCHOOL_NAME;
        const logoUrl = cleanUrl(site.logo || website.logo || LOGO_URL);
        const faviconUrl = cleanUrl(site.favicon || website.favicon || '');
        const email = site.contact_email || website.contact_email || website.email || '';
        const phone = site.contact_phone || website.contact_phone || website.phone || '';
        const address = site.address || website.address || '';

        const info = {
          id: Number(site.id),
          website_id: Number(site.id),
          name,
          school_name: name,
          slug: site.slug || website.slug || '',
          domain: website.domain || website.custom_domain || website.subdomain || site.slug || '',
          institution_type: site.institution_type || 'School',
          eiin_number: site.eiin_number || '',
          is_verified: Boolean(site.is_verified),
          logo: logoUrl,
          logo_url: logoUrl,
          favicon: faviconUrl || null,
          email,
          contact_email: email,
          phone,
          contact_phone: phone,
          address,
          facebook_url: cleanUrl(site.facebook_url),
          twitter_url: cleanUrl(site.twitter_url),
          instagram_url: cleanUrl(site.instagram_url),
          youtube_url: cleanUrl(site.youtube_url),
          linkedin_url: cleanUrl(site.linkedin_url),
          primary_color: site.primary_color || '#1e40af',
          secondary_color: site.secondary_color || '#0ea5e9',
          font_family: site.font_family || 'Inter',
          heading_font: site.heading_font || site.font_family || 'Inter',
          currency: site.currency || 'BDT',
          default_language: site.default_language || 'en',
          institution_head: institutionHead,
          head_name: institutionHead?.full_name || '',
          head_title: institutionHead?.title || '',
          head_message: institutionHead?.message || '',
          head_image: institutionHead?.image || '',
          updated_at: site.updated_at || null,
        };

        return info;
      },
      300
    );

    return NextResponse.json({
      success: true,
      data: payload,
      institution: payload,
      institution_head: payload.institution_head || null,
      payload: {
        institution: payload,
        institution_head: payload.institution_head || null,
      },
    });
  } catch (err) {
    console.error('GET /api/[domain]/home/institution-info error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to load institution information.' },
      { status: 500 }
    );
  }
}
