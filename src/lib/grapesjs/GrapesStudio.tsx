'use client';
import React, { useEffect, useRef, useState } from 'react';
import 'grapesjs/dist/css/grapes.min.css';
import './grapes-studio.css';
import {
  FiCode,
  FiDatabase,
  FiLayers,
  FiLink,
  FiMaximize2,
  FiMonitor,
  FiPlusSquare,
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
import { getCatalogKeysForEndpoint, isAllowedPublicEndpoint } from './dataContext';
import { toGrapesDocument } from './converter';
import { getBlocksForPreset, GrapesStudioPreset } from './blocks';
import { GrapesStoredDocument } from './types';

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
  headerActions?: React.ReactNode;
  extraLeftTab?: { label: string; content: React.ReactNode };
  extraRightPanel?: React.ReactNode;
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
  headerActions,
  extraLeftTab,
  extraRightPanel,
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

  const [mounted, setMounted] = useState(false);
  const [activeDevice, setActiveDevice] = useState<'Desktop' | 'Tablet' | 'Mobile'>('Desktop');
  const [leftTab, setLeftTab] = useState<'blocks' | 'layers' | 'extra'>('blocks');
  const [rightTab, setRightTab] = useState<'styles' | 'traits' | 'data'>('styles');
  const [outlinesOn, setOutlinesOn] = useState(true);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [codeSnapshot, setCodeSnapshot] = useState<{ html: string; css: string }>({ html: '', css: '' });

  // Selected component Data & Route state
  const [selectedEndpoint, setSelectedEndpoint] = useState('');
  const [selectedFilters, setSelectedFilters] = useState('');
  const [selectedBindField, setSelectedBindField] = useState('');
  const [selectedFormatter, setSelectedFormatter] = useState('');
  const [selectedFallback, setSelectedFallback] = useState('');
  const [selectedHrefTpl, setSelectedHrefTpl] = useState('');
  const [selectedHideEmpty, setSelectedHideEmpty] = useState(false);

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
                'gap',
                'overflow',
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
          baseStyle.innerHTML = `
            *, *::before, *::after { box-sizing: border-box; }
            html, body { margin: 0; padding: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #ffffff; }
            a { color: inherit; }
            img { max-width: 100%; }
            ${themeCss || ''}
          `;
          doc.head.appendChild(baseStyle);
        }
        if (outlinesOn) editor.runCommand('sw-visibility');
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
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, preset, readOnly]);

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
  const availableKeys = getCatalogKeysForEndpoint(selectedEndpoint || undefined);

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
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* LEFT: Blocks / Layers / Extra */}
        <aside className="lg:col-span-2 border-r border-border bg-surface flex flex-col min-h-0 overflow-hidden">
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

        {/* CENTER: GrapesJS Iframe Canvas */}
        <main className="lg:col-span-7 min-h-0 h-full overflow-hidden bg-bg-subtle relative" style={canvasStyle}>
          <div ref={canvasRef} className="w-full h-full" />
        </main>

        {/* RIGHT: Style Manager / Traits / Data & Route */}
        <aside className="lg:col-span-3 border-l border-border bg-surface flex flex-col min-h-0 overflow-hidden">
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

      {/* View Code Modal */}
      {showCodeModal && (
        <div className="fixed inset-0 z-50 bg-dark/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface text-fg border border-border rounded-xl shadow-2xl w-full max-w-4xl max-h-[82vh] flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 border-b border-border flex items-center justify-between bg-bg-subtle">
              <span className="text-xs font-semibold">Generated HTML & CSS</span>
              <button
                type="button"
                onClick={() => setShowCodeModal(false)}
                className="p-1 rounded hover:bg-surface-hover cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase text-fg-muted">HTML</span>
                <pre className="p-3 rounded-lg bg-bg-subtle border border-border text-[11px] font-mono overflow-auto max-h-[55vh] whitespace-pre-wrap break-all">
                  {codeSnapshot.html}
                </pre>
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase text-fg-muted">CSS</span>
                <pre className="p-3 rounded-lg bg-bg-subtle border border-border text-[11px] font-mono overflow-auto max-h-[55vh] whitespace-pre-wrap break-all">
                  {codeSnapshot.css}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
