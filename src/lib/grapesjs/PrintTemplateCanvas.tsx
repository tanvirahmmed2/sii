'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'grapesjs/dist/css/grapes.min.css';
import './grapes-studio.css';
import {
  FiCheck,
  FiCode,
  FiCopy,
  FiLayers,
  FiMinus,
  FiPlus,
  FiPlusSquare,
  FiPrinter,
  FiRotateCcw,
  FiRotateCw,
  FiSave,
  FiSliders,
  FiSquare,
  FiTag,
  FiTrash2,
} from 'react-icons/fi';
import { sanitizeHtml } from 'src/lib/security/sanitizeHtml';
import { sanitizeCustomCss } from 'src/lib/themes/validation';
import { toGrapesDocument } from './converter';
import { CARD_DOC_BLOCKS } from './blocks';
import { GrapesStoredDocument } from './types';

export interface PrintMergeTagItem {
  tag: string;
  label?: string;
  sample?: string;
}

export interface PrintTemplateCanvasProps {
  data: any;
  kind: 'card' | 'document';
  dimWidth: number;
  dimHeight: number;
  dimUnit: 'mm' | 'px' | 'in';
  safeMarginMm?: number;
  mergeTags?: PrintMergeTagItem[];
  onChange?: (doc: GrapesStoredDocument) => void;
  onSave?: (doc: GrapesStoredDocument) => void | Promise<void>;
  flushRef?: React.MutableRefObject<(() => GrapesStoredDocument) | null>;
  saving?: boolean;
  saveLabel?: string;
  readOnly?: boolean;
}

const PRINT_EXTRA_BLOCKS = [
  {
    id: 'pt-header-band',
    label: 'Header Band',
    category: 'Print Structure',
    content: `<div style="background:#1e3a8a;color:#ffffff;padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;"><span style="font-weight:800;font-size:12px;">{{institution_name}}</span><span style="background:#f59e0b;color:#0f172a;font-size:9px;font-weight:800;padding:2px 8px;border-radius:999px;">OFFICIAL</span></div>`,
  },
  {
    id: 'pt-kv-row',
    label: 'Label : Value',
    category: 'Print Structure',
    content: `<div style="display:flex;justify-content:space-between;gap:8px;font-size:10px;border-bottom:1px solid #e2e8f0;padding:3px 0;"><span style="color:#64748b;font-weight:600;">Label</span><span style="color:#0f172a;font-weight:700;">{{student_name}}</span></div>`,
  },
  {
    id: 'pt-table',
    label: 'Details Table',
    category: 'Print Structure',
    content: `<table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr style="background:#0f172a;color:#ffffff;"><th style="padding:6px 8px;text-align:left;">Item</th><th style="padding:6px 8px;text-align:right;">Value</th></tr></thead><tbody><tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:6px 8px;">Description</td><td style="padding:6px 8px;text-align:right;font-family:monospace;">{{total_amount}}</td></tr></tbody></table>`,
  },
  {
    id: 'pt-logo-box',
    label: 'Institution Logo',
    category: 'Card / Doc',
    content: `<img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:40px;height:40px;object-fit:contain;border-radius:6px;background:#ffffff;padding:2px;" />`,
  },
  {
    id: 'pt-rect-shape',
    label: 'Accent Shape',
    category: 'Card / Doc',
    content: `<div style="width:100%;height:6px;background:#2563eb;border-radius:2px;"></div>`,
  },
];

/**
 * Dedicated fixed-dimension GrapesJS canvas for all NON-website print templates:
 * ID Cards (CR80), Certificates, TC, Testimonials, Admit Cards, Receipts, and Posters.
 *
 * Completely separate from `GrapesStudio` (which is for responsive Websites & API binding):
 *  - No web Desktop/Tablet/Mobile switcher or web `/api/home/*` Data tab
 *  - Native GrapesJS zoom (`Canvas.setZoom`) tuned for physical mm/in/px sheets
 *  - Safe-margin print guide toggle (3mm ID cards, 10mm A4 documents)
 *  - One-click Merge Tag insertion directly into selected component
 *  - Direct HTML/CSS Code tab with sanitized Apply
 */
