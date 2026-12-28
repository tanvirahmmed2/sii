import type { GrapesStoredDocument } from 'src/lib/grapesjs/types';

export type SimpleLayoutVariant =
  | 'top-bar'
  | 'clean-line'
  | 'left-stripe'
  | 'double-frame'
  | 'split-header'
  | 'bottom-band';

export interface SimpleStylePreset {
  index: number;
  slug: string;
  label: string;
  primary: string;
  accent: string;
  tint: string;
  border: string;
  ink: string;
  muted: string;
  font: 'sans' | 'serif';
  layout: SimpleLayoutVariant;
  radiusMm: number;
}

export const SIMPLE_STYLE_PRESETS: SimpleStylePreset[] = [
  { index: 1, slug: 'classic-navy', label: 'Classic Navy', primary: '#1e3a8a', accent: '#0284c7', tint: '#f0f7ff', border: '#cbd5e1', ink: '#0f172a', muted: '#475569', font: 'sans', layout: 'top-bar', radiusMm: 2 },
  { index: 2, slug: 'slate-minimal', label: 'Slate Minimal', primary: '#1e293b', accent: '#475569', tint: '#f8fafc', border: '#cbd5e1', ink: '#0f172a', muted: '#64748b', font: 'sans', layout: 'clean-line', radiusMm: 1.5 },
  { index: 3, slug: 'emerald-crest', label: 'Emerald Crest', primary: '#065f46', accent: '#059669', tint: '#ecfdf5', border: '#a7f3d0', ink: '#064e3b', muted: '#475569', font: 'sans', layout: 'top-bar', radiusMm: 2 },
  { index: 4, slug: 'royal-indigo', label: 'Royal Indigo', primary: '#312e81', accent: '#4f46e5', tint: '#eef2ff', border: '#c7d2fe', ink: '#1e1b4b', muted: '#475569', font: 'sans', layout: 'left-stripe', radiusMm: 2 },
  { index: 5, slug: 'oxford-crimson', label: 'Oxford Crimson', primary: '#7f1d1d', accent: '#b45309', tint: '#fef2f2', border: '#fecaca', ink: '#1f2937', muted: '#57534e', font: 'serif', layout: 'double-frame', radiusMm: 1 },
  { index: 6, slug: 'nordic-teal', label: 'Nordic Teal', primary: '#115e59', accent: '#0d9488', tint: '#f0fdfa', border: '#99f6e4', ink: '#134e4a', muted: '#475569', font: 'sans', layout: 'clean-line', radiusMm: 2 },
  { index: 7, slug: 'monochrome-ink', label: 'Monochrome Ink', primary: '#0f172a', accent: '#334155', tint: '#f4f4f5', border: '#d4d4d8', ink: '#09090b', muted: '#52525b', font: 'serif', layout: 'double-frame', radiusMm: 0.5 },
  { index: 8, slug: 'amber-heritage', label: 'Amber Heritage', primary: '#1e293b', accent: '#d97706', tint: '#fffbeb', border: '#fde68a', ink: '#0f172a', muted: '#475569', font: 'serif', layout: 'bottom-band', radiusMm: 1.5 },
  { index: 9, slug: 'cobalt-modern', label: 'Cobalt Modern', primary: '#1d4ed8', accent: '#2563eb', tint: '#eff6ff', border: '#bfdbfe', ink: '#0f172a', muted: '#475569', font: 'sans', layout: 'split-header', radiusMm: 2.5 },
  { index: 10, slug: 'forest-scholar', label: 'Forest Scholar', primary: '#14532d', accent: '#4d7c0f', tint: '#f0fdf4', border: '#bbf7d0', ink: '#14532d', muted: '#475569', font: 'serif', layout: 'left-stripe', radiusMm: 1.5 },
  { index: 11, slug: 'steel-blue', label: 'Steel Blue', primary: '#0c4a6e', accent: '#0284c7', tint: '#f0f9ff', border: '#bae6fd', ink: '#0c4a6e', muted: '#475569', font: 'sans', layout: 'top-bar', radiusMm: 2 },
  { index: 12, slug: 'plum-academic', label: 'Plum Academic', primary: '#581c87', accent: '#7e22ce', tint: '#faf5ff', border: '#e9d5ff', ink: '#2e1065', muted: '#475569', font: 'sans', layout: 'split-header', radiusMm: 2 },
  { index: 13, slug: 'graphite-edge', label: 'Graphite Edge', primary: '#27272a', accent: '#52525b', tint: '#f4f4f5', border: '#d4d4d8', ink: '#18181b', muted: '#52525b', font: 'sans', layout: 'left-stripe', radiusMm: 1.5 },
  { index: 14, slug: 'burgundy-classic', label: 'Burgundy Classic', primary: '#881337', accent: '#be123c', tint: '#fff1f2', border: '#fecdd3', ink: '#1f2937', muted: '#57534e', font: 'serif', layout: 'double-frame', radiusMm: 1 },
  { index: 15, slug: 'horizon-blue', label: 'Horizon Blue', primary: '#0369a1', accent: '#0ea5e9', tint: '#f0f9ff', border: '#bae6fd', ink: '#0f172a', muted: '#475569', font: 'sans', layout: 'bottom-band', radiusMm: 2 },
  { index: 16, slug: 'pine-gold', label: 'Pine & Gold', primary: '#064e3b', accent: '#a16207', tint: '#f7fee7', border: '#d9f99d', ink: '#064e3b', muted: '#475569', font: 'serif', layout: 'double-frame', radiusMm: 1 },
  { index: 17, slug: 'warm-charcoal', label: 'Warm Charcoal', primary: '#292524', accent: '#c2410c', tint: '#fff7ed', border: '#fed7aa', ink: '#1c1917', muted: '#57534e', font: 'sans', layout: 'clean-line', radiusMm: 1.5 },
  { index: 18, slug: 'deep-violet', label: 'Deep Violet', primary: '#4c1d95', accent: '#6d28d9', tint: '#f5f3ff', border: '#ddd6fe', ink: '#1e1b4b', muted: '#475569', font: 'sans', layout: 'top-bar', radiusMm: 2 },
  { index: 19, slug: 'harbor-slate', label: 'Harbor Slate', primary: '#334155', accent: '#0e7490', tint: '#ecfeff', border: '#a5f3fc', ink: '#0f172a', muted: '#475569', font: 'sans', layout: 'split-header', radiusMm: 2 },
  { index: 20, slug: 'campus-orange', label: 'Campus Orange', primary: '#c2410c', accent: '#1e293b', tint: '#fff7ed', border: '#fdba74', ink: '#1c1917', muted: '#475569', font: 'sans', layout: 'bottom-band', radiusMm: 1.5 },
];

