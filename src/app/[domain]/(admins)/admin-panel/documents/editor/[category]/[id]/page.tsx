'use client';
import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import { FiLock, FiArrowLeft } from 'react-icons/fi';
import useTranslation from 'next-translate/useTranslation';

const CATEGORY_BACK_ROUTE: Record<string, string> = {
    student_id_card: '/admin-panel/documents/id-cards/student/templates',
    teacher_id_card: '/admin-panel/documents/id-cards/teacher/templates',
    officer_id_card: '/admin-panel/documents/id-cards/officer/templates',
    club_member_card: '/admin-panel/documents/id-cards/club/templates',
    tc: '/admin-panel/documents/tc/templates',
    testimonial: '/admin-panel/documents/testimonials/templates',
    certificate: '/admin-panel/documents/certificates/templates',
    payment_receipt: '/admin-panel/documents/receipts/templates',
    admit_card: '/admin-panel/documents/admit-cards/templates',
};

export default function AdminTemplateEditorRestrictedPage() {
  const { t } = useTranslation('common');
    const params: any = useParams();
    const { tenantUrl } = useTenantWebsite();
    const category = decodeURIComponent(String(params?.category || 'student_id_card'));
    const backHref = tenantUrl(CATEGORY_BACK_ROUTE[category] || '/admin-panel/documents/id-cards/student/templates');

    return (
        <div className="min-h-screen w-full flex items-center justify-center p-6 bg-bg text-fg">
            <div className="max-w-md w-full bg-surface border border-border rounded-2xl p-6 text-center space-y-4 shadow-sm">
                <div className="w-12 h-12 mx-auto rounded-full bg-primary-soft border border-primary-border text-primary flex items-center justify-center">
                    <FiLock className="w-5 h-5" />
                </div>
                <h1 className="text-base font-bold text-fg">
                    {t("Template Design Restricted to Developers")}</h1>
                <p className="text-xs text-fg-muted leading-relaxed">
                    {t("ID cards, admit cards, certificates, and document layouts can only be created or redesigned by authorized platform developers. Institution admin can select active templates and issue documents.")}</p>
                <div className="pt-2">
                    <Link
                        href={backHref}
                        className="magic-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
                    >
                        <FiArrowLeft className="w-3.5 h-3.5" />
                        <span>{t("Back to Templates Selection")}</span>
                    </Link>
                </div>
            </div>
        </div>
    );
}
