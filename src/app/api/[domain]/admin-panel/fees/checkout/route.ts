import { NextResponse } from 'next/server';
import { queryDb } from 'src/lib/database/db';
import { resolveWebsiteFromRequest, getCreatorSession } from 'src/lib/middleware/creator';
import { getAdminSession } from 'src/lib/middleware/admin';
import { getOfficerSession } from 'src/lib/middleware/officer';
import { getStudentSession } from 'src/lib/middleware/students';
import { authenticateApplicant } from 'src/lib/middleware/applicant';
import { resolveGatewayRouteForTask, initiatePaymentForPurpose, resolveAuthoritativeInvoiceScope } from 'src/lib/database/paymentGateways';

function isSafeReturnUrl(urlStr: string, origin: string): boolean {
    if (!urlStr) return true;
    if (/^\/[^/]/.test(urlStr)) return true;
    try {
        const parsed = new URL(urlStr);
        return parsed.origin === origin;
    } catch {
        return false;
    }
}

export async function POST(request: any, context: any) {
    try {
        const website = await resolveWebsiteFromRequest(request, context);
        if (!website) {
            return NextResponse.json({ success: false, error: 'Educational institution portal not found.' }, { status: 404 });
        }
        if (website.is_payment_gateway_allowed === false) {
            return NextResponse.json({
                success: false,
                gatewayNotAllowed: true,
                contactCampus: true,
                error: 'Online payment gateways are not available under this institution plan. Contact campus authority.',
            }, { status: 403 });
        }

        const [admin, officer, creator, student, applicant] = await Promise.all([
            getAdminSession(request).catch(() => null),
            getOfficerSession(request).catch(() => null),
            getCreatorSession(request).catch(() => null),
            getStudentSession(request).catch(() => null),
            authenticateApplicant(request, website.id).catch(() => null),
        ]);
        const isPrivilegeActor = Boolean(admin || officer || creator);
        if (!isPrivilegeActor && !student && !applicant) {
            return NextResponse.json({ success: false, error: 'Authentication required to initiate fee checkout.' }, { status: 401 });
        }

        const body = await request.json().catch(() => ({}));
        const { purpose = 'education_fees', hostel_id, department_id, class_id, session_id, semester_id, section_id, gateway_account_id, amount, currency, invoice_ref, student_id, payer = {}, return_url } = body;

        const reqOrigin = new URL(request.url).origin;
        if (return_url && !isSafeReturnUrl(String(return_url), reqOrigin)) {
            return NextResponse.json({ success: false, error: 'Invalid return_url origin.' }, { status: 400 });
        }

        let authoritativeAmount = isPrivilegeActor && amount !== undefined && amount !== null && amount !== ''
            ? parseFloat(String(amount))
            : 0;
        let authoritativeCurrency = String(currency || website.currency || 'BDT').toUpperCase().trim();
        let scopedStudentId = student ? student.id : (student_id || null);
        let scopedHostelId: number | null = isPrivilegeActor && hostel_id ? parseInt(String(hostel_id), 10) : null;
        let scopedDeptId: number | null = isPrivilegeActor && department_id ? parseInt(String(department_id), 10) : null;
        let scopedClassId: number | null = isPrivilegeActor && class_id ? parseInt(String(class_id), 10) : null;
        let scopedSessionId: number | null = isPrivilegeActor && session_id ? parseInt(String(session_id), 10) : null;
        let scopedSemesterId: number | null = isPrivilegeActor && semester_id ? parseInt(String(semester_id), 10) : null;
        let scopedSectionId: number | null = isPrivilegeActor && section_id ? parseInt(String(section_id), 10) : null;

        if (invoice_ref) {
            const scopeRes = await resolveAuthoritativeInvoiceScope(
                null,
                website.id,
                purpose,
                String(invoice_ref),
                scopedStudentId ? Number(scopedStudentId) : null
            );
            if (!isPrivilegeActor || !Number.isFinite(authoritativeAmount) || authoritativeAmount <= 0) {
                if (!scopeRes.found) {
                    return NextResponse.json({ success: false, error: scopeRes.error || 'Invoice not found or already paid.' }, { status: 400 });
                }
                authoritativeAmount = scopeRes.amount;
                authoritativeCurrency = scopeRes.currency || authoritativeCurrency;
            }
            if (scopeRes.found) {
                scopedStudentId = scopeRes.studentId || scopedStudentId;
                scopedHostelId = scopeRes.hostelId ?? scopedHostelId;
                scopedDeptId = scopeRes.departmentId ?? scopedDeptId;
                scopedClassId = scopeRes.classId ?? scopedClassId;
                scopedSessionId = scopeRes.sessionId ?? scopedSessionId;
                scopedSemesterId = scopeRes.semesterId ?? scopedSemesterId;
                scopedSectionId = scopeRes.sectionId ?? scopedSectionId;
            }
        } else if (!isPrivilegeActor) {
            return NextResponse.json({ success: false, error: 'Invoice reference is required for checkout.' }, { status: 400 });
        }

        if (isNaN(authoritativeAmount) || authoritativeAmount <= 0) {
            return NextResponse.json({ success: false, error: 'A valid payable invoice amount greater than zero is required.' }, { status: 400 });
        }
        const resolvedParams = context?.params
            ? typeof context.params.then === 'function'
                ? await context.params
                : context.params
            : {};
        const institutionDomain = resolvedParams?.domain || website.subdomain || website.domain;
        const result = await initiatePaymentForPurpose({
            websiteId: website.id,
            domain: institutionDomain,
            purpose,
            hostelId: scopedHostelId,
            departmentId: scopedDeptId,
            classId: scopedClassId,
            sessionId: scopedSessionId,
            semesterId: scopedSemesterId,
            sectionId: scopedSectionId,
            gatewayAccountId: isPrivilegeActor && gateway_account_id ? parseInt(gateway_account_id, 10) : null,
            amount: authoritativeAmount,
            currency: authoritativeCurrency,
            invoiceRef: invoice_ref,
            studentId: scopedStudentId,
            payer,
            returnUrl: return_url || '',
            applyTransactionFee: !isPrivilegeActor,
        });
        return NextResponse.json({
            success: true,
            message: `Payment initiated via assigned ${result.gateway.name} account [${result.gateway.account_name}].`,
            checkout_url: result.checkout_url,
            transaction_id: result.transaction_id,
            gateway_reference: result.gateway_reference,
            gateway: result.gateway,
            transaction: result.transaction
        });
    }
    catch (error: any) {
        console.error('Error in POST /fees/checkout:', error);
        const msg = String(error?.message || 'Checkout failed.');
        if (/no .*payment gateway|not configured/i.test(msg)) {
            return NextResponse.json({
                success: false,
                gatewayNotConfigured: true,
                contactCampus: true,
                error: msg,
            }, { status: 503 });
        }
        return NextResponse.json({ success: false, error: msg }, { status: 500 });
    }
}
export async function GET(request: any, context: any) {
    try {
        const website = await resolveWebsiteFromRequest(request, context);
        if (!website) {
            return NextResponse.json({ success: false, error: 'Educational institution portal not found.' }, { status: 404 });
        }
        const [admin, officer, creator] = await Promise.all([
            getAdminSession(request).catch(() => null),
            getOfficerSession(request).catch(() => null),
            getCreatorSession(request).catch(() => null),
        ]);
        if (!admin && !officer && !creator) {
            return NextResponse.json({ success: false, error: 'Unauthorized: Admin, officer, or creator access required.' }, { status: 401 });
        }
        if (website.is_payment_gateway_allowed === false) {
            return NextResponse.json({
                success: false,
                configured: false,
                gateway_not_allowed: true,
                message: 'No gateway found. Contact the counter.',
            });
        }
        const { searchParams } = new URL(request.url);
        const purpose = searchParams.get('purpose') || 'education_fees';
        const hostelId = searchParams.get('hostel_id') ? parseInt(searchParams.get('hostel_id') || '', 10) : null;
        const departmentId = searchParams.get('department_id') ? parseInt(searchParams.get('department_id') || '', 10) : null;
        const classId = searchParams.get('class_id') ? parseInt(searchParams.get('class_id') || '', 10) : null;
        const sessionId = searchParams.get('session_id') ? parseInt(searchParams.get('session_id') || '', 10) : null;
        const semesterId = searchParams.get('semester_id') ? parseInt(searchParams.get('semester_id') || '', 10) : null;
        const sectionId = searchParams.get('section_id') ? parseInt(searchParams.get('section_id') || '', 10) : null;
        const route = await resolveGatewayRouteForTask(website.id, purpose, {
            hostelId,
            departmentId,
            classId,
            sessionId,
            semesterId,
            sectionId,
        });
        if (!route) {
            return NextResponse.json({
                success: false,
                configured: false,
                message: `No active payment gateway account is assigned for '${purpose}'.`
            });
        }
        return NextResponse.json({
            success: true,
            configured: true,
            purpose,
            gateway: {
                code: route.gateway_code,
                name: route.gateway_name,
                account_name: route.account_name,
                account_number: route.account_number,
                environment: route.environment,
                currency: route.currency,
                logo_icon: route.logo_icon,
                source: route.source
            }
        });
    }
    catch (error: any) {
        console.error('Error in GET /fees/checkout:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