function fontStack(font: 'sans' | 'serif'): string {
  return font === 'serif'
    ? "Georgia,'Times New Roman',Times,serif"
    : "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
}

interface IdCardSpec {
  badge: string;
  orgTag: string;
  subTag: string;
  logoTag: string;
  photoTag: string;
  nameTag: string;
  roleTag: string;
  frontRows: Array<[string, string]>;
  backRows: Array<[string, string]>;
  rules: string;
  emergencyTag: string;
  signatory: string;
}

function getIdCardSpec(taskKey: string): IdCardSpec {
  if (taskKey === 'teacher_id') {
    return {
      badge: 'FACULTY ID',
      orgTag: '{{institution_name}}',
      subTag: '{{institution_address}}',
      logoTag: '{{institution_logo}}',
      photoTag: '{{teacher_photo}}',
      nameTag: '{{teacher_name}}',
      roleTag: '{{designation}}',
      frontRows: [['Emp ID', '{{teacher_id}}'], ['Dept', '{{department_name}}'], ['Blood', '{{blood_group}}'], ['Phone', '{{phone}}']],
      backRows: [['Emp ID', '{{teacher_id}}'], ['Blood Group', '{{blood_group}}'], ['Email', '{{email}}'], ['Valid Upto', '{{valid_upto}}']],
      rules: 'Property of the institution. Carry visibly on campus premises.',
      emergencyTag: '{{emergency_contact}}',
      signatory: 'Principal',
    };
  }
  if (taskKey === 'officer_id') {
    return {
      badge: 'OFFICER ID',
      orgTag: '{{institution_name}}',
      subTag: '{{institution_address}}',
      logoTag: '{{institution_logo}}',
      photoTag: '{{officer_photo}}',
      nameTag: '{{officer_name}}',
      roleTag: '{{designation}}',
      frontRows: [['ID No', '{{officer_id}}'], ['Office', '{{department_name}}'], ['Blood', '{{blood_group}}'], ['Phone', '{{phone}}']],
      backRows: [['Officer ID', '{{officer_id}}'], ['Blood Group', '{{blood_group}}'], ['Email', '{{email}}'], ['Valid Upto', '{{valid_upto}}']],
      rules: 'Official administrative pass. Report loss to the Registrar office.',
      emergencyTag: '{{emergency_contact}}',
      signatory: 'Registrar',
    };
  }
  if (taskKey === 'developer_id') {
    return {
      badge: 'DEVELOPER',
      orgTag: '{{company_name}}',
      subTag: '{{website_url}}',
      logoTag: '{{company_logo}}',
      photoTag: '{{developer_photo}}',
      nameTag: '{{developer_name}}',
      roleTag: '{{role_name}}',
      frontRows: [['Dev ID', '{{developer_id}}'], ['Card No', '{{card_number}}'], ['Team', '{{department}}'], ['Phone', '{{phone}}']],
      backRows: [['Card No', '{{card_number}}'], ['Joined', '{{joining_date}}'], ['Email', '{{email}}'], ['Valid Upto', '{{valid_upto}}']],
      rules: 'Authorized platform engineering pass. Non-transferable.',
      emergencyTag: '{{phone}}',
      signatory: 'Chief Executive Officer',
    };
  }
  if (taskKey === 'club_member_card') {
    return {
      badge: 'CLUB MEMBER',
      orgTag: '{{club_name}}',
      subTag: '{{institution_name}}',
      logoTag: '{{institution_logo}}',
      photoTag: '{{student_photo}}',
      nameTag: '{{student_name}}',
      roleTag: '{{member_role}}',
      frontRows: [['Member ID', '{{member_id}}'], ['Class', '{{class_name}}'], ['Roll', '{{roll_no}}'], ['Valid', '{{valid_upto}}']],
      backRows: [['Member ID', '{{member_id}}'], ['Club', '{{club_name}}'], ['Issued', '{{issue_date}}'], ['Valid Upto', '{{valid_upto}}']],
      rules: 'Valid for official club events, workshops, and campus activities.',
      emergencyTag: '{{phone}}',
      signatory: 'Club Moderator',
    };
  }
  return {
    badge: 'STUDENT ID',
    orgTag: '{{institution_name}}',
    subTag: '{{institution_address}}',
    logoTag: '{{institution_logo}}',
    photoTag: '{{student_photo}}',
    nameTag: '{{student_name}}',
    roleTag: '{{class_name}} • {{section_name}}',
    frontRows: [['Student ID', '{{student_id}}'], ['Roll No', '{{roll_no}}'], ['Session', '{{session_name}}'], ['Blood', '{{blood_group}}']],
    backRows: [['Student ID', '{{student_id}}'], ['Guardian', '{{guardian_name}}'], ['Blood Group', '{{blood_group}}'], ['Valid Upto', '{{valid_upto}}']],
    rules: 'Non-transferable card. Present upon request by campus authorities.',
    emergencyTag: '{{emergency_contact}}',
    signatory: 'Principal',
  };
}

