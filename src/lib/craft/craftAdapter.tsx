'use client';
import React, { createContext, useContext, useMemo, useRef, useState } from 'react';
import { Editor, Element, Frame, useEditor, useNode } from '@craftjs/core';
import {
  FiArrowDown,
  FiArrowUp,
  FiCopy,
  FiLock,
  FiMove,
  FiTrash2,
  FiUnlock,
} from 'react-icons/fi';
import { ComponentConfig, Config, CraftBreakpoint, CraftContextBridgeValue } from './types';
import { ensureCraftSerializedJson } from './converter';
import {
  buildTreeResponsiveCss,
  getCascadedValue,
  hasAnyResponsiveStyle,
  mergeResponsivePatch,
  normalizeResponsiveStyles,
} from './responsive';

const CraftMetaContext = createContext<{
  isEditing: boolean;
  metadata: Record<string, any>;
  config: Config | null;
  activeBreakpoint: CraftBreakpoint;
}>({
  isEditing: false,
  metadata: {},
  config: null,
  activeBreakpoint: 'base',
});

/**
 * Passes live layout classes/styles from container blocks (`FlexBox`, `GridBox`, `Section`, etc.)
 * DIRECTLY onto the `<div data-craft-slot>` holding the child nodes — eliminating the extra
 * block wrapper that previously broke horizontal `flex-row` and `grid` children.
 */
const SlotLayoutContext = createContext<{
  className?: string;
  style?: React.CSSProperties;
}>({});

export function useCraftMeta() {
  return useContext(CraftMetaContext);
}

/**
 * Components whose wrapper inside flex/grid parents should shrink-wrap to content width
 * instead of expanding to 100% block width (so buttons sit side-by-side cleanly!).
 */
const INLINE_FLOW_COMPONENTS = new Set([
  'Button',
  'Badge',
  'Link',
  'Icon',
  'TextLayer',
  'ImageLayer',
  'QrLayer',
  'BarcodeLayer',
  'SignatureLayer',
]);

/**
 * Bridge hook used by custom fields, inline text editors, and controls to read/update Craft.js nodes.
 */
export function useCraftNodeBridge(): CraftContextBridgeValue {
  const { isEditing, metadata } = useCraftMeta();
  try {
    const editorHook = useEditor((state) => {
      const selectedId = Array.from(state.events.selected || [])[0] || null;
      return {
        selectedId,
        selectedProps: selectedId ? state.nodes[selectedId]?.data?.props || null : null,
      };
    });

    return {
      isEditing,
      metadata,
      selectedNodeId: editorHook.selectedId,
      getSelectedNodeProps: () => editorHook.selectedProps,
      updateNodeProp: (nodeId: string, propKey: string, value: any) => {
        if (!nodeId) return;
        editorHook.actions.setProp(nodeId, (props: Record<string, any>) => {
          props[propKey] = value;
        });
      },
      updateSelectedNodeProps: (patch: Record<string, any>) => {
        const sid = editorHook.selectedId;
        if (!sid) return;
        editorHook.actions.setProp(sid, (props: Record<string, any>) => {
          Object.assign(props, patch);
        });
      },
    };
  } catch {
    return {
      isEditing: false,
      metadata,
      selectedNodeId: null,
      getSelectedNodeProps: () => null,
      updateNodeProp: () => {},
      updateSelectedNodeProps: () => {},
    };
  }
}

/**
 * Craft.js canvas container representing a named slot inside a component.
 * Receives live `className` and `style` from `SlotLayoutContext` so FlexBox/GridBox
 * rules apply directly to the element containing the children.
 */
