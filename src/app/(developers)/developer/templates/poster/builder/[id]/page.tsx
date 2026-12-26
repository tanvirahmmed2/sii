'use client';
import React from 'react';
import DeveloperTemplateBuilder from 'src/component/developer/templates/DeveloperTemplateBuilder';
import useTranslation from 'next-translate/useTranslation';

export default function PosterBuilderPage() {
  const { t } = useTranslation('common');
    return <DeveloperTemplateBuilder taskKey="poster" exitUrl="/developer/templates/poster" title={t("Poster Studio")} />;
}
