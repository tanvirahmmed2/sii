'use client';
import React, { useMemo } from 'react';
import { CraftStudio } from 'src/lib/craft/CraftStudio';
import { Config, CraftSerializedNodes } from 'src/lib/craft/types';
import { sanitizeSafeUrl } from 'src/lib/themes/validation';

const EMAIL_PRIMITIVES: Config = {
  root: {
    label: 'Email Body',
    render: ({ children }: any) => (
      <div className="w-full max-w-[600px] mx-auto bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
        {children}
      </div>
    ),
  },
  categories: {
    email: {
      title: 'Email Atomic Blocks',
      components: ['EmailHeader', 'EmailHeading', 'EmailText', 'EmailButton', 'EmailDivider', 'EmailSpacer', 'EmailFooter'],
    },
  },
  components: {
    EmailHeader: {
      label: 'Header Banner',
      fields: {
        title: { type: 'text', label: 'Header Title' },
        subtitle: { type: 'text', label: 'Subtitle' },
        bgColor: { type: 'text', label: 'Background Hex' },
        textColor: { type: 'text', label: 'Text Hex' },
        align: {
          type: 'radio',
          label: 'Align',
          options: [
            { label: 'Left', value: 'left' },
            { label: 'Center', value: 'center' },
          ],
        },
      },
      defaultProps: {
        title: '{{institution_name}}',
        subtitle: '{{header}}',
        bgColor: '{{primary_color}}',
        textColor: '#ffffff',
        align: 'left',
      },
      render: ({ title, subtitle, bgColor, textColor, align }: any) => (
        <div
          style={{
            backgroundColor: bgColor === '{{primary_color}}' ? '#2563EB' : bgColor,
            color: textColor || '#ffffff',
            textAlign: align || 'left',
            padding: '20px 28px',
          }}
        >
          <div style={{ fontSize: 16, fontWeight: 700 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 12, opacity: 0.9, marginTop: 2 }}>{subtitle}</div>}
        </div>
      ),
    },
    EmailHeading: {
      label: 'Heading',
      fields: {
        text: { type: 'text', label: 'Heading Text' },
        color: { type: 'text', label: 'Color' },
        fontSize: { type: 'number', label: 'Font Size (px)' },
      },
      defaultProps: { text: '{{title}}', color: '#0f172a', fontSize: 18 },
      render: ({ text, color, fontSize }: any) => (
        <div style={{ padding: '14px 28px 6px', fontSize: `${Number(fontSize || 18)}px`, fontWeight: 700, color: color || '#0f172a' }}>
          {text}
        </div>
      ),
    },
    EmailText: {
      label: 'Text Paragraph',
      fields: {
        text: { type: 'textarea', label: 'Body Text' },
        color: { type: 'text', label: 'Color' },
        fontSize: { type: 'number', label: 'Font Size (px)' },
      },
      defaultProps: { text: 'Hello {{recipient_name}},\n\n{{body}}', color: '#334155', fontSize: 14 },
      render: ({ text, color, fontSize }: any) => (
        <div style={{ padding: '6px 28px 14px', fontSize: `${Number(fontSize || 14)}px`, lineHeight: 1.65, color: color || '#334155', whiteSpace: 'pre-line' }}>
          {text}
        </div>
      ),
    },
    EmailButton: {
      label: 'CTA Button',
      fields: {
        label: { type: 'text', label: 'Label' },
        href: { type: 'text', label: 'URL' },
        bgColor: { type: 'text', label: 'Button Color' },
        textColor: { type: 'text', label: 'Text Color' },
      },
      defaultProps: { label: 'Open Portal', href: '{{action_url}}', bgColor: '{{accent_color}}', textColor: '#ffffff' },
      render: ({ label, bgColor, textColor }: any) => (
        <div style={{ padding: '8px 28px 18px' }}>
          <span style={{ display: 'inline-block', padding: '10px 18px', borderRadius: 8, backgroundColor: bgColor === '{{accent_color}}' ? '#06B6D4' : bgColor, color: textColor || '#ffffff', fontSize: 13, fontWeight: 600 }}>
            {label}
          </span>
        </div>
      ),
    },
    EmailDivider: {
      label: 'Divider',
      fields: { color: { type: 'text', label: 'Color' } },
      defaultProps: { color: '#e2e8f0' },
      render: ({ color }: any) => (
        <div style={{ padding: '6px 28px' }}>
          <hr style={{ border: 0, borderTop: `1px solid ${color || '#e2e8f0'}` }} />
        </div>
      ),
    },
    EmailSpacer: {
      label: 'Spacer',
      fields: { heightPx: { type: 'number', label: 'Height (px)' } },
      defaultProps: { heightPx: 16 },
      render: ({ heightPx }: any) => <div style={{ height: `${Math.max(4, Number(heightPx || 16))}px` }} />,
    },
    EmailFooter: {
      label: 'Footer',
      fields: {
        text: { type: 'textarea', label: 'Footer Text' },
        bgColor: { type: 'text', label: 'Background Hex' },
        textColor: { type: 'text', label: 'Text Hex' },
      },
      defaultProps: { text: '{{footer}}', bgColor: '#f8fafc', textColor: '#64748b' },
      render: ({ text, bgColor, textColor }: any) => (
        <div style={{ padding: '16px 28px', backgroundColor: bgColor || '#f8fafc', color: textColor || '#64748b', fontSize: 12, borderTop: '1px solid #e2e8f0' }}>
          {text}
        </div>
      ),
    },
  },
};

