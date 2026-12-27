'use client';
import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { FiArrowLeft, FiEye, FiRefreshCw, FiSave } from 'react-icons/fi';
import { PrintTemplateCanvas } from 'src/lib/grapesjs/PrintTemplateCanvas';
import { hasLayoutContent, interpolateLayoutData, toGrapesDocument } from 'src/lib/grapesjs/converter';
import { buildDemoTemplateGjs } from 'src/lib/templates/grapesTemplateDemos';
import { toCardPixels } from 'src/lib/templates/idCardPuckStarter';
import { getStrictPrintSpec, validateTemplateMetadata } from 'src/lib/templates/printSpecs';
import { getDefaultMergeTagsForTask } from 'src/lib/templates/mergeTags';
import { CanvasSizeBoxes } from './puckCanvasControls';
import useTranslation from 'next-translate/useTranslation';

const DOCUMENT_DIMENSION_PRESETS = [
    { label: 'A4 Portrait (210 × 297 mm)', w: 210, h: 297, u: 'mm' as const },
    { label: 'A4 Landscape (297 × 210 mm)', w: 297, h: 210, u: 'mm' as const },
    { label: 'US Letter Landscape (11 × 8.5 in)', w: 11, h: 8.5, u: 'in' as const },
    { label: 'US Letter Portrait (8.5 × 11 in)', w: 8.5, h: 11, u: 'in' as const },
    { label: 'A5 Portrait (148 × 210 mm)', w: 148, h: 210, u: 'mm' as const },
    { label: 'Poster Square (1080 × 1080 px)', w: 1080, h: 1080, u: 'px' as const },
    { label: 'Poster Portrait (1080 × 1350 px)', w: 1080, h: 1350, u: 'px' as const },
];

const EXTRA_DOCUMENT_SAMPLES: Record<string, string> = {
    '{{school_name}}': 'Sunrise International Academy',
    '{{school_address}}': 'House 42, Academic Avenue, Dhaka 1212',
    '{{institution_logo}}': '/icon.png',
    '{{award_title}}': 'Certificate of Academic Excellence',
    '{{certificate_no}}': 'CERT-2026-0842',
    '{{recipient_name}}': 'Aarav Rahman',
    '{{receipt_no}}': 'REC-2026-4109',
    '{{total_amount}}': '৳ 12,500',
    '{{paid_amount}}': '৳ 11,000',
    '{{due_balance}}': '৳ 0',
};

function defaultDimensionsForTask(taskKey: string): { w: number; h: number; u: 'mm' | 'px' | 'in' } {
    const spec = getStrictPrintSpec(taskKey);
    return { w: spec.widthMm, h: spec.heightMm, u: 'mm' };
}

export interface GrapesDocumentStudioProps {
    mode: 'developer' | 'staff';
    initialTemplate: any;
    taskKey: string;
    supportsBackSide?: boolean;
    onSave: (payload: any) => Promise<void>;
    onExitUrl: string;
}

