'use client';
import React, { useMemo } from 'react';
import { ComponentConfig } from 'src/lib/grapesjs/types';
import { generateQrMatrix } from 'src/lib/templates/qrGenerator';
import { sanitizeSafeUrl } from 'src/lib/themes/validation';

function resolveLayerText(text: string | undefined, field: string | undefined, metadata: Record<string, any> | undefined): string {
  const reps = (metadata?.replacements && typeof metadata.replacements === 'object' ? metadata.replacements : {}) as Record<string, any>;
  let raw = '';
  if (field && field.trim()) {
    const k = field.trim();
    const withBraces = k.startsWith('{{') ? k : `{{${k}}}`;
    raw = reps[withBraces] !== undefined ? String(reps[withBraces]) : (reps[k] !== undefined ? String(reps[k]) : (text || withBraces));
  } else {
    raw = String(text || '');
  }
  for (const [rk, rv] of Object.entries(reps)) {
    const needle = rk.startsWith('{{') ? rk : `{{${rk}}}`;
    if (raw.includes(needle)) {
      raw = raw.split(needle).join(rv === null || rv === undefined ? '' : String(rv));
    }
  }
  return raw;
}

function buildBarcodeBars(seedText: string): Array<{ x: number; w: number }> {
  const str = String(seedText || '*ID2026*');
  const bars: Array<{ x: number; w: number }> = [];
  let cursor = 0;
  bars.push({ x: cursor, w: 2 }); cursor += 3;
  bars.push({ x: cursor, w: 1 }); cursor += 3;
  for (let i = 0; i < str.length && cursor < 180; i++) {
    const code = str.charCodeAt(i);
    const w1 = (code % 2) + 1;
    const g1 = ((code >> 1) % 2) + 1;
    const w2 = ((code >> 2) % 3) + 1;
    const g2 = ((code >> 4) % 2) + 1;
    bars.push({ x: cursor, w: w1 }); cursor += w1 + g1;
    bars.push({ x: cursor, w: w2 }); cursor += w2 + g2;
  }
  bars.push({ x: cursor, w: 1 }); cursor += 2;
  bars.push({ x: cursor, w: 2 });
  return bars;
}

export const CardCanvas: ComponentConfig<any> = {
  label: 'CardCanvas',
  fields: {
    widthCss: { type: 'text', label: 'Width (e.g. 100% or 325px)' },
    heightCss: { type: 'text', label: 'Height (e.g. auto or 204px)' },
    bgColor: { type: 'text', label: 'Background Color' },
    borderColor: { type: 'text', label: 'Border Color' },
    borderWidth: { type: 'number', label: 'Border Width (px)' },
    borderRadius: { type: 'number', label: 'Border Radius (px)' },
    paddingCss: { type: 'text', label: 'Padding (e.g. 12px)' },
    className: { type: 'text', label: 'Extra CSS Classes' },
    content: { type: 'slot' },
  },
  defaultProps: {
    widthCss: '100%',
    heightCss: 'auto',
    bgColor: '#ffffff',
    borderColor: '#cbd5e1',
    borderWidth: 1,
    borderRadius: 12,
    paddingCss: '16px',
    className: '',
    content: [],
  },
  render: ({ widthCss, heightCss, bgColor, borderColor, borderWidth, borderRadius, paddingCss, className, content: Content }) => (
    <div
      style={{
        width: widthCss || '100%',
        height: heightCss || 'auto',
        backgroundColor: bgColor || '#ffffff',
        borderColor: borderColor || '#cbd5e1',
        borderWidth: `${Number(borderWidth ?? 1)}px`,
        borderStyle: 'solid',
        borderRadius: `${Number(borderRadius ?? 12)}px`,
        padding: paddingCss || '16px',
      }}
      className={`relative overflow-hidden ${className || ''}`.trim()}
    >
      {typeof Content === 'function' ? <Content /> : null}
    </div>
  ),
};

