'use client';
import React from 'react';
import { useParams } from 'next/navigation';
import GrapesThemeStudio from 'src/component/themes/GrapesThemeStudio';
import useTranslation from 'next-translate/useTranslation';

export default function CreatorThemeEditorPage() {
    const { t } = useTranslation('common');
    const params: any = useParams();
    const creatorId = params?.id;
    const themeId = Number(params?.themeId);

    if (!themeId) {
        return <div className="p-6 text-xs text-secondary">{t('Invalid Theme ID')}</div>;
    }

    return (
        <div className="flex flex-col h-screen overflow-hidden bg-bg text-fg">
            <GrapesThemeStudio
                mode="creator"
                themeId={themeId}
                creatorId={creatorId}
                backHref={`/creator/${creatorId}/themes`}
                canEdit={true}
            />
        </div>
    );
}