function buildIdCardFront(taskKey: string, p: SimpleStylePreset): GrapesStoredDocument {
  const s = getIdCardSpec(taskKey);
  const f = fontStack(p.font);
  const rowsHtml = s.frontRows
    .map(
      ([lbl, val]) =>
        `<div style="display:flex;justify-content:space-between;gap:3px;font-size:6.4px;line-height:1.25;border-bottom:0.5px solid #e2e8f0;padding:0.9px 0;"><span style="color:${p.muted};font-weight:600;white-space:nowrap;">${lbl}</span><span style="color:${p.ink};font-weight:700;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${val}</span></div>`
    )
    .join('');

  const frameBorder = p.layout === 'double-frame' ? `1.5px double ${p.primary}` : `0.6px solid ${p.border}`;
  const isLeftStripe = p.layout === 'left-stripe';
  const isCleanLine = p.layout === 'clean-line';
  const isSplit = p.layout === 'split-header';
  const isBottom = p.layout === 'bottom-band';

  const headerHtml = isCleanLine
    ? `<div style="padding:2.2mm 3.5mm 1.6mm;border-bottom:1.5px solid ${p.primary};display:flex;align-items:center;justify-content:space-between;gap:2mm;background:#ffffff;">
    <div style="display:flex;align-items:center;gap:2mm;min-width:0;">
      <img src="${s.logoTag}" alt="Logo" data-role="logo" style="width:7mm;height:7mm;object-fit:contain;flex-shrink:0;" />
      <div style="min-width:0;">
        <div style="font-size:7.8px;font-weight:800;color:${p.primary};line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.orgTag}</div>
        <div style="font-size:5.3px;color:${p.muted};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.subTag}</div>
      </div>
    </div>
    <span style="border:0.8px solid ${p.accent};color:${p.accent};font-size:4.9px;font-weight:800;letter-spacing:0.06em;padding:0.7mm 1.8mm;border-radius:1mm;white-space:nowrap;flex-shrink:0;">${s.badge}</span>
  </div>`
    : isSplit
      ? `<div style="display:flex;align-items:stretch;border-bottom:0.8px solid ${p.border};">
    <div style="flex:1;background:${p.tint};padding:2mm 3mm;display:flex;align-items:center;gap:1.8mm;min-width:0;">
      <img src="${s.logoTag}" alt="Logo" data-role="logo" style="width:6.8mm;height:6.8mm;object-fit:contain;flex-shrink:0;" />
      <div style="min-width:0;">
        <div style="font-size:7.6px;font-weight:800;color:${p.primary};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.orgTag}</div>
        <div style="font-size:5.1px;color:${p.muted};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.subTag}</div>
      </div>
    </div>
    <div style="background:${p.primary};color:#ffffff;padding:2mm 2.8mm;display:flex;align-items:center;justify-content:center;font-size:5px;font-weight:800;letter-spacing:0.05em;white-space:nowrap;">${s.badge}</div>
  </div>`
      : `<div style="background:${isBottom ? '#ffffff' : p.primary};color:${isBottom ? p.primary : '#ffffff'};padding:2.2mm 3.5mm;border-bottom:${isBottom ? `1px solid ${p.border}` : 'none'};display:flex;align-items:center;justify-content:space-between;gap:2mm;">
    <div style="display:flex;align-items:center;gap:2mm;min-width:0;">
      <img src="${s.logoTag}" alt="Logo" data-role="logo" style="width:7.2mm;height:7.2mm;border-radius:1.2mm;background:#ffffff;padding:0.4mm;object-fit:contain;flex-shrink:0;" />
      <div style="min-width:0;">
        <div style="font-size:7.9px;font-weight:800;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.orgTag}</div>
        <div style="font-size:5.3px;opacity:0.85;margin-top:0.3mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.subTag}</div>
      </div>
    </div>
    <span style="background:${p.accent};color:#ffffff;font-size:4.9px;font-weight:800;letter-spacing:0.06em;padding:0.7mm 1.8mm;border-radius:1mm;white-space:nowrap;flex-shrink:0;">${s.badge}</span>
  </div>`;

  const footerBg = isBottom ? p.primary : p.tint;
  const footerColor = isBottom ? '#ffffff' : p.muted;
  const innerHtml = `<div style="flex:1;display:flex;flex-direction:column;min-width:0;min-height:0;">
  ${headerHtml}
  <div style="flex:1;display:flex;gap:3mm;padding:2.6mm 3.5mm;align-items:center;min-height:0;background:#ffffff;">
    <div style="width:17.5mm;height:21.5mm;border-radius:1.5mm;border:1.1px solid ${p.accent};overflow:hidden;flex-shrink:0;background:${p.tint};">
      <img src="${s.photoTag}" alt="Photo" data-role="photo" style="width:100%;height:100%;object-fit:cover;display:block;" />
    </div>
    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:0.7mm;">
      <div style="font-size:8.8px;font-weight:800;color:${p.ink};line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.nameTag}</div>
      <div style="font-size:6px;font-weight:700;color:${p.accent};text-transform:uppercase;letter-spacing:0.04em;margin-bottom:0.5mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.roleTag}</div>
      ${rowsHtml}
    </div>
  </div>
  <div style="padding:1.3mm 3.5mm;background:${footerBg};border-top:0.5px solid ${p.border};display:flex;align-items:flex-end;justify-content:space-between;gap:2mm;">
    <div data-gjs-barcode="{{barcode}}" style="height:4.4mm;padding:0 1.4mm;border:0.5px solid ${p.border};background:#ffffff;display:inline-flex;align-items:center;font-family:monospace;font-size:4.8px;color:${p.ink};">|||| {{card_number}} ||||</div>
    <div style="text-align:center;">
      <div style="width:19mm;border-bottom:0.6px solid ${footerColor};height:2.8mm;"></div>
      <div style="font-size:4.8px;font-weight:700;color:${footerColor};margin-top:0.25mm;">${s.signatory}</div>
    </div>
  </div>
</div>`;

  const body = isLeftStripe
    ? `<div style="width:3.5mm;background:${p.primary};flex-shrink:0;"></div>${innerHtml}`
    : innerHtml;

  return {
    gjs: true,
    html: `<div data-print-frame="true" style="width:86mm;height:54mm;background:#ffffff;border:${frameBorder};border-radius:${p.radiusMm}mm;overflow:hidden;display:flex;flex-direction:${isLeftStripe ? 'row' : 'column'};font-family:${f};box-sizing:border-box;">${body}</div>`,
    css: '',
  };
}

