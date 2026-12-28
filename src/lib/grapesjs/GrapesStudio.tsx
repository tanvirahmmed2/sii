'use client';
import React, { useEffect, useRef, useState } from 'react';
import 'grapesjs/dist/css/grapes.min.css';
import './grapes-studio.css';
import {
  FiCheck,
  FiCode,
  FiDatabase,
  FiDownload,
  FiEye,
  FiImage,
  FiLayers,
  FiLink,
  FiMaximize2,
  FiMonitor,
  FiPlusSquare,
  FiRefreshCw,
  FiRotateCcw,
  FiRotateCw,
  FiSave,
  FiShield,
  FiSliders,
  FiSmartphone,
  FiSquare,
  FiTablet,
  FiTrash2,
  FiX,
} from 'react-icons/fi';
import { MODULAR_API_CATALOG } from 'src/lib/themes/engine/apiCatalog';
import { sanitizeHtml } from 'src/lib/security/sanitizeHtml';
import { sanitizeCustomCss } from 'src/lib/themes/validation';
import { getCatalogKeysForEndpoint, isAllowedPublicEndpoint } from './dataContext';
import { toGrapesDocument } from './converter';
import { getBlocksForPreset, GrapesStudioPreset } from './blocks';
import { GrapesRender } from './GrapesRender';
import { GrapesStoredDocument } from './types';

export interface GrapesAssetItem {
  id: number;
  src: string;
  name?: string;
  isUsed?: boolean;
}

export interface GrapesAssetManagerConfig {
  assets: GrapesAssetItem[];
  canUpload?: boolean;
  canDelete?: boolean;
  onUpload?: (files: File[]) => Promise<GrapesAssetItem[]>;
  onDelete?: (asset: GrapesAssetItem) => Promise<void>;
}

export interface GrapesStudioProps {
  data: any;
  preset?: GrapesStudioPreset;
  onChange?: (doc: GrapesStoredDocument) => void;
  onSave?: (doc: GrapesStoredDocument) => void | Promise<void>;
  saving?: boolean;
  saveLabel?: string;
  readOnly?: boolean;
  themeCss?: string;
  canvasStyle?: React.CSSProperties;
  canvasFrameCss?: string;
  headerActions?: React.ReactNode;
  extraLeftTab?: { label: string; content: React.ReactNode };
  extraRightPanel?: React.ReactNode;
  assetManagerConfig?: GrapesAssetManagerConfig;
  previewWebsites?: Array<{ id: number; name: string; slug?: string }>;
}

/**
 * Full open-source GrapesJS Studio Playground editor (`grapesjs@0.23.9`, BSD-3-Clause).
 * Features:
 *  - Real GrapesJS Block, Layer, Selector, Style, and Trait Managers
 *  - Real Device Manager (Desktop / Tablet 768px / Mobile 390px) with native `@media` CSS
 *  - Data & Route tab with allowlisted `/api/[domain]/home/*` endpoint & One-Click Key Picker
 *  - View Code modal (clean HTML + CSS)
 *  - Full-height flex layout (`h-full overflow-hidden`) — zero bottom cutoff!
 */
