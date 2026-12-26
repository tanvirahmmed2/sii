'use client';
import React from 'react';
import DeveloperTemplateBuilder from 'src/component/developer/templates/DeveloperTemplateBuilder';
import useTranslation from 'next-translate/useTranslation';

export default function ClubMemberCardBuilderPage() {
  const { t } = useTranslation('common');
    return (
        <DeveloperTemplateBuilder
            taskKey="club_member_card"
            exitUrl="/developer/templates/club-member-card"
            title={t("Club Member Card Studio")}
        />
    );
}