export const CraftSlotContainer: React.FC<{
  slotName?: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ slotName = 'content', className = '', style, children }) => {
  const {
    connectors: { connect },
    isOver,
  } = useNode((node) => ({
    isOver: node.events.hovered,
  }));
  const { isEditing } = useCraftMeta();
  const slotLayout = useContext(SlotLayoutContext);
  const mergedClass = `${slotLayout.className || className || ''}`.trim();
  const mergedStyle = { ...(style || {}), ...(slotLayout.style || {}) };
  const isEmpty = React.Children.count(children) === 0;

  if (!isEditing) {
    return (
      <div className={mergedClass || undefined} style={Object.keys(mergedStyle).length ? mergedStyle : undefined}>
        {children}
      </div>
    );
  }

  return (
    <div
      ref={(ref) => {
        if (ref) connect(ref);
      }}
      data-craft-slot={slotName}
      style={Object.keys(mergedStyle).length ? mergedStyle : undefined}
      className={`${mergedClass} transition-colors ${
        isEmpty
          ? 'min-h-[44px] w-full flex items-center justify-center border border-dashed border-border/80 rounded-lg bg-bg-subtle/40 text-[11px] text-fg-subtle'
          : ''
      } ${isOver ? 'outline-1 outline-dashed outline-primary/60' : ''}`.trim()}
    >
      {isEmpty ? <span>Drop blocks into {slotName}</span> : children}
    </div>
  );
};

(CraftSlotContainer as any).craft = {
  displayName: 'Slot',
  rules: {
    canDrag: () => false,
    canDrop: () => true,
  },
};

/**
 * Craft.js root container wrapping `config.root.render`.
 */
export const CraftRootContainer: React.FC<Record<string, any> & { children?: React.ReactNode }> = ({
  children,
  ...props
}) => {
  const {
    connectors: { connect },
  } = useNode();
  const { isEditing, config } = useCraftMeta();
  const rootRender = config?.root?.render;

  const content = rootRender
    ? rootRender({ ...props, children, puck: { isEditing }, craft: { isEditing } })
    : children;

  if (!isEditing) {
    return <>{content}</>;
  }

  return (
    <div
      ref={(ref) => {
        if (ref) connect(ref);
      }}
      className="min-h-[260px] w-full"
    >
      {content}
    </div>
  );
};

(CraftRootContainer as any).craft = {
  displayName: 'Page Root',
  props: {},
  rules: {
    canDrag: () => false,
    canDrop: () => true,
  },
};

/**
 * Selected-node floating controls: Move Handle (supports free drag when absolute/relative),
 * Duplicate, Move Up/Down, Lock/Unlock, Resize Handles (Right/Bottom/Corner with px/% toggle), Delete.
 */
