'use client';
import React from 'react';
import DeveloperTemplateBuilder from 'src/component/developer/templates/DeveloperTemplateBuilder';
import useTranslation from 'next-translate/useTranslation';

export default function StudentTcBuilderPage() {
  const { t } = useTranslation('common');
    return <DeveloperTemplateBuilder taskKey="student_tc" exitUrl="/developer/templates/tc" title={t("Transfer Certificate Studio")} />;
}
