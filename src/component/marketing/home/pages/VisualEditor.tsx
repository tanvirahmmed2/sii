'use client';
import React, { useMemo } from 'react';
import { GrapesStudio } from 'src/lib/grapesjs/GrapesStudio';
import { GrapesStoredDocument } from 'src/lib/grapesjs/types';

const DEMO_DOC: GrapesStoredDocument = {
  gjs: true,
  html: `<section style="padding:32px 20px;max-width:1000px;margin:0 auto;"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;"><div style="padding:20px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;"><h2 style="margin:0 0 8px 0;font-size:22px;font-weight:700;color:#0f172a;">Drag & Drop with GrapesJS</h2><p style="margin:0;font-size:13px;line-height:1.6;color:#475569;">Select any block to style typography, spacing, flex/grid, and responsive breakpoints live.</p></div><div style="padding:20px;border:1px dashed #cbd5e1;border-radius:12px;background:#f8fafc;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:12px;">Drop a block here</div></div></section>`,
  css: '',
};

const VisualEditor: React.FC = () => {
  const initialData = useMemo(() => DEMO_DOC, []);
  return (
    <div className="w-full rounded-2xl border border-border bg-surface overflow-hidden text-fg h-[600px]">
      <GrapesStudio preset="theme" data={initialData} />
    </div>
  );
};

export default VisualEditor;