function NodeInteractiveControls({
  nodeId,
  label,
  compName,
  locked,
  hiddenOnCurrentBp,
  activeBreakpoint,
  dragConnector,
  wrapperRef,
  responsiveData,
}: {
  nodeId: string;
  label: string;
  compName: string;
  locked: boolean;
  hiddenOnCurrentBp: boolean;
  activeBreakpoint: CraftBreakpoint;
  dragConnector: (el: HTMLElement | null) => void;
  wrapperRef: React.RefObject<HTMLDivElement | null>;
  responsiveData: any;
}) {
  const { actions, query, parentId, index, siblingCount, isDeletable } = useEditor((state, q) => {
    const node = state.nodes[nodeId];
    if (!node) return { parentId: null, index: -1, siblingCount: 0, isDeletable: false };
    const pId = node.data.parent;
    const pNode = pId ? state.nodes[pId] : null;
    const sibs = pNode?.data?.nodes || [];
    return {
      parentId: pId,
      index: sibs.indexOf(nodeId),
      siblingCount: sibs.length,
      isDeletable: nodeId !== 'ROOT' && q.node(nodeId).isDeletable(),
    };
  });

  const [sizeUnit, setSizeUnit] = useState<'px' | '%'>('px');
  const [liveDims, setLiveDims] = useState<string | null>(null);
  const draggingRef = useRef(false);

  const patchBpStyle = (patch: Record<string, string | number | undefined>) => {
    actions.setProp(nodeId, (props: Record<string, any>) => {
      if (!props.responsive || typeof props.responsive !== 'object') {
        props.responsive = { base: {}, tablet: {}, mobile: {} };
      }
      const next = mergeResponsivePatch(props.responsive, activeBreakpoint, patch);
      props.responsive = {
        base: { ...next.base },
        tablet: { ...next.tablet },
        mobile: { ...next.mobile },
      };
    });
  };

  const cascadedPos = String(getCascadedValue(responsiveData, activeBreakpoint, 'position').value || 'static');
  const isFreePositioned = cascadedPos === 'absolute' || cascadedPos === 'relative';

  const startResize = (edge: 'right' | 'bottom' | 'corner', e: React.PointerEvent) => {
    if (locked) return;
    e.stopPropagation();
    e.preventDefault();
    const el = wrapperRef.current;
    if (!el) return;
    const startRect = el.getBoundingClientRect();
    const parentRect = el.parentElement?.getBoundingClientRect() || startRect;
    const startX = e.clientX;
    const startY = e.clientY;
    draggingRef.current = true;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const nextW = Math.max(24, Math.round(startRect.width + dx));
      const nextH = Math.max(20, Math.round(startRect.height + dy));
      const patch: Record<string, string> = {};
      if (edge === 'right' || edge === 'corner') {
        if (sizeUnit === '%' && parentRect.width > 0) {
          patch.width = `${Math.min(100, Math.max(5, Math.round((nextW / parentRect.width) * 100)))}%`;
        } else {
          patch.width = `${nextW}px`;
        }
      }
      if (edge === 'bottom' || edge === 'corner') {
        patch.height = `${nextH}px`;
      }
      setLiveDims(
        `${patch.width || Math.round(startRect.width) + 'px'} × ${patch.height || Math.round(startRect.height) + 'px'}`
      );
      patchBpStyle(patch);
    };

    const onUp = () => {
      draggingRef.current = false;
      setLiveDims(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startFreeMove = (e: React.PointerEvent) => {
    if (locked || !isFreePositioned) return;
    e.stopPropagation();
    e.preventDefault();
    const el = wrapperRef.current;
    if (!el) return;
    const computed = window.getComputedStyle(el);
    const origLeft = parseFloat(computed.left) || 0;
    const origTop = parseFloat(computed.top) || 0;
    const startX = e.clientX;
    const startY = e.clientY;

    const onMove = (ev: PointerEvent) => {
      const left = Math.round(origLeft + (ev.clientX - startX));
      const top = Math.round(origTop + (ev.clientY - startY));
      setLiveDims(`x:${left}px y:${top}px`);
      patchBpStyle({ left: `${left}px`, top: `${top}px` });
    };

    const onUp = () => {
      setLiveDims(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleDuplicate = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!parentId || nodeId === 'ROOT') return;
    try {
      const nodeTree = query.node(nodeId).toNodeTree();
      const parsedComp = nodeTree.nodes[nodeTree.rootNodeId];
      if (!parsedComp) return;
      const clonedProps = JSON.parse(JSON.stringify(parsedComp.data.props || {}));
      const freshTree = query.parseReactElement(React.createElement(parsedComp.data.type, clonedProps)).toNodeTree();
      actions.addNodeTree(freshTree, parentId, index + 1);
    } catch {
      // Ignore non-serializable props
    }
  };

  const handleMoveSibling = (delta: -1 | 1, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!parentId) return;
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= siblingCount) return;
    try {
      actions.move(nodeId, parentId, delta > 0 ? nextIdx + 1 : nextIdx);
    } catch {
      // ignore invalid target
    }
  };

  return (
    <>
      {/* Top Floating Badge & Actions */}
      <div
        data-craft-badge="true"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className={`absolute -top-6 left-0 z-40 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-t-md text-[10px] font-semibold tracking-wide leading-none whitespace-nowrap shadow-md ${
          hiddenOnCurrentBp ? 'bg-secondary text-light' : 'bg-primary text-light'
        }`}
      >
        <span
          ref={isFreePositioned ? undefined : dragConnector}
          onPointerDown={isFreePositioned ? startFreeMove : undefined}
          className={`inline-flex items-center gap-1 pr-1 border-r border-light/30 ${
            locked ? 'cursor-not-allowed opacity-60' : 'cursor-move'
          }`}
          title={isFreePositioned ? 'Drag freely (top/left)' : `Drag to reorder ${compName}`}
        >
          <FiMove className="w-2.5 h-2.5" />
          <span>{label}</span>
          {hiddenOnCurrentBp && <span>· Hidden</span>}
        </span>

        {!locked && (
          <>
            <button
              type="button"
              disabled={index <= 0}
              onClick={(e) => handleMoveSibling(-1, e)}
              className="p-0.5 hover:bg-light/20 rounded disabled:opacity-30 cursor-pointer"
              title="Move up"
            >
              <FiArrowUp className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              disabled={index >= siblingCount - 1}
              onClick={(e) => handleMoveSibling(1, e)}
              className="p-0.5 hover:bg-light/20 rounded disabled:opacity-30 cursor-pointer"
              title="Move down"
            >
              <FiArrowDown className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              onClick={handleDuplicate}
              className="p-0.5 hover:bg-light/20 rounded cursor-pointer"
              title="Duplicate"
            >
              <FiCopy className="w-2.5 h-2.5" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            actions.setProp(nodeId, (props: Record<string, any>) => {
              props.locked = !props.locked;
            });
          }}
          className="p-0.5 hover:bg-light/20 rounded cursor-pointer"
          title={locked ? 'Unlock block' : 'Lock block'}
        >
          {locked ? <FiLock className="w-2.5 h-2.5" /> : <FiUnlock className="w-2.5 h-2.5" />}
        </button>

        {!locked && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSizeUnit((u) => (u === 'px' ? '%' : 'px'));
            }}
            className="px-1 py-0.5 text-[9px] font-mono rounded bg-light/20 hover:bg-light/30 cursor-pointer"
            title="Toggle resize unit (px / %)"
          >
            {sizeUnit}
          </button>
        )}

        {!locked && isDeletable && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              actions.delete(nodeId);
            }}
            className="p-0.5 hover:bg-light/20 rounded cursor-pointer"
            title="Delete"
          >
            <FiTrash2 className="w-2.5 h-2.5" />
          </button>
        )}
      </div>

      {/* Live Resize / Position Readout */}
      {liveDims && (
        <div
          data-craft-badge="true"
          className="pointer-events-none absolute -bottom-6 right-0 z-50 px-1.5 py-0.5 rounded bg-dark text-light font-mono text-[9px] whitespace-nowrap"
        >
          {liveDims}
        </div>
      )}

      {/* Resize Handles (unlocked only) */}
      {!locked && (
        <>
          <div
            data-craft-badge="true"
            onPointerDown={(e) => startResize('right', e)}
            title="Drag to resize width"
            className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-7 rounded-full bg-primary border border-light shadow cursor-ew-resize z-30"
          />
          <div
            data-craft-badge="true"
            onPointerDown={(e) => startResize('bottom', e)}
            title="Drag to resize height"
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-7 h-2.5 rounded-full bg-primary border border-light shadow cursor-ns-resize z-30"
          />
          <div
            data-craft-badge="true"
            onPointerDown={(e) => startResize('corner', e)}
            title="Drag to resize width & height"
            className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-sm bg-primary border-2 border-light shadow cursor-nwse-resize z-40"
          />
        </>
      )}
    </>
  );
}

