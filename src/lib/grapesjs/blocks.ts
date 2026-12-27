import { BuilderBlockSpec } from './types';

export type GrapesStudioPreset = 'theme' | 'card' | 'document' | 'email';

export const THEME_ATOMIC_BLOCKS: BuilderBlockSpec[] = [
  // Layout
  {
    id: 'gjs-section',
    label: 'Section',
    category: 'Layout',
    content: `<section style="padding:48px 16px;width:100%;"><div style="max-width:1280px;margin:0 auto;padding:0 16px;"><p style="color:#64748b;font-size:13px;">Drop blocks into this section</p></div></section>`,
  },
  {
    id: 'gjs-container',
    label: 'Container',
    category: 'Layout',
    content: `<div style="max-width:1280px;margin:0 auto;padding:16px;width:100%;"></div>`,
  },
  {
    id: 'gjs-flex-row',
    label: 'Flex Row',
    category: 'Layout',
    content: `<div style="display:flex;flex-direction:row;flex-wrap:wrap;gap:12px;align-items:center;justify-content:flex-start;width:100%;padding:8px;"><div style="padding:12px;border:1px dashed #cbd5e1;border-radius:8px;min-width:120px;">Item 1</div><div style="padding:12px;border:1px dashed #cbd5e1;border-radius:8px;min-width:120px;">Item 2</div></div>`,
  },
  {
    id: 'gjs-flex-col',
    label: 'Flex Column',
    category: 'Layout',
    content: `<div style="display:flex;flex-direction:column;gap:12px;width:100%;padding:8px;"><div style="padding:12px;border:1px dashed #cbd5e1;border-radius:8px;">Row 1</div><div style="padding:12px;border:1px dashed #cbd5e1;border-radius:8px;">Row 2</div></div>`,
  },
  {
    id: 'gjs-grid-2',
    label: '2 Columns',
    category: 'Layout',
    content: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;width:100%;padding:8px;"><div style="padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;">Column 1</div><div style="padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;">Column 2</div></div>`,
  },
  {
    id: 'gjs-grid-3',
    label: '3 Columns',
    category: 'Layout',
    content: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;width:100%;padding:8px;"><div style="padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;">Card 1</div><div style="padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;">Card 2</div><div style="padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;">Card 3</div></div>`,
  },
  {
    id: 'gjs-divider',
    label: 'Divider',
    category: 'Layout',
    content: `<hr style="border:0;border-top:1px solid #e2e8f0;margin:20px 0;width:100%;" />`,
  },
  {
    id: 'gjs-spacer',
    label: 'Spacer',
    category: 'Layout',
    content: `<div style="height:28px;width:100%;" aria-hidden="true"></div>`,
  },

  // Content
  {
    id: 'gjs-heading',
    label: 'Heading',
    category: 'Content',
    content: `<h2 style="font-size:32px;font-weight:700;line-height:1.2;color:#0f172a;margin:0 0 8px 0;">Editable Heading</h2>`,
  },
  {
    id: 'gjs-text',
    label: 'Text',
    category: 'Content',
    content: `<p style="font-size:14px;line-height:1.6;color:#475569;margin:0;">Double-click to edit this paragraph directly on the canvas.</p>`,
  },
  {
    id: 'gjs-button',
    label: 'Button',
    category: 'Content',
    content: `<a href="#" style="display:inline-flex;align-items:center;justify-content:center;padding:10px 18px;border-radius:8px;background:#2563eb;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;white-space:nowrap;">Call to Action</a>`,
  },
  {
    id: 'gjs-link',
    label: 'Link',
    category: 'Content',
    content: `<a href="#" style="color:#2563eb;font-size:13px;font-weight:600;text-decoration:underline;">Read more →</a>`,
  },
  {
    id: 'gjs-badge',
    label: 'Badge',
    category: 'Content',
    content: `<span style="display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;">Badge</span>`,
  },
  {
    id: 'gjs-image',
    label: 'Image',
    category: 'Content',
    content: { type: 'image' },
  },

  // Dynamic Data
  {
    id: 'gjs-dynamic-list',
    label: 'Dynamic List',
    category: 'Dynamic Data',
    content: `<div data-gjs-dynamic-list="true" data-gjs-api-endpoint="home/notices" data-gjs-limit="6" data-gjs-sort="desc" data-gjs-layout-class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-gjs-item-class="rounded-xl border border-border bg-surface p-5 flex flex-col gap-2 min-w-0" data-gjs-empty-text="No records available." style="width:100%;"><div data-gjs-item-template="true" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;"><div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;background:#ffffff;display:flex;flex-direction:column;gap:6px;"><span data-gjs-bind-field="published_date" data-gjs-bind-formatter="date" style="font-size:11px;color:#64748b;">{{ item.published_date }}</span><h3 data-gjs-bind-field="title" style="font-size:15px;font-weight:600;color:#0f172a;margin:0;">{{ item.title }}</h3><a href="/notices/{{ item.slug }}" data-gjs-href-template="/notices/{{ item.slug }}" style="font-size:12px;font-weight:600;color:#2563eb;">View Notice →</a></div></div></div>`,
  },
  {
    id: 'gjs-dynamic-field',
    label: 'Dynamic Field',
    category: 'Dynamic Data',
    content: `<span data-gjs-bind-field="title" data-gjs-bind-fallback="Bound field" style="font-size:14px;color:#0f172a;">{{ item.title }}</span>`,
  },
  {
    id: 'gjs-notice-pdf',
    label: 'Notice PDF',
    category: 'Dynamic Data',
    content: `<div data-gjs-api-endpoint="home/notices/[slug]" data-gjs-bind-field="file_url" data-gjs-render-as="pdf" style="width:100%;padding:16px;border:1px dashed #cbd5e1;border-radius:12px;font-size:12px;color:#475569;">Attached PDF Preview ({{ data.file_url }})</div>`,
  },

  // Chrome
  {
    id: 'gjs-navbar',
    label: 'Navbar',
    category: 'Chrome',
    content: `<header style="position:sticky;top:0;z-index:40;width:100%;background:#ffffff;border-bottom:1px solid #e2e8f0;"><div style="max-width:1280px;margin:0 auto;padding:0 16px;height:64px;display:flex;align-items:center;justify-content:space-between;gap:12px;"><a href="/" data-gjs-site-brand="true" style="font-weight:700;font-size:16px;color:#0f172a;text-decoration:none;">Campus Portal</a><nav style="display:flex;align-items:center;gap:16px;font-size:13px;font-weight:600;"><a href="/" style="color:#334155;text-decoration:none;">Home</a><a href="/notices" style="color:#334155;text-decoration:none;">Notices</a><a href="/courses" style="color:#334155;text-decoration:none;">Courses</a><a href="/contact" style="color:#334155;text-decoration:none;">Contact</a></nav><div style="display:flex;align-items:center;gap:8px;"><a href="/pay" style="padding:7px 14px;border-radius:8px;background:#2563eb;color:#ffffff;font-size:12px;font-weight:600;text-decoration:none;">Pay Fees</a><button type="button" data-gjs-sidebar-toggle="true" style="padding:6px 10px;border:1px solid #e2e8f0;border-radius:8px;background:#fff;cursor:pointer;">☰</button></div></div></header>`,
  },
  {
    id: 'gjs-footer',
    label: 'Footer',
    category: 'Chrome',
    content: `<footer style="width:100%;background:#0f172a;color:#f8fafc;padding:40px 16px;"><div style="max-width:1280px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:24px;"><div><div data-gjs-site-brand="true" style="font-size:18px;font-weight:700;margin-bottom:8px;">Campus Portal</div><p style="font-size:12px;opacity:0.75;">Official digital academic portal.</p></div><div><h4 style="font-size:11px;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px;">Quick Links</h4><div style="display:flex;flex-direction:column;gap:6px;font-size:12px;"><a href="/notices" style="color:#cbd5e1;text-decoration:none;">Notices</a><a href="/events" style="color:#cbd5e1;text-decoration:none;">Events</a><a href="/admissions" style="color:#cbd5e1;text-decoration:none;">Admissions</a></div></div><div><h4 style="font-size:11px;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px;">Support</h4><div style="display:flex;flex-direction:column;gap:6px;font-size:12px;"><a href="/faqs" style="color:#cbd5e1;text-decoration:none;">FAQs</a><a href="/policies" style="color:#cbd5e1;text-decoration:none;">Policies</a><a href="/contact" style="color:#cbd5e1;text-decoration:none;">Contact</a></div></div></div></footer>`,
  },
];

