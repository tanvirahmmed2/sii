'use client';
import React, { useState } from 'react';
import { useEditor } from '@craftjs/core';
import {
  FiAlignCenter,
  FiAlignLeft,
  FiAlignRight,
  FiArrowDown,
  FiArrowUp,
  FiCopy,
  FiEye,
  FiEyeOff,
  FiMonitor,
  FiPlus,
  FiRotateCcw,
  FiSliders,
  FiSmartphone,
  FiTablet,
  FiTrash2,
} from 'react-icons/fi';
import { BlockField, Config, CraftBreakpoint } from './types';
import {
  getCascadedValue,
  mergeResponsivePatch,
  normalizeResponsiveStyles,
} from './responsive';

function renderFieldControl(opts: {
  name: string;
  field: BlockField;
  value: any;
  onChange: (nextVal: any) => void;
  readOnly?: boolean;
}): React.ReactNode {
  const { name, field, value, onChange, readOnly } = opts;
  if (!field || field.type === 'slot') return null;
  const label = field.label || name;

  if (field.type === 'text') {
    return (
      <label key={name} className="block space-y-1">
        <span className="text-[11px] font-medium text-fg-muted">{label}</span>
        <input
          type="text"
          disabled={readOnly}
          value={value ?? ''}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-md border border-border bg-surface text-fg text-xs focus:outline-none focus:border-primary"
        />
      </label>
    );
  }

  if (field.type === 'textarea') {
    return (
      <label key={name} className="block space-y-1">
        <span className="text-[11px] font-medium text-fg-muted">{label}</span>
        <textarea
          rows={3}
          disabled={readOnly}
          value={value ?? ''}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-md border border-border bg-surface text-fg text-xs focus:outline-none focus:border-primary resize-y"
        />
      </label>
    );
  }

  if (field.type === 'number') {
    return (
      <label key={name} className="block space-y-1">
        <span className="text-[11px] font-medium text-fg-muted">{label}</span>
        <input
          type="number"
          disabled={readOnly}
          value={value ?? ''}
          min={field.min}
          max={field.max}
          step={field.step ?? 'any'}
          onChange={(e) => {
            const raw = e.target.value;
            onChange(raw === '' ? undefined : Number(raw));
          }}
          className="w-full px-2.5 py-1.5 rounded-md border border-border bg-surface text-fg text-xs font-mono focus:outline-none focus:border-primary"
        />
      </label>
    );
  }

  if (field.type === 'select') {
    return (
      <label key={name} className="block space-y-1">
        <span className="text-[11px] font-medium text-fg-muted">{label}</span>
        <select
          disabled={readOnly}
          value={value === undefined || value === null ? '' : String(value)}
          onChange={(e) => {
            const matched = (field.options || []).find((o) => String(o.value) === e.target.value);
            onChange(matched ? matched.value : e.target.value);
          }}
          className="w-full px-2 py-1.5 rounded-md border border-border bg-surface text-fg text-xs focus:outline-none focus:border-primary"
        >
          {(field.options || []).map((opt, idx) => (
            <option key={`${String(opt.value)}-${idx}`} value={String(opt.value)}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (field.type === 'radio') {
    return (
      <div key={name} className="space-y-1">
        <span className="block text-[11px] font-medium text-fg-muted">{label}</span>
        <div className="flex flex-wrap gap-1">
          {(field.options || []).map((opt, idx) => {
            const active = String(value) === String(opt.value);
            return (
              <button
                key={`${String(opt.value)}-${idx}`}
                type="button"
                disabled={readOnly}
                onClick={() => onChange(opt.value)}
                className={`px-2 py-1 rounded border text-[11px] font-medium cursor-pointer transition-colors ${active
                    ? 'bg-primary text-light border-primary'
                    : 'bg-surface text-fg-muted border-border hover:bg-surface-hover hover:text-fg'
                  }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (field.type === 'custom' && typeof field.render === 'function') {
    return (
      <div key={name} className="space-y-1">
        {field.render({ field, name, value, onChange, readOnly })}
      </div>
    );
  }

  if (field.type === 'object' && field.objectFields) {
    const objVal = value && typeof value === 'object' ? value : {};
    return (
      <div key={name} className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
          {label}
        </span>
        {Object.entries(field.objectFields).map(([subKey, subField]) =>
          renderFieldControl({
            name: subKey,
            field: subField,
            value: objVal[subKey],
            readOnly,
            onChange: (nextSub) => onChange({ ...objVal, [subKey]: nextSub }),
          })
        )}
      </div>
    );
  }

  if (field.type === 'array' && field.arrayFields) {
    const items: any[] = Array.isArray(value) ? value : [];
    const buildDefaultItem = (idx: number) => {
      if (typeof field.defaultItemProps === 'function') return { ...field.defaultItemProps(idx) };
      if (field.defaultItemProps && typeof field.defaultItemProps === 'object') {
        return JSON.parse(JSON.stringify(field.defaultItemProps));
      }
      return {};
    };
    return (
      <div key={name} className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
            {label} ({items.length})
          </span>
          {!readOnly && (!field.max || items.length < field.max) && (
            <button
              type="button"
              onClick={() => onChange([...items, buildDefaultItem(items.length)])}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary text-light text-[10px] font-semibold cursor-pointer"
            >
              <FiPlus className="w-3 h-3" />
              Add
            </button>
          )}
        </div>

        <div className="space-y-2">
          {items.map((item, idx) => {
            const summary = field.getItemSummary ? field.getItemSummary(item, idx) : `Item #${idx + 1}`;
            return (
              <div key={idx} className="rounded-md border border-border bg-surface p-2 space-y-2">
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-border/60">
                  <span className="text-[11px] font-semibold text-fg truncate">{summary}</span>
                  {!readOnly && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const next = [...items];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          onChange(next);
                        }}
                        className="p-0.5 text-fg-muted hover:text-fg disabled:opacity-30 cursor-pointer"
                        title="Move up"
                      >
                        <FiArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        onClick={() => {
                          const next = [...items];
                          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                          onChange(next);
                        }}
                        className="p-0.5 text-fg-muted hover:text-fg disabled:opacity-30 cursor-pointer"
                        title="Move down"
                      >
                        <FiArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChange(items.filter((_, i) => i !== idx))}
                        className="p-0.5 text-fg-muted hover:text-primary cursor-pointer"
                        title="Remove"
                      >
                        <FiTrash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  {Object.entries(field.arrayFields).map(([fk, fv]) =>
                    renderFieldControl({
                      name: fk,
                      field: fv,
                      value: item?.[fk],
                      readOnly,
                      onChange: (nextVal) => {
                        const next = items.map((it, i) => (i === idx ? { ...(it || {}), [fk]: nextVal } : it));
                        onChange(next);
                      },
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}

function RespInput({
  label,
  prop,
  responsive,
  breakpoint,
  placeholder,
  readOnly,
  onPatch,
}: {
  label: string;
  prop: string;
  responsive: any;
  breakpoint: CraftBreakpoint;
  placeholder?: string;
  readOnly?: boolean;
  onPatch: (patch: Record<string, string | number | undefined>) => void;
}) {
  const { value, source } = getCascadedValue(responsive, breakpoint, prop);
  const isLocal = source === breakpoint;
  const committed = isLocal ? String(value ?? '') : '';
  const [draft, setDraft] = useState(committed);
  const [focused, setFocused] = useState(false);

  React.useEffect(() => {
    if (!focused) {
      setDraft(committed);
    }
  }, [committed, focused, breakpoint]);

  return (
    <label className="block space-y-0.5">
      <span className="flex items-center justify-between text-[10px] font-medium text-fg-muted">
        <span>{label}</span>
        {source && (
          <span
            className={`px-1 rounded text-[9px] font-mono ${isLocal ? 'bg-primary-soft text-primary' : 'text-fg-subtle'
              }`}
          >
            {isLocal ? breakpoint : `←${source}`}
          </span>
        )}
      </span>
      <input
        type="text"
        disabled={readOnly}
        value={focused ? draft : committed}
        placeholder={value !== undefined ? String(value) : placeholder || ''}
        onFocus={() => {
          setDraft(committed);
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
          onPatch({ [prop]: draft });
        }}
        onChange={(e) => {
          const next = e.target.value;
          setDraft(next);
          onPatch({ [prop]: next });
        }}
        className={`w-full px-2 py-1 rounded border bg-surface text-fg text-[11px] font-mono focus:outline-none focus:border-primary ${isLocal ? 'border-primary-border' : 'border-border'
          }`}
      />
    </label>
  );
}

function RespSelect({
  label,
  prop,
  options,
  responsive,
  breakpoint,
  readOnly,
  onPatch,
}: {
  label: string;
  prop: string;
  options: Array<{ label: string; value: string }>;
  responsive: any;
  breakpoint: CraftBreakpoint;
  readOnly?: boolean;
  onPatch: (patch: Record<string, string | number | undefined>) => void;
}) {
  const { value, source } = getCascadedValue(responsive, breakpoint, prop);
  const isLocal = source === breakpoint;
  return (
    <label className="block space-y-0.5">
      <span className="flex items-center justify-between text-[10px] font-medium text-fg-muted">
        <span>{label}</span>
        {source && (
          <span
            className={`px-1 rounded text-[9px] font-mono ${isLocal ? 'bg-primary-soft text-primary' : 'text-fg-subtle'
              }`}
          >
            {isLocal ? breakpoint : `←${source}`}
          </span>
        )}
      </span>
      <select
        disabled={readOnly}
        value={isLocal ? String(value ?? '') : ''}
        onChange={(e) => onPatch({ [prop]: e.target.value })}
        className={`w-full px-2 py-1 rounded border bg-surface text-fg text-[11px] focus:outline-none focus:border-primary ${isLocal ? 'border-primary-border' : 'border-border'
          }`}
      >
        <option value="">
          {value !== undefined && !isLocal ? `Inherit (${value})` : 'Default'}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CraftInspector({
  config,
  readOnly = false,
  activeBreakpoint = 'base',
  onBreakpointChange,
}: {
  config: Config;
  readOnly?: boolean;
  activeBreakpoint?: CraftBreakpoint;
  onBreakpointChange?: (bp: CraftBreakpoint) => void;
}) {
  const [inspectorTab, setInspectorTab] = useState<'content' | 'style'>('content');
  const [localBp, setLocalBp] = useState<CraftBreakpoint>(activeBreakpoint);
  const bp: CraftBreakpoint = onBreakpointChange ? activeBreakpoint : localBp;
  const setBp = (next: CraftBreakpoint) => {
    setLocalBp(next);
    if (onBreakpointChange) onBreakpointChange(next);
  };

  const { selected, actions, query } = useEditor((state, q) => {
    const [currentNodeId] = Array.from(state.events.selected || []);
    if (!currentNodeId || !state.nodes[currentNodeId]) return { selected: null };
    const node = state.nodes[currentNodeId];
    const parentId = node.data.parent;
    const parentNode = parentId ? state.nodes[parentId] : null;
    const siblingIds = parentNode ? parentNode.data.nodes || [] : [];
    const index = siblingIds.indexOf(currentNodeId);
    const isDeletable = currentNodeId !== 'ROOT' && q.node(currentNodeId).isDeletable();
    return {
      selected: {
        id: currentNodeId,
        displayName: node.data.displayName || node.data.custom?.label || node.data.name,
        componentName: node.data.custom?.componentName || node.data.name,
        props: node.data.props || {},
        fields: node.data.custom?.fields || (currentNodeId === 'ROOT' ? config.root?.fields || {} : {}),
        resolveFields: node.data.custom?.resolveFields,
        parentId,
        index,
        siblingCount: siblingIds.length,
        isDeletable,
      },
    };
  });

  if (!selected) {
    return (
      <div className="p-4 text-center text-xs text-fg-subtle space-y-2">
        <p className="font-medium text-fg-muted">No block selected</p>
        <p>Click any block on the canvas or in the Layers tab to edit content, responsive CSS, position, and z-index.</p>
      </div>
    );
  }

  let activeFields: Record<string, BlockField> = selected.fields || {};
  if (typeof selected.resolveFields === 'function') {
    try {
      activeFields =
        selected.resolveFields(
          { type: selected.componentName, props: selected.props },
          { fields: selected.fields, appState: { data: {} } }
        ) || activeFields;
    } catch {
      // Fallback to static fields
    }
  }

  const responsive = normalizeResponsiveStyles(selected.props.responsive);
  const patchResponsive = (patch: Record<string, string | number | undefined>) => {
    if (readOnly) return;
    actions.setProp(selected.id, (props: Record<string, any>) => {
      if (!props.responsive || typeof props.responsive !== 'object') {
        props.responsive = { base: {}, tablet: {}, mobile: {} };
      }
      if (!props.responsive[bp] || typeof props.responsive[bp] !== 'object') {
        props.responsive[bp] = {};
      }
      const next = mergeResponsivePatch(props.responsive, bp, patch);
      props.responsive = {
        base: { ...next.base },
        tablet: { ...next.tablet },
        mobile: { ...next.mobile },
      };
    });
  };
  const resetBreakpoint = () => {
    if (readOnly) return;
    actions.setProp(selected.id, (props: Record<string, any>) => {
      const cur = normalizeResponsiveStyles(props.responsive);
      props.responsive = { ...cur, [bp]: {} };
    });
  };

  const cascadedDisplay = getCascadedValue(responsive, bp, 'display').value;
  const isHiddenAtBp = String(cascadedDisplay || '').toLowerCase() === 'none';
  const currentZ = Number(getCascadedValue(responsive, bp, 'zIndex').value ?? 0);

  const handleMoveSibling = (delta: -1 | 1) => {
    if (!selected.parentId) return;
    const targetIdx = selected.index + delta;
    if (targetIdx < 0 || targetIdx >= selected.siblingCount) return;
    const moveIdx = delta > 0 ? targetIdx + 1 : targetIdx;
    try {
      actions.move(selected.id, selected.parentId, moveIdx);
    } catch {
      // ignore invalid drop target
    }
  };

  const handleDuplicate = () => {
    if (!selected.parentId || selected.id === 'ROOT') return;
    try {
      const nodeTree = query.node(selected.id).toNodeTree();
      const parsedComp = nodeTree.nodes[nodeTree.rootNodeId];
      if (!parsedComp) return;
      const compType = parsedComp.data.type;
      const clonedProps = JSON.parse(JSON.stringify(parsedComp.data.props || {}));
      const freshTree = query.parseReactElement(React.createElement(compType, clonedProps)).toNodeTree();
      actions.addNodeTree(freshTree, selected.parentId, selected.index + 1);
    } catch {
      // ignore non-serializable props
    }
  };

  const handleQuickAlign = (align: 'left' | 'center' | 'right') => {
    const textCls = align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left';
    const selfCls =
      align === 'center'
        ? 'self-center mx-auto'
        : align === 'right'
          ? 'self-end ml-auto'
          : 'self-start mr-auto';
    const flexJustify =
      align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
    actions.setProp(selected.id, (props: Record<string, any>) => {
      if ('align' in props || 'align' in activeFields) props.align = align;
      if ('textAlignClass' in props || 'textAlignClass' in activeFields) props.textAlignClass = textCls;
      if ('selfAlignClass' in props || 'selfAlignClass' in activeFields) props.selfAlignClass = selfCls;
      if ('justifyContent' in props || 'justifyContent' in activeFields) props.justifyContent = flexJustify;
    });
    patchResponsive({ textAlign: align });
  };

  const fieldEntries = Object.entries(activeFields).filter(
    ([, fv]) => fv && typeof fv === 'object' && (fv as any).type !== 'slot'
  );

  const bpMeta: Array<{ id: CraftBreakpoint; label: string; hint: string; icon: any }> = [
    { id: 'base', label: 'Desktop', hint: 'Default', icon: FiMonitor },
    { id: 'tablet', label: 'Tablet', hint: '≤1024px', icon: FiTablet },
    { id: 'mobile', label: 'Mobile', hint: '≤640px', icon: FiSmartphone },
  ];

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-3 border-b border-border bg-bg-subtle space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-fg truncate">{selected.displayName}</div>
            <div className="text-[10px] font-mono text-fg-subtle truncate">{selected.componentName}</div>
          </div>
          {!readOnly && selected.isDeletable && (
            <button
              type="button"
              onClick={() => actions.delete(selected.id)}
              className="p-1.5 rounded border border-border bg-surface text-fg-muted hover:text-primary hover:border-primary-border cursor-pointer"
              title="Delete block"
            >
              <FiTrash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {!readOnly && selected.id !== 'ROOT' && (
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={selected.index <= 0}
                onClick={() => handleMoveSibling(-1)}
                className="p-1 rounded border border-border bg-surface text-fg-muted hover:text-fg disabled:opacity-30 cursor-pointer"
                title="Move up"
              >
                <FiArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={selected.index >= selected.siblingCount - 1}
                onClick={() => handleMoveSibling(1)}
                className="p-1 rounded border border-border bg-surface text-fg-muted hover:text-fg disabled:opacity-30 cursor-pointer"
                title="Move down"
              >
                <FiArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={handleDuplicate}
                className="p-1 rounded border border-border bg-surface text-fg-muted hover:text-fg cursor-pointer"
                title="Duplicate block"
              >
                <FiCopy className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => patchResponsive({ display: isHiddenAtBp ? '' : 'none' })}
                className={`p-1 rounded border cursor-pointer ${isHiddenAtBp
                    ? 'border-secondary bg-secondary-soft text-secondary'
                    : 'border-border bg-surface text-fg-muted hover:text-fg'
                  }`}
                title={isHiddenAtBp ? `Show on ${bp}` : `Hide on ${bp}`}
              >
                {isHiddenAtBp ? <FiEyeOff className="w-3 h-3" /> : <FiEye className="w-3 h-3" />}
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleQuickAlign('left')}
                className="p-1 rounded border border-border bg-surface text-fg-muted hover:text-fg cursor-pointer"
                title="Align left"
              >
                <FiAlignLeft className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => handleQuickAlign('center')}
                className="p-1 rounded border border-border bg-surface text-fg-muted hover:text-fg cursor-pointer"
                title="Align center"
              >
                <FiAlignCenter className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => handleQuickAlign('right')}
                className="p-1 rounded border border-border bg-surface text-fg-muted hover:text-fg cursor-pointer"
                title="Align right"
              >
                <FiAlignRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* Content / Style & Responsive Tab Switch */}
        <div className="flex border border-border rounded-md bg-surface p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setInspectorTab('content')}
            className={`flex-1 py-1 rounded font-semibold cursor-pointer transition-colors ${inspectorTab === 'content' ? 'bg-primary text-light' : 'text-fg-muted hover:text-fg'
              }`}
          >
            Content
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('style')}
            className={`flex-1 py-1 rounded font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${inspectorTab === 'style' ? 'bg-primary text-light' : 'text-fg-muted hover:text-fg'
              }`}
          >
            <FiSliders className="w-3 h-3" />
            <span>Responsive CSS</span>
          </button>
        </div>
      </div>

      {inspectorTab === 'content' ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {fieldEntries.length === 0 ? (
            <p className="text-[11px] text-fg-subtle italic">No content fields for this block.</p>
          ) : (
            fieldEntries.map(([key, field]) =>
              renderFieldControl({
                name: key,
                field,
                value: selected.props[key],
                readOnly,
                onChange: (nextVal) => {
                  const isDebounced = field.type === 'text' || field.type === 'textarea' || field.type === 'number';
                  if (isDebounced) {
                    actions.history.throttle(500).setProp(selected.id, (props: Record<string, any>) => {
                      props[key] = nextVal;
                    });
                  } else {
                    actions.setProp(selected.id, (props: Record<string, any>) => {
                      props[key] = nextVal;
                    });
                  }
                },
              })
            )
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {/* Breakpoint Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-fg-subtle">
                Breakpoint Override
              </span>
              {!readOnly && Object.keys(responsive[bp]).length > 0 && (
                <button
                  type="button"
                  onClick={resetBreakpoint}
                  className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline cursor-pointer"
                >
                  <FiRotateCcw className="w-2.5 h-2.5" /> Reset {bp}
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {bpMeta.map((item) => {
                const Icon = item.icon;
                const active = bp === item.id;
                const overrideCount = Object.keys(responsive[item.id]).length;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setBp(item.id)}
                    className={`relative px-1.5 py-1.5 rounded border text-center cursor-pointer transition-colors ${active
                        ? 'bg-primary text-light border-primary'
                        : 'bg-surface text-fg-muted border-border hover:text-fg'
                      }`}
                    title={item.hint}
                  >
                    <div className="flex items-center justify-center gap-1 text-[10px] font-semibold">
                      <Icon className="w-3 h-3" />
                      <span>{item.label}</span>
                    </div>
                    <div className={`text-[9px] ${active ? 'text-light/80' : 'text-fg-subtle'}`}>
                      {overrideCount > 0 ? `${overrideCount} set` : item.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visibility & Display */}
          <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-muted">
              Display & Visibility
            </span>
            <div className="grid grid-cols-2 gap-2">
              <RespSelect
                label="Display"
                prop="display"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'Block', value: 'block' },
                  { label: 'Flex', value: 'flex' },
                  { label: 'Inline Flex', value: 'inline-flex' },
                  { label: 'Grid', value: 'grid' },
                  { label: 'Inline Block', value: 'inline-block' },
                  { label: 'Hidden (none)', value: 'none' },
                ]}
              />
              <RespSelect
                label="Overflow"
                prop="overflow"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'Visible', value: 'visible' },
                  { label: 'Hidden', value: 'hidden' },
                  { label: 'Auto', value: 'auto' },
                  { label: 'Scroll', value: 'scroll' },
                ]}
              />
              <RespSelect
                label="Flex Dir"
                prop="flexDirection"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'Row', value: 'row' },
                  { label: 'Column', value: 'column' },
                  { label: 'Row Reverse', value: 'row-reverse' },
                  { label: 'Col Reverse', value: 'column-reverse' },
                ]}
              />
              <RespSelect
                label="Flex Wrap"
                prop="flexWrap"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'No Wrap', value: 'nowrap' },
                  { label: 'Wrap', value: 'wrap' },
                ]}
              />
              <RespSelect
                label="Justify"
                prop="justifyContent"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'Start', value: 'flex-start' },
                  { label: 'Center', value: 'center' },
                  { label: 'End', value: 'flex-end' },
                  { label: 'Between', value: 'space-between' },
                  { label: 'Around', value: 'space-around' },
                ]}
              />
              <RespSelect
                label="Align Items"
                prop="alignItems"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'Stretch', value: 'stretch' },
                  { label: 'Start', value: 'flex-start' },
                  { label: 'Center', value: 'center' },
                  { label: 'End', value: 'flex-end' },
                ]}
              />
              <RespInput label="Gap" prop="gap" placeholder="12px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Grid Cols" prop="gridTemplateColumns" placeholder="1fr 1fr" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            </div>
          </div>

          {/* Position & Layer (z-index) */}
          <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-fg-muted">
                Position & Layer (z-index)
              </span>
              {!readOnly && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => patchResponsive({ zIndex: currentZ + 1 })}
                    className="px-1.5 py-0.5 rounded border border-border bg-surface text-[9px] font-semibold hover:bg-surface-hover cursor-pointer"
                    title="Bring forward"
                  >
                    Z+
                  </button>
                  <button
                    type="button"
                    onClick={() => patchResponsive({ zIndex: Math.max(0, currentZ - 1) })}
                    className="px-1.5 py-0.5 rounded border border-border bg-surface text-[9px] font-semibold hover:bg-surface-hover cursor-pointer"
                    title="Send backward"
                  >
                    Z-
                  </button>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <RespSelect
                label="Position"
                prop="position"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'Static', value: 'static' },
                  { label: 'Relative', value: 'relative' },
                  { label: 'Absolute', value: 'absolute' },
                  { label: 'Fixed', value: 'fixed' },
                  { label: 'Sticky', value: 'sticky' },
                ]}
              />
              <RespInput label="Z-Index" prop="zIndex" placeholder="0" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Top" prop="top" placeholder="auto" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Right" prop="right" placeholder="auto" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Bottom" prop="bottom" placeholder="auto" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Left" prop="left" placeholder="auto" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            </div>
          </div>

          {/* Sizing & Spacing */}
          <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-muted">
              Sizing & Spacing
            </span>
            <div className="grid grid-cols-2 gap-2">
              <RespInput label="Width" prop="width" placeholder="100%" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Max Width" prop="maxWidth" placeholder="1280px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Height" prop="height" placeholder="auto" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Min Height" prop="minHeight" placeholder="auto" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Padding" prop="padding" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Margin" prop="margin" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            </div>
          </div>

          {/* Typography & Appearance */}
          <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-muted">
              Typography & Appearance
            </span>
            <div className="grid grid-cols-2 gap-2">
              <RespSelect
                label="Text Align"
                prop="textAlign"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'Left', value: 'left' },
                  { label: 'Center', value: 'center' },
                  { label: 'Right', value: 'right' },
                  { label: 'Justify', value: 'justify' },
                ]}
              />
              <RespInput label="Font Size" prop="fontSize" placeholder="16px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Font Weight" prop="fontWeight" placeholder="400" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Line Height" prop="lineHeight" placeholder="1.5" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Color" prop="color" placeholder="#0f172a" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Background" prop="backgroundColor" placeholder="transparent" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Radius" prop="borderRadius" placeholder="8px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Opacity" prop="opacity" placeholder="1" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
