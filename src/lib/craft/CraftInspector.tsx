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
  FiDatabase,
  FiEye,
  FiEyeOff,
  FiLink,
  FiMonitor,
  FiPlus,
  FiRotateCcw,
  FiShield,
  FiSliders,
  FiSmartphone,
  FiTablet,
  FiTrash2,
  FiX,
} from 'react-icons/fi';
import { BlockField, Config, CraftBreakpoint } from './types';
import { MODULAR_API_CATALOG } from 'src/lib/themes/engine/apiCatalog';
import { getCatalogKeysForEndpoint, isAllowedPublicEndpoint } from './dataContext';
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
      <span className="flex items-center justify-between gap-1 text-[10px] font-medium text-fg-muted">
        <span className="truncate">{label}</span>
        <span className="inline-flex items-center gap-0.5 shrink-0">
          {source && (
            <span
              className={`px-1 rounded text-[9px] font-mono ${isLocal ? 'bg-primary-soft text-primary' : 'text-fg-subtle'
                }`}
            >
              {isLocal ? breakpoint : `← ${source}`}
            </span>
          )}
          {!readOnly && isLocal && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDraft('');
                onPatch({ [prop]: undefined });
              }}
              className="p-0.5 rounded hover:bg-surface-hover text-fg-subtle hover:text-primary cursor-pointer"
              title={`Reset ${label} on ${breakpoint}`}
            >
              <FiX className="w-2.5 h-2.5" />
            </button>
          )}
        </span>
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

function RespColor({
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
    if (!focused) setDraft(committed);
  }, [committed, focused, breakpoint]);

  const rawHex = String(focused ? draft : value ?? '').trim();
  const pickerVal = /^#[0-9a-fA-F]{6}$/.test(rawHex) ? rawHex : '#0f172a';

  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between gap-1 text-[10px] font-medium text-fg-muted">
        <span className="truncate">{label}</span>
        <span className="inline-flex items-center gap-0.5 shrink-0">
          {source && (
            <span
              className={`px-1 rounded text-[9px] font-mono ${isLocal ? 'bg-primary-soft text-primary' : 'text-fg-subtle'
                }`}
            >
              {isLocal ? breakpoint : `← ${source}`}
            </span>
          )}
          {!readOnly && isLocal && (
            <button
              type="button"
              onClick={() => {
                setDraft('');
                onPatch({ [prop]: undefined });
              }}
              className="p-0.5 rounded hover:bg-surface-hover text-fg-subtle hover:text-primary cursor-pointer"
              title={`Reset ${label} on ${breakpoint}`}
            >
              <FiX className="w-2.5 h-2.5" />
            </button>
          )}
        </span>
      </div>
      <div className="flex items-center gap-1">
        <input
          type="color"
          disabled={readOnly}
          value={pickerVal}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            onPatch({ [prop]: next });
          }}
          className="w-6 h-6 p-0.5 rounded border border-border bg-surface cursor-pointer shrink-0"
          title={`Pick ${label}`}
        />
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
          className={`flex-1 min-w-0 px-2 py-1 rounded border bg-surface text-fg text-[11px] font-mono focus:outline-none focus:border-primary ${isLocal ? 'border-primary-border' : 'border-border'
            }`}
        />
      </div>
    </div>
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
      <span className="flex items-center justify-between gap-1 text-[10px] font-medium text-fg-muted">
        <span className="truncate">{label}</span>
        <span className="inline-flex items-center gap-0.5 shrink-0">
          {source && (
            <span
              className={`px-1 rounded text-[9px] font-mono ${isLocal ? 'bg-primary-soft text-primary' : 'text-fg-subtle'
                }`}
            >
              {isLocal ? breakpoint : `← ${source}`}
            </span>
          )}
          {!readOnly && isLocal && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onPatch({ [prop]: undefined });
              }}
              className="p-0.5 rounded hover:bg-surface-hover text-fg-subtle hover:text-primary cursor-pointer"
              title={`Reset ${label} on ${breakpoint}`}
            >
              <FiX className="w-2.5 h-2.5" />
            </button>
          )}
        </span>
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

