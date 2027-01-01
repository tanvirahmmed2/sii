import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { requireApplicant } from 'src/lib/middleware/applicant';
import { fetchAssignedGatewaysForPurpose } from 'src/lib/database/paymentGateways';

export const dynamic = 'force-dynamic';

export async function GET(request: any, context: any) {
  try {
    const auth = await requireApplicant(request, context);
    if (auth.error || !auth.applicant) {
      return NextResponse.json({ success: false, error: auth.error || 'Unauthorized' }, { status: auth.status });
    }
    const websiteId = auth.website.id;

    const [appFeeRes, stuAdmFeeRes, defaultAdmGw, defaultEduGw] = await Promise.all([
      queryDb(
        `SELECT p.*,
                ap.application_no, ap.applicant_name, ap.status AS applicant_status,
                a.title AS circular_title,
                a.department_id, a.class_id, a.session_id, a.semester_id,
                COALESCE(af.fee_title, 'Admission Application Fee') AS fee_title
         FROM website_admission_fee_payments p
         JOIN website_admission_applicants ap ON ap.id = p.applicant_id
         JOIN website_admissions a ON a.id = p.admission_id
         LEFT JOIN website_admission_fees af ON af.admission_id = a.id AND af.status = 'active'
         WHERE p.website_id = $1
           AND (ap.applicant_account_id = $2 OR LOWER(TRIM(ap.email)) = LOWER($3))
         ORDER BY p.created_at DESC`,
        [websiteId, auth.applicant.id, auth.applicant.email]
      ),
      queryDb(
        `SELECT ef.*, st.registration_no,
                COALESCE(ef.department_id, st.department_id) AS resolved_department_id,
                COALESCE(ef.class_id, st.class_id) AS resolved_class_id,
                COALESCE(ef.session_id, st.session_id) AS resolved_session_id,
                COALESCE(ef.semester_id, st.semester_id) AS resolved_semester_id,
                COALESCE(ef.section_id, st.section_id) AS resolved_section_id,
                COALESCE(si.name, si.data->>'name', ap.applicant_name) AS student_name,
                st.admission_fee_paid
         FROM website_education_fee_payments ef
         JOIN website_students st ON st.id = ef.student_id AND st.website_id = ef.website_id
         LEFT JOIN website_student_info si ON si.student_id = st.id
         JOIN website_admission_applicants ap ON ap.enrolled_student_id = st.id AND ap.website_id = st.website_id
         WHERE ef.website_id = $1
           AND LOWER(COALESCE(ef.fee_type, '')) = 'admission'
           AND (ap.applicant_account_id = $2 OR LOWER(TRIM(ap.email)) = LOWER($3))
         ORDER BY ef.created_at DESC`,
        [websiteId, auth.applicant.id, auth.applicant.email]
      ).catch(() => ({ rows: [] })),
      fetchAssignedGatewaysForPurpose(websiteId, 'admission_fees').catch(() => []),
      fetchAssignedGatewaysForPurpose(websiteId, 'education_fees').catch(() => []),
    ]);

    const admGwCache = new Map<string, any[]>();
    const applicationFeeInvoices = await Promise.all(appFeeRes.rows.map(async (r: any) => {
      const key = `${r.department_id || 0}:${r.class_id || 0}:${r.session_id || 0}:${r.semester_id || 0}`;
      if (!admGwCache.has(key)) {
        admGwCache.set(key, await fetchAssignedGatewaysForPurpose(websiteId, 'admission_fees', {
          departmentId: r.department_id || null,
          classId: r.class_id || null,
          sessionId: r.session_id || null,
          semesterId: r.semester_id || null,
        }).catch(() => defaultAdmGw));
      }
      return { ...r, assigned_gateways: admGwCache.get(key) || defaultAdmGw };
    }));

    const eduGwCache = new Map<string, any[]>();
    const studentAdmInvoices = await Promise.all(stuAdmFeeRes.rows.map(async (r: any) => {
      const key = `${r.resolved_department_id || 0}:${r.resolved_class_id || 0}:${r.resolved_session_id || 0}:${r.resolved_semester_id || 0}:${r.resolved_section_id || 0}`;
      if (!eduGwCache.has(key)) {
        eduGwCache.set(key, await fetchAssignedGatewaysForPurpose(websiteId, 'education_fees', {
          departmentId: r.resolved_department_id || null,
          classId: r.resolved_class_id || null,
          sessionId: r.resolved_session_id || null,
          semesterId: r.resolved_semester_id || null,
          sectionId: r.resolved_section_id || null,
        }).catch(() => defaultEduGw));
      }
      return { ...r, assigned_gateways: eduGwCache.get(key) || defaultEduGw };
    }));

    const firstAdmGws = applicationFeeInvoices[0]?.assigned_gateways || defaultAdmGw;
    const firstEduGws = studentAdmInvoices[0]?.assigned_gateways || defaultEduGw;

    return NextResponse.json({
      success: true,
      application_fee_invoices: applicationFeeInvoices,
      student_admission_fee_invoices: studentAdmInvoices,
      gateways: {
        admission_fees: firstAdmGws,
        education_fees: firstEduGws.length > 0 ? firstEduGws : firstAdmGws,
      },
      contact_campus: {
        name: auth.website.name,
        phone: auth.website.contact_phone || auth.website.phone || null,
        email: auth.website.contact_email || auth.website.email || null,
      },
    });
  } catch (err: any) {
    console.error('GET /applicant/payments error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
