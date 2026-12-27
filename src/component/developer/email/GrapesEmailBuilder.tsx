'use client';
import React, { useMemo } from 'react';
import { GrapesStudio } from 'src/lib/grapesjs/GrapesStudio';
import { GrapesStoredDocument } from 'src/lib/grapesjs/types';
import { sanitizeHtml } from 'src/lib/security/sanitizeHtml';

const DEFAULT_EMAIL_DOC: GrapesStoredDocument = {
  gjs: true,
  html: `<div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;"><div style="padding:20px 28px;background-color:#2563eb;color:#ffffff;"><div style="font-size:16px;font-weight:700;">{{institution_name}}</div><div style="font-size:12px;opacity:0.9;margin-top:2px;">{{header}}</div></div><h2 style="margin:0;padding:18px 28px 6px;font-size:18px;font-weight:700;color:#0f172a;">{{title}}</h2><p style="margin:0;padding:6px 28px 14px;font-size:14px;line-height:1.65;color:#334155;">Hello {{recipient_name}},<br /><br />{{body}}</p><div style="padding:8px 28px 18px;"><a href="{{action_url}}" style="display:inline-block;padding:10px 18px;border-radius:8px;background-color:#06b6d4;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;">Open Portal</a></div><div style="padding:16px 28px;background-color:#f8fafc;color:#64748b;font-size:12px;border-top:1px solid #e2e8f0;">{{footer}}</div></div>`,
  css: '',
};

function extractBodyAndCss(rawHtml?: string): GrapesStoredDocument {
  if (!rawHtml || !rawHtml.trim()) return DEFAULT_EMAIL_DOC;
  const styleMatch = rawHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
  const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  return {
    gjs: true,
    html: bodyMatch ? bodyMatch[1].trim() : rawHtml,
    css: styleMatch ? styleMatch[1].trim() : '',
  };
}

export function compileGrapesEmailToHtml(doc: GrapesStoredDocument): string {
  const safeBody = sanitizeHtml(doc.html || '');
  const safeCss = (doc.css || '').replace(/<\/style/gi, '');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />${safeCss ? `<style>${safeCss}</style>` : ''}</head><body style="margin:0;padding:24px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">${safeBody}</body></html>`;
}

export default function GrapesEmailBuilder({
  initialHtml,
  editorKey,
  onCompileHtml,
}: {
  initialHtml?: string;
  editorKey?: string | number;
  onCompileHtml: (html: string) => void;
}) {
  const initialData = useMemo(() => extractBodyAndCss(initialHtml), [initialHtml, editorKey]);

  return (
    <div className="border border-border rounded-xl overflow-hidden h-[580px] bg-bg">
      <GrapesStudio
        key={String(editorKey ?? 'new')}
        preset="email"
        data={initialData}
        onChange={(doc) => onCompileHtml(compileGrapesEmailToHtml(doc))}
        onSave={(doc) => onCompileHtml(compileGrapesEmailToHtml(doc))}
        saveLabel="Sync HTML"
      />
    </div>
  );
}
