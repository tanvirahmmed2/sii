'use client';
import React from 'react';
import { GrapesRender } from 'src/lib/grapesjs/GrapesRender';
import { hasLayoutContent, interpolateLayoutData } from 'src/lib/grapesjs/converter';
import { interpolateDocumentText } from './documentPuckConfig';
import { isIdCardPuckLayout, isIdCardTaskKey, toCardPixels } from 'src/lib/templates/idCardPuckStarter';
import { getStrictPrintSpec } from 'src/lib/templates/printSpecs';
import { isLayeredCanvasData } from 'src/lib/templates/layeredCanvas';
import LayeredCanvasRenderer from './LayeredCanvasRenderer';
import { normalizePuckData } from 'src/lib/themes/types';

export function hasDocumentPuckLayout(template: any, side: 'front' | 'back' = 'front'): boolean {
    if (!template) return false;
    const raw = side === 'back'
        ? (template.custom_puck_back_data || template.puck_back_data)
        : (template.custom_puck_data || template.puck_data);
    if (isLayeredCanvasData(raw)) return true;
    return hasLayoutContent(raw);
}

interface DocumentTemplateRendererProps {
    template: any;
    side?: 'front' | 'back';
    replacements?: Record<string, any>;
    className?: string;
    style?: React.CSSProperties;
}

export default function DocumentTemplateRenderer({
    template,
    side = 'front',
    replacements = {},
    className = '',
    style,
}: DocumentTemplateRendererProps) {
    if (!template) return null;

    const rawLayout = side === 'back'
        ? (template.custom_puck_back_data || template.puck_back_data)
        : (template.custom_puck_data || template.puck_data);

    if (isLayeredCanvasData(rawLayout)) {
        return (
            <LayeredCanvasRenderer
                canvasData={rawLayout}
                replacements={replacements}
                className={className}
                style={style}
            />
        );
    }

    if (hasLayoutContent(rawLayout)) {
        const parsed = normalizePuckData(rawLayout);
        const interpolated = interpolateLayoutData(rawLayout, replacements);
        const rawW = Number(template.dimension_width) || 0;
        const rawH = Number(template.dimension_height) || 0;
        const inferredIsCard =
            isIdCardPuckLayout(parsed) ||
            isIdCardTaskKey(template.task_key) ||
            isIdCardTaskKey(template.category) ||
            (rawW > 0 && rawH > 0 && rawW <= 120 && rawH <= 120);
        const strictSpec = getStrictPrintSpec(
            template.task_key || template.category || (inferredIsCard ? 'student_id' : 'document'),
            rawH > rawW ? 'portrait' : 'landscape'
        );

        if (inferredIsCard) {
            const dimW = rawW || strictSpec.widthMm;
            const dimH = rawH || strictSpec.heightMm;
            const dimUnit = template.dimension_unit || 'mm';
            const { pxW, pxH } = toCardPixels(dimW, dimH, dimUnit);
            return (
                <div
                    className={`inline-block bg-surface text-fg overflow-hidden box-border max-w-full [&_img[data-role=photo]]:object-cover [&_img[data-role=logo]]:object-contain [&_img[alt*=photo_i]]:object-cover [&_img[alt*=logo_i]]:object-contain [&_img[alt*=signature_i]]:object-contain [[data-print-frame=true]]:!w-full [[data-print-frame=true]]:!h-full ${className}`}
                    style={{
                        width: `${pxW}px`,
                        height: `${pxH}px`,
                        aspectRatio: `${dimW} / ${dimH}`,
                        boxSizing: 'border-box',
                        ...style,
                    }}
                >
                    <GrapesRender data={interpolated} className="w-full h-full" />
                </div>
            );
        }

        const dimW = rawW || strictSpec.widthMm;
        const dimH = rawH || strictSpec.heightMm;
        const dimUnit = template.dimension_unit || 'mm';
        const { pxW, pxH } = toCardPixels(dimW, dimH, dimUnit);
        return (
            <div
                className={`bg-surface text-fg overflow-hidden box-border mx-auto max-w-full ${className}`}
                style={{
                    width: '100%',
                    maxWidth: `${pxW}px`,
                    minHeight: `${pxH}px`,
                    aspectRatio: `${dimW} / ${dimH}`,
                    boxSizing: 'border-box',
                    ...style,
                }}
            >
                <GrapesRender data={interpolated} className="w-full" />
            </div>
        );
    }

    // Legacy fallback for pre-existing HTML/SVG system templates
    const rawHtml = side === 'back'
        ? (template.html_back_content || template.custom_html_back || '')
        : (template.html_content || template.custom_html || '');
    const css = template.css_content || template.custom_css || '';
    const html = interpolateDocumentText(rawHtml, replacements);

    return (
        <div className={`w-full h-full bg-surface text-fg ${className}`} style={style}>
            {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
            <div style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: html }} />
        </div>
    );
}