function buildIdCardBack(taskKey: string, p: SimpleStylePreset): GrapesStoredDocument {
  const s = getIdCardSpec(taskKey);
  const f = fontStack(p.font);
  const rowsHtml = s.backRows
    .map(
      ([lbl, val]) =>
        `<div style="display:flex;justify-content:space-between;gap:3px;font-size:6.2px;border-bottom:0.5px solid #e2e8f0;padding:1px 0;"><span style="color:${p.muted};font-weight:600;white-space:nowrap;">${lbl}</span><span style="color:${p.ink};font-weight:700;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${val}</span></div>`
    )
    .join('');

  return {
    gjs: true,
    html: `<div data-print-frame="true" style="width:86mm;height:54mm;background:#ffffff;border:${p.layout === 'double-frame' ? `1.5px double ${p.primary}` : `0.6px solid ${p.border}`};border-radius:${p.radiusMm}mm;overflow:hidden;display:flex;flex-direction:column;font-family:${f};box-sizing:border-box;">
  <div style="background:${p.layout === 'clean-line' ? p.tint : p.primary};color:${p.layout === 'clean-line' ? p.primary : '#ffffff'};border-bottom:${p.layout === 'clean-line' ? `1px solid ${p.primary}` : 'none'};padding:1.8mm 3.5mm;font-size:6.1px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;text-align:center;">Verification &amp; Return Instructions</div>
  <div style="flex:1;display:flex;gap:3mm;padding:2.6mm 3.5mm;align-items:center;">
    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:1mm;">
      ${rowsHtml}
      <p style="margin:1mm 0 0;font-size:5.3px;line-height:1.35;color:${p.muted};">${s.rules}</p>
      <div style="margin-top:0.6mm;font-size:5.4px;font-weight:700;color:${p.accent};">Emergency: ${s.emergencyTag}</div>
    </div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:0.7mm;flex-shrink:0;">
      <div data-gjs-qr="{{qr_code}}" style="width:15.5mm;height:15.5mm;border:0.8px solid ${p.primary};border-radius:1mm;display:flex;align-items:center;justify-content:center;font-size:5.5px;font-weight:700;color:${p.primary};background:#ffffff;">QR</div>
      <span style="font-size:4.6px;color:${p.muted};font-weight:600;">Scan to Verify</span>
    </div>
  </div>
  <div style="padding:1.5mm 3.5mm;background:${p.layout === 'clean-line' ? p.tint : p.primary};color:${p.layout === 'clean-line' ? p.ink : '#ffffff'};border-top:${p.layout === 'clean-line' ? `0.6px solid ${p.border}` : 'none'};font-size:5.1px;text-align:center;">If found, return to ${s.orgTag}</div>
</div>`,
    css: '',
  };
}

function buildCertificateGjs(p: SimpleStylePreset): GrapesStoredDocument {
  const f = fontStack(p.font);
  const outerPad = p.layout === 'double-frame' ? '9mm' : '10mm';
  const borderCss = p.layout === 'double-frame'
    ? `4px double ${p.primary}`
    : p.layout === 'clean-line'
      ? `1.5px solid ${p.border}`
      : `2px solid ${p.primary}`;
  const headerBand = p.layout === 'top-bar' || p.layout === 'split-header'
    ? `<div style="background:${p.primary};color:#ffffff;padding:5mm 8mm;display:flex;align-items:center;justify-content:space-between;gap:5mm;">
      <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:16mm;height:16mm;background:#ffffff;padding:1mm;border-radius:2mm;object-fit:contain;" />
      <div style="text-align:center;flex:1;">
        <div style="font-size:20px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;">{{institution_name}}</div>
        <div style="font-size:10.5px;opacity:0.88;margin-top:2px;">{{institution_address}}</div>
      </div>
      <div style="text-align:right;font-family:monospace;font-size:9.5px;opacity:0.9;">
        <div>No: <strong>{{certificate_no}}</strong></div>
        <div>Date: {{issue_date}}</div>
      </div>
    </div>`
    : `<div style="padding:5mm 8mm;border-bottom:2px solid ${p.accent};display:flex;align-items:center;justify-content:space-between;gap:5mm;background:${p.tint};">
      <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:16mm;height:16mm;object-fit:contain;" />
      <div style="text-align:center;flex:1;">
        <div style="font-size:21px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:${p.primary};">{{institution_name}}</div>
        <div style="font-size:10.5px;color:${p.muted};margin-top:2px;">{{institution_address}}</div>
      </div>
      <div style="text-align:right;font-family:monospace;font-size:9.5px;color:${p.muted};">
        <div>No: <strong style="color:${p.ink};">{{certificate_no}}</strong></div>
        <div>Date: {{issue_date}}</div>
      </div>
    </div>`;

  const sideStripe = p.layout === 'left-stripe' ? `border-left:6mm solid ${p.primary};` : '';
  const bottomStrip = p.layout === 'bottom-band' ? `background:${p.primary};color:#ffffff;padding:3mm 8mm;` : `border-top:1px solid ${p.border};padding:4mm 8mm;`;

  return {
    gjs: true,
    html: `<div data-print-frame="true" style="width:297mm;height:210mm;background:${p.tint};padding:${outerPad};box-sizing:border-box;font-family:${f};color:${p.ink};overflow:hidden;">
  <div style="width:100%;height:100%;border:${borderCss};${sideStripe}background:#ffffff;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;overflow:hidden;">
    ${headerBand}
    <div style="text-align:center;padding:8mm 14mm;flex:1;display:flex;flex-direction:column;justify-content:center;">
      <div style="font-size:11px;letter-spacing:0.24em;text-transform:uppercase;color:${p.accent};font-weight:700;">Certificate of Achievement</div>
      <h1 style="font-size:38px;font-weight:800;margin:6px 0 12px;color:${p.primary};">{{award_title}}</h1>
      <p style="font-size:13.5px;color:${p.muted};margin:0 0 8px;">This certificate is proudly presented to</p>
      <div style="font-size:30px;font-weight:800;color:${p.ink};border-bottom:1.5px solid ${p.accent};display:inline-block;padding:0 20px 4px;margin:0 auto 12px;">{{student_name}}</div>
      <p style="font-size:13px;line-height:1.7;max-width:210mm;margin:0 auto;color:${p.muted};">
        Class: <strong style="color:${p.ink};">{{class_name}}</strong> &nbsp;•&nbsp; Roll: <strong style="color:${p.ink};">{{roll_no}}</strong> &nbsp;•&nbsp; ID: <strong style="color:${p.ink};">{{student_id}}</strong><br />
        For commendable performance, discipline, and dedication during session <strong style="color:${p.ink};">{{session_name}}</strong>.
      </p>
    </div>
    <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:6mm;${bottomStrip}">
      <div style="display:flex;align-items:center;gap:3mm;">
        <div data-gjs-qr="{{qr_code}}" style="width:18mm;height:18mm;border:1px solid ${p.border};background:#ffffff;display:flex;align-items:center;justify-content:center;font-size:7px;color:${p.ink};">QR</div>
        <div style="font-size:9px;opacity:0.85;">Scan to verify<br />credential authenticity</div>
      </div>
      <div style="text-align:center;">
        <div style="width:45mm;border-bottom:1px solid ${p.layout === 'bottom-band' ? '#ffffff' : p.ink};height:7mm;"></div>
        <div style="font-size:10.5px;font-weight:700;margin-top:2px;">Class Teacher</div>
      </div>
      <div style="text-align:center;">
        <div style="width:45mm;border-bottom:1px solid ${p.layout === 'bottom-band' ? '#ffffff' : p.ink};height:7mm;"></div>
        <div style="font-size:10.5px;font-weight:700;margin-top:2px;">Principal / Head</div>
      </div>
    </div>
  </div>
</div>`,
    css: '',
  };
}

