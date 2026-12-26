'use client';
import React from 'react';
import DeveloperTemplateBuilder from 'src/component/developer/templates/DeveloperTemplateBuilder';
import useTranslation from 'next-translate/useTranslation';

export default function TeacherIdBuilderPage() {
  const { t } = useTranslation('common');
    return <DeveloperTemplateBuilder taskKey="teacher_id" exitUrl="/developer/templates/teacher-id-card" title={t("Teacher ID Card Studio")} />;
}
