'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
export default function AuthPortalSelectionPage() {
  const { t } = useTranslation('common');
    const router = useRouter();
    const { website, tenantUrl } = useTenantWebsite();
    const [selectedRole, setSelectedRole] = useState<any>('');
    const handleNext = () => {
        if (selectedRole === 'student') {
            router.push(tenantUrl('/auth/student/login'));
        }
        else if (selectedRole === 'learner') {
            router.push(tenantUrl('/auth/learner/login'));
        }
        else if (selectedRole === 'administration') {
            router.push(tenantUrl('/auth/access'));
        }
    };
    const showStudent = website?.is_available_student_panel !== false;
    const showLearner = website?.is_available_learner_panel !== false && website?.is_course_allowed !== false;
    const showAdmin =
        website?.is_available_teacher_panel !== false ||
        website?.is_available_admin_panel !== false ||
        website?.is_available_officer_panel !== false;
    return (<div className="w-full min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border p-5 space-y-4">
        <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
          {t("Select Portal")}
        </h1>

        <div className="space-y-1.5">
          {showStudent && (<label className={`flex items-center gap-2.5 px-3 py-2 border cursor-pointer text-xs font-medium ${selectedRole === 'student'
            ? 'border-primary bg-primary-soft text-fg'
            : 'border-border bg-bg text-fg hover:bg-surface-hover'}`}>
            <input type="radio" name="portalRole" value="student" checked={selectedRole === 'student'} onChange={() => setSelectedRole('student')} className="accent-primary"/>
            <span>{t("Student")}</span>
          </label>)}

          {showLearner && (<label className={`flex items-center gap-2.5 px-3 py-2 border cursor-pointer text-xs font-medium ${selectedRole === 'learner'
            ? 'border-primary bg-primary-soft text-fg'
            : 'border-border bg-bg text-fg hover:bg-surface-hover'}`}>
            <input type="radio" name="portalRole" value="learner" checked={selectedRole === 'learner'} onChange={() => setSelectedRole('learner')} className="accent-primary"/>
            <span>{t("Learner")}</span>
          </label>)}

          {showAdmin && (<label className={`flex items-center gap-2.5 px-3 py-2 border cursor-pointer text-xs font-medium ${selectedRole === 'administration'
            ? 'border-primary bg-primary-soft text-fg'
            : 'border-border bg-bg text-fg hover:bg-surface-hover'}`}>
            <input type="radio" name="portalRole" value="administration" checked={selectedRole === 'administration'} onChange={() => setSelectedRole('administration')} className="accent-primary"/>
            <span>{t("Administration")}</span>
          </label>)}

          {!showStudent && !showLearner && !showAdmin && (
            <p className="text-center text-xs text-fg-muted py-3">
              {t("No authentication portals available.")}
            </p>
          )}
        </div>

        {selectedRole && (<button onClick={handleNext} className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer">
            {t("Continue")}
          </button>)}

        <div className="pt-2 border-t border-border text-xs">
          <Link href={tenantUrl('/')} className="text-fg-muted hover:text-fg hover:underline">
            {t("Home")}
          </Link>
        </div>
      </div>
    </div>);
}