function buildFormalDocGjs(taskKey: 'student_tc' | 'student_testimonial', p: SimpleStylePreset): GrapesStoredDocument {
  const f = fontStack(p.font);
  const isTestimonial = taskKey === 'student_testimonial';
  const title = isTestimonial ? 'STUDENT TESTIMONIAL' : 'TRANSFER CERTIFICATE (TC)';
  const refTag = isTestimonial ? '{{testimonial_no}}' : '{{tc_number}}';
  const body = isTestimonial
    ? 'This is to certify that <strong>{{student_name}}</strong> (Student ID: <strong>{{student_id}}</strong>, Roll: <strong>{{roll_no}}</strong>), child of <strong>{{guardian_name}}</strong>, was a bonafide student of class <strong>{{class_name}}</strong> during session <strong>{{session_name}}</strong>. Throughout the academic tenure, the student maintained exemplary moral character, regular attendance, and commendable academic progress.'
    : 'This is to certify that <strong>{{student_name}}</strong> (Student ID: <strong>{{student_id}}</strong>, Roll: <strong>{{roll_no}}</strong>), child of <strong>{{guardian_name}}</strong>, was enrolled in class <strong>{{class_name}}</strong> during session <strong>{{session_name}}</strong>. All institutional dues are duly cleared and the student leaves in good academic standing and conduct.';

  const frameBorder = p.layout === 'double-frame' ? `3px double ${p.primary}` : `1px solid ${p.border}`;
  const leftBar = p.layout === 'left-stripe' ? `border-left:5mm solid ${p.primary};` : '';
  const headerTop = p.layout === 'top-bar' || p.layout === 'split-header'
    ? `<div style="background:${p.primary};color:#ffffff;padding:6mm 8mm;text-align:center;">
      <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:18mm;height:18mm;object-fit:contain;background:#ffffff;border-radius:2mm;padding:1mm;margin:0 auto 2mm;display:block;" />
      <h1 style="font-size:21px;margin:0;letter-spacing:0.04em;text-transform:uppercase;">{{institution_name}}</h1>
      <div style="font-size:10.5px;opacity:0.88;margin-top:2px;">{{institution_address}}</div>
    </div>`
    : `<div style="background:${p.tint};border-bottom:2px solid ${p.primary};padding:6mm 8mm;text-align:center;">
      <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:18mm;height:18mm;object-fit:contain;margin:0 auto 2mm;display:block;" />
      <h1 style="font-size:21px;margin:0;color:${p.primary};letter-spacing:0.04em;text-transform:uppercase;">{{institution_name}}</h1>
      <div style="font-size:10.5px;color:${p.muted};margin-top:2px;">{{institution_address}}</div>
    </div>`;

  return {
    gjs: true,
    html: `<div data-print-frame="true" style="width:210mm;min-height:297mm;background:${p.tint};padding:12mm;box-sizing:border-box;font-family:${f};color:${p.ink};">
  <div style="min-height:273mm;border:${frameBorder};${leftBar}background:#ffffff;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;overflow:hidden;">
    <div>
      ${headerTop}
      <div style="padding:8mm 10mm 0;text-align:center;">
        <span style="display:inline-block;padding:4px 18px;background:${p.accent};color:#ffffff;font-size:11px;font-weight:800;letter-spacing:0.12em;border-radius:4px;">${title}</span>
      </div>
      <div style="padding:8mm 10mm;font-size:13.5px;line-height:1.95;color:${p.ink};text-align:justify;">
        <div style="display:flex;justify-content:space-between;font-family:monospace;font-size:11px;color:${p.muted};margin-bottom:6mm;padding-bottom:3mm;border-bottom:1px solid ${p.border};">
          <span>Ref No: <strong style="color:${p.ink};">${refTag}</strong></span>
          <span>Issue Date: <strong style="color:${p.ink};">{{issue_date}}</strong></span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;background:${p.tint};border:1px solid ${p.border};border-radius:6px;padding:4mm;font-size:11.5px;line-height:1.5;margin-bottom:6mm;">
          <div><span style="color:${p.muted};">Student Name:</span> <strong>{{student_name}}</strong></div>
          <div><span style="color:${p.muted};">Student ID:</span> <strong style="font-family:monospace;">{{student_id}}</strong></div>
          <div><span style="color:${p.muted};">Class / Section:</span> <strong>{{class_name}} • {{section_name}}</strong></div>
          <div><span style="color:${p.muted};">Roll / Session:</span> <strong>{{roll_no}} / {{session_name}}</strong></div>
        </div>
        <p>${body}</p>
        <p style="margin-top:5mm;">We wish them continued success and distinction in all future academic and personal endeavors.</p>
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;padding:8mm 10mm;border-top:1px solid ${p.border};background:${p.layout === 'bottom-band' ? p.tint : '#ffffff'};">
      <div style="display:flex;align-items:center;gap:3mm;">
        <div data-gjs-qr="{{qr_code}}" style="width:19mm;height:19mm;border:1px solid ${p.border};background:#ffffff;display:flex;align-items:center;justify-content:center;font-size:7px;color:${p.ink};">QR</div>
        <div style="font-size:9.5px;color:${p.muted};">Scan to verify<br />official document</div>
      </div>
      ${isTestimonial ? `<div style="text-align:center;"><div style="width:42mm;border-bottom:1px solid ${p.ink};height:9mm;"></div><div style="font-size:10.5px;font-weight:700;margin-top:2px;">Class Teacher</div></div>` : ''}
      <div style="text-align:center;">
        <div style="width:46mm;border-bottom:1px solid ${p.ink};height:9mm;"></div>
        <div style="font-size:10.5px;font-weight:700;margin-top:2px;">Principal / Headmaster</div>
      </div>
    </div>
  </div>
</div>`,
    css: '',
  };
}