export const TextLayer: ComponentConfig<any> = {
  label: 'TextLayer',
  fields: {
    text: { type: 'textarea', label: 'Text Content' },
    field: { type: 'text', label: 'Merge Tag Key (optional, e.g. student_name)' },
    fontSize: { type: 'number', label: 'Font Size (px)' },
    fontWeight: {
      type: 'select',
      label: 'Weight',
      options: [
        { label: 'Normal (400)', value: '400' },
        { label: 'Medium (500)', value: '500' },
        { label: 'Semibold (600)', value: '600' },
        { label: 'Bold (700)', value: '700' },
      ],
    },
    color: { type: 'text', label: 'Text Color' },
    align: {
      type: 'radio',
      label: 'Align',
      options: [
        { label: 'Left', value: 'left' },
        { label: 'Center', value: 'center' },
        { label: 'Right', value: 'right' },
      ],
    },
    className: { type: 'text', label: 'Extra CSS Classes' },
  },
  defaultProps: {
    text: 'Text Layer',
    field: '',
    fontSize: 13,
    fontWeight: '500',
    color: '#0f172a',
    align: 'left',
    className: '',
  },
  render: ({ text, field, fontSize, fontWeight, color, align, className, puck }) => {
    const val = resolveLayerText(text, field, puck?.metadata);
    return (
      <div
        style={{
          fontSize: `${Number(fontSize || 13)}px`,
          fontWeight: fontWeight || '500',
          color: color || '#0f172a',
          textAlign: (align || 'left') as any,
          lineHeight: 1.35,
        }}
        className={className || ''}
      >
        {val}
      </div>
    );
  },
};

export const ImageLayer: ComponentConfig<any> = {
  label: 'ImageLayer',
  fields: {
    src: { type: 'text', label: 'Image URL' },
    field: { type: 'text', label: 'Merge Tag Key (optional, e.g. student_photo)' },
    alt: { type: 'text', label: 'Alt Text' },
    widthPx: { type: 'number', label: 'Width (px)' },
    heightPx: { type: 'number', label: 'Height (px)' },
    borderRadius: { type: 'number', label: 'Border Radius (px)' },
    objectFit: {
      type: 'select',
      label: 'Fit',
      options: [
        { label: 'Cover', value: 'cover' },
        { label: 'Contain', value: 'contain' },
      ],
    },
    className: { type: 'text', label: 'Extra CSS Classes' },
  },
  defaultProps: {
    src: '',
    field: '',
    alt: 'Image layer',
    widthPx: 72,
    heightPx: 84,
    borderRadius: 8,
    objectFit: 'cover',
    className: '',
  },
  render: ({ src, field, alt, widthPx, heightPx, borderRadius, objectFit, className, puck }) => {
    const resolved = resolveLayerText(src, field, puck?.metadata);
    const safe = sanitizeSafeUrl(resolved, '', { allowDataImage: true });
    if (!safe || safe.includes('{{')) {
      return (
        <div
          style={{ width: `${Number(widthPx || 72)}px`, height: `${Number(heightPx || 84)}px`, borderRadius: `${Number(borderRadius ?? 8)}px` }}
          className={`flex items-center justify-center bg-surface-muted border border-border text-[10px] text-fg-subtle ${className || ''}`.trim()}
        >
          {alt || 'Photo'}
        </div>
      );
    }
    return (
      <img
        src={safe}
        alt={alt || 'Image layer'}
        style={{
          width: `${Number(widthPx || 72)}px`,
          height: `${Number(heightPx || 84)}px`,
          borderRadius: `${Number(borderRadius ?? 8)}px`,
          objectFit: (objectFit || 'cover') as any,
        }}
        className={className || ''}
      />
    );
  },
};

