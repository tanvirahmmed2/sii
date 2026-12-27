/**
 * Single source of truth for strict physical print dimensions, aspect ratios,
 * print-safe margins, image scaling rules, and required metadata fields across
 * ID Cards, Certificates, Official Documents, and Receipts.
 */

export type TemplatePrintCategory = 'id_card' | 'certificate' | 'document';

export interface StrictPrintSpec {
  category: TemplatePrintCategory;
  label: string;
  widthMm: number;
  heightMm: number;
  unit: 'mm';
  widthPx: number;
  heightPx: number;
  safeMarginMm: number;
  safeMarginPx: number;
  orientation: 'landscape' | 'portrait';
  aspectRatio: string;
  requiredFields: Array<{ key: string; label: string; tags: string[] }>;
}

const MM_TO_PX = 96 / 25.4;

export function mmToPx(mm: number): number {
  return Math.round(mm * MM_TO_PX);
}

export function classifyTemplateTask(taskKey?: string | null): TemplatePrintCategory {
  const k = String(taskKey || '').toLowerCase();
  if (
    k.includes('student_id') ||
    k.includes('student-id') ||
    k.includes('teacher_id') ||
    k.includes('teacher-id') ||
    k.includes('officer_id') ||
    k.includes('officer-id') ||
    k.includes('developer_id') ||
    k.includes('developer-id') ||
    k.includes('club_member') ||
    k.includes('club-member') ||
    k.includes('club_id') ||
    k.includes('learner')
  ) {
    return 'id_card';
  }
  if (k.includes('certificate')) {
    return 'certificate';
  }
  return 'document';
}

export function getStrictPrintSpec(
  taskKey?: string | null,
  preferredOrientation?: 'landscape' | 'portrait'
): StrictPrintSpec {
  const category = classifyTemplateTask(taskKey);

  if (category === 'id_card') {
    const orientation = preferredOrientation === 'portrait' ? 'portrait' : 'landscape';
    const widthMm = orientation === 'portrait' ? 54 : 86;
    const heightMm = orientation === 'portrait' ? 86 : 54;
    const safeMarginMm = 3;
    return {
      category: 'id_card',
      label: orientation === 'portrait' ? 'CR80 Portrait (54 × 86 mm)' : 'CR80 Landscape (86 × 54 mm)',
      widthMm,
      heightMm,
      unit: 'mm',
      widthPx: mmToPx(widthMm),
      heightPx: mmToPx(heightMm),
      safeMarginMm,
      safeMarginPx: mmToPx(safeMarginMm),
      orientation,
      aspectRatio: `${widthMm} / ${heightMm}`,
      requiredFields: [
        { key: 'institution', label: 'Institution Name / Logo', tags: ['institution_name', 'school_name', 'institution_logo'] },
        { key: 'title', label: 'Card Title', tags: ['card_title', 'id_card'] },
        { key: 'name', label: 'Recipient Name', tags: ['student_name', 'teacher_name', 'officer_name', 'member_name', 'learner_name', 'full_name', 'name'] },
        { key: 'id_no', label: 'ID / Roll Number', tags: ['student_id', 'roll', 'employee_id', 'card_number', 'enrollment_uid', 'id_number', 'member_id'] },
        { key: 'validity', label: 'Issue / Validity Date', tags: ['valid_upto', 'issue_date', 'expiry_date', 'session'] },
        { key: 'signature', label: 'Authorized Signature', tags: ['signature', 'signatory_title'] },
        { key: 'verify', label: 'QR / Barcode', tags: ['qr_code', 'barcode'] },
      ],
    };
  }

  if (category === 'certificate') {
    const widthMm = 297;
    const heightMm = 210;
    const safeMarginMm = 10;
    return {
      category: 'certificate',
      label: 'A4 Landscape (297 × 210 mm)',
      widthMm,
      heightMm,
      unit: 'mm',
      widthPx: mmToPx(widthMm),
      heightPx: mmToPx(heightMm),
      safeMarginMm,
      safeMarginPx: mmToPx(safeMarginMm),
      orientation: 'landscape',
      aspectRatio: '297 / 210',
      requiredFields: [
        { key: 'institution', label: 'Institution Name / Logo', tags: ['institution_name', 'school_name', 'institution_logo'] },
        { key: 'title', label: 'Certificate Title', tags: ['award_title', 'certificate_title', 'certificate'] },
        { key: 'name', label: 'Recipient Name', tags: ['student_name', 'recipient_name', 'full_name', 'name'] },
        { key: 'ref_no', label: 'Certificate / Reg No.', tags: ['certificate_no', 'registration_no', 'roll', 'student_id'] },
        { key: 'issue_date', label: 'Issue Date', tags: ['issue_date', 'date', 'published_date'] },
        { key: 'signature', label: 'Authorized Signature', tags: ['signature', 'signatory_title', 'principal'] },
        { key: 'verify', label: 'QR Verification', tags: ['qr_code', 'barcode'] },
      ],
    };
  }

  const widthMm = 210;
  const heightMm = 297;
  const safeMarginMm = 10;
  return {
    category: 'document',
    label: 'A4 Portrait (210 × 297 mm)',
    widthMm,
    heightMm,
    unit: 'mm',
    widthPx: mmToPx(widthMm),
    heightPx: mmToPx(heightMm),
    safeMarginMm,
    safeMarginPx: mmToPx(safeMarginMm),
    orientation: 'portrait',
    aspectRatio: '210 / 297',
    requiredFields: [
      { key: 'institution', label: 'Institution Name / Logo', tags: ['institution_name', 'school_name', 'institution_logo'] },
      { key: 'title', label: 'Document Title', tags: ['document_title', 'title', 'receipt_no', 'tc_no'] },
      { key: 'name', label: 'Recipient Name', tags: ['student_name', 'recipient_name', 'full_name', 'name'] },
      { key: 'ref_no', label: 'ID / Receipt / Reg No.', tags: ['receipt_no', 'registration_no', 'roll', 'student_id', 'tc_no'] },
      { key: 'issue_date', label: 'Issue Date', tags: ['issue_date', 'payment_date', 'date'] },
      { key: 'signature', label: 'Authorized Signature', tags: ['signature', 'signatory_title', 'principal'] },
    ],
  };
}