const resolverCache = new WeakMap<Config, Record<string, React.ComponentType<any>>>();

function wrapComponentAsCraft(compName: string, compConfig: ComponentConfig<any>): React.ComponentType<any> {
  const slotFieldKeys = Object.entries(compConfig.fields || {})
    .filter(([, fv]) => fv && typeof fv === 'object' && (fv as any).type === 'slot')
    .map(([fk]) => fk);
  const isInlineFlow = INLINE_FLOW_COMPONENTS.has(compName) || Boolean(compConfig.inline);

  const CraftWrappedBlock: React.FC<Record<string, any>> = (incomingProps) => {
    const {
      id: nodeId,
      connectors: { connect, drag },
      isSelected,
      isHovered,
      actions: nodeActions,
    } = useNode((node) => ({
      isSelected: node.events.selected,
      isHovered: node.events.hovered,
    }));
    const { isEditing, metadata, activeBreakpoint } = useCraftMeta();
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const locked = Boolean(incomingProps.locked);

    const mergedProps: Record<string, any> = {
      ...(compConfig.defaultProps || {}),
      ...incomingProps,
      id: nodeId,
    };

    // Pass slot classes & styles via SlotLayoutContext directly onto `<div data-craft-slot>`
    for (const slotKey of slotFieldKeys) {
      mergedProps[slotKey] = (slotRenderProps?: { className?: string; style?: React.CSSProperties }) => (
        <SlotLayoutContext.Provider value={{ className: slotRenderProps?.className, style: slotRenderProps?.style }}>
          <Element id={slotKey} is={CraftSlotContainer} slotName={slotKey} canvas />
        </SlotLayoutContext.Provider>
      );
    }

    const renderContext = {
      isEditing,
      metadata,
      activeBreakpoint,
      renderDropZone: ({ zone, className }: { zone: string; className?: string }) => (
        <SlotLayoutContext.Provider value={{ className }}>
          <Element id={zone} is={CraftSlotContainer} slotName={zone} canvas />
        </SlotLayoutContext.Provider>
      ),
    };

    mergedProps.puck = renderContext;
    mergedProps.craft = renderContext;

    const rendered = compConfig.render(mergedProps);
    const responsiveData = incomingProps.responsive;
    const hasResponsive = hasAnyResponsiveStyle(responsiveData);

    if (!isEditing) {
      if (!hasResponsive) {
        return rendered;
      }
      return (
        <div
          data-craft-id={nodeId}
          data-craft-rid={nodeId}
          className={isInlineFlow ? 'craft-resp-node inline-block w-auto shrink-0 max-w-full' : 'craft-resp-node'}
        >
          {rendered}
        </div>
      );
    }

    const hiddenOnCurrentBp = (() => {
      const r = responsiveData;
      if (!r || typeof r !== 'object') return false;
      const cur =
        activeBreakpoint === 'mobile'
          ? r.mobile?.display ?? r.tablet?.display ?? r.base?.display
          : activeBreakpoint === 'tablet'
            ? r.tablet?.display ?? r.base?.display
            : r.base?.display;
      return String(cur || '').toLowerCase() === 'none';
    })();

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isSelected || locked) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const pos = String(getCascadedValue(responsiveData, activeBreakpoint, 'position').value || 'static');
      if (pos !== 'absolute' && pos !== 'relative') return;
      e.preventDefault();
      e.stopPropagation();
      const step = e.shiftKey ? 10 : 1;
      const el = wrapperRef.current;
      const computed = el ? window.getComputedStyle(el) : null;
      let left = parseFloat(computed?.left || '0') || 0;
      let top = parseFloat(computed?.top || '0') || 0;
      if (e.key === 'ArrowLeft') left -= step;
      if (e.key === 'ArrowRight') left += step;
      if (e.key === 'ArrowUp') top -= step;
      if (e.key === 'ArrowDown') top += step;
      nodeActions.setProp((props: Record<string, any>) => {
        const next = mergeResponsivePatch(props.responsive, activeBreakpoint, {
          left: `${Math.round(left)}px`,
          top: `${Math.round(top)}px`,
        });
        props.responsive = {
          base: { ...next.base },
          tablet: { ...next.tablet },
          mobile: { ...next.mobile },
        };
      });
    };

    return (
      <div
        ref={(ref) => {
          wrapperRef.current = ref;
          if (!ref) return;
          if (locked) connect(ref);
          else connect(drag(ref));
        }}
        tabIndex={isSelected ? 0 : -1}
        onKeyDown={handleKeyDown}
        data-craft-node={compName}
        data-craft-id={nodeId}
        data-craft-rid={nodeId}
        className={`relative group/craftnode transition-shadow focus:outline-none ${
          isInlineFlow ? 'w-auto shrink-0 max-w-full inline-block' : ''
        } ${
          isSelected
            ? 'outline-2 outline-primary outline-offset-[-1px] z-10'
            : isHovered
              ? 'outline-1 outline-dashed outline-primary/60 outline-offset-[-1px]'
              : ''
        }`.trim()}
      >
        {isSelected && (
          <NodeInteractiveControls
            nodeId={nodeId}
            label={compConfig.label || compName}
            compName={compName}
            locked={locked}
            hiddenOnCurrentBp={hiddenOnCurrentBp}
            activeBreakpoint={activeBreakpoint}
            dragConnector={(el) => {
              if (el && !locked) drag(el);
            }}
            wrapperRef={wrapperRef}
            responsiveData={responsiveData}
          />
        )}
        {hiddenOnCurrentBp && (
          <div
            data-craft-badge="true"
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded border border-dashed border-secondary/70 bg-secondary-soft/45 backdrop-blur-[1px]"
          >
            <span className="px-2 py-0.5 rounded-full bg-secondary text-light text-[10px] font-semibold shadow-sm whitespace-nowrap">
              Hidden on {activeBreakpoint === 'base' ? 'Desktop' : activeBreakpoint === 'tablet' ? 'Tablet' : 'Mobile'}
            </span>
          </div>
        )}
        {!isSelected && (isHovered || hiddenOnCurrentBp) && (
          <div
            data-craft-badge="true"
            className={`pointer-events-none absolute -top-5 left-0 z-30 px-1.5 py-0.5 rounded-t text-[10px] font-semibold tracking-wide leading-none whitespace-nowrap ${
              hiddenOnCurrentBp ? 'bg-secondary text-light' : 'bg-primary/80 text-light'
            }`}
          >
            {compConfig.label || compName}
            {hiddenOnCurrentBp ? ` · Hidden (${activeBreakpoint === 'base' ? 'Desktop' : activeBreakpoint === 'tablet' ? 'Tablet' : 'Mobile'})` : ''}
          </div>
        )}
        {rendered}
      </div>
    );
  };

  CraftWrappedBlock.displayName = `Craft(${compName})`;

  (CraftWrappedBlock as any).craft = {
    displayName: compConfig.label || compName,
    props: { ...(compConfig.defaultProps || {}) },
    custom: {
      componentName: compName,
      label: compConfig.label || compName,
      fields: compConfig.fields || {},
      resolveFields: compConfig.resolveFields,
      inline: isInlineFlow,
      slotFieldKeys,
    },
    rules: {
      canDrag: (node: any) => !node?.data?.props?.locked,
      canDrop: () => true,
    },
  };

  return CraftWrappedBlock;
}

