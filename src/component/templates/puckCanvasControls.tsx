'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { FiRepeat } from 'react-icons/fi';
import useTranslation from 'next-translate/useTranslation';

export function StudioActionBar({ children }: { label?: string; children?: React.ReactNode; parentAction?: any; dragHandle?: any }) {
    return <div className="flex items-center gap-1">{children}</div>;
}

export function useCreateViewportSyncOverride(
    _viewportWidthPx: number,
    _viewportHeightPx: number | 'auto',
    _label: string
) {
    return useCallback(({ children }: { children: React.ReactNode }) => <>{children}</>, []);
}

export interface CanvasSizePreset {
    label: string;
    w: number;
    h: number;
    u: 'mm' | 'px' | 'in';
}

export function CanvasSizeBoxes({
    dimWidth,
    dimHeight,
    dimUnit,
    pixelW,
    pixelH,
    presets,
    minSize = 10,
    onApplyDimensions,
}: {
    dimWidth: number;
    dimHeight: number;
    dimUnit: 'mm' | 'px' | 'in';
    pixelW: number;
    pixelH: number;
    presets: CanvasSizePreset[];
    minSize?: number;
    onApplyDimensions: (w: number, h: number, u: 'mm' | 'px' | 'in') => void;
}) {
    const { t } = useTranslation('common');
    const [draftW, setDraftW] = useState<string>(String(dimWidth));
    const [draftH, setDraftH] = useState<string>(String(dimHeight));

    useEffect(() => {
        setDraftW(String(dimWidth));
    }, [dimWidth]);

    useEffect(() => {
        setDraftH(String(dimHeight));
    }, [dimHeight]);

    const commitWidth = (raw: string) => {
        const parsed = parseFloat(raw);
        if (Number.isFinite(parsed) && parsed >= minSize) {
            onApplyDimensions(Math.min(5000, parsed), dimHeight, dimUnit);
        } else {
            setDraftW(String(dimWidth));
        }
    };

    const commitHeight = (raw: string) => {
        const parsed = parseFloat(raw);
        if (Number.isFinite(parsed) && parsed >= minSize) {
            onApplyDimensions(dimWidth, Math.min(5000, parsed), dimUnit);
        } else {
            setDraftH(String(dimHeight));
        }
    };

    const matchedPreset = presets.find(
        (p) => Math.abs(p.w - dimWidth) < 0.01 && Math.abs(p.h - dimHeight) < 0.01 && p.u === dimUnit
    );

    return (
        <div className="flex items-center gap-1.5 flex-wrap">
            <select
                value={matchedPreset ? matchedPreset.label : ''}
                onChange={(e) => {
                    const found = presets.find((p) => p.label === e.target.value);
                    if (found) {
                        onApplyDimensions(found.w, found.h, found.u);
                    }
                }}
                className="h-7 bg-surface border border-border rounded px-2 text-xs text-fg max-w-[190px]"
                title={t('Size Presets')}
            >
                <option value="">
                    Custom ({dimWidth}×{dimHeight} {dimUnit})
                </option>
                {presets.map((p) => (
                    <option key={p.label} value={p.label}>
                        {p.label}
                    </option>
                ))}
            </select>

            <div className="h-7 flex items-center gap-1 bg-surface border border-border rounded px-1.5 text-xs">
                <span className="text-[10px] font-bold text-fg-subtle select-none">W</span>
                <input
                    type="text"
                    inputMode="decimal"
                    value={draftW}
                    onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9.]/g, '');
                        setDraftW(val);
                        const parsed = parseFloat(val);
                        if (Number.isFinite(parsed) && parsed >= minSize) {
                            onApplyDimensions(Math.min(5000, parsed), dimHeight, dimUnit);
                        }
                    }}
                    onBlur={() => commitWidth(draftW)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            commitWidth(draftW);
                            (e.target as HTMLInputElement).blur();
                        }
                    }}
                    className="w-12 h-5 bg-bg border border-border rounded px-1 text-center text-fg font-mono text-[11px] focus:outline-none focus:border-primary"
                    title={t('Canvas Width')}
                />
                <span className="text-fg-subtle select-none">×</span>
                <span className="text-[10px] font-bold text-fg-subtle select-none">H</span>
                <input
                    type="text"
                    inputMode="decimal"
                    value={draftH}
                    onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9.]/g, '');
                        setDraftH(val);
                        const parsed = parseFloat(val);
                        if (Number.isFinite(parsed) && parsed >= minSize) {
                            onApplyDimensions(dimWidth, Math.min(5000, parsed), dimUnit);
                        }
                    }}
                    onBlur={() => commitHeight(draftH)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            commitHeight(draftH);
                            (e.target as HTMLInputElement).blur();
                        }
                    }}
                    className="w-12 h-5 bg-bg border border-border rounded px-1 text-center text-fg font-mono text-[11px] focus:outline-none focus:border-primary"
                    title={t('Canvas Height')}
                />
                <select
                    value={dimUnit}
                    onChange={(e) => onApplyDimensions(dimWidth, dimHeight, e.target.value as 'mm' | 'px' | 'in')}
                    className="h-5 bg-bg border border-border rounded px-1 text-[11px] text-primary font-mono focus:outline-none focus:border-primary"
                    title={t('Dimension Unit')}
                >
                    <option value="mm">{t('mm')}</option>
                    <option value="px">{t('px')}</option>
                    <option value="in">{t('in')}</option>
                </select>
                <button
                    type="button"
                    onClick={() => onApplyDimensions(dimHeight, dimWidth, dimUnit)}
                    className="p-1 text-fg-muted hover:text-fg cursor-pointer"
                    title={t('Swap Width & Height (Portrait / Landscape)')}
                >
                    <FiRepeat className="w-3.5 h-3.5" />
                </button>
                <span className="hidden xl:inline text-[10px] font-mono text-fg-subtle pl-1 border-l border-border">
                    {pixelW}×{pixelH}
                    {t('px')}
                </span>
            </div>
        </div>
    );
}