export const CARD_DOC_BLOCKS: BuilderBlockSpec[] = [
  {
    id: 'gjs-card-frame',
    label: 'Card Frame',
    category: 'Card / Doc',
    content: `<div style="width:100%;border:1px solid #cbd5e1;border-radius:12px;padding:16px;background:#ffffff;display:flex;flex-direction:column;gap:8px;"></div>`,
  },
  {
    id: 'gjs-merge-text',
    label: 'Merge Text',
    category: 'Card / Doc',
    content: `<div style="font-size:13px;font-weight:600;color:#0f172a;">{{student_name}}</div>`,
  },
  {
    id: 'gjs-photo-box',
    label: 'Photo Box',
    category: 'Card / Doc',
    content: `<img src="/default-avatar.png" alt="Photo" style="width:72px;height:84px;object-fit:cover;border-radius:8px;border:1px solid #cbd5e1;" />`,
  },
  {
    id: 'gjs-qr-box',
    label: 'QR Code',
    category: 'Card / Doc',
    content: `<div data-gjs-qr="{{qr_code}}" style="width:64px;height:64px;border:1px solid #cbd5e1;display:flex;align-items:center;justify-content:center;font-size:10px;background:#ffffff;color:#334155;">QR</div>`,
  },
  {
    id: 'gjs-barcode-box',
    label: 'Barcode',
    category: 'Card / Doc',
    content: `<div data-gjs-barcode="{{barcode}}" style="height:30px;padding:2px 8px;border:1px solid #cbd5e1;display:inline-flex;align-items:center;font-family:monospace;font-size:10px;background:#ffffff;">||||| {{barcode}} |||||</div>`,
  },
  {
    id: 'gjs-signature-box',
    label: 'Signature',
    category: 'Card / Doc',
    content: `<div style="display:inline-flex;flex-direction:column;align-items:center;font-size:10px;color:#334155;"><div style="width:120px;border-bottom:1px solid #334155;height:20px;"></div><span>Authorized Signature</span></div>`,
  },
  ...THEME_ATOMIC_BLOCKS.slice(0, 13),
];

