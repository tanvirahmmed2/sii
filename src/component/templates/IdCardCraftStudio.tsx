'use client';
import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { FiArrowLeft, FiCopy, FiEye, FiGrid, FiRefreshCw, FiSave, FiTag } from 'react-icons/fi';
import { normalizePuckData } from 'src/lib/themes/types';
import { CraftStudio } from 'src/lib/craft/CraftStudio';
import { hasLayoutContent, interpolateCraftSerializedNodes, isCraftSerializedNodes } from 'src/lib/craft/converter';
import { generateStarterIdCardPuckData, toCardPixels } from 'src/lib/templates/idCardPuckStarter';
import { ID_CARD_PUCK_CONFIG, interpolateIdCardPuckData } from './idCardPuckConfig';
import {
    COMPREHENSIVE_DEVELOPER_TAGS,
    COMPREHENSIVE_LEARNER_TAGS,
    COMPREHENSIVE_OFFICER_TAGS,
    COMPREHENSIVE_STUDENT_TAGS,
    COMPREHENSIVE_TEACHER_TAGS,
} from 'src/lib/templates/mergeTags';
import { CanvasSizeBoxes } from './puckCanvasControls';
import useTranslation from 'next-translate/useTranslation';

const CARD_SIZE_PRESETS = [
    { label: 'CR80 Standard Landscape (85.6 × 53.98 mm)', w: 85.6, h: 53.98, u: 'mm' as const },
    { label: 'CR80 Standard Portrait (53.98 × 85.6 mm)', w: 53.98, h: 85.6, u: 'mm' as const },
    { label: 'CR80 Landscape (86 × 54 mm)', w: 86, h: 54, u: 'mm' as const },
    { label: 'CR80 Portrait (54 × 86 mm)', w: 54, h: 86, u: 'mm' as const },
    { label: 'Staff Badge (70 × 100 mm)', w: 70, h: 100, u: 'mm' as const },
    { label: 'Event Pass (90 × 120 mm)', w: 90, h: 120, u: 'mm' as const },
    { label: 'Square Pass (80 × 80 mm)', w: 80, h: 80, u: 'mm' as const },
];

export interface IdCardCraftStudioProps {
    mode?: 'developer' | 'staff';
    initialTemplate: any;
    taskKey: string;
    onSave: (payload: any) => Promise<void>;
    onExitUrl: string;
}