function buildReceiptGjs(p: SimpleStylePreset): GrapesStoredDocument {
  const f = fontStack(p.font);
  const topCss = p.layout === 'top-bar' || p.layout === 'split-header'
    ? `background:${p.primary};color:#ffffff;padding:6mm 8mm;border-radius:6px;`
    : `background:${p.tint};color:${p.ink};padding:5mm 6mm;border-bottom:2.5px solid ${p.primary};border-left:${p.layout === 'left-stripe' ? `5mm solid ${p.primary}` : 'none'};`;
  const subColor = p.layout === 'top-bar' || p.layout === 'split-header' ? 'rgba(255,255,255,0.85)' : p.muted;

  return {
    gjs: true,
    html: `<div data-print-frame="true" style="width:210mm;min-height:297mm;background:#ffffff;padding:12mm;box-sizing:border-box;font-family:${f};color:${p.ink};display:flex;flex-direction:column;gap:7mm;">
  <div style="${topCss}display:flex;justify-content:space-between;align-items:center;gap:4mm;">
    <div style="display:flex;align-items:center;gap:4mm;">
      <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:15mm;height:15mm;object-fit:contain;background:#ffffff;border-radius:4px;padding:1mm;" />
      <div>
        <div style="font-size:18px;font-weight:800;">{{institution_name}}</div>
        <div style="font-size:10.5px;color:${subColor};">{{institution_address}}</div>
      </div>
    </div>
    <div style="text-align:right;">
      <span style="display:inline-block;padding:3px 10px;border-radius:4px;background:${p.accent};color:#ffffff;font-size:10px;font-weight:800;text-transform:uppercase;">Paid Receipt</span>
      <div style="font-size:12px;font-weight:700;font-family:monospace;margin-top:4px;">{{receipt_no}}</div>
      <div style="font-size:10px;color:${subColor};">Date: {{issue_date}}</div>
    </div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:3.5mm;background:${p.tint};border:1px solid ${p.border};border-radius:6px;padding:4.5mm;font-size:11.5px;">
    <div><span style="color:${p.muted};">Student Name:</span> <strong>{{student_name}}</strong></div>
    <div><span style="color:${p.muted};">Student ID:</span> <strong style="font-family:monospace;">{{student_id}}</strong></div>
    <div><span style="color:${p.muted};">Class / Section:</span> <strong>{{class_name}} • {{section_name}}</strong></div>
    <div><span style="color:${p.muted};">Roll No:</span> <strong>{{roll_no}}</strong></div>
    <div><span style="color:${p.muted};">Fee Cycle:</span> <strong>{{fee_month}}</strong></div>
    <div><span style="color:${p.muted};">Payment Method:</span> <strong>{{payment_method}}</strong></div>
  </div>
  <table style="width:100%;border-collapse:collapse;font-size:12px;border:1px solid ${p.border};">
    <thead>
      <tr style="background:${p.primary};color:#ffffff;">
        <th style="text-align:left;padding:8px 10px;border:1px solid ${p.border};">Fee Description</th>
        <th style="text-align:right;padding:8px 10px;border:1px solid ${p.border};width:140px;">Amount</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="padding:9px 10px;border:1px solid ${p.border};">{{fee_title}}</td>
        <td style="text-align:right;padding:9px 10px;font-family:monospace;border:1px solid ${p.border};">{{total_amount}}</td>
      </tr>
      <tr style="background:${p.tint};">
        <td style="padding:9px 10px;font-weight:700;border:1px solid ${p.border};">Total Paid</td>
        <td style="text-align:right;padding:9px 10px;font-family:monospace;font-weight:800;color:${p.accent};border:1px solid ${p.border};">{{paid_amount}}</td>
      </tr>
      <tr>
        <td style="padding:9px 10px;font-weight:700;border:1px solid ${p.border};">Due Balance</td>
        <td style="text-align:right;padding:9px 10px;font-family:monospace;font-weight:700;border:1px solid ${p.border};">{{due_balance}}</td>
      </tr>
    </tbody>
  </table>
  <div style="font-size:10.5px;color:${p.muted};">Transaction Ref: <strong style="font-family:monospace;color:${p.ink};">{{transaction_id}}</strong></div>
  <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;border-top:1px dashed ${p.border};padding-top:6mm;">
    <div style="display:flex;align-items:center;gap:3mm;">
      <div data-gjs-qr="{{qr_code}}" style="width:19mm;height:19mm;border:1px solid ${p.border};display:flex;align-items:center;justify-content:center;font-size:7px;color:${p.ink};">QR</div>
      <div style="font-size:9.5px;color:${p.muted};">Computer-generated receipt.<br />Scan QR to verify payment.</div>
    </div>
    <div style="text-align:center;">
      <div style="width:45mm;border-bottom:1px solid ${p.ink};height:8mm;"></div>
      <div style="font-size:10.5px;font-weight:700;margin-top:2px;">Accounts Officer</div>
    </div>
  </div>
</div>`,
    css: '',
  };
}