export function PrintTemplateCanvas({
  data,
  kind,
  dimWidth,
  dimHeight,
  dimUnit,
  safeMarginMm,
  mergeTags = [],
  onChange,
  onSave,
  flushRef,
  saving = false,
  saveLabel = 'Save Template',
  readOnly = false,
}: PrintTemplateCanvasProps) {
  const editorRef = useRef<any>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const blocksRef = useRef<HTMLDivElement | null>(null);
  const layersRef = useRef<HTMLDivElement | null>(null);
  const stylesRef = useRef<HTMLDivElement | null>(null);
  const selectorsRef = useRef<HTMLDivElement | null>(null);
  const traitsRef = useRef<HTMLDivElement | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const [mounted, setMounted] = useState(false);
  const [zoom, setZoom] = useState<number>(kind === 'card' ? 115 : 80);
  const [showSafeMargin, setShowSafeMargin] = useState(true);
  const [outlinesOn, setOutlinesOn] = useState(false);
  const [leftTab, setLeftTab] = useState<'elements' | 'layers' | 'tags'>('elements');
  const [rightTab, setRightTab] = useState<'style' | 'attrs' | 'code'>('style');
  const [codeHtml, setCodeHtml] = useState('');
  const [codeCss, setCodeCss] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [copiedTag, setCopiedTag] = useState('');

  const marginGuide = safeMarginMm ?? (kind === 'card' ? 3 : 10);

  const frameCss = useMemo(() => {
    const heightRule =
      kind === 'card'
        ? `height: ${dimHeight}${dimUnit} !important; max-height: ${dimHeight}${dimUnit} !important;`
        : `min-height: ${dimHeight}${dimUnit} !important;`;

    return `
      html, body {
        margin: 0 !important;
        padding: 40px 24px 64px !important;
        min-height: 100% !important;
        display: block !important;
        background-color: #e2e8f0 !important;
        background-image: radial-gradient(#cbd5e1 1px, transparent 1px) !important;
        background-size: 16px 16px !important;
      }
      [data-print-frame="true"],
      [data-gjs-type="wrapper"] > div[data-print-frame="true"] {
        width: ${dimWidth}${dimUnit} !important;
        max-width: ${dimWidth}${dimUnit} !important;
        ${heightRule}
        margin: 0 auto !important;
        overflow: hidden !important;
        background: #ffffff !important;
        box-shadow: 0 18px 42px rgba(15, 23, 42, 0.22) !important;
        position: relative !important;
        outline: ${showSafeMargin ? `1px dashed rgba(37, 99, 235, 0.55)` : 'none'} !important;
        outline-offset: -${marginGuide}mm !important;
      }
      img[data-role="photo"], img[alt*="Photo" i] { object-fit: cover !important; }
      img[data-role="logo"], img[alt*="Logo" i], img[alt*="Signature" i] { object-fit: contain !important; }
    `;
  }, [kind, dimWidth, dimHeight, dimUnit, showSafeMargin, marginGuide]);

  const exportDocument = (): GrapesStoredDocument => {
    const ed = editorRef.current;
    if (!ed) return toGrapesDocument(data);
    return {
      gjs: true,
      html: ed.getHtml() || '',
      css: ed.getCss() || '',
      components: ed.getComponents()?.toJSON?.() || [],
      styles: ed.getStyle()?.toJSON?.() || [],
    };
  };
  if (flushRef) {
    flushRef.current = exportDocument;
  }

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !canvasRef.current) return;
    let disposed = false;
    let emitTimer: ReturnType<typeof setTimeout> | null = null;

    import('grapesjs').then((mod) => {
      if (disposed || !canvasRef.current) return;
      const grapesjs = mod.default || mod;

      // Prevent duplicate managers ("Classes" twice) under React Strict Mode
      for (const ref of [blocksRef, layersRef, selectorsRef, stylesRef, traitsRef]) {
        if (ref.current) ref.current.innerHTML = '';
      }
      if (canvasRef.current) canvasRef.current.innerHTML = '';

      const editor = grapesjs.init({
        container: canvasRef.current,
        height: '100%',
        width: '100%',
        fromElement: false,
        storageManager: false,
        noticeOnUnload: false,
        panels: { defaults: [] },
        blockManager: { appendTo: blocksRef.current || undefined },
        layerManager: { appendTo: layersRef.current || undefined },
        selectorManager: { appendTo: selectorsRef.current || undefined },
        traitManager: { appendTo: traitsRef.current || undefined },
        styleManager: {
          appendTo: stylesRef.current || undefined,
          sectors: [
            {
              name: 'Dimensions & Position',
              open: true,
              buildProps: [
                'width',
                'height',
                'position',
                'top',
                'right',
                'bottom',
                'left',
                'z-index',
                'display',
                'flex-direction',
                'justify-content',
                'align-items',
                'gap',
              ],
            },
            {
              name: 'Spacing',
              open: false,
              buildProps: ['padding', 'margin'],
            },
            {
              name: 'Typography',
              open: true,
              buildProps: [
                'font-family',
                'font-size',
                'font-weight',
                'line-height',
                'letter-spacing',
                'color',
                'text-align',
                'text-transform',
              ],
            },
            {
              name: 'Background & Borders',
              open: false,
              buildProps: [
                'background-color',
                'background',
                'border',
                'border-radius',
                'box-shadow',
                'opacity',
                'object-fit',
              ],
            },
          ],
        },
        deviceManager: {
          devices: [{ name: 'Sheet', width: '' }],
        },
      });

      editorRef.current = editor;

      for (const blk of [...PRINT_EXTRA_BLOCKS, ...CARD_DOC_BLOCKS]) {
        editor.BlockManager.add(blk.id, {
          label: blk.label,
          category: blk.category,
          content: blk.content,
        });
      }

      const PHOTO_PLACEHOLDER =
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 100'%3E%3Crect width='80' height='100' fill='%23e2e8f0'/%3E%3Ccircle cx='40' cy='36' r='16' fill='%2394a3b8'/%3E%3Cpath d='M14 88c0-16 11-26 26-26s26 10 26 26' fill='%2394a3b8'/%3E%3C/svg%3E";
      const LOGO_PLACEHOLDER =
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='10' fill='%23eff6ff'/%3E%3Cpath d='M32 14 12 24l20 10 20-10-20-10Z' fill='%231e3a8a'/%3E%3Cpath d='M18 31v10l14 7 14-7V31l-14 7-14-7Z' fill='%232563eb'/%3E%3C/svg%3E";

      const patchPreviewImages = () => {
        const doc = editor.Canvas?.getDocument?.();
        if (!doc) return;
        doc.querySelectorAll('img').forEach((img: HTMLImageElement) => {
          const rawSrc = img.getAttribute('src') || '';
          if (rawSrc.includes('{{') || rawSrc === '') {
            const isLogo =
              img.getAttribute('data-role') === 'logo' || /logo|crest|emblem/i.test(img.alt || '');
            img.src = isLogo ? LOGO_PLACEHOLDER : PHOTO_PLACEHOLDER;
          }
        });
      };

      editor.on('load', () => {
        const doc = editor.Canvas.getDocument();
        if (doc && doc.head) {
          const styleEl = doc.createElement('style');
          styleEl.setAttribute('data-print-frame-css', 'true');
          styleEl.innerHTML = `*, *::before, *::after { box-sizing: border-box; }\n${frameCss}`;
          doc.head.appendChild(styleEl);
        }
        patchPreviewImages();
        setTimeout(patchPreviewImages, 120);
        editor.Canvas.setZoom(zoom);
        if (outlinesOn) editor.runCommand('sw-visibility');
      });
      editor.on('component:add', () => setTimeout(patchPreviewImages, 60));

      const docData = toGrapesDocument(data);
      if (Array.isArray(docData.components) && docData.components.length > 0) {
        editor.setComponents(docData.components);
      } else if (docData.html) {
        editor.setComponents(docData.html);
      }
      if (Array.isArray(docData.styles) && docData.styles.length > 0) {
        editor.setStyle(docData.styles);
      } else if (docData.css) {
        editor.setStyle(docData.css);
      }

      const firstChild = editor.getWrapper()?.components?.()?.at?.(0);
      if (firstChild && !firstChild.getAttributes?.()['data-print-frame']) {
        firstChild.addAttributes({ 'data-print-frame': 'true' });
      }

      setCodeHtml(editor.getHtml() || '');
      setCodeCss(editor.getCss() || '');

      const scheduleEmit = () => {
        if (emitTimer) clearTimeout(emitTimer);
        emitTimer = setTimeout(() => {
          if (disposed || !editorRef.current) return;
          const snap = exportDocument();
          setCodeHtml(snap.html);
          setCodeCss(snap.css);
          onChangeRef.current?.(snap);
        }, 160);
      };

      editor.on('update', scheduleEmit);
      editor.on('component:update', scheduleEmit);
      editor.on('style:change', scheduleEmit);

      if (readOnly) {
        editor.getWrapper()?.set({ editable: false, draggable: false, droppable: false });
      }
    });

    return () => {
      disposed = true;
      if (emitTimer) clearTimeout(emitTimer);
      if (editorRef.current) {
        editorRef.current.destroy();
        editorRef.current = null;
      }
      for (const ref of [blocksRef, layersRef, selectorsRef, stylesRef, traitsRef]) {
        if (ref.current) ref.current.innerHTML = '';
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, readOnly]);

  // Hot-update print frame CSS when dimensions or safe-margin guide changes
  useEffect(() => {
    const ed = editorRef.current;
    if (!ed) return;
    const styleEl = ed.Canvas?.getDocument?.()?.head?.querySelector?.('style[data-print-frame-css="true"]');
    if (styleEl) {
      styleEl.innerHTML = `*, *::before, *::after { box-sizing: border-box; }\n${frameCss}`;
    }
  }, [frameCss]);

  // Apply native GrapesJS zoom so drag/resize/select coordinates stay exact
  useEffect(() => {
    const ed = editorRef.current;
    if (!ed?.Canvas?.setZoom) return;
    ed.Canvas.setZoom(zoom);
  }, [zoom]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        if (!readOnly && onSaveRef.current) {
          e.preventDefault();
          onSaveRef.current(exportDocument());
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly]);

  const handleApplyCode = () => {
    const ed = editorRef.current;
    if (!ed || readOnly) return;
    ed.setComponents(sanitizeHtml(codeHtml || ''));
    ed.setStyle(sanitizeCustomCss(codeCss || ''));
    const firstChild = ed.getWrapper()?.components?.()?.at?.(0);
    if (firstChild && !firstChild.getAttributes?.()['data-print-frame']) {
      firstChild.addAttributes({ 'data-print-frame': 'true' });
    }
    onChangeRef.current?.(exportDocument());
  };

  const handleInsertTag = (tag: string) => {
    const ed = editorRef.current;
    if (!ed || readOnly) {
      navigator.clipboard?.writeText(tag);
      setCopiedTag(tag);
      setTimeout(() => setCopiedTag(''), 1200);
      return;
    }
    const sel = ed.getSelected?.();
    if (sel) {
      const tagName = String(sel.get?.('tagName') || '').toLowerCase();
      if (tagName === 'img') {
        sel.addAttributes({ src: tag });
      } else {
        sel.components?.(tag);
      }
      onChangeRef.current?.(exportDocument());
    } else {
      navigator.clipboard?.writeText(tag);
    }
    setCopiedTag(tag);
    setTimeout(() => setCopiedTag(''), 1200);
  };

  const handlePrintPreview = () => {
    const snap = exportDocument();
    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) return;
    const sizeCss = `${dimWidth}${dimUnit} ${dimHeight}${dimUnit}`;
    win.document.write(
      `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>Print Preview</title><style>@page{size:${sizeCss};margin:0;}html,body{margin:0;padding:16px;background:#f1f5f9;display:flex;justify-content:center;align-items:flex-start;}[data-print-frame="true"]{box-shadow:0 8px 24px rgba(0,0,0,0.16);background:#fff;}@media print{html,body{padding:0;background:#fff;}[data-print-frame="true"]{box-shadow:none;}}${sanitizeCustomCss(snap.css || '')}</style></head><body>${sanitizeHtml(snap.html || '')}</body></html>`
    );
    win.document.close();
  };

  const filteredTags = useMemo(() => {
    const q = tagFilter.trim().toLowerCase();
    if (!q) return mergeTags;
    return mergeTags.filter(
      (t) => t.tag.toLowerCase().includes(q) || String(t.label || '').toLowerCase().includes(q)
    );
  }, [mergeTags, tagFilter]);

  if (!mounted) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-bg text-fg-muted text-xs">
        Loading Print Template Canvas...
      </div>
    );
  }

  return (
    <div className="gjs-studio-root flex flex-col w-full h-full min-h-0 overflow-hidden bg-bg text-fg">
      {/* Print Toolbar */}
      <div className="px-3 py-1.5 border-b border-border bg-surface flex items-center justify-between gap-2 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => editorRef.current?.UndoManager.undo()}
            className="p-1.5 rounded-md border border-border bg-surface hover:bg-surface-hover text-fg-muted hover:text-fg cursor-pointer"
            title="Undo"
          >
            <FiRotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editorRef.current?.UndoManager.redo()}
            className="p-1.5 rounded-md border border-border bg-surface hover:bg-surface-hover text-fg-muted hover:text-fg cursor-pointer"
            title="Redo"
          >
            <FiRotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowSafeMargin((v) => !v)}
            className={`px-2 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${
              showSafeMargin
                ? 'border-primary-border bg-primary-soft text-primary'
                : 'border-border bg-surface text-fg-muted hover:text-fg'
            }`}
            title="Toggle print safe-margin guide"
          >
            Safe Margin ({marginGuide}mm)
          </button>
          <button
            type="button"
            onClick={() => {
              const ed = editorRef.current;
              if (!ed) return;
              if (outlinesOn) ed.stopCommand('sw-visibility');
              else ed.runCommand('sw-visibility');
              setOutlinesOn((v) => !v);
            }}
            className={`p-1.5 rounded-md border cursor-pointer ${
              outlinesOn
                ? 'border-primary-border bg-primary-soft text-primary'
                : 'border-border bg-surface text-fg-muted hover:text-fg'
            }`}
            title="Toggle element outlines"
          >
            <FiSquare className="w-3.5 h-3.5" />
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Clear sheet content?')) {
                  editorRef.current?.setComponents('');
                  editorRef.current?.setStyle('');
                  onChangeRef.current?.(exportDocument());
                }
              }}
              className="p-1.5 rounded-md border border-border bg-surface hover:bg-surface-hover text-fg-muted hover:text-primary cursor-pointer"
              title="Clear sheet"
            >
              <FiTrash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dedicated Print Zoom Controls (no web device switcher) */}
        <div className="flex items-center gap-1 border border-border rounded-md bg-bg-subtle px-1 py-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(40, z - 15))}
            className="p-1 rounded hover:bg-surface cursor-pointer"
            title="Zoom out"
          >
            <FiMinus className="w-3 h-3" />
          </button>
          <select
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="bg-transparent font-mono font-semibold text-fg px-1 cursor-pointer focus:outline-none"
          >
            {[50, 75, 80, 100, 115, 125, 150, 175, 200, 250].map((v) => (
              <option key={v} value={v}>
                {v}%
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(250, z + 15))}
            className="p-1 rounded hover:bg-surface cursor-pointer"
            title="Zoom in"
          >
            <FiPlus className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(kind === 'card' ? 115 : 80)}
            className="px-1.5 py-0.5 rounded hover:bg-surface text-fg-muted font-medium cursor-pointer"
          >
            Reset
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="hidden md:inline text-[10px] font-mono px-2 py-1 rounded bg-bg-subtle border border-border text-fg-muted">
            {kind === 'card' ? 'CARD' : 'SHEET'} {dimWidth}×{dimHeight}
            {dimUnit}
          </span>
          <button
            type="button"
            onClick={handlePrintPreview}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border bg-surface hover:bg-surface-hover text-xs font-medium cursor-pointer"
            title="Open exact-size print preview"
          >
            <FiPrinter className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Print Test</span>
          </button>
          {onSave && !readOnly && (
            <button
              type="button"
              disabled={saving}
              onClick={() => onSave(exportDocument())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-light text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              <FiSave className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : saveLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* 3-Pane Print Studio Workspace */}
      <div className="flex-1 min-h-0 flex w-full overflow-hidden">
        {/* LEFT: Elements / Layers / Merge Tags */}
        <aside className="w-[228px] shrink-0 border-r border-border bg-surface flex flex-col min-h-0 overflow-hidden">
          <div className="grid grid-cols-3 border-b border-border bg-bg-subtle shrink-0 text-[11px]">
            <button
              type="button"
              onClick={() => setLeftTab('elements')}
              className={`py-2 font-semibold inline-flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                leftTab === 'elements' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              <FiPlusSquare className="w-3 h-3" />
              Parts
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('layers')}
              className={`py-2 font-semibold inline-flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                leftTab === 'layers' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              <FiLayers className="w-3 h-3" />
              Layers
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('tags')}
              className={`py-2 font-semibold inline-flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                leftTab === 'tags' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              <FiTag className="w-3 h-3" />
              Tags
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto relative">
            <div ref={blocksRef} className={leftTab === 'elements' ? 'block' : 'hidden'} />
            <div ref={layersRef} className={leftTab === 'layers' ? 'block' : 'hidden'} />
            {leftTab === 'tags' && (
              <div className="p-2.5 space-y-2">
                <input
                  type="text"
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  placeholder="Filter merge tags..."
                  className="w-full px-2 py-1 rounded border border-border bg-bg-subtle text-[11px] focus:outline-none focus:border-primary"
                />
                <p className="text-[10px] text-fg-subtle">
                  Select an element on the sheet and click a tag to insert it directly.
                </p>
                <div className="space-y-1">
                  {filteredTags.map((mt) => (
                    <button
                      key={mt.tag}
                      type="button"
                      onClick={() => handleInsertTag(mt.tag)}
                      className="w-full text-left px-2 py-1.5 rounded border border-border bg-surface hover:bg-surface-hover text-[11px] flex items-center justify-between gap-1 cursor-pointer"
                      title={mt.label || mt.tag}
                    >
                      <span className="truncate font-mono text-primary">{mt.tag}</span>
                      {copiedTag === mt.tag ? (
                        <FiCheck className="w-3 h-3 text-secondary shrink-0" />
                      ) : (
                        <FiCopy className="w-3 h-3 text-fg-subtle shrink-0" />
                      )}
                    </button>
                  ))}
                  {filteredTags.length === 0 && (
                    <p className="text-[11px] text-fg-subtle text-center py-3">No matching tags.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* CENTER: Fixed-Dimension Print Drafting Board */}
        <main className="flex-1 min-w-0 min-h-0 h-full overflow-hidden bg-bg-subtle relative">
          <div ref={canvasRef} className="w-full h-full" />
        </main>

        {/* RIGHT: Style / Attributes / Code */}
        <aside className="w-[280px] shrink-0 border-l border-border bg-surface flex flex-col min-h-0 overflow-hidden">
          <div className="grid grid-cols-3 border-b border-border bg-bg-subtle shrink-0 text-[11px]">
            <button
              type="button"
              onClick={() => setRightTab('style')}
              className={`py-2 font-semibold inline-flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                rightTab === 'style' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              <FiSliders className="w-3 h-3" />
              Style
            </button>
            <button
              type="button"
              onClick={() => setRightTab('attrs')}
              className={`py-2 font-semibold inline-flex items-center justify-center border-b-2 cursor-pointer ${
                rightTab === 'attrs' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              Attrs
            </button>
            <button
              type="button"
              onClick={() => {
                const snap = exportDocument();
                setCodeHtml(snap.html);
                setCodeCss(snap.css);
                setRightTab('code');
              }}
              className={`py-2 font-semibold inline-flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                rightTab === 'code' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              <FiCode className="w-3 h-3" />
              Code
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className={rightTab === 'style' ? 'block' : 'hidden'}>
              <div ref={selectorsRef} />
              <div ref={stylesRef} />
            </div>
            <div className={rightTab === 'attrs' ? 'block' : 'hidden'}>
              <div ref={traitsRef} />
            </div>
            {rightTab === 'code' && (
              <div className="p-3 space-y-2.5 text-xs flex flex-col h-full">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-fg-muted">Sheet HTML & CSS</span>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={handleApplyCode}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-primary text-light text-[10px] font-semibold cursor-pointer"
                    >
                      <FiCheck className="w-3 h-3" /> Apply
                    </button>
                  )}
                </div>
                <textarea
                  value={codeHtml}
                  readOnly={readOnly}
                  onChange={(e) => setCodeHtml(e.target.value)}
                  className="flex-1 min-h-[200px] p-2 rounded border border-border bg-bg-subtle font-mono text-[10.5px] resize-none focus:outline-none focus:border-primary"
                />
                <textarea
                  value={codeCss}
                  readOnly={readOnly}
                  onChange={(e) => setCodeCss(e.target.value)}
                  placeholder="Optional sheet CSS..."
                  className="min-h-[120px] p-2 rounded border border-border bg-bg-subtle font-mono text-[10.5px] resize-none focus:outline-none focus:border-primary"
                />
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