export default function IdCardCraftStudio({
    initialTemplate,
    taskKey,
    onSave,
    onExitUrl,
}: IdCardCraftStudioProps) {
    const { t } = useTranslation('common');
    const [name, setName] = useState<string>(initialTemplate?.name || 'Untitled ID Card');
    const [description] = useState<string>(initialTemplate?.description || '');
    const [dimWidth, setDimWidth] = useState<number>(Number(initialTemplate?.dimension_width) || 86);
    const [dimHeight, setDimHeight] = useState<number>(Number(initialTemplate?.dimension_height) || 54);
    const [dimUnit, setDimUnit] = useState<'mm' | 'px' | 'in'>(
        initialTemplate?.dimension_unit === 'px' || initialTemplate?.dimension_unit === 'in'
            ? initialTemplate.dimension_unit
            : 'mm'
    );
    const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');
    const [showGrid, setShowGrid] = useState<boolean>(true);
    const [useSamplePreview, setUseSamplePreview] = useState<boolean>(false);
    const [saving, setSaving] = useState<boolean>(false);
    const [canvasRev, setCanvasRev] = useState<number>(0);

    const frontDataRef = useRef<any>(
        (() => {
            const raw = initialTemplate?.custom_puck_data || initialTemplate?.puck_data;
            return hasLayoutContent(raw) ? raw : generateStarterIdCardPuckData(taskKey, 'front');
        })()
    );
    const backDataRef = useRef<any>(
        (() => {
            const raw = initialTemplate?.custom_puck_back_data || initialTemplate?.puck_back_data;
            return hasLayoutContent(raw) ? raw : generateStarterIdCardPuckData(taskKey, 'back');
        })()
    );

    const mergeTags = useMemo(() => {
        const clean = String(taskKey || '').toLowerCase();
        if (clean.includes('developer')) return COMPREHENSIVE_DEVELOPER_TAGS;
        if (clean.includes('teacher')) return COMPREHENSIVE_TEACHER_TAGS;
        if (clean.includes('officer')) return COMPREHENSIVE_OFFICER_TAGS;
        if (clean.includes('learner')) return COMPREHENSIVE_LEARNER_TAGS;
        return COMPREHENSIVE_STUDENT_TAGS;
    }, [taskKey]);

    const sampleReplacements = useMemo(() => {
        const out: Record<string, string> = {};
        for (const tag of mergeTags) out[tag.tag] = tag.sample;
        return out;
    }, [mergeTags]);

    const { pxW, pxH } = useMemo(() => toCardPixels(dimWidth, dimHeight, dimUnit), [dimWidth, dimHeight, dimUnit]);

    const activeData = useMemo(() => {
        const base = activeSide === 'back' ? backDataRef.current : frontDataRef.current;
        if (!useSamplePreview) return base;
        return isCraftSerializedNodes(base)
            ? interpolateCraftSerializedNodes(base, sampleReplacements)
            : interpolateIdCardPuckData(normalizePuckData(base), sampleReplacements);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeSide, useSamplePreview, sampleReplacements, canvasRev]);

    const handleSaveAll = async (currentSerialized?: any) => {
        if (currentSerialized) {
            if (activeSide === 'back') backDataRef.current = currentSerialized;
            else frontDataRef.current = currentSerialized;
        }
        setSaving(true);
        try {
            await onSave({
                name: name.trim() || 'Untitled ID Card',
                description,
                dimension_width: dimWidth,
                dimension_height: dimHeight,
                dimension_unit: dimUnit,
                puck_data: frontDataRef.current,
                puck_back_data: backDataRef.current,
                custom_puck_data: frontDataRef.current,
                custom_puck_back_data: backDataRef.current,
            });
            toast.success(t('ID Card template saved!'));
        } catch (err: any) {
            toast.error(err?.message || 'Failed to save ID Card template');
        } finally {
            setSaving(false);
        }
    };

    const handleResetStarter = () => {
        const fresh = generateStarterIdCardPuckData(taskKey, activeSide);
        if (activeSide === 'back') backDataRef.current = fresh;
        else frontDataRef.current = fresh;
        setCanvasRev((v) => v + 1);
    };

    return (
        <div className="min-h-screen flex flex-col bg-bg text-fg">
            <header className="px-3 sm:px-4 py-2 border-b border-border bg-surface flex flex-wrap items-center justify-between gap-2 shrink-0">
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
                    <span className="magic-pill magic-pill-primary text-[10px] font-mono uppercase">Craft.js ID</span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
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

                    <CanvasSizeBoxes
                        dimWidth={dimWidth}
                        dimHeight={dimHeight}
                        dimUnit={dimUnit}
                        pixelW={pxW}
                        pixelH={pxH}
                        presets={CARD_SIZE_PRESETS}
                        onApplyDimensions={(w, h, u) => {
                            setDimWidth(w);
                            setDimHeight(h);
                            setDimUnit(u);
                        }}
                    />

                    <button
                        type="button"
                        onClick={() => setShowGrid((v) => !v)}
                        className={`magic-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer ${showGrid ? 'border-primary text-primary' : ''}`}
                        title="Toggle grid"
                    >
                        <FiGrid className="w-3.5 h-3.5" />
                    </button>

                    <button
                        type="button"
                        onClick={() => setUseSamplePreview((v) => !v)}
                        className={`magic-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer ${useSamplePreview ? 'border-primary text-primary' : ''}`}
                    >
                        <FiEye className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{useSamplePreview ? 'Sample On' : 'Tags'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleResetStarter}
                        className="magic-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer"
                        title="Reset current side to starter layout"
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

            <div className="flex-1 min-h-0">
                <CraftStudio
                    key={`${activeSide}-${canvasRev}-${useSamplePreview ? 'sample' : 'edit'}`}
                    config={ID_CARD_PUCK_CONFIG}
                    data={activeData}
                    onChange={(nextData) => {
                        if (useSamplePreview) return;
                        if (activeSide === 'back') backDataRef.current = nextData;
                        else frontDataRef.current = nextData;
                    }}
                    onSave={handleSaveAll}
                    saving={saving}
                    saveLabel="Save ID Card"
                    readOnly={useSamplePreview}
                    metadata={{
                        dimensionWidth: dimWidth,
                        dimensionHeight: dimHeight,
                        dimensionUnit: dimUnit,
                        cardWidthPx: pxW,
                        cardHeightPx: pxH,
                        showGrid,
                    }}
                    canvasStyle={{
                        width: `${pxW}px`,
                        minHeight: `${pxH}px`,
                    }}
                    extraLeftTab={{
                        label: 'Tags',
                        content: (
                            <div className="p-2.5 overflow-y-auto h-full space-y-1.5">
                                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-fg-subtle pb-1">
                                    <FiTag className="w-3 h-3" />
                                    <span>Merge Tags</span>
                                </div>
                                {mergeTags.map((mt) => (
                                    <button
                                        key={mt.tag}
                                        type="button"
                                        onClick={() => {
                                            navigator.clipboard?.writeText(mt.tag);
                                            toast.success(`Copied ${mt.tag}`);
                                        }}
                                        className="w-full text-left px-2 py-1.5 rounded border border-border bg-surface hover:bg-surface-hover text-[11px] flex items-center justify-between gap-1 cursor-pointer"
                                    >
                                        <span className="truncate font-mono text-primary">{mt.tag}</span>
                                        <FiCopy className="w-3 h-3 text-fg-subtle shrink-0" />
                                    </button>
                                ))}
                            </div>
                        ),
                    }}
                />
            </div>
        </div>
    );
}
