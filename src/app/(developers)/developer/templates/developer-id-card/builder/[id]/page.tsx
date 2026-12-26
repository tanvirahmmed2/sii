'use client';
import React from 'react';
import DeveloperTemplateBuilder from 'src/component/developer/templates/DeveloperTemplateBuilder';
import useTranslation from 'next-translate/useTranslation';

export default function DeveloperIdBuilderPage() {
  const { t } = useTranslation('common');
    return (
        <DeveloperTemplateBuilder
            taskKey="developer_id"
            exitUrl="/developer/templates/developer-id-card"
            title={t("Developer ID Card Studio")}
        />
    );
}
