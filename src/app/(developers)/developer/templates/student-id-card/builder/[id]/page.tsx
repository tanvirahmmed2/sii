'use client';
import React from 'react';
import DeveloperTemplateBuilder from 'src/component/developer/templates/DeveloperTemplateBuilder';
import useTranslation from 'next-translate/useTranslation';

export default function StudentIdBuilderPage() {
  const { t } = useTranslation('common');
    return <DeveloperTemplateBuilder taskKey="student_id" exitUrl="/developer/templates/student-id-card" title={t("Student ID Card Studio")} />;
}
