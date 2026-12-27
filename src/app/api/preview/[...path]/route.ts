import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { hasModulePermission } from 'src/lib/middleware/developer';
import { MODULAR_API_CATALOG, normalizeApiBindingPath } from 'src/lib/themes/engine/apiCatalog';
import {
  DEMO_ADMISSION_STATUS,
  DEMO_AWARDS,
  DEMO_CLUBS,
  DEMO_COURSES,
  DEMO_EVENTS,
  DEMO_NEWS,
  DEMO_NOTICES,
  DEMO_TEACHERS,
} from 'src/lib/themes/previewFixtures';

export const dynamic = 'force-dynamic';

const ALLOWED_PREFIXES = MODULAR_API_CATALOG.map((spec) =>
  spec.api.replace(/\/\[[^\]]+\]/g, '').toLowerCase()
);

function isAllowedEndpoint(raw: string): boolean {
  const clean = normalizeApiBindingPath(raw).split('?')[0].toLowerCase().replace(/^\/+/, '');
  if (!clean || clean.includes('..') || clean.includes('admin') || clean.includes('developer') || clean.includes('creator')) {
    return false;
  }
  return ALLOWED_PREFIXES.some((p) => clean === p || clean.startsWith(`${p}/`));
}

const EXTRA_DEMO_DATA: Record<string, any[]> = {
  officers: [
    { id: 701, name: 'Tariqul Islam', designation: 'Chief Registrar', department: 'Administration', email: 'registrar@campus.edu', phone: '+880 1711-000101', image: '' },
    { id: 702, name: 'Farhana Akter', designation: 'Controller of Examinations', department: 'Academic Affairs', email: 'exam@campus.edu', phone: '+880 1711-000102', image: '' },
    { id: 703, name: 'Kamrul Hasan', designation: 'Finance Officer', department: 'Accounts', email: 'accounts@campus.edu', phone: '+880 1711-000103', image: '' },
  ],
  'board-members': [
    { id: 601, name: 'Dr. Rafiqul Chowdhury', designation: 'Chairman', organization: 'Academic Trust Board', bio: '30+ years in higher education governance.' },
    { id: 602, name: 'Prof. Nasreen Sultana', designation: 'Vice Chair', organization: 'Academic Trust Board', bio: 'Curriculum & accreditation specialist.' },
    { id: 603, name: 'Engr. Sajjad Hossain', designation: 'Member Secretary', organization: 'Campus Foundation', bio: 'Digital infrastructure & research sponsor.' },
  ],
  'institution-heads': [
    { id: 501, name: 'Prof. Dr. Mahbub Alam', designation: 'Principal', tenure: '2021 – Present', message: 'We cultivate curiosity, discipline, and intellectual courage in every scholar.', image: '' },
    { id: 502, name: 'Dr. Shamsun Nahar', designation: 'Vice Principal', tenure: '2022 – Present', message: 'Student well-being and academic excellence advance hand in hand.', image: '' },
  ],
  alumni: [
    { id: 401, name: 'Tanvir Ahmed', batch: '2018', achievement: 'Senior Systems Engineer, Global Cloud Lab', department: 'Science' },
    { id: 402, name: 'Maliha Rahman', batch: '2019', achievement: 'Biomedical Research Fellow, Oxford', department: 'Science' },
    { id: 403, name: 'Ariful Islam', batch: '2017', achievement: 'Founder, EduBridge Ventures', department: 'Business' },
  ],
  faqs: [
    { id: 301, question: 'How do I apply for admission online?', answer: 'Visit the Admissions page, complete the digital application form, upload your transcripts, and pay the application fee online.', category: 'Admissions' },
    { id: 302, question: 'Where can students download exam admit cards?', answer: 'Log into the Student Portal and open the Examinations tab to download your verified PDF admit card.', category: 'Exams' },
    { id: 303, question: 'How can tuition fees be paid?', answer: 'Use the Pay Fees page with your Student ID to settle invoices securely with instant digital receipts.', category: 'Fees' },
  ],
  policies: [
    { id: 201, title: 'Academic Integrity & Examination Code', slug: 'academic-integrity', category: 'Academic', summary: 'Standards for coursework honesty, proctored assessments, and grading transparency.' },
    { id: 202, title: 'Student Code of Conduct & Campus Safety', slug: 'student-code-of-conduct', category: 'Campus', summary: 'Guidelines ensuring a respectful, inclusive, and secure learning environment.' },
    { id: 203, title: 'Tuition Refund & Scholarship Policy', slug: 'refund-policy', category: 'Finance', summary: 'Clear eligibility criteria for merit stipends, waivers, and fee adjustments.' },
  ],
  facilities: [
    { id: 101, name: 'Central Digital Library', category: 'Academic', capacity: '320 Seats', description: 'Over 28,000 volumes, research journals, and quiet study carrels.' },
    { id: 102, name: 'Advanced Robotics & Physics Lab', category: 'Research', capacity: '60 Stations', description: 'Equipped for optics, electronics, and microcontroller prototyping.' },
    { id: 103, name: 'Multimedia Auditorium', category: 'Events', capacity: '650 Seats', description: 'Acoustic hall hosting seminars, symposiums, and cultural nights.' },
  ],
  hostels: [
    { id: 111, name: 'North Scholars Hall', gender: 'Boys', capacity: 240, available_seats: 18, facilities: 'Wi-Fi, Dining, Study Room, 24/7 Security' },
    { id: 112, name: 'East Horizon Residence', gender: 'Girls', capacity: 220, available_seats: 12, facilities: 'Wi-Fi, Common Lounge, Medical Desk, CCTV' },
  ],
  infrastructure: [
    { id: 121, name: 'Academic Block A', floors: 6, rooms: 48, description: 'Smart classrooms with interactive displays and fiber connectivity.' },
    { id: 122, name: 'Innovation & Computing Center', floors: 4, rooms: 16, description: 'Dedicated server room, coding studios, and collaborative maker space.' },
  ],
  gallery: [
    { id: 131, title: 'Annual Science Exhibition 2026', category: 'Events', image: '', published_date: '2026-11-20' },
    { id: 132, title: 'Convocation & Merit Awards Ceremony', category: 'Campus', image: '', published_date: '2026-10-14' },
    { id: 133, title: 'Inter-Department Debate Championship', category: 'Clubs', image: '', published_date: '2026-09-28' },
  ],
  'club-news': [
    { id: 141, title: 'Robotics Club Wins Regional Autonomous Rover Trial', slug: 'robotics-rover-trial', club_name: 'Robotics Club', summary: 'Our engineering cohort placed 1st among 34 competing institutes.', published_date: '2026-12-01' },
    { id: 142, title: 'Debate Society Opens Spring Speaker Auditions', slug: 'debate-spring-auditions', club_name: 'Debate Society', summary: 'All undergraduate and senior scholars are invited to register.', published_date: '2026-11-26' },
  ],
  departments: [
    { id: 151, name: 'Science & Technology', code: 'SCI', head_name: 'Dr. Rafiqul Islam', description: 'Physics, Chemistry, Mathematics, and Computer Science.' },
    { id: 152, name: 'Business Studies', code: 'BUS', head_name: 'Prof. Salma Begum', description: 'Accounting, Finance, Management, and Economics.' },
    { id: 153, name: 'Humanities & Arts', code: 'HUM', head_name: 'Dr. Nazrul Karim', description: 'Literature, History, Sociology, and Civic Studies.' },
  ],
  classes: [
    { id: 161, name: 'Grade IX', section: 'Science & Business', students_count: 180, annual_fee: 24000 },
    { id: 162, name: 'Grade X', section: 'Science & Business', students_count: 175, annual_fee: 24000 },
    { id: 163, name: 'Grade XI', section: 'HSC Cohort', students_count: 210, annual_fee: 32000 },
  ],
  academic: [
    { id: 171, title: 'Academic Session 2026–2027', mode: 'Class / Department', total_fee: '৳ 24,000', curriculum: 'National & STEM Honors Track', status: 'Active' },
  ],
  'academic-expenses': [
    { id: 181, fee_head: 'Tuition Fee (Monthly)', amount: 2500, frequency: 'Monthly', category: 'Academic' },
    { id: 182, fee_head: 'Science Laboratory Fee', amount: 1200, frequency: 'Semester', category: 'Lab' },
    { id: 183, fee_head: 'Digital Library & Portal Fee', amount: 800, frequency: 'Annual', category: 'Facility' },
  ],
};