/**
 * Converts a `Config` (`{ root, categories, components }`) into a Craft.js `resolver` map.
 * Cached by config object reference so Craft.js never remounts nodes unnecessarily.
 */
export function getCraftResolverForConfig(config: Config): Record<string, React.ComponentType<any>> {
  const cached = resolverCache.get(config);
  if (cached) return cached;

  const resolver: Record<string, React.ComponentType<any>> = {
    CraftRootContainer,
    CraftSlotContainer,
  };

  for (const [compName, compConfig] of Object.entries(config.components || {})) {
    resolver[compName] = wrapComponentAsCraft(compName, compConfig);
  }

  resolverCache.set(config, resolver);
  return resolver;
}

class CraftErrorBoundary extends React.Component<
  { fallback?: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback?: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

/**
 * Read-only Craft.js renderer (`<Editor enabled={false}>`).
 * Automatically converts legacy Puck JSONB trees OR renders native Craft.js serialized JSON.
 */
export function CraftRender({
  config,
  data,
  metadata = {},
}: {
  config: Config;
  data: any;
  metadata?: Record<string, any>;
}) {
  const resolver = useMemo(() => getCraftResolverForConfig(config), [config]);
  const serializedJson = useMemo(() => ensureCraftSerializedJson(data, config), [data, config]);
  const responsiveCss = useMemo(() => buildTreeResponsiveCss(serializedJson), [serializedJson]);

  const frameKey = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < serializedJson.length; i++) {
      hash = (hash * 31 + serializedJson.charCodeAt(i)) | 0;
    }
    return `cf-${serializedJson.length}-${hash}`;
  }, [serializedJson]);

  return (
    <CraftErrorBoundary
      fallback={
        <div className="p-4 text-xs text-fg-muted text-center border border-border rounded-lg bg-surface">
          Unable to render layout block safely.
        </div>
      }
    >
      <CraftMetaContext.Provider value={{ isEditing: false, metadata, config, activeBreakpoint: 'base' }}>
        {responsiveCss && <style data-craft-responsive="true">{responsiveCss}</style>}
        <Editor enabled={false} resolver={resolver}>
          <Frame key={frameKey} data={serializedJson} />
        </Editor>
      </CraftMetaContext.Provider>
    </CraftErrorBoundary>
  );
}

/**
 * Provides Craft.js metadata context inside editing studios.
 */
export function CraftMetaProvider({
  isEditing,
  metadata = {},
  config,
  activeBreakpoint = 'base',
  children,
}: {
  isEditing: boolean;
  metadata?: Record<string, any>;
  config: Config;
  activeBreakpoint?: CraftBreakpoint;
  children: React.ReactNode;
}) {
  const value = useMemo(
    () => ({ isEditing, metadata, config, activeBreakpoint }),
    [isEditing, metadata, config, activeBreakpoint]
  );
  return <CraftMetaContext.Provider value={value}>{children}</CraftMetaContext.Provider>;
}