/**
 * Clamps element position and size strictly inside the print-safe canvas area
 * so nothing overflows or clips during PDF export.
 */
export function clampElementBounds(
  el: { x: number; y: number; width: number; height: number },
  canvasW: number,
  canvasH: number,
  safeMarginPx = 0
): { x: number; y: number; width: number; height: number } {
  const minW = 16;
  const minH = 12;
  const maxW = Math.max(minW, canvasW - safeMarginPx * 2);
  const maxH = Math.max(minH, canvasH - safeMarginPx * 2);
  const width = Math.min(maxW, Math.max(minW, Math.round(el.width)));
  const height = Math.min(maxH, Math.max(minH, Math.round(el.height)));
  const minX = safeMarginPx;
  const minY = safeMarginPx;
  const maxX = Math.max(minX, canvasW - safeMarginPx - width);
  const maxY = Math.max(minY, canvasH - safeMarginPx - height);
  const x = Math.min(maxX, Math.max(minX, Math.round(el.x)));
  const y = Math.min(maxY, Math.max(minY, Math.round(el.y)));
  return { x, y, width, height };
}

/**
 * Checks whether a serialized template string (GrapesJS HTML or Layered JSON)
 * contains the required metadata tags for its print template category.
 */
export function validateTemplateMetadata(
  taskKey: string,
  rawContent: unknown
): { complete: boolean; present: string[]; missing: Array<{ key: string; label: string }> } {
  const spec = getStrictPrintSpec(taskKey);
  const haystack = (typeof rawContent === 'string' ? rawContent : JSON.stringify(rawContent || '')).toLowerCase();
  const present: string[] = [];
  const missing: Array<{ key: string; label: string }> = [];

  for (const field of spec.requiredFields) {
    const matched = field.tags.some((tag) => haystack.includes(tag.toLowerCase()));
    if (matched) present.push(field.label);
    else missing.push({ key: field.key, label: field.label });
  }

  return {
    complete: missing.length === 0,
    present,
    missing,
  };
}