function escapeAttr(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Compiles serialized Craft.js email nodes into table-based email-client-safe HTML.
 */
export function compileCraftEmailToHtml(nodes: CraftSerializedNodes): string {
  const rootIds = nodes?.ROOT?.nodes || [];
  const rowsHtml: string[] = [];

  for (const id of rootIds) {
    const node = nodes[id];
    if (!node) continue;
    const type = node.type?.resolvedName;
    const p = node.props || {};

    if (type === 'EmailHeader') {
      rowsHtml.push(
        `<tr><td style="padding:20px 28px;background-color:${escapeAttr(p.bgColor || '{{primary_color}}')};color:${escapeAttr(p.textColor || '#ffffff')};text-align:${escapeAttr(p.align || 'left')};">` +
          `<div style="font-size:16px;font-weight:700;">${escapeText(p.title || '{{institution_name}}')}</div>` +
          (p.subtitle ? `<div style="font-size:12px;opacity:0.9;margin-top:2px;">${escapeText(p.subtitle)}</div>` : '') +
        `</td></tr>`
      );
    } else if (type === 'EmailHeading') {
      rowsHtml.push(
        `<tr><td style="padding:18px 28px 6px;font-size:${Number(p.fontSize || 18)}px;font-weight:700;color:${escapeAttr(p.color || '#0f172a')};">${escapeText(p.text || '{{title}}')}</td></tr>`
      );
    } else if (type === 'EmailText') {
      rowsHtml.push(
        `<tr><td style="padding:6px 28px 14px;font-size:${Number(p.fontSize || 14)}px;line-height:1.65;color:${escapeAttr(p.color || '#334155')};">${escapeText(p.text || '{{body}}').replace(/\n/g, '<br />')}</td></tr>`
      );
    } else if (type === 'EmailButton') {
      const safeHref = p.href === '{{action_url}}' ? '{{action_url}}' : sanitizeSafeUrl(p.href, '#');
      rowsHtml.push(
        `<tr><td style="padding:8px 28px 18px;"><a href="${escapeAttr(safeHref)}" style="display:inline-block;padding:10px 18px;border-radius:8px;background-color:${escapeAttr(p.bgColor || '{{accent_color}}')};color:${escapeAttr(p.textColor || '#ffffff')};font-size:13px;font-weight:600;text-decoration:none;">${escapeText(p.label || 'Open Portal')}</a></td></tr>`
      );
    } else if (type === 'EmailDivider') {
      rowsHtml.push(
        `<tr><td style="padding:6px 28px;"><hr style="border:0;border-top:1px solid ${escapeAttr(p.color || '#e2e8f0')};margin:0;" /></td></tr>`
      );
    } else if (type === 'EmailSpacer') {
      rowsHtml.push(`<tr><td style="height:${Math.max(4, Number(p.heightPx || 16))}px;line-height:0;font-size:0;">&nbsp;</td></tr>`);
    } else if (type === 'EmailFooter') {
      rowsHtml.push(
        `<tr><td style="padding:16px 28px;background-color:${escapeAttr(p.bgColor || '#f8fafc')};color:${escapeAttr(p.textColor || '#64748b')};font-size:12px;border-top:1px solid #e2e8f0;">${escapeText(p.text || '{{footer}}')}</td></tr>`
      );
    }
  }

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head><body style="margin:0;padding:24px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">${rowsHtml.join('')}</table></body></html>`;
}

const DEFAULT_EMAIL_CRAFT_TREE: CraftSerializedNodes = {
  ROOT: {
    type: { resolvedName: 'CraftRootContainer' },
    isCanvas: true,
    props: {},
    displayName: 'Email Body',
    custom: {},
    hidden: false,
    nodes: ['eh_1', 'ehd_2', 'et_3', 'eb_4', 'ef_5'],
    linkedNodes: {},
    parent: null,
  },
  eh_1: { type: { resolvedName: 'EmailHeader' }, isCanvas: false, props: { title: '{{institution_name}}', subtitle: '{{header}}', bgColor: '{{primary_color}}', textColor: '#ffffff', align: 'left' }, displayName: 'Header Banner', custom: {}, hidden: false, nodes: [], linkedNodes: {}, parent: 'ROOT' },
  ehd_2: { type: { resolvedName: 'EmailHeading' }, isCanvas: false, props: { text: '{{title}}', color: '#0f172a', fontSize: 18 }, displayName: 'Heading', custom: {}, hidden: false, nodes: [], linkedNodes: {}, parent: 'ROOT' },
  et_3: { type: { resolvedName: 'EmailText' }, isCanvas: false, props: { text: 'Hello {{recipient_name}},\n\n{{body}}', color: '#334155', fontSize: 14 }, displayName: 'Text Paragraph', custom: {}, hidden: false, nodes: [], linkedNodes: {}, parent: 'ROOT' },
  eb_4: { type: { resolvedName: 'EmailButton' }, isCanvas: false, props: { label: 'Open Portal', href: '{{action_url}}', bgColor: '{{accent_color}}', textColor: '#ffffff' }, displayName: 'CTA Button', custom: {}, hidden: false, nodes: [], linkedNodes: {}, parent: 'ROOT' },
  ef_5: { type: { resolvedName: 'EmailFooter' }, isCanvas: false, props: { text: '{{footer}}', bgColor: '#f8fafc', textColor: '#64748b' }, displayName: 'Footer', custom: {}, hidden: false, nodes: [], linkedNodes: {}, parent: 'ROOT' },
};

export default function CraftEmailBuilder({
  onCompileHtml,
}: {
  onCompileHtml: (html: string) => void;
}) {
  const initialData = useMemo(() => DEFAULT_EMAIL_CRAFT_TREE, []);

  return (
    <div className="border border-border rounded-xl overflow-hidden h-[520px] bg-bg">
      <CraftStudio
        config={EMAIL_PRIMITIVES}
        data={initialData}
        onChange={(tree) => {
          onCompileHtml(compileCraftEmailToHtml(tree));
        }}
        onSave={(tree) => {
          onCompileHtml(compileCraftEmailToHtml(tree));
        }}
        saveLabel="Sync HTML"
      />
    </div>
  );
}
