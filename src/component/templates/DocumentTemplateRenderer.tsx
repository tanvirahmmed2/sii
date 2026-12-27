'use client';
import React from 'react';
import { GrapesRender } from 'src/lib/grapesjs/GrapesRender';
import { hasLayoutContent, interpolateLayoutData } from 'src/lib/grapesjs/converter';
import { interpolateDocumentText } from './documentPuckConfig';
import { isIdCardPuckLayout, toCardPixels } from 'src/lib/templates/idCardPuckStarter';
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

        if (isIdCardPuckLayout(parsed)) {
            const dimW = Number(template.dimension_width) || 86;
            const dimH = Number(template.dimension_height) || 54;
            const dimUnit = template.dimension_unit || 'mm';
            const { pxW, pxH } = toCardPixels(dimW, dimH, dimUnit);
            return (
                <div
                    className={`inline-block bg-surface text-fg overflow-hidden ${className}`}
                    style={{ width: `${pxW}px`, height: `${pxH}px`, ...style }}
                >
                    <GrapesRender data={interpolated} />
                </div>
            );
        }

        return (
            <div className={`w-full h-full bg-surface text-fg ${className}`} style={style}>
                <GrapesRender data={interpolated} />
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
