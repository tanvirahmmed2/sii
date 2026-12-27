'use client';
import React, { useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import GrapesThemeStudio from 'src/component/themes/GrapesThemeStudio';
import ModularThemeStudio from 'src/component/themes/ModularThemeStudio';
import useTranslation from 'next-translate/useTranslation';

export default function CreatorThemeEditorPage() {
  const { t } = useTranslation('common');
    const params: any = useParams();
    const searchParams = useSearchParams();
    const creatorId = params?.id;
    const themeId = Number(params?.themeId);
    const [studioMode, setStudioMode] = useState<'modular' | 'visual'>(
        searchParams?.get('editor') === 'visual' ? 'visual' : 'modular'
    );

    if (!themeId) {
        return <div className="p-6 text-xs text-secondary">{t("Invalid Theme ID")}</div>;
    }

    if (studioMode === 'modular') {
        return (
            <ModularThemeStudio
                mode="creator"
                themeId={themeId}
                backHref={`/creator/${creatorId}/themes`}
                canEdit={true}
                onSwitchToVisual={() => setStudioMode('visual')}
            />
        );
    }

    return (
        <div className="flex flex-col h-screen overflow-hidden bg-bg text-fg">
            <div className="px-4 py-1.5 bg-surface text-fg border-b border-border flex items-center justify-between text-xs shrink-0">
                <span className="font-medium text-fg-muted">Visual Theme Studio (GrapesJS)</span>
                <button
                    type="button"
                    onClick={() => setStudioMode('modular')}
                    className="magic-btn-primary !py-1 !px-2.5 !text-xs cursor-pointer"
                >
                    Switch to Modular Code IDE
                </button>
            </div>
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