function buildPosterGjs(p: SimpleStylePreset): GrapesStoredDocument {
  const f = fontStack(p.font);
  const darkHero = p.layout === 'top-bar' || p.layout === 'bottom-band';
  const bg = darkHero ? p.primary : p.tint;
  const fg = darkHero ? '#ffffff' : p.ink;
  const subFg = darkHero ? 'rgba(255,255,255,0.88)' : p.muted;
  const cardBg = darkHero ? 'rgba(255,255,255,0.12)' : '#ffffff';
  const cardBorder = darkHero ? 'rgba(255,255,255,0.28)' : p.border;

  const posterLeft = p.layout === 'left-stripe' ? `border-left:8mm solid ${p.primary};` : '';
  return {
    gjs: true,
    html: `<div data-print-frame="true" style="width:210mm;min-height:297mm;background:${bg};color:${fg};padding:14mm;box-sizing:border-box;font-family:${f};display:flex;flex-direction:column;justify-content:space-between;border:${p.layout === 'double-frame' ? `4px double ${p.primary}` : `1px solid ${p.border}`};${posterLeft}">
  <div style="display:flex;align-items:center;justify-content:space-between;gap:4mm;padding-bottom:6mm;border-bottom:1.5px solid ${cardBorder};">
    <div style="display:flex;align-items:center;gap:3mm;">
      <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:14mm;height:14mm;border-radius:6px;background:#ffffff;padding:1mm;object-fit:contain;" />
      <span style="font-size:17px;font-weight:800;">{{institution_name}}</span>
    </div>
    <span style="padding:4px 12px;border-radius:4px;background:${p.accent};color:#ffffff;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;">Admissions Open</span>
  </div>
  <div style="text-align:center;padding:14mm 4mm;">
    <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.18em;color:${darkHero ? '#ffffff' : p.accent};margin-bottom:4mm;">Academic Session Notice</div>
    <h1 style="font-size:42px;font-weight:800;line-height:1.12;margin:0 0 14px;">Shape Your Future With Excellence</h1>
    <p style="font-size:15px;line-height:1.65;color:${subFg};margin:0 auto 24px;max-width:150mm;">Discover structured academic programs, dedicated faculty mentorship, modern laboratories, and scholarship opportunities.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;">
      <div style="background:${cardBg};border:1px solid ${cardBorder};border-radius:8px;padding:14px;"><div style="font-size:18px;font-weight:800;">Modern Labs</div><div style="font-size:11px;color:${subFg};margin-top:3px;">Science &amp; Computing</div></div>
      <div style="background:${cardBg};border:1px solid ${cardBorder};border-radius:8px;padding:14px;"><div style="font-size:18px;font-weight:800;">Top Faculty</div><div style="font-size:11px;color:${subFg};margin-top:3px;">Guided Mentorship</div></div>
      <div style="background:${cardBg};border:1px solid ${cardBorder};border-radius:8px;padding:14px;"><div style="font-size:18px;font-weight:800;">Scholarships</div><div style="font-size:11px;color:${subFg};margin-top:3px;">Merit-Based Support</div></div>
    </div>
  </div>
  <div style="background:#ffffff;color:${p.ink};border:1px solid ${p.border};border-radius:8px;padding:6mm 7mm;display:flex;align-items:center;justify-content:space-between;gap:5mm;">
    <div>
      <div style="font-size:15px;font-weight:800;color:${p.primary};">Apply Online Today</div>
      <div style="font-size:11.5px;color:${p.muted};margin-top:2px;">{{institution_address}}</div>
    </div>
    <div data-gjs-qr="{{qr_code}}" style="width:20mm;height:20mm;border:1px solid ${p.primary};border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:7px;font-weight:700;color:${p.primary};flex-shrink:0;">SCAN</div>
  </div>
</div>`,
    css: '',
  };
}

/**
 * Admit Card (A4 Portrait 210 × 297 mm) — STRICT ordering:
 *   1. Institution Header
 *   2. Student / Candidate Info
 *   3. Exam Routine / Schedule Table (`{{exam_routine_table}}`) — ALWAYS strictly AFTER student info
 *   4. Examination Instructions
 *   5. Signatures
 */
