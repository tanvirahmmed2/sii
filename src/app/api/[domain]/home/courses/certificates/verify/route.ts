import { NextResponse } from 'next/server';
import { queryDb } from '@/lib/database/db';
import { resolveWebsiteFromRequest } from '@/lib/middleware/websiteResolver';

export async function GET(request: any, context: any) {
  try {
    const website = await resolveWebsiteFromRequest(request, context);
    if (!website) {
      return NextResponse.json({ success: false, error: 'Educational institution not found.' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const certNo = (searchParams.get('certificate_no') || searchParams.get('code') || '').trim();
    const hash = (searchParams.get('hash') || searchParams.get('verification_hash') || '').trim();

    if (!certNo && !hash) {
      return NextResponse.json(
        { success: false, error: 'Provide certificate_no or verification_hash to verify.' },
        { status: 400 }
      );
    }

    // Strictly read-only public projection: zero private email/phone/PII leaked
    const res = await queryDb(
      `SELECT cert.certificate_no, cert.verification_hash, cert.issue_date, cert.status,
              l.name AS recipient_name,
              c.title AS course_title, c.slug AS course_slug, c.level AS course_level,
              w.name AS institution_name, w.logo AS institution_logo
       FROM website_course_certificates cert
       JOIN website_course_learners l ON l.id = cert.learner_id
       JOIN website_courses c ON c.id = cert.course_id
       JOIN websites w ON w.id = cert.website_id
       WHERE cert.website_id = $1
         AND (
           ($2::varchar IS NOT NULL AND UPPER(cert.certificate_no) = UPPER($2))
           OR ($3::varchar IS NOT NULL AND cert.verification_hash = $3)
         )
       LIMIT 1`,
      [website.id, certNo || null, hash || null]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, verified: false, error: 'No matching course certificate found for this institution.' },
        { status: 404 }
      );
    }

    const cert = res.rows[0];
    return NextResponse.json({
      success: true,
      verified: cert.status === 'issued',
      certificate: cert,
    });
  } catch (err: any) {
    console.error('Course certificate verify GET error:', err);
    return NextResponse.json({ success: false, error: 'Verification lookup failed.' }, { status: 500 });
  }
}