export function GrapesStudio({
  data,
  preset = 'theme',
  onChange,
  onSave,
  saving = false,
  saveLabel = 'Save Changes',
  readOnly = false,
  themeCss = '',
  canvasStyle,
  canvasFrameCss = '',
  headerActions,
  extraLeftTab,
  extraRightPanel,
  assetManagerConfig,
  previewWebsites,
}: GrapesStudioProps) {
  const editorRef = useRef<any>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const blocksRef = useRef<HTMLDivElement | null>(null);
  const layersRef = useRef<HTMLDivElement | null>(null);
  const selectorsRef = useRef<HTMLDivElement | null>(null);
  const stylesRef = useRef<HTMLDivElement | null>(null);
  const traitsRef = useRef<HTMLDivElement | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const assetCfgRef = useRef(assetManagerConfig);
  assetCfgRef.current = assetManagerConfig;

  const [mounted, setMounted] = useState(false);
  const [activeDevice, setActiveDevice] = useState<'Desktop' | 'Tablet' | 'Mobile'>('Desktop');
  const [leftTab, setLeftTab] = useState<'blocks' | 'layers' | 'extra'>('blocks');
  const [rightTab, setRightTab] = useState<'styles' | 'traits' | 'data'>('styles');
  const [outlinesOn, setOutlinesOn] = useState(true);
  const [livePreviewMode, setLivePreviewMode] = useState(false);
  const [previewWebsiteId, setPreviewWebsiteId] = useState<number>(0);
  const [previewDocSnap, setPreviewDocSnap] = useState<GrapesStoredDocument>(() => toGrapesDocument(data));
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [codeSnapshot, setCodeSnapshot] = useState<{ html: string; css: string }>({ html: '', css: '' });
  const [liveSampleKeys, setLiveSampleKeys] = useState<string[]>([]);
  const [liveSampleSource, setLiveSampleSource] = useState<string>('');
  const [loadingSampleKeys, setLoadingSampleKeys] = useState(false);

  // Selected component Data & Route state
  const [selectedEndpoint, setSelectedEndpoint] = useState('');
  const [selectedFilters, setSelectedFilters] = useState('');
  const [selectedLimit, setSelectedLimit] = useState('6');
  const [selectedSort, setSelectedSort] = useState('desc');
  const [selectedBindField, setSelectedBindField] = useState('');
  const [selectedFormatter, setSelectedFormatter] = useState('');
  const [selectedFallback, setSelectedFallback] = useState('');
  const [selectedHrefTpl, setSelectedHrefTpl] = useState('');
  const [selectedHideEmpty, setSelectedHideEmpty] = useState(false);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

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

  const syncSelectedAttrs = (comp: any) => {
    if (!comp) {
      setSelectedEndpoint('');
      setSelectedFilters('');
      setSelectedBindField('');
      setSelectedFormatter('');
      setSelectedFallback('');
      setSelectedHrefTpl('');
      setSelectedHideEmpty(false);
      return;
    }
    const attrs = comp.getAttributes?.() || {};
    setSelectedEndpoint(String(attrs['data-gjs-api-endpoint'] || ''));
    setSelectedFilters(String(attrs['data-gjs-api-filters'] || ''));
    setSelectedLimit(String(attrs['data-gjs-limit'] || '6'));
    setSelectedSort(String(attrs['data-gjs-sort'] || 'desc'));
    setSelectedBindField(String(attrs['data-gjs-bind-field'] || ''));
    setSelectedFormatter(String(attrs['data-gjs-bind-formatter'] || ''));
    setSelectedFallback(String(attrs['data-gjs-bind-fallback'] || ''));
    setSelectedHrefTpl(String(attrs['data-gjs-href-template'] || attrs.href || ''));
    setSelectedHideEmpty(attrs['data-gjs-hide-empty'] === 'yes');
  };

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
        blockManager: {
          appendTo: blocksRef.current || undefined,
        },
        layerManager: {
          appendTo: layersRef.current || undefined,
        },
        selectorManager: {
          appendTo: selectorsRef.current || undefined,
        },
        styleManager: {
          appendTo: stylesRef.current || undefined,
          sectors: [
            {
              name: 'Layout & Display',
              open: true,
              buildProps: [
                'display',
                'flex-direction',
                'flex-wrap',
                'justify-content',
                'align-items',
                'align-self',
                'grid-template-columns',
                'grid-template-rows',
                'grid-column',
                'flex',
                'flex-grow',
                'flex-shrink',
                'order',
                'gap',
                'overflow',
              ],
              properties: [
                {
                  property: 'display',
                  type: 'select',
                  defaults: 'block',
                  list: [
                    { id: 'block', label: 'block' },
                    { id: 'inline', label: 'inline' },
                    { id: 'inline-block', label: 'inline-block' },
                    { id: 'flex', label: 'flex' },
                    { id: 'inline-flex', label: 'inline-flex' },
                    { id: 'grid', label: 'grid' },
                    { id: 'inline-grid', label: 'inline-grid' },
                    { id: 'none', label: 'none' },
                  ],
                },
              ],
            },
            {
              name: 'Sizing & Position',
              open: false,
              buildProps: [
                'width',
                'min-width',
                'max-width',
                'height',
                'min-height',
                'max-height',
                'position',
                'top',
                'right',
                'bottom',
                'left',
                'z-index',
              ],
            },
            {
              name: 'Spacing',
              open: false,
              buildProps: ['margin', 'padding'],
            },
            {
              name: 'Typography',
              open: false,
              buildProps: [
                'font-family',
                'font-size',
                'font-weight',
                'line-height',
                'letter-spacing',
                'color',
                'text-align',
                'text-transform',
                'text-decoration',
              ],
            },
            {
              name: 'Decorations',
              open: false,
              buildProps: [
                'background-color',
                'background',
                'border',
                'border-radius',
                'box-shadow',
                'opacity',
              ],
            },
            {
              name: 'Extra',
              open: false,
              buildProps: ['transform', 'transition', 'cursor'],
            },
          ],
        },
        traitManager: {
          appendTo: traitsRef.current || undefined,
        },
        assetManager: {
          upload: false,
          autoAdd: false,
          dropzone: Boolean(assetCfgRef.current?.canUpload),
          assets: (assetCfgRef.current?.assets || []).map((a) => ({
            type: 'image',
            src: a.src,
            name: a.isUsed === false ? `[Unused] ${a.name || 'Theme Image'}` : a.name || 'Theme Image',
            height: 0,
            width: 0,
            __metaId: a.id,
            __isUsed: a.isUsed,
          })),
          uploadFile: async (ev: any) => {
            const cfg = assetCfgRef.current;
            if (!cfg?.onUpload || !cfg.canUpload) return;
            const rawFiles = ev.dataTransfer ? ev.dataTransfer.files : ev.target?.files;
            const files: File[] = rawFiles ? Array.from(rawFiles) : [];
            if (files.length === 0) return;
            const uploaded = await cfg.onUpload(files);
            if (uploaded.length > 0 && editorRef.current) {
              editorRef.current.AssetManager.add(
                uploaded.map((a) => ({
                  type: 'image',
                  src: a.src,
                  name: a.isUsed === false ? `[Unused] ${a.name || 'Theme Image'}` : a.name || 'Theme Image',
                  __metaId: a.id,
                  __isUsed: a.isUsed,
                }))
              );
            }
          },
        },
        deviceManager: {
          devices: [
            { name: 'Desktop', width: '' },
            { name: 'Tablet', width: '768px', widthMedia: '1024px' },
            { name: 'Mobile', width: '390px', widthMedia: '640px' },
          ],
        },
        canvas: {
          styles: [],
        },
      });

      editorRef.current = editor;

      // Register atomic blocks
      const blocks = getBlocksForPreset(preset);
      for (const blk of blocks) {
        editor.BlockManager.add(blk.id, {
          label: blk.label,
          category: blk.category,
          content: blk.content,
        });
      }

      // Inject base iframe reset + theme CSS variables so preview matches storefront
      editor.on('load', () => {
        const doc = editor.Canvas.getDocument();
        if (doc && doc.head) {
          const baseStyle = doc.createElement('style');
          baseStyle.setAttribute('data-gjs-theme', 'true');
          baseStyle.innerHTML = `
            *, *::before, *::after { box-sizing: border-box; }
            html, body { margin: 0; padding: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #ffffff; }
            a { color: inherit; }
            img { max-width: 100%; }
            ${themeCss || ''}
            ${canvasFrameCss || ''}
          `;
          doc.head.appendChild(baseStyle);
        }
        if (outlinesOn) editor.runCommand('sw-visibility');
      });

      // Sync safe deletion inside GrapesJS AssetManager back to Cloudinary / DB
      editor.on('asset:remove', (asset: any) => {
        const cfg = assetCfgRef.current;
        if (!cfg?.onDelete || !cfg.canDelete) return;
        const metaId = Number(asset?.get?.('__metaId') || 0);
        const src = String(asset?.get?.('src') || '');
        if (!metaId && !src) return;
        const matched = cfg.assets.find((a) => (metaId && a.id === metaId) || a.src === src);
        if (matched) {
          cfg.onDelete(matched).catch(() => {});
        }
      });

      // Load stored document (native GrapesJS OR auto-converted Puck/Craft.js)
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
      if (canvasFrameCss) {
        const firstChild = editor.getWrapper()?.components?.()?.at?.(0);
        if (firstChild && !firstChild.getAttributes?.()['data-print-frame']) {
          firstChild.addAttributes({ 'data-print-frame': 'true' });
        }
      }

      // Prevent navigation inside the editing canvas
      editor.on('component:selected', (comp: any) => {
        syncSelectedAttrs(comp);
      });

      const scheduleEmit = () => {
        if (!onChangeRef.current) return;
        if (emitTimer) clearTimeout(emitTimer);
        emitTimer = setTimeout(() => {
          if (disposed || !editorRef.current) return;
          onChangeRef.current?.(exportDocument());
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
  }, [mounted, preset, readOnly]);

  useEffect(() => {
    const ed = editorRef.current;
    if (!ed || !assetManagerConfig?.assets) return;
    const am = ed.AssetManager;
    const existingSrcs = new Set<string>(
      (am.getAll()?.models || []).map((m: any) => String(m.get('src') || ''))
    );
    const toAdd = assetManagerConfig.assets
      .filter((a) => a.src && !existingSrcs.has(a.src))
      .map((a) => ({
        type: 'image',
        src: a.src,
        name: a.isUsed === false ? `[Unused] ${a.name || 'Theme Image'}` : a.name || 'Theme Image',
        __metaId: a.id,
        __isUsed: a.isUsed,
      }));
    if (toAdd.length > 0) am.add(toAdd);
  }, [assetManagerConfig?.assets]);

  useEffect(() => {
    const ed = editorRef.current;
    if (!ed) return;
    const doc = ed.Canvas?.getDocument?.();
    const styleEl = doc?.head?.querySelector?.('style[data-gjs-theme="true"]');
    if (styleEl) {
      styleEl.innerHTML = `
        *, *::before, *::after { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #ffffff; }
        a { color: inherit; }
        img { max-width: 100%; }
        ${themeCss || ''}
        ${canvasFrameCss || ''}
      `;
    }
  }, [themeCss, canvasFrameCss]);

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

  const handleSetDevice = (device: 'Desktop' | 'Tablet' | 'Mobile') => {
    setActiveDevice(device);
    editorRef.current?.setDevice(device);
  };

  const updateSelectedAttr = (attrName: string, value: string) => {
    const comp = editorRef.current?.getSelected?.();
    if (!comp) return;
    if (!value) comp.removeAttributes(attrName);
    else comp.addAttributes({ [attrName]: value });
    onChangeRef.current?.(exportDocument());
  };

  const injectKey = (key: string) => {
    const comp = editorRef.current?.getSelected?.();
    if (!comp) return;
    const prefix = comp.closest?.('[data-gjs-dynamic-list="true"]') ? 'item' : 'data';
    const token = `{{ ${prefix}.${key} }}`;
    if (comp.get('tagName') === 'a') {
      const routeBase = selectedEndpoint.replace(/^home\//, '').replace(/\/\[[^\]]+\]/g, '');
      const hrefVal = routeBase && (key === 'slug' || key === 'id') ? `/${routeBase}/${token}` : token;
      setSelectedHrefTpl(hrefVal);
      updateSelectedAttr('data-gjs-href-template', hrefVal);
      updateSelectedAttr('href', hrefVal);
    } else if (comp.get('tagName') === 'img') {
      updateSelectedAttr('src', token);
      updateSelectedAttr('data-gjs-bind-field', `${prefix}.${key}`);
      setSelectedBindField(`${prefix}.${key}`);
    } else {
      updateSelectedAttr('data-gjs-bind-field', `${prefix}.${key}`);
      setSelectedBindField(`${prefix}.${key}`);
      comp.components?.(token);
      onChangeRef.current?.(exportDocument());
    }
  };

  const handleFetchLiveKeys = async () => {
    const ep = selectedEndpoint.trim().replace(/^\/+/, '');
    if (!ep || !isAllowedPublicEndpoint(ep)) return;
    setLoadingSampleKeys(true);
    try {
      const qs = previewWebsiteId > 0 ? `?websiteId=${previewWebsiteId}&limit=1` : '?limit=1';
      const cleanEp = ep.replace(/\[[^\]]+\]/g, 'sample');
      const res = await fetch(`/api/preview/${cleanEp}${qs}`, { cache: 'no-store' });
      const json = await res.json();
      setLiveSampleSource(json?.source === 'live_db' ? `Live DB (#${previewWebsiteId})` : 'Demo Fixture');
      const sampleObj = Array.isArray(json?.data) ? json.data[0] : json?.data || json?.item || json;
      if (sampleObj && typeof sampleObj === 'object') {
        setLiveSampleKeys(Object.keys(sampleObj).filter((k) => !['password_hash', 'password', 'secret_key'].includes(k)));
      }
    } catch {
      setLiveSampleSource('Fetch failed');
    } finally {
      setLoadingSampleKeys(false);
    }
  };

  const handleToggleLivePreview = () => {
    if (!livePreviewMode) {
      setPreviewDocSnap(exportDocument());
    }
    setLivePreviewMode((v) => !v);
  };

  const handleApplyCodeToCanvas = () => {
    const ed = editorRef.current;
    if (!ed || readOnly) return;
    const safeHtml = sanitizeHtml(codeSnapshot.html || '');
    const safeCss = sanitizeCustomCss(codeSnapshot.css || '');
    ed.setComponents(safeHtml);
    ed.setStyle(safeCss);
    onChangeRef.current?.(exportDocument());
    setShowCodeModal(false);
  };

  const handleDownloadJson = () => {
    const doc = exportDocument();
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grapesjs-${preset}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenCode = () => {
    const snap = exportDocument();
    setCodeSnapshot({ html: snap.html, css: snap.css });
    setShowCodeModal(true);
  };

  if (!mounted) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-bg text-fg-muted text-xs">
        Initializing GrapesJS Studio...
      </div>
    );
  }

  const endpointValid = !selectedEndpoint || isAllowedPublicEndpoint(selectedEndpoint);
  const availableKeys = Array.from(
    new Set([...getCatalogKeysForEndpoint(selectedEndpoint || undefined), ...liveSampleKeys])
  );

  return (
    <div className="gjs-studio-root flex flex-col w-full h-full min-h-0 overflow-hidden bg-bg text-fg">
      {/* Studio Top Toolbar */}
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
            onClick={() => {
              const ed = editorRef.current;
              if (!ed) return;
              if (outlinesOn) ed.stopCommand('sw-visibility');
              else ed.runCommand('sw-visibility');
              setOutlinesOn((v) => !v);
            }}
            className={`p-1.5 rounded-md border cursor-pointer ${
              outlinesOn ? 'border-primary-border bg-primary-soft text-primary' : 'border-border bg-surface text-fg-muted hover:text-fg'
            }`}
            title="Toggle component outlines"
          >
            <FiSquare className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleOpenCode}
            className="p-1.5 rounded-md border border-border bg-surface hover:bg-surface-hover text-fg-muted hover:text-fg cursor-pointer"
            title="View HTML & CSS code"
          >
            <FiCode className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editorRef.current?.runCommand('open-assets')}
            className="p-1.5 rounded-md border border-border bg-surface hover:bg-surface-hover text-fg-muted hover:text-fg cursor-pointer"
            title="Open Asset Manager (Cloudinary Theme Images)"
          >
            <FiImage className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleToggleLivePreview}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md border text-[11px] font-semibold cursor-pointer ${
              livePreviewMode ? 'border-primary bg-primary text-light' : 'border-border bg-surface text-fg-muted hover:text-fg'
            }`}
            title="Toggle Live API Data Preview"
          >
            <FiEye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{livePreviewMode ? 'Exit Preview' : 'Live Preview'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="p-1.5 rounded-md border border-border bg-surface hover:bg-surface-hover text-fg-muted hover:text-fg cursor-pointer"
            title="Export GrapesJS JSON"
          >
            <FiDownload className="w-3.5 h-3.5" />
          </button>
          {previewWebsites && previewWebsites.length > 0 && (
            <select
              value={previewWebsiteId}
              onChange={(e) => setPreviewWebsiteId(Number(e.target.value) || 0)}
              className="px-2 py-1 rounded-md border border-border bg-surface text-fg text-[11px] max-w-[140px]"
              title="Data source for Live API Preview"
            >
              <option value={0}>Demo Data</option>
              {previewWebsites.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => editorRef.current?.runCommand('fullscreen')}
            className="p-1.5 rounded-md border border-border bg-surface hover:bg-surface-hover text-fg-muted hover:text-fg cursor-pointer"
            title="Fullscreen"
          >
            <FiMaximize2 className="w-3.5 h-3.5" />
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Clear canvas content?')) {
                  editorRef.current?.setComponents('');
                  editorRef.current?.setStyle('');
                  onChangeRef.current?.(exportDocument());
                }
              }}
              className="p-1.5 rounded-md border border-border bg-surface hover:bg-surface-hover text-fg-muted hover:text-primary cursor-pointer"
              title="Clear canvas"
            >
              <FiTrash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Device Manager */}
        <div className="flex items-center gap-0.5 border border-border rounded-md bg-bg-subtle p-0.5">
          {(
            [
              { id: 'Desktop', label: 'Desktop', icon: FiMonitor },
              { id: 'Tablet', label: 'Tablet', icon: FiTablet },
              { id: 'Mobile', label: 'Mobile', icon: FiSmartphone },
            ] as const
          ).map((d) => {
            const Icon = d.icon;
            const active = activeDevice === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => handleSetDevice(d.id)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                  active ? 'bg-primary text-light' : 'text-fg-muted hover:text-fg'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span className="hidden sm:inline">{d.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {headerActions}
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

      {/* Main 3-Pane Studio Workspace */}
      <div className="flex-1 min-h-0 flex w-full overflow-hidden">
        {/* LEFT: Blocks / Layers / Extra */}
        <aside className="w-[228px] shrink-0 border-r border-border bg-surface flex flex-col min-h-0 overflow-hidden">
          <div className="flex border-b border-border bg-bg-subtle shrink-0 text-[11px]">
            <button
              type="button"
              onClick={() => setLeftTab('blocks')}
              className={`flex-1 py-2 font-semibold inline-flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                leftTab === 'blocks' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              <FiPlusSquare className="w-3 h-3" />
              Blocks
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('layers')}
              className={`flex-1 py-2 font-semibold inline-flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                leftTab === 'layers' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              <FiLayers className="w-3 h-3" />
              Layers
            </button>
            {extraLeftTab && (
              <button
                type="button"
                onClick={() => setLeftTab('extra')}
                className={`flex-1 py-2 font-semibold inline-flex items-center justify-center border-b-2 cursor-pointer ${
                  leftTab === 'extra' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
                }`}
              >
                {extraLeftTab.label}
              </button>
            )}
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto relative">
            <div ref={blocksRef} className={leftTab === 'blocks' ? 'block' : 'hidden'} />
            <div ref={layersRef} className={leftTab === 'layers' ? 'block' : 'hidden'} />
            {extraLeftTab && (
              <div className={leftTab === 'extra' ? 'block h-full' : 'hidden'}>{extraLeftTab.content}</div>
            )}
          </div>
        </aside>

        {/* CENTER: GrapesJS Iframe Canvas OR Live API Preview */}
        <main className="flex-1 min-w-0 min-h-0 h-full overflow-hidden bg-bg-subtle relative" style={canvasStyle}>
          <div ref={canvasRef} className={`w-full h-full ${livePreviewMode ? 'hidden' : 'block'}`} />
          {livePreviewMode && (
            <div className="w-full h-full overflow-auto bg-bg flex justify-center p-3">
              <div
                className="bg-surface shadow-lg rounded-lg overflow-hidden transition-all w-full"
                style={{
                  maxWidth: activeDevice === 'Mobile' ? '390px' : activeDevice === 'Tablet' ? '768px' : '100%',
                  minHeight: '100%',
                }}
              >
                <GrapesRender data={previewDocSnap} previewWebsiteId={previewWebsiteId || undefined} />
              </div>
            </div>
          )}
        </main>

        {/* RIGHT: Style Manager / Traits / Data & Route */}
        <aside className="w-[280px] shrink-0 border-l border-border bg-surface flex flex-col min-h-0 overflow-hidden">
          {extraRightPanel}
          <div className="grid grid-cols-3 border-b border-border bg-bg-subtle shrink-0 text-[11px]">
            <button
              type="button"
              onClick={() => setRightTab('styles')}
              className={`py-2 font-semibold inline-flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                rightTab === 'styles' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              <FiSliders className="w-3 h-3" />
              Styles
            </button>
            <button
              type="button"
              onClick={() => setRightTab('traits')}
              className={`py-2 font-semibold inline-flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                rightTab === 'traits' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              Traits
            </button>
            <button
              type="button"
              onClick={() => setRightTab('data')}
              className={`py-2 font-semibold inline-flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                rightTab === 'data' ? 'border-primary text-primary' : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              <FiDatabase className="w-3 h-3" />
              Data
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className={rightTab === 'styles' ? 'block' : 'hidden'}>
              <div ref={selectorsRef} />
              <div ref={stylesRef} />
            </div>

            <div className={rightTab === 'traits' ? 'block' : 'hidden'}>
              <div ref={traitsRef} />
            </div>

            {rightTab === 'data' && (
              <div className="p-3 space-y-3 text-xs">
                <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-fg-muted">Public API Endpoint</span>
                    <span className="inline-flex items-center gap-0.5 text-[9px] text-primary font-semibold">
                      <FiShield className="w-2.5 h-2.5" /> Allowlisted
                    </span>
                  </div>
                  <select
                    value={selectedEndpoint}
                    onChange={(e) => {
                      setSelectedEndpoint(e.target.value);
                      updateSelectedAttr('data-gjs-api-endpoint', e.target.value);
                    }}
                    className="w-full px-2 py-1.5 rounded border border-border bg-surface text-fg text-[11px]"
                  >
                    <option value="">None (inherit parent)</option>
                    {MODULAR_API_CATALOG.map((spec) => (
                      <option key={spec.api} value={spec.api}>
                        {spec.label} ({spec.api})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={selectedEndpoint}
                    placeholder="home/notices"
                    onChange={(e) => {
                      setSelectedEndpoint(e.target.value);
                      updateSelectedAttr('data-gjs-api-endpoint', e.target.value);
                    }}
                    className={`w-full px-2 py-1 rounded border bg-surface font-mono text-[11px] ${
                      endpointValid ? 'border-border text-fg' : 'border-secondary text-secondary'
                    }`}
                  />
                  {!endpointValid && (
                    <p className="text-[10px] text-secondary">Blocked: only public <code>home/*</code> endpoints allowed.</p>
                  )}
                  <input
                    type="text"
                    value={selectedFilters}
                    placeholder="slug={{ params.slug }}&limit=6"
                    onChange={(e) => {
                      setSelectedFilters(e.target.value);
                      updateSelectedAttr('data-gjs-api-filters', e.target.value);
                    }}
                    className="w-full px-2 py-1 rounded border border-border bg-surface text-fg font-mono text-[11px]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-fg-muted">Limit</span>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={selectedLimit}
                        onChange={(e) => {
                          setSelectedLimit(e.target.value);
                          updateSelectedAttr('data-gjs-limit', e.target.value);
                        }}
                        className="w-full px-2 py-1 rounded border border-border bg-surface text-fg font-mono text-[11px]"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-fg-muted">Sort</span>
                      <select
                        value={selectedSort}
                        onChange={(e) => {
                          setSelectedSort(e.target.value);
                          updateSelectedAttr('data-gjs-sort', e.target.value);
                        }}
                        className="w-full px-2 py-1 rounded border border-border bg-surface text-fg text-[11px]"
                      >
                        <option value="desc">Newest first</option>
                        <option value="asc">Oldest first</option>
                      </select>
                    </label>
                  </div>
                  <button
                    type="button"
                    disabled={!selectedEndpoint || !endpointValid || loadingSampleKeys}
                    onClick={handleFetchLiveKeys}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border border-primary-border bg-primary-soft text-primary text-[11px] font-semibold hover:bg-primary hover:text-light transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <FiRefreshCw className={`w-3 h-3 ${loadingSampleKeys ? 'animate-spin' : ''}`} />
                    <span>{loadingSampleKeys ? 'Fetching...' : 'Fetch Live API Keys'}</span>
                  </button>
                  {liveSampleSource && (
                    <div className="text-[10px] text-fg-subtle">Source: <span className="font-semibold text-fg">{liveSampleSource}</span> ({liveSampleKeys.length} live keys)</div>
                  )}
                </div>

                <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-muted">
                    One-Click Key Picker
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {availableKeys.map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => injectKey(k)}
                        className="px-1.5 py-0.5 rounded border border-primary-border bg-primary-soft text-primary font-mono text-[10px] hover:bg-primary hover:text-light transition-colors cursor-pointer"
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-muted">
                    Field Binding
                  </span>
                  <input
                    type="text"
                    value={selectedBindField}
                    placeholder="item.title or data.name"
                    onChange={(e) => {
                      setSelectedBindField(e.target.value);
                      updateSelectedAttr('data-gjs-bind-field', e.target.value);
                    }}
                    className="w-full px-2 py-1 rounded border border-border bg-surface text-fg font-mono text-[11px]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={selectedFormatter}
                      onChange={(e) => {
                        setSelectedFormatter(e.target.value);
                        updateSelectedAttr('data-gjs-bind-formatter', e.target.value);
                      }}
                      className="w-full px-2 py-1 rounded border border-border bg-surface text-fg text-[11px]"
                    >
                      <option value="">No format</option>
                      <option value="date">Date</option>
                      <option value="date-iso">ISO Date</option>
                      <option value="currency">Currency (৳)</option>
                      <option value="truncate">Truncate</option>
                      <option value="upper">UPPER</option>
                      <option value="lower">lower</option>
                    </select>
                    <input
                      type="text"
                      value={selectedFallback}
                      placeholder="Fallback..."
                      onChange={(e) => {
                        setSelectedFallback(e.target.value);
                        updateSelectedAttr('data-gjs-bind-fallback', e.target.value);
                      }}
                      className="w-full px-2 py-1 rounded border border-border bg-surface text-fg text-[11px]"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-[11px] text-fg-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedHideEmpty}
                      onChange={(e) => {
                        setSelectedHideEmpty(e.target.checked);
                        updateSelectedAttr('data-gjs-hide-empty', e.target.checked ? 'yes' : '');
                      }}
                    />
                    <span>Hide if empty</span>
                  </label>
                </div>

                <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-fg-muted flex items-center gap-1">
                    <FiLink className="w-3 h-3 text-primary" /> Dynamic Route URL
                  </span>
                  <input
                    type="text"
                    value={selectedHrefTpl}
                    placeholder="/notices/{{ item.slug }}"
                    onChange={(e) => {
                      setSelectedHrefTpl(e.target.value);
                      updateSelectedAttr('data-gjs-href-template', e.target.value);
                      updateSelectedAttr('href', e.target.value);
                    }}
                    className="w-full px-2 py-1 rounded border border-border bg-surface text-fg font-mono text-[11px]"
                  />
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Editable Code Modal (Full HTML & CSS Control Inside GrapesJS) */}
      {showCodeModal && (
        <div className="fixed inset-0 z-50 bg-dark/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface text-fg border border-border rounded-xl shadow-2xl w-full max-w-5xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 border-b border-border flex items-center justify-between bg-bg-subtle">
              <span className="text-xs font-semibold">Edit HTML & CSS (Sanitized on Apply)</span>
              <div className="flex items-center gap-2">
                {!readOnly && (
                  <button
                    type="button"
                    onClick={handleApplyCodeToCanvas}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-primary text-light text-[11px] font-semibold cursor-pointer"
                  >
                    <FiCheck className="w-3.5 h-3.5" />
                    Apply to Canvas
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowCodeModal(false)}
                  className="p-1 rounded hover:bg-surface-hover cursor-pointer"
                >
                  <FiX className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 flex flex-col">
                <span className="text-[11px] font-bold uppercase text-fg-muted">HTML</span>
                <textarea
                  value={codeSnapshot.html}
                  readOnly={readOnly}
                  onChange={(e) => setCodeSnapshot((prev) => ({ ...prev, html: e.target.value }))}
                  className="flex-1 min-h-[45vh] p-3 rounded-lg bg-bg-subtle border border-border text-[11px] font-mono resize-none focus:outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1.5 flex flex-col">
                <span className="text-[11px] font-bold uppercase text-fg-muted">CSS</span>
                <textarea
                  value={codeSnapshot.css}
                  readOnly={readOnly}
                  onChange={(e) => setCodeSnapshot((prev) => ({ ...prev, css: e.target.value }))}
                  className="flex-1 min-h-[45vh] p-3 rounded-lg bg-bg-subtle border border-border text-[11px] font-mono resize-none focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
