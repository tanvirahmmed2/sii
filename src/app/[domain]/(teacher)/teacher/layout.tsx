import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isTeacher } from 'src/lib/middleware/teacher';
import Navbar from 'src/component/website/bars/teacher/Navbar';
import Sidebar from 'src/component/website/bars/teacher/Sidebar';
import { SCHOOL_NAME } from 'src/lib/database/secret';
import { resolveWebsiteFromRequest } from 'src/lib/middleware/websiteResolver';
export const metadata: any = {
    title: 'Teacher Dashboard',
    description: `Teacher academic management portal for ${SCHOOL_NAME}.`,
};
export const dynamic = 'force-dynamic';
const TeacherLayout = async ({ children, params }: any) => {
    const resolvedParams = params ? await params : null;
    const website = await resolveWebsiteFromRequest(null, { params: resolvedParams });
    if (website && website.is_available_teacher_panel === false) {
        return (<div data-panel-theme="classic" className="min-h-screen bg-bg-subtle flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-surface border border-border p-6 space-y-3">
          <h2 className="text-base font-bold text-fg border-b border-border pb-2">
            Teacher Portal Not Available
          </h2>
          <p className="text-xs text-fg-muted leading-relaxed">
            Access to the faculty teacher portal is not included in this institution&apos;s current subscription package ({website?.package?.name || 'Current Plan'}). Please contact campus administration to upgrade.
          </p>
          <div className="pt-2">
            <Link href="/" className="magic-btn-primary text-xs inline-block">
              Return to Campus Homepage
            </Link>
          </div>
        </div>
      </div>);
    }
    const authenticated = await isTeacher();
    if (!authenticated) {
        const domain = resolvedParams?.domain;
        redirect(domain ? `/${domain}/auth/access/teacher` : '/auth/access/teacher');
    }
    return (<div data-panel-theme="classic" className="min-h-screen bg-bg-subtle text-fg flex flex-col">
      <Navbar />

      <div className="flex flex-1 relative pt-11 min-h-[calc(100vh-2.75rem)]">
        <Sidebar />

        <main className="flex-1 w-full min-w-0 p-4">
          {children}
        </main>
      </div>
    </div>);
};
export default TeacherLayout;