function buildAdmitCardGjs(p: SimpleStylePreset): GrapesStoredDocument {
  const f = fontStack(p.font);
  const darkHeader = p.layout === 'top-bar' || p.layout === 'split-header';
  const headerHtml = darkHeader
    ? `<div style="background:${p.primary};color:#ffffff;padding:5mm 6mm;border-radius:6px;display:flex;align-items:center;justify-content:space-between;gap:4mm;">
    <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:15mm;height:15mm;background:#ffffff;border-radius:4px;padding:1mm;object-fit:contain;flex-shrink:0;" />
    <div style="flex:1;text-align:center;">
      <div style="font-size:18px;font-weight:800;line-height:1.15;">{{institution_name}}</div>
      <div style="font-size:10.5px;opacity:0.88;margin-top:2px;">{{institution_address}}</div>
      <div style="display:inline-block;margin-top:4px;padding:2px 12px;border-radius:4px;background:${p.accent};color:#ffffff;font-size:9.5px;font-weight:800;letter-spacing:0.08em;">EXAMINATION ADMIT CARD</div>
    </div>
    <div data-gjs-qr="{{qr_code}}" style="width:15mm;height:15mm;background:#ffffff;border-radius:4px;color:${p.ink};display:flex;align-items:center;justify-content:center;font-size:7px;font-weight:700;flex-shrink:0;">QR</div>
  </div>`
    : `<div style="background:${p.tint};border:1px solid ${p.border};border-bottom:2.5px solid ${p.primary};padding:5mm 6mm;display:flex;align-items:center;justify-content:space-between;gap:4mm;">
    <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:15mm;height:15mm;object-fit:contain;flex-shrink:0;" />
    <div style="flex:1;text-align:center;">
      <div style="font-size:18px;font-weight:800;color:${p.primary};line-height:1.15;">{{institution_name}}</div>
      <div style="font-size:10.5px;color:${p.muted};margin-top:2px;">{{institution_address}}</div>
      <div style="display:inline-block;margin-top:4px;padding:2px 12px;border-radius:4px;background:${p.primary};color:#ffffff;font-size:9.5px;font-weight:800;letter-spacing:0.08em;">EXAMINATION ADMIT CARD</div>
    </div>
    <div data-gjs-qr="{{qr_code}}" style="width:15mm;height:15mm;border:1px solid ${p.border};background:#ffffff;color:${p.ink};display:flex;align-items:center;justify-content:center;font-size:7px;font-weight:700;flex-shrink:0;">QR</div>
  </div>`;

  const outerFrame = p.layout === 'double-frame'
    ? `border:3px double ${p.primary};`
    : p.layout === 'left-stripe'
      ? `border:1px solid ${p.border};border-left:5mm solid ${p.primary};`
      : '';

  return {
    gjs: true,
    html: `<div data-print-frame="true" style="width:210mm;min-height:297mm;background:#ffffff;padding:12mm;box-sizing:border-box;font-family:${f};color:${p.ink};display:flex;flex-direction:column;gap:5.5mm;${outerFrame}">
  ${headerHtml}
  <div style="border:1px solid ${p.border};border-radius:6px;padding:4.5mm 5mm;display:flex;gap:5mm;align-items:flex-start;background:#ffffff;">
    <img src="{{student_photo}}" alt="Photo" data-role="photo" style="width:26mm;height:32mm;object-fit:cover;border-radius:4px;border:1.2px solid ${p.primary};flex-shrink:0;background:${p.tint};" />
    <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:2.8mm 5mm;font-size:11.5px;">
      <div><span style="color:${p.muted};display:block;font-size:9.5px;">Candidate Name</span><strong>{{student_name}}</strong></div>
      <div><span style="color:${p.muted};display:block;font-size:9.5px;">Student / Admit ID</span><strong style="font-family:monospace;">{{student_id}}</strong></div>
      <div><span style="color:${p.muted};display:block;font-size:9.5px;">Class / Program</span><strong>{{class_name}}</strong></div>
      <div><span style="color:${p.muted};display:block;font-size:9.5px;">Roll Number</span><strong>{{roll_no}}</strong></div>
      <div><span style="color:${p.muted};display:block;font-size:9.5px;">Session / Exam</span><strong>{{session_name}}</strong></div>
      <div><span style="color:${p.muted};display:block;font-size:9.5px;">Exam Venue</span><strong>{{exam_venue}}</strong></div>
      <div><span style="color:${p.muted};display:block;font-size:9.5px;">Father / Guardian</span><strong>{{father_name}}</strong></div>
      <div><span style="color:${p.muted};display:block;font-size:9.5px;">Issue Date</span><strong>{{issue_date}}</strong></div>
    </div>
  </div>
  <div style="border:1px solid ${p.border};border-radius:6px;padding:4.5mm 5mm;background:#ffffff;">
    <div style="font-size:10.5px;font-weight:800;color:${p.primary};text-transform:uppercase;letter-spacing:0.06em;margin-bottom:2.8mm;padding-bottom:1.5mm;border-bottom:1px solid ${p.border};">Examination Routine / Schedule</div>
    <div data-gjs-exam-routine="${p.primary}">{{exam_routine_table}}</div>
  </div>
  <div style="border:1px solid ${p.border};border-radius:6px;padding:4mm 5mm;background:${p.tint};font-size:10.5px;line-height:1.6;color:${p.muted};">
    <div style="font-weight:800;margin-bottom:3px;color:${p.primary};">Important Examination Instructions</div>
    <div>1. Bring this printed Admit Card and a valid Student ID to every examination session.</div>
    <div>2. Enter the examination hall at least 20 minutes before the scheduled start time.</div>
    <div>3. Mobile phones, smartwatches, and unauthorized notes are strictly prohibited.</div>
  </div>
  <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;padding-top:8mm;${p.layout === 'bottom-band' ? `border-top:2px solid ${p.primary};` : ''}">
    <div style="text-align:center;">
      <div style="width:44mm;border-bottom:1px solid ${p.ink};height:8mm;"></div>
      <div style="font-size:10.5px;font-weight:700;margin-top:2px;">Candidate Signature</div>
    </div>
    <div style="text-align:center;">
      <div style="width:46mm;border-bottom:1px solid ${p.ink};height:8mm;"></div>
      <div style="font-size:10.5px;font-weight:700;margin-top:2px;">Controller of Examinations</div>
    </div>
  </div>
</div>`,
    css: '',
  };
}

export function buildPackTemplateGjs(
  taskKey: string,
  preset: SimpleStylePreset,
  side: 'front' | 'back' = 'front'
): GrapesStoredDocument {
  switch (taskKey) {
    case 'student_id':
    case 'teacher_id':
    case 'officer_id':
    case 'developer_id':
    case 'club_member_card':
      return side === 'back' ? buildIdCardBack(taskKey, preset) : buildIdCardFront(taskKey, preset);
    case 'student_certificate':
      return buildCertificateGjs(preset);
    case 'student_tc':
      return buildFormalDocGjs('student_tc', preset);
    case 'student_testimonial':
      return buildFormalDocGjs('student_testimonial', preset);
    case 'payment_receipt':
      return buildReceiptGjs(preset);
    case 'poster':
      return buildPosterGjs(preset);
    case 'admit_card':
      return buildAdmitCardGjs(preset);
    default:
      return buildIdCardFront('student_id', preset);
  }
}

export function buildTemplateDisplayName(taskKey: string, preset: SimpleStylePreset): string {
  const labels: Record<string, string> = {
    student_id: 'Student ID',
    teacher_id: 'Teacher ID',
    officer_id: 'Officer ID',
    developer_id: 'Developer ID',
    club_member_card: 'Club Member Card',
    student_certificate: 'Certificate',
    student_tc: 'Transfer Certificate',
    student_testimonial: 'Testimonial',
    payment_receipt: 'Payment Receipt',
    poster: 'Campus Poster',
    admit_card: 'Admit Card',
  };
  return `${labels[taskKey] || taskKey} — ${preset.label}`;
}