export const QrLayer: ComponentConfig<any> = {
  label: 'QrLayer',
  fields: {
    value: { type: 'text', label: 'QR Text / URL' },
    field: { type: 'text', label: 'Merge Tag Key (optional, e.g. qr_code)' },
    sizePx: { type: 'number', label: 'Size (px)' },
    fgColor: { type: 'text', label: 'Foreground Color' },
    bgColor: { type: 'text', label: 'Background Color' },
  },
  defaultProps: {
    value: 'https://verify.campus.edu',
    field: '',
    sizePx: 64,
    fgColor: '#0f172a',
    bgColor: '#ffffff',
  },
  render: ({ value, field, sizePx, fgColor, bgColor, puck }) => {
    const resolved = resolveLayerText(value, field, puck?.metadata) || 'VERIFY';
    const matrix = useMemo(() => generateQrMatrix(resolved), [resolved]);
    const size = Math.max(24, Number(sizePx || 64));
    const n = matrix.length || 21;
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${n} ${n}`}
        style={{ backgroundColor: bgColor || '#ffffff', shapeRendering: 'crispEdges' }}
        className="inline-block border border-border rounded p-0.5"
      >
        {matrix.map((row, rIdx) =>
          row.map((cell, cIdx) =>
            cell ? <rect key={`${rIdx}-${cIdx}`} x={cIdx} y={rIdx} width={1} height={1} fill={fgColor || '#0f172a'} /> : null
          )
        )}
      </svg>
    );
  },
};

export const BarcodeLayer: ComponentConfig<any> = {
  label: 'BarcodeLayer',
  fields: {
    value: { type: 'text', label: 'Barcode Value' },
    field: { type: 'text', label: 'Merge Tag Key (optional, e.g. barcode)' },
    widthPx: { type: 'number', label: 'Width (px)' },
    heightPx: { type: 'number', label: 'Height (px)' },
    barColor: { type: 'text', label: 'Bar Color' },
    bgColor: { type: 'text', label: 'Background Color' },
  },
  defaultProps: {
    value: 'ID-2026-001',
    field: '',
    widthPx: 140,
    heightPx: 32,
    barColor: '#0f172a',
    bgColor: '#ffffff',
  },
  render: ({ value, field, widthPx, heightPx, barColor, bgColor, puck }) => {
    const resolved = resolveLayerText(value, field, puck?.metadata) || 'ID-2026';
    const bars = useMemo(() => buildBarcodeBars(resolved), [resolved]);
    const w = Math.max(60, Number(widthPx || 140));
    const h = Math.max(16, Number(heightPx || 32));
    return (
      <div style={{ width: `${w}px`, backgroundColor: bgColor || '#ffffff' }} className="inline-flex flex-col items-center p-1 rounded border border-border/50">
        <svg width="100%" height={h} viewBox="0 0 185 32" preserveAspectRatio="none">
          {bars.map((b, i) => (
            <rect key={i} x={b.x} y={0} width={b.w} height={32} fill={barColor || '#0f172a'} />
          ))}
        </svg>
        <span className="text-[8px] font-mono tracking-widest mt-0.5 text-fg">{resolved}</span>
      </div>
    );
  },
};

export const SignatureLayer: ComponentConfig<any> = {
  label: 'SignatureLayer',
  fields: {
    label: { type: 'text', label: 'Signatory Label' },
    imageUrl: { type: 'text', label: 'Signature Image URL (optional)' },
    lineWidthPx: { type: 'number', label: 'Line Width (px)' },
    color: { type: 'text', label: 'Text & Line Color' },
  },
  defaultProps: {
    label: 'Authorized Signature',
    imageUrl: '',
    lineWidthPx: 120,
    color: '#0f172a',
  },
  render: ({ label, imageUrl, lineWidthPx, color }) => {
    const safeImg = sanitizeSafeUrl(imageUrl || '', '', { allowDataImage: true });
    return (
      <div style={{ width: `${Math.max(60, Number(lineWidthPx || 120))}px` }} className="inline-flex flex-col items-center text-center">
        {safeImg && <img src={safeImg} alt={label || 'Signature'} className="h-8 object-contain mb-1" />}
        <div style={{ borderColor: color || '#0f172a' }} className="w-full border-t" />
        <span style={{ color: color || '#0f172a' }} className="text-[9px] font-semibold mt-0.5">
          {label || 'Authorized Signature'}
        </span>
      </div>
    );
  },
};

export const ShapeLayer: ComponentConfig<any> = {
  label: 'ShapeLayer',
  fields: {
    shape: {
      type: 'select',
      label: 'Shape',
      options: [
        { label: 'Rectangle', value: 'rect' },
        { label: 'Circle', value: 'circle' },
        { label: 'Line', value: 'line' },
      ],
    },
    widthCss: { type: 'text', label: 'Width (e.g. 100% or 80px)' },
    heightCss: { type: 'text', label: 'Height (e.g. 4px or 80px)' },
    bgColor: { type: 'text', label: 'Fill Color' },
    borderColor: { type: 'text', label: 'Border Color' },
    borderWidth: { type: 'number', label: 'Border Width (px)' },
    borderRadius: { type: 'number', label: 'Border Radius (px)' },
  },
  defaultProps: {
    shape: 'rect',
    widthCss: '100%',
    heightCss: '4px',
    bgColor: '#1e40af',
    borderColor: 'transparent',
    borderWidth: 0,
    borderRadius: 4,
  },
  render: ({ shape, widthCss, heightCss, bgColor, borderColor, borderWidth, borderRadius }) => (
    <div
      style={{
        width: widthCss || '100%',
        height: shape === 'line' ? `${Math.max(1, Number(borderWidth || 1))}px` : (heightCss || '40px'),
        backgroundColor: bgColor || '#1e40af',
        borderColor: borderColor || 'transparent',
        borderWidth: shape === 'line' ? 0 : `${Number(borderWidth || 0)}px`,
        borderStyle: 'solid',
        borderRadius: shape === 'circle' ? '9999px' : `${Number(borderRadius ?? 0)}px`,
      }}
    />
  ),
};

export const CARD_DOCUMENT_PRIMITIVES: Record<string, ComponentConfig<any>> = {
  CardCanvas,
  TextLayer,
  ImageLayer,
  QrLayer,
  BarcodeLayer,
  SignatureLayer,
  ShapeLayer,
};