function sliceList(list: any[], limit: number, sort: 'asc' | 'desc') {
  const ordered = sort === 'asc' ? [...list].reverse() : [...list];
  const items = ordered.slice(0, Math.min(ordered.length, Math.max(1, limit)));
  return { items, total: list.length };
}

function getDemoPayload(resource: string, slugParam: string | null, limit: number, sort: 'asc' | 'desc') {
  const baseMap: Record<string, any[]> = {
    notices: DEMO_NOTICES,
    courses: DEMO_COURSES,
    events: DEMO_EVENTS,
    news: DEMO_NEWS,
    teachers: DEMO_TEACHERS,
    awards: DEMO_AWARDS,
    clubs: DEMO_CLUBS,
    ...EXTRA_DEMO_DATA,
  };

  if (resource === 'public/admission-status' || resource === 'admission-status' || resource === 'admissions') {
    return { ...DEMO_ADMISSION_STATUS, success: true };
  }

  const list = baseMap[resource] || DEMO_NOTICES;
  if (slugParam) {
    const found =
      list.find((x: any) => String(x.slug || x.id) === slugParam) || list[0] || null;
    return { success: true, data: found, item: found, meta: { total: found ? 1 : 0, limit: 1, offset: 0 } };
  }

  const { items, total } = sliceList(list, limit, sort);
  return {
    success: true,
    data: items,
    [resource.replace(/-/g, '_')]: items,
    meta: { total, limit, offset: 0, hasMore: items.length < total },
    total,
  };
}

