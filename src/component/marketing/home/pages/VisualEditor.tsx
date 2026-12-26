'use client';
import React from 'react';
import { Editor, Element, Frame, useEditor, useNode } from '@craftjs/core';
import {
  FiColumns,
  FiLayout,
  FiMaximize2,
  FiMove,
  FiPlus,
  FiRotateCcw,
  FiRotateCw,
  FiSquare,
  FiTrash2,
  FiType,
} from 'react-icons/fi';
import useTranslation from 'next-translate/useTranslation';

const DemoText: React.FC<{ text?: string }> = ({ text = 'Click to edit text block' }) => {
  const {
    connectors: { connect, drag },
    selected,
    actions: { setProp },
  } = useNode((node) => ({ selected: node.events.selected }));

  return (
    <div
      ref={(ref) => {
        if (ref) connect(drag(ref));
      }}
      className={`p-2 rounded border text-xs transition-colors cursor-move ${
        selected ? 'border-primary bg-primary-soft/50 text-fg' : 'border-border bg-surface text-fg-muted'
      }`}
    >
      {selected ? (
        <textarea
          rows={2}
          value={text}
          onChange={(e) => setProp((p: any) => (p.text = e.target.value))}
          onClick={(e) => e.stopPropagation()}
          className="w-full bg-surface border border-border rounded px-2 py-1 text-xs text-fg focus:outline-none focus:border-primary"
        />
      ) : (
        <p className="whitespace-pre-wrap">{text}</p>
      )}
    </div>
  );
};
(DemoText as any).craft = {
  displayName: 'Text Block',
  props: { text: 'New text block — click to edit' },
};

const DemoColumn: React.FC<{ label?: string; children?: React.ReactNode }> = ({
  label = 'Column',
  children,
}) => {
  const {
    connectors: { connect },
    hovered,
  } = useNode((node) => ({ hovered: node.events.hovered }));
  const empty = React.Children.count(children) === 0;
  return (
    <div
      ref={(ref) => {
        if (ref) connect(ref);
      }}
      className={`flex-1 min-h-[58px] p-2 rounded-md border border-dashed transition-colors ${
        hovered ? 'border-primary bg-primary-soft/30' : 'border-border bg-bg-subtle'
      }`}
    >
      {empty ? (
        <div className="h-full flex items-center justify-center text-[10px] text-fg-subtle">{label}</div>
      ) : (
        <div className="space-y-1.5">{children}</div>
      )}
    </div>
  );
};
(DemoColumn as any).craft = {
  displayName: 'Column',
  props: { label: 'Column' },
};

const DemoContainer: React.FC<{ label?: string; columns?: number; children?: React.ReactNode }> = ({
  label = 'Row',
  columns = 1,
}) => {
  const {
    id,
    connectors: { connect, drag },
    selected,
  } = useNode((node) => ({ selected: node.events.selected }));
  const { actions } = useEditor();

  return (
    <div
      ref={(ref) => {
        if (ref) connect(drag(ref));
      }}
      className={`p-3 rounded-lg border bg-surface space-y-2 transition-colors ${
        selected ? 'border-primary ring-1 ring-primary/30' : 'border-border'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-fg-muted">
        <span className="inline-flex items-center gap-1 cursor-grab">
          <FiMove className="w-3 h-3 text-primary" />
          {label}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            actions.delete(id);
          }}
          className="text-fg-subtle hover:text-primary cursor-pointer"
          title="Remove"
        >
          <FiTrash2 className="w-3 h-3" />
        </button>
      </div>
      <div className={`grid gap-2 ${columns === 3 ? 'grid-cols-1 sm:grid-cols-3' : columns === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
        {Array.from({ length: columns }, (_, i) => (
          <Element key={i} id={`col_${i}`} is={DemoColumn} label={`Column ${i + 1}`} canvas />
        ))}
      </div>
    </div>
  );
};
(DemoContainer as any).craft = {
  displayName: 'Layout Container',
  props: { label: 'Row', columns: 2 },
};

const DemoRoot: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const {
    connectors: { connect },
  } = useNode();
  return (
    <div
      ref={(ref) => {
        if (ref) connect(ref);
      }}
      className="min-h-[260px] space-y-3 p-3 rounded-xl border border-dashed border-border bg-bg"
    >
      {children}
    </div>
  );
};
(DemoRoot as any).craft = {
  displayName: 'Canvas Root',
};

function DemoToolbox() {
  const { t } = useTranslation('common');
  const { connectors, actions, query, canUndo, canRedo } = useEditor((_s, q) => ({
    canUndo: q.history.canUndo(),
    canRedo: q.history.canRedo(),
  }));

  const tools = [
    { label: 'Row', icon: FiLayout, el: <Element is={DemoContainer} label="Row" columns={2} canvas /> },
    { label: 'Columns', icon: FiColumns, el: <Element is={DemoContainer} label="Columns" columns={3} canvas /> },
    { label: 'Container', icon: FiSquare, el: <Element is={DemoContainer} label="Container" columns={1} canvas /> },
    { label: 'Section', icon: FiMaximize2, el: <Element is={DemoContainer} label="Section" columns={1} canvas /> },
    { label: 'Text', icon: FiType, el: <DemoText text={t('New text block — click to edit')} /> },
  ];

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-fg-muted">
          {t('Craft.js Blocks')}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => actions.history.undo()}
            className="p-1 rounded border border-border bg-surface text-fg-muted hover:text-fg disabled:opacity-30 cursor-pointer"
            title="Undo"
          >
            <FiRotateCcw className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={() => actions.history.redo()}
            className="p-1 rounded border border-border bg-surface text-fg-muted hover:text-fg disabled:opacity-30 cursor-pointer"
            title="Redo"
          >
            <FiRotateCw className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-1 gap-1.5">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              ref={(ref) => {
                if (ref) connectors.create(ref, tool.el);
              }}
              onClick={() => {
                const tree = query.parseReactElement(tool.el).toNodeTree();
                actions.addNodeTree(tree, 'ROOT');
              }}
              className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-border bg-surface hover:border-primary-border hover:bg-primary-soft/40 text-xs font-medium text-fg cursor-grab active:cursor-grabbing transition-colors"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>{t(tool.label)}</span>
              </span>
              <FiPlus className="w-3 h-3 text-fg-subtle shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

const VisualEditor: React.FC = () => {
  const { t } = useTranslation('common');
  return (
    <div className="w-full rounded-2xl border border-border bg-surface p-4 sm:p-5 text-fg">
      <Editor resolver={{ DemoRoot, DemoContainer, DemoColumn, DemoText }}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-3">
            <DemoToolbox />
          </div>
          <div className="lg:col-span-9 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-fg-muted">
              <span className="font-semibold uppercase tracking-wider">{t('Live Craft.js Canvas')}</span>
              <span>{t('Drag or click blocks to build')}</span>
            </div>
            <Frame>
              <Element is={DemoRoot} canvas>
                <Element is={DemoContainer} label="Row" columns={2} canvas />
                <Element is={DemoContainer} label="Columns" columns={3} canvas />
              </Element>
            </Frame>
          </div>
        </div>
      </Editor>
    </div>
  );
};

export default VisualEditor;