export default function GrapesDocumentStudio({
    initialTemplate,
    taskKey,
    supportsBackSide,
    onSave,
    onExitUrl,
}: GrapesDocumentStudioProps) {
    const { t } = useTranslation('common');
    const hasBack = supportsBackSide ?? String(taskKey || '').toLowerCase().includes('id');
    const initialDims = useMemo(() => defaultDimensionsForTask(taskKey), [taskKey]);

    const [name, setName] = useState<string>(initialTemplate?.name || 'Untitled Template');
    const [description] = useState<string>(initialTemplate?.description || '');
    const [dimWidth, setDimWidth] = useState<number>(initialDims.w);
    const [dimHeight, setDimHeight] = useState<number>(initialDims.h);
    const [dimUnit, setDimUnit] = useState<'mm' | 'px' | 'in'>(initialDims.u);
    const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');
    const [useLivePreview, setUseLivePreview] = useState<boolean>(false);
    const [saving, setSaving] = useState<boolean>(false);
    const [canvasRev, setCanvasRev] = useState<number>(0);

    const frontDataRef = useRef<any>(
        (() => {
            const raw = initialTemplate?.custom_puck_data || initialTemplate?.puck_data;
            return toGrapesDocument(hasLayoutContent(raw) ? raw : buildDemoTemplateGjs(taskKey, 'front'));
        })()
    );
    const backDataRef = useRef<any>(
        (() => {
            if (!hasBack) return { gjs: true, html: '', css: '' };
            const raw = initialTemplate?.custom_puck_back_data || initialTemplate?.puck_back_data;
            return toGrapesDocument(hasLayoutContent(raw) ? raw : buildDemoTemplateGjs(taskKey, 'back'));
        })()
    );

    const mergeTags = useMemo(() => getDefaultMergeTagsForTask(taskKey), [taskKey]);
    const sampleReplacements = useMemo(() => {
        const out: Record<string, string> = { ...EXTRA_DOCUMENT_SAMPLES };
        for (const mt of mergeTags) out[mt.tag] = mt.sample;
        return out;
    }, [mergeTags]);

    const { pxW, pxH } = useMemo(() => toCardPixels(dimWidth, dimHeight, dimUnit), [dimWidth, dimHeight, dimUnit]);

    const activeData = useMemo(() => {
        const base = activeSide === 'back' ? backDataRef.current : frontDataRef.current;
        return useLivePreview ? interpolateLayoutData(base, sampleReplacements) : base;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeSide, useLivePreview, sampleReplacements, canvasRev]);

    const metaCheck = useMemo(() => validateTemplateMetadata(taskKey, activeData?.html || ''), [taskKey, activeData]);

    const handleSaveAll = async (currentDoc?: any) => {
        if (currentDoc) {
            if (activeSide === 'back') backDataRef.current = currentDoc;
            else frontDataRef.current = currentDoc;
        }
        setSaving(true);
        try {
            await onSave({
                name: name.trim() || 'Untitled Template',
                description,
                dimension_width: dimWidth,
                dimension_height: dimHeight,
                dimension_unit: dimUnit,
                puck_data: frontDataRef.current,
                puck_back_data: backDataRef.current,
                custom_puck_data: frontDataRef.current,
                custom_puck_back_data: backDataRef.current,
            });
            toast.success(t('Document template saved!'));
        } catch (err: any) {
            toast.error(err?.message || 'Failed to save template');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="h-full w-full min-h-0 overflow-hidden flex flex-col bg-bg text-fg">
            <header className="px-3 py-1.5 border-b border-border bg-surface flex flex-wrap items-center justify-between gap-2 shrink-0 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                    <Link href={onExitUrl} className="magic-btn-secondary px-2.5 py-1.5 text-xs font-medium">
                        <FiArrowLeft className="w-3.5 h-3.5" />
                        {t('Back')}
                    </Link>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="input-style py-1 px-2.5 text-xs font-semibold w-48 sm:w-64"
                    />
                    <span className="magic-pill magic-pill-primary text-[10px] font-mono uppercase">
                        Print Studio • {dimWidth}×{dimHeight}{dimUnit}
                    </span>
                    <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${
                            metaCheck.complete
                                ? 'border-primary-border bg-primary-soft text-primary'
                                : 'border-secondary-border bg-secondary-soft text-secondary'
                        }`}
                        title={
                            metaCheck.complete
                                ? 'All required document fields present'
                                : `Missing: ${metaCheck.missing.map((m) => m.label).join(', ')}`
                        }
                    >
                        {metaCheck.complete ? 'Fields OK' : `${metaCheck.missing.length} missing`}
                    </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {hasBack && (
                        <div className="flex items-center border border-border rounded-md bg-bg-subtle p-0.5 text-xs">
                            {(['front', 'back'] as const).map((side) => (
                                <button
                                    key={side}
                                    type="button"
                                    onClick={() => setActiveSide(side)}
                                    className={`px-2.5 py-1 rounded font-semibold capitalize cursor-pointer ${
                                        activeSide === side ? 'bg-primary text-light' : 'text-fg-muted hover:text-fg'
                                    }`}
                                >
                                    {side}
                                </button>
                            ))}
                        </div>
                    )}

                    <CanvasSizeBoxes
                        dimWidth={dimWidth}
                        dimHeight={dimHeight}
                        dimUnit={dimUnit}
                        pixelW={pxW}
                        pixelH={pxH}
                        presets={DOCUMENT_DIMENSION_PRESETS}
                        onApplyDimensions={(w, h, u) => {
                            setDimWidth(w);
                            setDimHeight(h);
                            setDimUnit(u);
                        }}
                    />

                    <button
                        type="button"
                        onClick={() => setUseLivePreview((v) => !v)}
                        className={`magic-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer ${useLivePreview ? 'border-primary text-primary' : ''}`}
                    >
                        <FiEye className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{useLivePreview ? 'Sample On' : 'Preview'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            const fresh = buildDemoTemplateGjs(taskKey, activeSide);
                            if (activeSide === 'back') backDataRef.current = fresh;
                            else frontDataRef.current = fresh;
                            setCanvasRev((v) => v + 1);
                        }}
                        className="magic-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer"
                        title="Reset to official demo layout"
                    >
                        <FiRefreshCw className="w-3.5 h-3.5" />
                    </button>

                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveAll()}
                        className="magic-btn-primary px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                        <FiSave className="w-3.5 h-3.5" />
                        <span>{saving ? 'Saving...' : 'Save'}</span>
                    </button>
                </div>
            </header>

            <div className="flex-1 min-h-0 overflow-hidden">
                <PrintTemplateCanvas
                    key={`${activeSide}-${canvasRev}-${useLivePreview ? 'sample' : 'edit'}`}
                    kind="document"
                    data={activeData}
                    dimWidth={dimWidth}
                    dimHeight={dimHeight}
                    dimUnit={dimUnit}
                    safeMarginMm={10}
                    mergeTags={mergeTags}
                    onChange={(nextDoc) => {
                        if (useLivePreview) return;
                        if (activeSide === 'back') backDataRef.current = nextDoc;
                        else frontDataRef.current = nextDoc;
                    }}
                    onSave={handleSaveAll}
                    saving={saving}
                    saveLabel="Save Document"
                    readOnly={useLivePreview}
                />
            </div>
        </div>
    );
}
