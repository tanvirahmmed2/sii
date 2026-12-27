'use client';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import GrapesDocumentStudio from 'src/component/templates/GrapesDocumentStudio';
import IdCardGrapesStudio from 'src/component/templates/IdCardGrapesStudio';
import LayeredTemplateStudio from 'src/component/templates/LayeredTemplateStudio';
import { isIdCardTaskKey } from 'src/lib/templates/idCardPuckStarter';
import { isLayeredCanvasData } from 'src/lib/templates/layeredCanvas';
import { hasLayoutContent } from 'src/lib/grapesjs/converter';
import useTranslation from 'next-translate/useTranslation';

export default function DeveloperTemplateBuilder({
    taskKey,
    exitUrl,
    title = 'Template Studio',
}: {
    taskKey: string;
    exitUrl: string;
    title?: string;
}) {
    const { t } = useTranslation('common');
    const params: any = useParams();
    const router = useRouter();
    const id = params?.id;

    const [template, setTemplate] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [studioMode, setStudioMode] = useState<'layered' | 'craft'>('layered');

    useEffect(() => {
        if (!id) return;
        let cancelled = false;
        setLoading(true);
        fetch(`/api/developer/templates/${id}?task=${encodeURIComponent(taskKey)}`, { cache: 'no-store' })
            .then((r) => r.json())
            .then((data) => {
                if (cancelled) return;
                if (data.success && data.record) {
                    setTemplate(data.record);
                    const hasLayered = isLayeredCanvasData(data.record.puck_data);
                    const hasBlockLayout = !hasLayered && hasLayoutContent(data.record.puck_data);
                    setStudioMode(hasBlockLayout ? 'craft' : 'layered');
                } else {
                    setError(data.error || `${title} not found`);
                }
            })
            .catch((e) => {
                if (!cancelled) setError(e.message || 'Error fetching template');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [id, taskKey, title]);

    const handleSave = async (payload: any) => {
        const res = await fetch(`/api/developer/templates/${id}?task=${encodeURIComponent(taskKey)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
            throw new Error(data.error || 'Failed to save template');
        }
        if (data.record) {
            setTemplate(data.record);
        }
    };

    if (loading) {
        return (
            <div className="h-screen w-screen flex flex-col items-center justify-center bg-bg magic-grid-bg text-fg-muted text-xs gap-2">
                <span className="magic-pill magic-pill-primary font-mono uppercase tracking-wider">{title}</span>
                <span>{t('Loading Template Studio...')}</span>
            </div>
        );
    }

    if (error || !template) {
        return (
            <div className="h-screen w-screen flex flex-col items-center justify-center bg-bg magic-grid-bg text-fg gap-3 p-6 text-center">
                <h2 className="text-base font-semibold text-fg tracking-tight">{error || 'Template not found'}</h2>
                <button
                    type="button"
                    onClick={() => router.push(exitUrl)}
                    className="magic-btn-primary text-xs cursor-pointer"
                >
                    {t('Return to Templates')}
                </button>
            </div>
        );
    }

    if (studioMode === 'layered') {
        return (
            <LayeredTemplateStudio
                initialTemplate={template}
                taskKey={taskKey}
                onSave={handleSave}
                onExitUrl={exitUrl}
                onSwitchLegacyPuck={() => setStudioMode('craft')}
            />
        );
    }

    if (isIdCardTaskKey(taskKey)) {
        return (
            <IdCardGrapesStudio
                mode="developer"
                initialTemplate={template}
                taskKey={taskKey}
                onSave={handleSave}
                onExitUrl={exitUrl}
            />
        );
    }

    return (
        <GrapesDocumentStudio
            mode="developer"
            initialTemplate={template}
            taskKey={taskKey}
            onSave={handleSave}
            onExitUrl={exitUrl}
        />
    );
}