const LAYOUT_FIELD_TO_CSS: Record<string, (val: string, bp: CraftBreakpoint) => Record<string, string>> = {
  direction: (v, bp) => ({
    display: 'flex',
    flexDirection:
      v === 'flex-col'
        ? 'column'
        : v === 'flex-col md:flex-row'
          ? bp === 'mobile'
            ? 'column'
            : 'row'
          : v === 'flex-row md:flex-col'
            ? bp === 'mobile'
              ? 'row'
              : 'column'
            : 'row',
  }),
  justify: (v) => ({
    justifyContent:
      v === 'justify-center'
        ? 'center'
        : v === 'justify-end'
          ? 'flex-end'
          : v === 'justify-between'
            ? 'space-between'
            : 'flex-start',
  }),
  align: (v) => ({
    alignItems:
      v === 'items-start'
        ? 'flex-start'
        : v === 'items-center'
          ? 'center'
          : v === 'items-end'
            ? 'flex-end'
            : 'stretch',
  }),
  wrap: (v) => ({
    flexWrap: v === 'flex-nowrap' ? 'nowrap' : 'wrap',
  }),
  columns: (v) => ({
    display: 'grid',
    gridTemplateColumns:
      v === 'grid-cols-1'
        ? '1fr'
        : v === 'grid-cols-1 md:grid-cols-2'
          ? 'repeat(2, minmax(0, 1fr))'
          : v === 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            ? 'repeat(3, minmax(0, 1fr))'
            : v === 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
              ? 'repeat(4, minmax(0, 1fr))'
              : v === 'grid-cols-1 lg:grid-cols-3'
                ? '2fr 1fr'
                : 'repeat(2, minmax(0, 1fr))',
  }),
};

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
  const [inspectorTab, setInspectorTab] = useState<'content' | 'style' | 'data'>('content');
  const [injectTarget, setInjectTarget] = useState<'auto' | 'text' | 'src' | 'href' | 'bindField'>('auto');
  const [localBp, setLocalBp] = useState<CraftBreakpoint>(activeBreakpoint);
  const bp: CraftBreakpoint = onBreakpointChange ? activeBreakpoint : localBp;
  const setBp = (next: CraftBreakpoint) => {
    setLocalBp(next);
    if (onBreakpointChange) onBreakpointChange(next);
  };

  const { selected, ancestorDataScope, actions, query } = useEditor((state, q) => {
    const [currentNodeId] = Array.from(state.events.selected || []);
    if (!currentNodeId || !state.nodes[currentNodeId]) return { selected: null, ancestorDataScope: null };
    const node = state.nodes[currentNodeId];
    const parentId = node.data.parent;
    const parentNode = parentId ? state.nodes[parentId] : null;
    const siblingIds = parentNode ? parentNode.data.nodes || [] : [];
    const index = siblingIds.indexOf(currentNodeId);
    const isDeletable = currentNodeId !== 'ROOT' && q.node(currentNodeId).isDeletable();

    // Walk up ancestors to discover nearest DynamicList/Section/Container API binding
    let foundScope: { endpoint: string; prefix: 'item' | 'data'; sourceName: string } | null = null;
    let cursorId: string | null = node.data.parent;
    let hops = 0;
    while (cursorId && state.nodes[cursorId] && hops < 16) {
      const anc = state.nodes[cursorId];
      const ancComp = String(anc.data.custom?.componentName || anc.data.name || '');
      const ancProps = anc.data.props || {};
      if ((ancComp === 'DynamicList' || ancComp === 'DataList' || ancComp === 'DataLoop') && ancProps.endpoint) {
        foundScope = { endpoint: String(ancProps.endpoint), prefix: 'item', sourceName: ancComp };
        break;
      }
      if (ancProps.dataEndpoint) {
        foundScope = { endpoint: String(ancProps.dataEndpoint), prefix: 'data', sourceName: ancComp };
        break;
      }
      cursorId = anc.data.parent;
      hops += 1;
    }

    return {
      ancestorDataScope: foundScope,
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
        {/* Prominent Active Breakpoint Switcher (Always Visible) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-fg-subtle">
              Editing Viewport
            </span>
            {!readOnly && Object.keys(responsive[bp]).length > 0 && (
              <button
                type="button"
                onClick={resetBreakpoint}
                className="inline-flex items-center gap-0.5 text-[10px] text-primary hover:underline cursor-pointer"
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
                  className={`px-1 py-1 rounded border text-center cursor-pointer transition-colors ${active
                      ? 'bg-primary text-light border-primary'
                      : 'bg-surface text-fg-muted border-border hover:text-fg'
                    }`}
                  title={item.hint}
                >
                  <div className="flex items-center justify-center gap-1 text-[10px] font-semibold">
                    <Icon className="w-2.5 h-2.5" />
                    <span>{item.label}</span>
                  </div>
                  <div className={`text-[9px] leading-tight ${active ? 'text-light/85' : 'text-fg-subtle'}`}>
                    {overrideCount > 0 ? `${overrideCount} set` : item.hint}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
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

        {/* Content / Responsive CSS / Data & Route Tab Switch */}
        <div className="grid grid-cols-3 border border-border rounded-md bg-surface p-0.5 text-[10px]">
          <button
            type="button"
            onClick={() => setInspectorTab('content')}
            className={`py-1 rounded font-semibold cursor-pointer transition-colors ${inspectorTab === 'content' ? 'bg-primary text-light' : 'text-fg-muted hover:text-fg'
              }`}
          >
            Content
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('style')}
            className={`py-1 rounded font-semibold inline-flex items-center justify-center gap-0.5 cursor-pointer transition-colors ${inspectorTab === 'style' ? 'bg-primary text-light' : 'text-fg-muted hover:text-fg'
              }`}
          >
            <FiSliders className="w-2.5 h-2.5" />
            <span>CSS</span>
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('data')}
            className={`py-1 rounded font-semibold inline-flex items-center justify-center gap-0.5 cursor-pointer transition-colors ${inspectorTab === 'data' ? 'bg-primary text-light' : 'text-fg-muted hover:text-fg'
              }`}
          >
            <FiDatabase className="w-2.5 h-2.5" />
            <span>Data</span>
          </button>
        </div>
      </div>

      {inspectorTab === 'content' ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {bp !== 'base' && (
            <div className="px-2 py-1.5 rounded border border-primary-border bg-primary-soft/60 text-[10px] text-primary">
              Layout edits write strictly to <strong>{bp}</strong> and will not overwrite Desktop (base).
            </div>
          )}
          {fieldEntries.length === 0 ? (
            <p className="text-[11px] text-fg-subtle italic">No content fields for this block.</p>
          ) : (
            fieldEntries.map(([key, field]) => {
              const mapper =
                (selected.componentName === 'FlexBox' || selected.componentName === 'GridBox')
                  ? LAYOUT_FIELD_TO_CSS[key]
                  : undefined;
              return renderFieldControl({
                name: key,
                field,
                value: selected.props[key],
                readOnly,
                onChange: (nextVal) => {
                  if (mapper) {
                    const cssPatch = mapper(String(nextVal), bp);
                    if (bp !== 'base') {
                      // Never overwrite base prop when editing Tablet/Mobile!
                      patchResponsive(cssPatch);
                      return;
                    }
                    actions.setProp(selected.id, (props: Record<string, any>) => {
                      props[key] = nextVal;
                      const next = mergeResponsivePatch(props.responsive, 'base', cssPatch);
                      props.responsive = {
                        base: { ...next.base },
                        tablet: { ...next.tablet },
                        mobile: { ...next.mobile },
                      };
                    });
                    return;
                  }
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
              });
            })
          )}
        </div>
      ) : inspectorTab === 'data' ? (
        (() => {
          const isListNode = ['DynamicList', 'DataList', 'DataLoop'].includes(selected.componentName);
          const isFieldNode = ['DynamicField', 'DataField'].includes(selected.componentName);
          const isContainerNode = ['Section', 'Container'].includes(selected.componentName);
          const endpointPropKey = isListNode || isFieldNode ? 'endpoint' : 'dataEndpoint';
          const currentEndpoint = String(selected.props[endpointPropKey] || '');
          const isEndpointValid = !currentEndpoint || isAllowedPublicEndpoint(currentEndpoint);
          const scopeEndpoint = currentEndpoint || ancestorDataScope?.endpoint || '';
          const scopePrefix: 'item' | 'data' =
            currentEndpoint && !isListNode ? 'data' : ancestorDataScope?.prefix || 'item';
          const availableKeys = getCatalogKeysForEndpoint(scopeEndpoint || undefined);

          const hasTextProp = 'text' in selected.props || 'text' in activeFields;
          const hasLabelProp = 'label' in selected.props || 'label' in activeFields;
          const hasSrcProp = 'src' in selected.props || 'src' in activeFields;
          const hasHrefProp = 'href' in selected.props || 'href' in activeFields;
          const hasHrefTemplate = 'hrefTemplate' in selected.props || 'hrefTemplate' in activeFields;

          const setSingleProp = (k: string, v: any) => {
            if (readOnly) return;
            actions.setProp(selected.id, (props: Record<string, any>) => {
              props[k] = v;
            });
          };

          const injectKeyToken = (key: string) => {
            if (readOnly) return;
            const token = `{{ ${scopePrefix}.${key} }}`;
            if (isFieldNode && (injectTarget === 'auto' || injectTarget === 'bindField')) {
              setSingleProp('field', key);
              setSingleProp('bindField', `${scopePrefix}.${key}`);
              return;
            }
            const target =
              injectTarget !== 'auto'
                ? injectTarget
                : hasSrcProp && (key.includes('image') || key.includes('photo') || key.includes('logo') || key.includes('thumbnail'))
                  ? 'src'
                  : hasHrefProp || hasHrefTemplate
                    ? key === 'slug' || key === 'id'
                      ? 'href'
                      : hasTextProp || hasLabelProp
                        ? 'text'
                        : 'bindField'
                    : hasTextProp || hasLabelProp
                      ? 'text'
                      : 'bindField';

            if (target === 'src' && hasSrcProp) {
              setSingleProp('src', token);
            } else if (target === 'href') {
              const routeBase = scopeEndpoint.replace(/^home\//, '').replace(/\/\[[^\]]+\]/g, '');
              const suggested =
                routeBase && (key === 'slug' || key === 'id') ? `/${routeBase}/${token}` : token;
              setSingleProp(hasHrefTemplate && !hasHrefProp ? 'hrefTemplate' : 'href', suggested);
            } else if (target === 'text' && (hasTextProp || hasLabelProp)) {
              const pk = hasTextProp ? 'text' : 'label';
              const cur = String(selected.props[pk] || '');
              setSingleProp(pk, cur && !cur.includes('{{') ? token : `${cur}${cur ? ' ' : ''}${token}`.trim());
            } else {
              setSingleProp('bindField', `${scopePrefix}.${key}`);
            }
          };

          return (
            <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
              {/* Public Endpoint Binding */}
              {(isListNode || isFieldNode || isContainerNode) && (
                <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-fg-muted flex items-center gap-1">
                      <FiDatabase className="w-3 h-3 text-primary" /> Public API Endpoint
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-primary">
                      <FiShield className="w-2.5 h-2.5" /> Allowlisted
                    </span>
                  </div>

                  <select
                    disabled={readOnly}
                    value={currentEndpoint}
                    onChange={(e) => setSingleProp(endpointPropKey, e.target.value)}
                    className="w-full px-2 py-1.5 rounded border border-border bg-surface text-fg text-[11px] focus:outline-none focus:border-primary"
                  >
                    <option value="">None (inherit parent scope)</option>
                    {MODULAR_API_CATALOG.map((spec) => (
                      <option key={spec.api} value={spec.api}>
                        {spec.label} ({spec.api})
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    disabled={readOnly}
                    value={currentEndpoint}
                    placeholder="e.g. home/notices/[slug] or home/courses"
                    onChange={(e) => setSingleProp(endpointPropKey, e.target.value)}
                    className={`w-full px-2 py-1 rounded border bg-surface text-fg text-[11px] font-mono focus:outline-none focus:border-primary ${
                      isEndpointValid ? 'border-border' : 'border-secondary text-secondary'
                    }`}
                  />
                  {!isEndpointValid && (
                    <p className="text-[10px] text-secondary">
                      Blocked: only public <code>home/*</code> endpoints are allowed.
                    </p>
                  )}

                  {(isListNode || isContainerNode) && (
                    <label className="block space-y-0.5">
                      <span className="text-[10px] font-medium text-fg-muted">
                        Query Filters (supports <code>{'{{ params.slug }}'}</code>)
                      </span>
                      <input
                        type="text"
                        disabled={readOnly}
                        value={String(selected.props.dataFilters || '')}
                        placeholder="e.g. slug={{ params.slug }}&limit=1"
                        onChange={(e) => setSingleProp('dataFilters', e.target.value)}
                        className="w-full px-2 py-1 rounded border border-border bg-surface text-fg text-[11px] font-mono focus:outline-none focus:border-primary"
                      />
                    </label>
                  )}
                </div>
              )}

              {/* One-Click Key Picker */}
              <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-fg-muted">
                    Key Picker ({scopeEndpoint ? `${scopeEndpoint}` : 'default'})
                  </span>
                  <select
                    disabled={readOnly}
                    value={injectTarget}
                    onChange={(e) => setInjectTarget(e.target.value as any)}
                    className="px-1.5 py-0.5 rounded border border-border bg-surface text-[9px] text-fg"
                    title="Choose where clicked key is injected"
                  >
                    <option value="auto">Auto target</option>
                    <option value="text">Text / Label</option>
                    <option value="bindField">Bind Field</option>
                    <option value="src">Image src</option>
                    <option value="href">Route href</option>
                  </select>
                </div>

                {ancestorDataScope && !currentEndpoint && (
                  <p className="text-[10px] text-fg-subtle">
                    Inheriting <code>{scopePrefix}.*</code> from parent{' '}
                    <span className="font-semibold text-fg-muted">{ancestorDataScope.sourceName}</span>
                  </p>
                )}

                <div className="flex flex-wrap gap-1">
                  {availableKeys.map((k) => (
                    <button
                      key={k}
                      type="button"
                      disabled={readOnly}
                      onClick={() => injectKeyToken(k)}
                      className="px-1.5 py-0.5 rounded border border-primary-border bg-primary-soft text-primary font-mono text-[10px] hover:bg-primary hover:text-light transition-colors cursor-pointer"
                      title={`Inject {{ ${scopePrefix}.${k} }}`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>

              {/* Field Binding & Formatter */}
              <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-muted">
                  Field Binding & Format
                </span>
                <label className="block space-y-0.5">
                  <span className="text-[10px] font-medium text-fg-muted">Bind Field Key</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    value={String(selected.props.bindField ?? (isFieldNode ? selected.props.field || '' : ''))}
                    placeholder="e.g. item.title or data.name"
                    onChange={(e) => {
                      setSingleProp('bindField', e.target.value);
                      if (isFieldNode) setSingleProp('field', e.target.value.replace(/^(item|data)\./, ''));
                    }}
                    className="w-full px-2 py-1 rounded border border-border bg-surface text-fg text-[11px] font-mono focus:outline-none focus:border-primary"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-0.5">
                    <span className="text-[10px] font-medium text-fg-muted">Formatter</span>
                    <select
                      disabled={readOnly}
                      value={String(selected.props.bindFormatter || '')}
                      onChange={(e) => setSingleProp('bindFormatter', e.target.value)}
                      className="w-full px-2 py-1 rounded border border-border bg-surface text-fg text-[11px] focus:outline-none focus:border-primary"
                    >
                      <option value="">None</option>
                      <option value="date">Date (Dec 27, 2026)</option>
                      <option value="date-iso">Date ISO</option>
                      <option value="currency">Currency (৳)</option>
                      <option value="truncate">Truncate (120)</option>
                      <option value="upper">UPPERCASE</option>
                      <option value="lower">lowercase</option>
                    </select>
                  </label>
                  <label className="block space-y-0.5">
                    <span className="text-[10px] font-medium text-fg-muted">Fallback Value</span>
                    <input
                      type="text"
                      disabled={readOnly}
                      value={String(selected.props.bindFallback ?? '')}
                      placeholder="If empty..."
                      onChange={(e) => setSingleProp('bindFallback', e.target.value)}
                      className="w-full px-2 py-1 rounded border border-border bg-surface text-fg text-[11px] focus:outline-none focus:border-primary"
                    />
                  </label>
                </div>

                <label className="flex items-center gap-2 text-[11px] text-fg-muted cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    disabled={readOnly}
                    checked={selected.props.hideIfEmpty === 'yes' || selected.props.hideIfEmpty === true}
                    onChange={(e) => setSingleProp('hideIfEmpty', e.target.checked ? 'yes' : 'no')}
                    className="rounded border-border"
                  />
                  <span>Hide block if bound value is empty</span>
                </label>
              </div>

              {/* Dynamic Route Injection */}
              <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-fg-muted flex items-center gap-1">
                    <FiLink className="w-3 h-3 text-primary" /> Dynamic Route URL
                  </span>
                </div>
                <input
                  type="text"
                  disabled={readOnly}
                  value={String((hasHrefTemplate && !hasHrefProp ? selected.props.hrefTemplate : selected.props.href) || '')}
                  placeholder="/notices/{{ item.slug }} or /pay?fee_id={{ item.id }}"
                  onChange={(e) =>
                    setSingleProp(hasHrefTemplate && !hasHrefProp ? 'hrefTemplate' : 'href', e.target.value)
                  }
                  className="w-full px-2 py-1 rounded border border-border bg-surface text-fg text-[11px] font-mono focus:outline-none focus:border-primary"
                />
                <div className="flex flex-wrap gap-1">
                  {[
                    '/notices/{{ item.slug }}',
                    '/events/{{ item.slug }}',
                    '/news/{{ item.slug }}',
                    '/courses/{{ item.slug }}',
                    '/pay?fee_id={{ item.id }}',
                  ].map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      disabled={readOnly}
                      onClick={() =>
                        setSingleProp(hasHrefTemplate && !hasHrefProp ? 'hrefTemplate' : 'href', tpl)
                      }
                      className="px-1.5 py-0.5 rounded border border-border bg-surface text-[9px] font-mono text-fg-muted hover:text-fg hover:border-primary cursor-pointer"
                    >
                      {tpl}
                    </button>
                  ))}
                </div>
                <p className="text-[9px] text-fg-subtle flex items-center gap-1">
                  <FiShield className="w-2.5 h-2.5 shrink-0" />
                  All resolved routes are sanitized via <code>sanitizeSafeUrl()</code>.
                </p>
              </div>
            </div>
          );
        })()
      ) : (
        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {/* One-Click Responsive Defaults */}
          {!readOnly && (
            <div className="rounded-lg border border-border bg-bg-subtle p-2 space-y-1.5">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-subtle">
                Quick Responsive Defaults
              </span>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() =>
                    actions.setProp(selected.id, (props: Record<string, any>) => {
                      let next = mergeResponsivePatch(props.responsive, 'mobile', {
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      });
                      props.responsive = {
                        base: { ...next.base },
                        tablet: { ...next.tablet },
                        mobile: { ...next.mobile },
                      };
                    })
                  }
                  className="px-1.5 py-0.5 rounded border border-border bg-surface text-[10px] font-medium hover:border-primary hover:text-primary cursor-pointer"
                >
                  Stack Mobile
                </button>
                <button
                  type="button"
                  onClick={() =>
                    actions.setProp(selected.id, (props: Record<string, any>) => {
                      const next = mergeResponsivePatch(props.responsive, 'mobile', { width: '100%' });
                      props.responsive = {
                        base: { ...next.base },
                        tablet: { ...next.tablet },
                        mobile: { ...next.mobile },
                      };
                    })
                  }
                  className="px-1.5 py-0.5 rounded border border-border bg-surface text-[10px] font-medium hover:border-primary hover:text-primary cursor-pointer"
                >
                  Full Width Mobile
                </button>
                <button
                  type="button"
                  onClick={() =>
                    actions.setProp(selected.id, (props: Record<string, any>) => {
                      const next = mergeResponsivePatch(props.responsive, 'mobile', { display: 'none' });
                      props.responsive = {
                        base: { ...next.base },
                        tablet: { ...next.tablet },
                        mobile: { ...next.mobile },
                      };
                    })
                  }
                  className="px-1.5 py-0.5 rounded border border-border bg-surface text-[10px] font-medium hover:border-secondary hover:text-secondary cursor-pointer"
                >
                  Hide Mobile
                </button>
                {selected.componentName === 'Heading' && (
                  <button
                    type="button"
                    onClick={() =>
                      actions.setProp(selected.id, (props: Record<string, any>) => {
                        let next = mergeResponsivePatch(props.responsive, 'base', { fontSize: '48px', lineHeight: '1.1' });
                        next = mergeResponsivePatch(next, 'tablet', { fontSize: '36px' });
                        next = mergeResponsivePatch(next, 'mobile', { fontSize: '26px' });
                        props.responsive = {
                          base: { ...next.base },
                          tablet: { ...next.tablet },
                          mobile: { ...next.mobile },
                        };
                      })
                    }
                    className="px-1.5 py-0.5 rounded border border-primary-border bg-primary-soft text-primary text-[10px] font-medium cursor-pointer"
                  >
                    48 / 36 / 26 Heading
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Layout & Display */}
          <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-muted">
              Layout & Display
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
                  { label: 'Evenly', value: 'space-evenly' },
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
              <RespInput label="Row Gap" prop="rowGap" placeholder="auto" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Col Gap" prop="columnGap" placeholder="auto" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Grid Cols" prop="gridTemplateColumns" placeholder="1fr 1fr" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            </div>
          </div>

          {/* Sizing */}
          <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-muted">
              Sizing & Flex Item
            </span>
            <div className="grid grid-cols-2 gap-2">
              <RespInput label="Width" prop="width" placeholder="100%" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Min Width" prop="minWidth" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Max Width" prop="maxWidth" placeholder="1280px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Height" prop="height" placeholder="auto" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Min Height" prop="minHeight" placeholder="auto" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Max Height" prop="maxHeight" placeholder="none" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Flex" prop="flex" placeholder="0 1 auto" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Aspect Ratio" prop="aspectRatio" placeholder="16/9" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Flex Grow" prop="flexGrow" placeholder="0" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Flex Shrink" prop="flexShrink" placeholder="1" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            </div>
          </div>

          {/* Spacing (Padding & Margin — All 4 Sides) */}
          <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-muted">
              Spacing (Padding & Margin)
            </span>
            <RespInput label="Padding (all)" prop="padding" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            <div className="grid grid-cols-2 gap-2">
              <RespInput label="Pad Top" prop="paddingTop" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Pad Right" prop="paddingRight" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Pad Bottom" prop="paddingBottom" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Pad Left" prop="paddingLeft" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            </div>
            <RespInput label="Margin (all)" prop="margin" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            <div className="grid grid-cols-2 gap-2">
              <RespInput label="Mar Top" prop="marginTop" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Mar Right" prop="marginRight" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Mar Bottom" prop="marginBottom" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Mar Left" prop="marginLeft" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            </div>
          </div>

          {/* Position & Layer (z-index) */}
          <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-fg-muted">
                Position & Layer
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
            <RespInput label="Transform" prop="transform" placeholder="translateY(0px)" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
          </div>

          {/* Typography */}
          <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-muted">
              Typography
            </span>
            <RespInput label="Font Family" prop="fontFamily" placeholder="Inter, sans-serif" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            <div className="grid grid-cols-2 gap-2">
              <RespInput label="Font Size" prop="fontSize" placeholder="16px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Font Weight" prop="fontWeight" placeholder="400" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Line Height" prop="lineHeight" placeholder="1.5" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Letter Space" prop="letterSpacing" placeholder="0px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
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
              <RespSelect
                label="Transform"
                prop="textTransform"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'None', value: 'none' },
                  { label: 'Uppercase', value: 'uppercase' },
                  { label: 'Lowercase', value: 'lowercase' },
                  { label: 'Capitalize', value: 'capitalize' },
                ]}
              />
              <RespSelect
                label="Decoration"
                prop="textDecoration"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'None', value: 'none' },
                  { label: 'Underline', value: 'underline' },
                  { label: 'Line Through', value: 'line-through' },
                ]}
              />
              <RespColor label="Text Color" prop="color" placeholder="#0f172a" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            </div>
          </div>

          {/* Visuals (Background, Border, Shadow, Opacity) */}
          <div className="rounded-lg border border-border bg-bg-subtle p-2.5 space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-fg-muted">
              Visuals & Borders
            </span>
            <RespColor label="Background Color" prop="backgroundColor" placeholder="transparent" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            <RespInput label="Background Image / Gradient" prop="backgroundImage" placeholder="linear-gradient(135deg, #2563eb, #7c3aed)" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            <div className="grid grid-cols-2 gap-2">
              <RespSelect
                label="BG Size"
                prop="backgroundSize"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'Cover', value: 'cover' },
                  { label: 'Contain', value: 'contain' },
                  { label: 'Auto', value: 'auto' },
                ]}
              />
              <RespInput label="BG Position" prop="backgroundPosition" placeholder="center" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Border Width" prop="borderWidth" placeholder="1px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespSelect
                label="Border Style"
                prop="borderStyle"
                responsive={responsive}
                breakpoint={bp}
                readOnly={readOnly}
                onPatch={patchResponsive}
                options={[
                  { label: 'None', value: 'none' },
                  { label: 'Solid', value: 'solid' },
                  { label: 'Dashed', value: 'dashed' },
                  { label: 'Dotted', value: 'dotted' },
                ]}
              />
            </div>
            <RespColor label="Border Color" prop="borderColor" placeholder="#e2e8f0" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            <div className="grid grid-cols-2 gap-2">
              <RespInput label="Border Radius" prop="borderRadius" placeholder="8px" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
              <RespInput label="Opacity" prop="opacity" placeholder="1" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
            </div>
            <RespInput label="Box Shadow" prop="boxShadow" placeholder="0 4px 20px rgba(0,0,0,0.08)" responsive={responsive} breakpoint={bp} readOnly={readOnly} onPatch={patchResponsive} />
          </div>
        </div>
      )}
    </div>
  );
}