export const EMAIL_ATOMIC_BLOCKS: BuilderBlockSpec[] = [
  {
    id: 'gjs-email-header',
    label: 'Email Header',
    category: 'Email',
    content: `<div style="padding:20px 28px;background-color:#2563eb;color:#ffffff;"><div style="font-size:16px;font-weight:700;">{{institution_name}}</div><div style="font-size:12px;opacity:0.9;margin-top:2px;">{{header}}</div></div>`,
  },
  {
    id: 'gjs-email-heading',
    label: 'Heading',
    category: 'Email',
    content: `<h2 style="margin:0;padding:18px 28px 6px;font-size:18px;font-weight:700;color:#0f172a;">{{title}}</h2>`,
  },
  {
    id: 'gjs-email-text',
    label: 'Paragraph',
    category: 'Email',
    content: `<p style="margin:0;padding:6px 28px 14px;font-size:14px;line-height:1.65;color:#334155;">Hello {{recipient_name}},<br /><br />{{body}}</p>`,
  },
  {
    id: 'gjs-email-button',
    label: 'CTA Button',
    category: 'Email',
    content: `<div style="padding:8px 28px 18px;"><a href="{{action_url}}" style="display:inline-block;padding:10px 18px;border-radius:8px;background-color:#06b6d4;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;">Open Portal</a></div>`,
  },
  {
    id: 'gjs-email-divider',
    label: 'Divider',
    category: 'Email',
    content: `<div style="padding:6px 28px;"><hr style="border:0;border-top:1px solid #e2e8f0;margin:0;" /></div>`,
  },
  {
    id: 'gjs-email-spacer',
    label: 'Spacer',
    category: 'Email',
    content: `<div style="height:16px;line-height:0;font-size:0;">&nbsp;</div>`,
  },
  {
    id: 'gjs-email-footer',
    label: 'Footer',
    category: 'Email',
    content: `<div style="padding:16px 28px;background-color:#f8fafc;color:#64748b;font-size:12px;border-top:1px solid #e2e8f0;">{{footer}}</div>`,
  },
];

export function getBlocksForPreset(preset: GrapesStudioPreset): BuilderBlockSpec[] {
  if (preset === 'email') return EMAIL_ATOMIC_BLOCKS;
  if (preset === 'card' || preset === 'document') return CARD_DOC_BLOCKS;
  return THEME_ATOMIC_BLOCKS;
}