const LIVE_TABLE_QUERIES: Record<string, { sql: string; detailSql?: string }> = {
  notices: {
    sql: `SELECT id, title, slug, description, target_audience, is_pinned, published_date, expiry_date, file_url, file_name
          FROM website_notices
          WHERE website_id = $1 AND (expiry_date IS NULL OR expiry_date >= CURRENT_DATE)
          ORDER BY is_pinned DESC, published_date DESC NULLS LAST, id DESC LIMIT $2`,
    detailSql: `SELECT id, title, slug, description, target_audience, is_pinned, published_date, expiry_date, file_url, file_name
                FROM website_notices WHERE website_id = $1 AND (slug = $2 OR id::text = $2) LIMIT 1`,
  },
  events: {
    sql: `SELECT id, title, slug, description, location, event_date, end_date, image_url AS image
          FROM website_events WHERE website_id = $1 ORDER BY event_date DESC NULLS LAST, id DESC LIMIT $2`,
    detailSql: `SELECT id, title, slug, description, location, event_date, end_date, image_url AS image
                FROM website_events WHERE website_id = $1 AND (slug = $2 OR id::text = $2) LIMIT 1`,
  },
  news: {
    sql: `SELECT id, title, slug, summary, category, published_date, image_url AS image
          FROM website_news WHERE website_id = $1 ORDER BY published_date DESC NULLS LAST, id DESC LIMIT $2`,
    detailSql: `SELECT id, title, slug, summary, content, category, published_date, image_url AS image
                FROM website_news WHERE website_id = $1 AND (slug = $2 OR id::text = $2) LIMIT 1`,
  },
  courses: {
    sql: `SELECT id, title, slug, description, price, is_free, level, duration_label
          FROM website_courses WHERE website_id = $1 AND is_published = TRUE ORDER BY id DESC LIMIT $2`,
    detailSql: `SELECT id, title, slug, description, price, is_free, level, duration_label
                FROM website_courses WHERE website_id = $1 AND (slug = $2 OR id::text = $2) LIMIT 1`,
  },
  teachers: {
    sql: `SELECT id, name, designation, email, phone, image_url AS image
          FROM website_teachers WHERE website_id = $1 ORDER BY id ASC LIMIT $2`,
  },
  officers: {
    sql: `SELECT id, name, designation, email, phone, image_url AS image
          FROM website_officers WHERE website_id = $1 ORDER BY id ASC LIMIT $2`,
  },
  clubs: {
    sql: `SELECT id, name, slug, description, image_url AS image
          FROM website_clubs WHERE website_id = $1 ORDER BY id ASC LIMIT $2`,
  },
  faqs: {
    sql: `SELECT id, question, answer, category FROM website_faqs WHERE website_id = $1 ORDER BY id ASC LIMIT $2`,
  },
  policies: {
    sql: `SELECT id, title, slug, summary, category FROM website_policies WHERE website_id = $1 ORDER BY id ASC LIMIT $2`,
  },
  awards: {
    sql: `SELECT id, title, description, awarded_date, recipient_name, image_url AS image
          FROM website_awards WHERE website_id = $1 ORDER BY id DESC LIMIT $2`,
  },
};

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  try {
    const resolvedParams = await context.params;
    const segments = Array.isArray(resolvedParams?.path) ? resolvedParams.path : [];
    const rawPath = segments.join('/');
    if (!isAllowedEndpoint(rawPath)) {
      return NextResponse.json(
        { success: false, error: 'Endpoint is not in the public theme API catalog.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit')) || 6));
    const sort: 'asc' | 'desc' = searchParams.get('sort') === 'asc' ? 'asc' : 'desc';
    const websiteIdParam = Number(searchParams.get('websiteId') || 0);

    const normalized = rawPath.replace(/^home\//i, '').replace(/\/+$/, '');
    const parts = normalized.split('/');
    const resource = parts[0].toLowerCase();
    const slugParam = parts[1] ? decodeURIComponent(parts[1]) : searchParams.get('slug') || null;

    // Optional live DB preview ONLY for authenticated developers with explicit websiteId
    if (websiteIdParam > 0) {
      const auth = await hasModulePermission(request, 'themes', 'view');
      if (auth.success && LIVE_TABLE_QUERIES[resource]) {
        const spec = LIVE_TABLE_QUERIES[resource];
        try {
          if (slugParam && spec.detailSql) {
            const res = await queryDb(spec.detailSql, [websiteIdParam, slugParam]);
            const row = res.rows[0] || null;
            return NextResponse.json({
              success: true,
              source: 'live_db',
              website_id: websiteIdParam,
              data: row,
              meta: { total: row ? 1 : 0, limit: 1, offset: 0 },
            });
          }
          const res = await queryDb(spec.sql, [websiteIdParam, limit]);
          if (res.rows.length > 0) {
            return NextResponse.json({
              success: true,
              source: 'live_db',
              website_id: websiteIdParam,
              data: res.rows,
              [resource.replace(/-/g, '_')]: res.rows,
              meta: { total: res.rows.length, limit, offset: 0 },
            });
          }
        } catch {
          // Fall through cleanly to realistic demo dataset
        }
      }
    }

    return NextResponse.json({
      source: 'demo_fixture',
      ...getDemoPayload(resource, slugParam, limit, sort),
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Preview data error' },
      { status: 500 }
    );
  }
}
