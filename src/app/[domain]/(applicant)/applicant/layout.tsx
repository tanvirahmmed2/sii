import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { authenticateApplicant } from 'src/lib/middleware/applicant';
import { resolveWebsiteFromRequest } from 'src/lib/middleware/websiteResolver';
import ApplicantShell from './ApplicantShell';

export const metadata: any = {
  title: 'Applicant Portal',
  description: 'Manage admission applications, application fees, admit cards, and admission results.',
};

export const dynamic = 'force-dynamic';

export default async function ApplicantLayout({ children, params }: { children: React.ReactNode; params?: any }) {
  const resolvedParams = params ? await params : null;
  const domain = resolvedParams?.domain || null;
  const [website, applicant] = await Promise.all([
    resolveWebsiteFromRequest(null, { params: resolvedParams }),
    authenticateApplicant(undefined, undefined, domain),
  ]);

  if (website && website.is_available_applicant_panel === false) {
    return (
      <div data-panel-theme="classic" className="min-h-screen bg-bg-subtle flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-surface border border-border p-6 space-y-3">
          <h2 className="text-base font-bold text-fg border-b border-border pb-2">
            Applicant Portal Not Available
          </h2>
          <p className="text-xs text-fg-muted leading-relaxed">
            Access to the online Admission Applicant Portal is not included in this institution&apos;s current subscription package ({website?.package?.name || 'Current Plan'}).
          </p>
          <div className="pt-2">
            <Link href={domain ? `/${domain}` : '/'} className="magic-btn-primary text-xs inline-block">
              Return to Campus Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!applicant) {
    redirect(domain ? `/${domain}/auth/applicant/login` : '/auth/applicant/login');
  }

  return <ApplicantShell>{children}</ApplicantShell>;
}
