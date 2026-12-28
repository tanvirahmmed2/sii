import type { GrapesStoredDocument } from 'src/lib/grapesjs/types';

function idCardFront(opts: {
  primary: string;
  accent: string;
  badge: string;
  orgTag: string;
  subTag: string;
  logoTag: string;
  photoTag: string;
  nameTag: string;
  roleTag: string;
  rows: Array<[string, string]>;
  signatory: string;
}): GrapesStoredDocument {
  const rowsHtml = opts.rows
    .map(
      ([lbl, val]) =>
        `<div style="display:flex;justify-content:space-between;gap:4px;font-size:6.8px;line-height:1.25;border-bottom:0.5px solid #e2e8f0;padding:1px 0;"><span style="color:#64748b;font-weight:600;white-space:nowrap;">${lbl}</span><span style="color:#0f172a;font-weight:700;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${val}</span></div>`
    )
    .join('');

  return {
    gjs: true,
    html: `<div data-print-frame="true" style="width:86mm;height:54mm;background:#ffffff;border:0.5px solid #cbd5e1;border-radius:3mm;overflow:hidden;display:flex;flex-direction:column;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;box-sizing:border-box;">
  <div style="background:${opts.primary};color:#ffffff;padding:2.4mm 3.5mm;display:flex;align-items:center;justify-content:space-between;gap:2mm;">
    <div style="display:flex;align-items:center;gap:2mm;min-width:0;">
      <img src="${opts.logoTag}" alt="Logo" data-role="logo" style="width:7.5mm;height:7.5mm;border-radius:1.5mm;background:#ffffff;padding:0.4mm;object-fit:contain;flex-shrink:0;" />
      <div style="min-width:0;">
        <div style="font-size:8.2px;font-weight:800;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${opts.orgTag}</div>
        <div style="font-size:5.6px;opacity:0.85;margin-top:0.5mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${opts.subTag}</div>
      </div>
    </div>
    <span style="background:${opts.accent};color:#ffffff;font-size:5.2px;font-weight:800;letter-spacing:0.06em;padding:0.8mm 2mm;border-radius:999px;white-space:nowrap;flex-shrink:0;">${opts.badge}</span>
  </div>
  <div style="flex:1;display:flex;gap:3mm;padding:2.8mm 3.5mm;align-items:center;min-height:0;">
    <div style="width:18mm;height:22.5mm;border-radius:1.8mm;border:1.2px solid ${opts.accent};overflow:hidden;flex-shrink:0;background:#f1f5f9;">
      <img src="${opts.photoTag}" alt="Photo" data-role="photo" style="width:100%;height:100%;object-fit:cover;display:block;" />
    </div>
    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:0.8mm;">
      <div style="font-size:9.2px;font-weight:800;color:#0f172a;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${opts.nameTag}</div>
      <div style="font-size:6.4px;font-weight:700;color:${opts.accent};text-transform:uppercase;letter-spacing:0.04em;margin-bottom:0.8mm;">${opts.roleTag}</div>
      ${rowsHtml}
    </div>
  </div>
  <div style="padding:1.4mm 3.5mm;background:#f8fafc;border-top:0.5px solid #e2e8f0;display:flex;align-items:flex-end;justify-content:space-between;gap:2mm;">
    <div data-gjs-barcode="{{barcode}}" style="height:4.6mm;padding:0 1.5mm;border:0.5px solid #cbd5e1;background:#ffffff;display:inline-flex;align-items:center;font-family:monospace;font-size:5px;color:#0f172a;">|||| {{card_number}} ||||</div>
    <div style="text-align:center;">
      <div style="width:20mm;border-bottom:0.6px solid #334155;height:3.2mm;"></div>
      <div style="font-size:5px;font-weight:700;color:#475569;margin-top:0.3mm;">${opts.signatory}</div>
    </div>
  </div>
</div>`,
    css: '',
  };
}

function idCardBack(opts: {
  primary: string;
  accent: string;
  rows: Array<[string, string]>;
  rules: string;
  orgTag: string;
  emergencyTag: string;
}): GrapesStoredDocument {
  const rowsHtml = opts.rows
    .map(
      ([lbl, val]) =>
        `<div style="display:flex;justify-content:space-between;gap:4px;font-size:6.5px;border-bottom:0.5px solid #e2e8f0;padding:1px 0;"><span style="color:#64748b;font-weight:600;">${lbl}</span><span style="color:#0f172a;font-weight:700;">${val}</span></div>`
    )
    .join('');

  return {
    gjs: true,
    html: `<div data-print-frame="true" style="width:86mm;height:54mm;background:#ffffff;border:0.5px solid #cbd5e1;border-radius:3mm;overflow:hidden;display:flex;flex-direction:column;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;box-sizing:border-box;">
  <div style="background:${opts.primary};color:#ffffff;padding:2mm 3.5mm;font-size:6.6px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;text-align:center;">Identity Verification &amp; Instructions</div>
  <div style="flex:1;display:flex;gap:3mm;padding:2.8mm 3.5mm;align-items:center;">
    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:1.2mm;">
      ${rowsHtml}
      <p style="margin:1.2mm 0 0;font-size:5.6px;line-height:1.35;color:#475569;">${opts.rules}</p>
      <div style="margin-top:0.8mm;font-size:5.6px;font-weight:700;color:${opts.accent};">Emergency: ${opts.emergencyTag}</div>
    </div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:0.8mm;flex-shrink:0;">
      <div data-gjs-qr="{{qr_code}}" style="width:16mm;height:16mm;border:0.8px solid ${opts.primary};border-radius:1.5mm;display:flex;align-items:center;justify-content:center;font-size:6px;font-weight:700;color:#334155;background:#ffffff;">QR VERIFY</div>
      <span style="font-size:4.8px;color:#64748b;font-weight:600;">Scan to Verify</span>
    </div>
  </div>
  <div style="padding:1.6mm 3.5mm;background:${opts.primary};color:#ffffff;font-size:5.4px;text-align:center;opacity:0.95;">If found, please return to ${opts.orgTag}</div>
</div>`,
    css: '',
  };
}

export function buildDemoIdCardGjs(taskKey: string, side: 'front' | 'back' = 'front'): GrapesStoredDocument {
  const k = String(taskKey || '').toLowerCase();
  if (k.includes('developer')) {
    return side === 'back'
      ? idCardBack({
          primary: '#0f172a',
          accent: '#6366f1',
          rows: [['Card No', '{{card_number}}'], ['Joined', '{{joining_date}}'], ['Email', '{{email}}'], ['Valid Upto', '{{valid_upto}}']],
          rules: 'Authorized platform engineering pass. Non-transferable. Report loss immediately to security desk.',
          orgTag: '{{company_name}}',
          emergencyTag: '{{phone}}',
        })
      : idCardFront({
          primary: '#0f172a',
          accent: '#6366f1',
          badge: 'DEVELOPER PASS',
          orgTag: '{{company_name}}',
          subTag: '{{website_url}}',
          logoTag: '{{company_logo}}',
          photoTag: '{{developer_photo}}',
          nameTag: '{{developer_name}}',
          roleTag: '{{role_name}}',
          rows: [['Dev ID', '{{developer_id}}'], ['Card No', '{{card_number}}'], ['Team', '{{department}}'], ['Phone', '{{phone}}']],
          signatory: 'Chief Executive Officer',
        });
  }

  if (k.includes('teacher')) {
    return side === 'back'
      ? idCardBack({
          primary: '#101b3f',
          accent: '#d97706',
          rows: [['Employee ID', '{{teacher_id}}'], ['Blood Group', '{{blood_group}}'], ['Email', '{{email}}'], ['Valid Upto', '{{valid_upto}}']],
          rules: 'Property of the institution. Must be visibly carried while on campus premises.',
          orgTag: '{{institution_name}}',
          emergencyTag: '{{emergency_contact}}',
        })
      : idCardFront({
          primary: '#101b3f',
          accent: '#d97706',
          badge: 'FACULTY ID',
          orgTag: '{{institution_name}}',
          subTag: '{{institution_address}}',
          logoTag: '{{institution_logo}}',
          photoTag: '{{teacher_photo}}',
          nameTag: '{{teacher_name}}',
          roleTag: '{{designation}}',
          rows: [['Emp ID', '{{teacher_id}}'], ['Dept', '{{department_name}}'], ['Blood', '{{blood_group}}'], ['Phone', '{{phone}}']],
          signatory: 'Principal',
        });
  }

  if (k.includes('officer')) {
    return side === 'back'
      ? idCardBack({
          primary: '#064e3b',
          accent: '#10b981',
          rows: [['Officer ID', '{{officer_id}}'], ['Blood Group', '{{blood_group}}'], ['Email', '{{email}}'], ['Valid Upto', '{{valid_upto}}']],
          rules: 'Official administrative credential. Report lost cards to the Chief Registrar office.',
          orgTag: '{{institution_name}}',
          emergencyTag: '{{emergency_contact}}',
        })
      : idCardFront({
          primary: '#064e3b',
          accent: '#10b981',
          badge: 'OFFICER ID',
          orgTag: '{{institution_name}}',
          subTag: '{{institution_address}}',
          logoTag: '{{institution_logo}}',
          photoTag: '{{officer_photo}}',
          nameTag: '{{officer_name}}',
          roleTag: '{{designation}}',
          rows: [['ID No', '{{officer_id}}'], ['Office', '{{department_name}}'], ['Blood', '{{blood_group}}'], ['Phone', '{{phone}}']],
          signatory: 'Registrar',
        });
  }

  if (k.includes('club')) {
    return side === 'back'
      ? idCardBack({
          primary: '#4c1d95',
          accent: '#0ea5e9',
          rows: [['Member ID', '{{member_id}}'], ['Club', '{{club_name}}'], ['Joined', '{{issue_date}}'], ['Valid Upto', '{{valid_upto}}']],
          rules: 'Valid for official club events, workshops, and inter-campus competitions only.',
          orgTag: '{{institution_name}}',
          emergencyTag: '{{phone}}',
        })
      : idCardFront({
          primary: '#4c1d95',
          accent: '#0ea5e9',
          badge: 'CLUB MEMBER',
          orgTag: '{{club_name}}',
          subTag: '{{institution_name}}',
          logoTag: '{{institution_logo}}',
          photoTag: '{{student_photo}}',
          nameTag: '{{student_name}}',
          roleTag: '{{member_role}}',
          rows: [['Member ID', '{{member_id}}'], ['Class', '{{class_name}}'], ['Roll', '{{roll_no}}'], ['Valid', '{{valid_upto}}']],
          signatory: 'Club Moderator',
        });
  }

  // Default: Student ID
  return side === 'back'
    ? idCardBack({
        primary: '#1e3a8a',
        accent: '#06b6d4',
        rows: [['Student ID', '{{student_id}}'], ['Guardian', '{{guardian_name}}'], ['Blood Group', '{{blood_group}}'], ['Valid Upto', '{{valid_upto}}']],
        rules: 'This card is non-transferable and must be presented upon request by campus authorities.',
        orgTag: '{{institution_name}}',
        emergencyTag: '{{emergency_contact}}',
      })
    : idCardFront({
        primary: '#1e3a8a',
        accent: '#06b6d4',
        badge: 'STUDENT ID',
        orgTag: '{{institution_name}}',
        subTag: '{{institution_address}}',
        logoTag: '{{institution_logo}}',
        photoTag: '{{student_photo}}',
        nameTag: '{{student_name}}',
        roleTag: '{{class_name}} • {{section_name}}',
        rows: [['Student ID', '{{student_id}}'], ['Roll No', '{{roll_no}}'], ['Session', '{{session_name}}'], ['Blood', '{{blood_group}}']],
        signatory: 'Principal',
      });
}

export function buildDemoDocumentGjs(taskKey: string): GrapesStoredDocument {
  const k = String(taskKey || '').toLowerCase();

  if (k.includes('certificate')) {
    return {
      gjs: true,
      html: `<div data-print-frame="true" style="width:297mm;height:210mm;background:#faf8f5;padding:10mm;box-sizing:border-box;font-family:Georgia,'Times New Roman',serif;color:#101b3f;">
  <div style="width:100%;height:100%;border:3px double #d97706;padding:8mm;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;background:#ffffff;position:relative;">
    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid #e2e8f0;padding-bottom:5mm;">
      <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:18mm;height:18mm;object-fit:contain;" />
      <div style="text-align:center;flex:1;padding:0 8mm;">
        <div style="font-size:20px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#101b3f;">{{institution_name}}</div>
        <div style="font-size:11px;font-family:system-ui,sans-serif;color:#64748b;margin-top:2px;">{{institution_address}}</div>
      </div>
      <div style="text-align:right;font-family:monospace;font-size:10px;color:#475569;">
        <div>Cert No: <strong>{{certificate_no}}</strong></div>
        <div>Date: {{issue_date}}</div>
      </div>
    </div>
    <div style="text-align:center;padding:8mm 12mm;">
      <div style="font-size:12px;letter-spacing:0.25em;text-transform:uppercase;color:#d97706;font-family:system-ui,sans-serif;font-weight:700;">Certificate of Achievement</div>
      <h1 style="font-size:40px;margin:6px 0 12px;color:#101b3f;">{{award_title}}</h1>
      <p style="font-size:14px;color:#475569;margin:0 0 8px;">This is proudly presented to</p>
      <div style="font-size:32px;font-weight:700;color:#1e3a8a;border-bottom:1.5px solid #d97706;display:inline-block;padding:0 18px 4px;margin-bottom:12px;">{{student_name}}</div>
      <p style="font-size:14px;line-height:1.75;max-width:210mm;margin:0 auto;color:#334155;">Class: <strong>{{class_name}}</strong> • Roll: <strong>{{roll_no}}</strong> • ID: <strong>{{student_id}}</strong><br />In recognition of outstanding academic excellence, discipline, and active contribution during session <strong>{{session_name}}</strong>.</p>
    </div>
    <div style="display:flex;align-items:flex-end;justify-content:space-between;padding-top:4mm;font-family:system-ui,sans-serif;">
      <div style="display:flex;align-items:center;gap:3mm;">
        <div data-gjs-qr="{{qr_code}}" style="width:20mm;height:20mm;border:1px solid #cbd5e1;display:flex;align-items:center;justify-content:center;font-size:8px;color:#475569;">QR VERIFY</div>
        <div style="font-size:9px;color:#64748b;">Scan to verify<br />authentic credential</div>
      </div>
      <div style="text-align:center;">
        <div style="width:45mm;border-bottom:1px solid #101b3f;height:8mm;"></div>
        <div style="font-size:11px;font-weight:700;margin-top:2px;">Class Teacher</div>
      </div>
      <div style="text-align:center;">
        <div style="width:45mm;border-bottom:1px solid #101b3f;height:8mm;"></div>
        <div style="font-size:11px;font-weight:700;margin-top:2px;">Principal / Head</div>
      </div>
    </div>
  </div>
</div>`,
      css: '',
    };
  }

  if (k.includes('receipt')) {
    return {
      gjs: true,
      html: `<div data-print-frame="true" style="width:210mm;min-height:297mm;background:#ffffff;padding:12mm;box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#0f172a;display:flex;flex-direction:column;gap:8mm;">
  <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #2563eb;padding-bottom:5mm;">
    <div style="display:flex;align-items:center;gap:4mm;">
      <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:16mm;height:16mm;object-fit:contain;" />
      <div>
        <div style="font-size:18px;font-weight:800;color:#0f172a;">{{institution_name}}</div>
        <div style="font-size:11px;color:#64748b;">{{institution_address}}</div>
      </div>
    </div>
    <div style="text-align:right;">
      <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#dcfce7;color:#15803d;font-size:10px;font-weight:800;text-transform:uppercase;">Paid Receipt</span>
      <div style="font-size:12px;font-weight:700;font-family:monospace;margin-top:4px;">{{receipt_no}}</div>
      <div style="font-size:10px;color:#64748b;">Date: {{issue_date}}</div>
    </div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:4mm;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:4mm;font-size:11.5px;">
    <div><span style="color:#64748b;">Student Name:</span> <strong>{{student_name}}</strong></div>
    <div><span style="color:#64748b;">Student ID:</span> <strong style="font-family:monospace;">{{student_id}}</strong></div>
    <div><span style="color:#64748b;">Class / Section:</span> <strong>{{class_name}} • {{section_name}}</strong></div>
    <div><span style="color:#64748b;">Roll No:</span> <strong>{{roll_no}}</strong></div>
  </div>
  <table style="width:100%;border-collapse:collapse;font-size:12px;">
    <thead>
      <tr style="background:#0f172a;color:#ffffff;">
        <th style="text-align:left;padding:8px 10px;">Fee Description</th>
        <th style="text-align:right;padding:8px 10px;">Amount</th>
      </tr>
    </thead>
    <tbody>
      <tr style="border-bottom:1px solid #e2e8f0;">
        <td style="padding:9px 10px;">Tuition &amp; Academic Term Fee</td>
        <td style="text-align:right;padding:9px 10px;font-family:monospace;">{{total_amount}}</td>
      </tr>
      <tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;">
        <td style="padding:9px 10px;font-weight:700;">Total Paid</td>
        <td style="text-align:right;padding:9px 10px;font-family:monospace;font-weight:800;color:#15803d;">{{paid_amount}}</td>
      </tr>
      <tr style="border-bottom:1px solid #e2e8f0;">
        <td style="padding:9px 10px;font-weight:700;">Due Balance</td>
        <td style="text-align:right;padding:9px 10px;font-family:monospace;font-weight:700;">{{due_balance}}</td>
      </tr>
    </tbody>
  </table>
  <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;border-top:1px dashed #cbd5e1;padding-top:6mm;">
    <div style="display:flex;align-items:center;gap:3mm;">
      <div data-gjs-qr="{{qr_code}}" style="width:20mm;height:20mm;border:1px solid #cbd5e1;display:flex;align-items:center;justify-content:center;font-size:8px;color:#475569;">QR VERIFY</div>
      <div style="font-size:10px;color:#64748b;">Computer-generated receipt.<br />Scan QR to verify payment status.</div>
    </div>
    <div style="text-align:center;">
      <div style="width:45mm;border-bottom:1px solid #334155;height:8mm;"></div>
      <div style="font-size:10.5px;font-weight:700;margin-top:2px;">Accounts Officer</div>
    </div>
  </div>
</div>`,
      css: '',
    };
  }

  if (k.includes('admit')) {
    return {
      gjs: true,
      html: `<div data-print-frame="true" style="width:210mm;min-height:297mm;background:#ffffff;padding:12mm;box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#0f172a;display:flex;flex-direction:column;gap:6mm;">
  <div style="background:#1e3a8a;color:#ffffff;padding:6mm;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:4mm;">
    <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:16mm;height:16mm;background:#ffffff;border-radius:6px;padding:1mm;object-fit:contain;" />
    <div style="flex:1;text-align:center;">
      <div style="font-size:19px;font-weight:800;">{{institution_name}}</div>
      <div style="font-size:11px;opacity:0.9;">{{institution_address}}</div>
      <div style="display:inline-block;margin-top:3px;padding:2px 12px;border-radius:999px;background:#f59e0b;color:#0f172a;font-size:10px;font-weight:800;letter-spacing:0.08em;">EXAMINATION ADMIT CARD</div>
    </div>
    <div data-gjs-qr="{{qr_code}}" style="width:16mm;height:16mm;background:#ffffff;border-radius:6px;color:#0f172a;display:flex;align-items:center;justify-content:center;font-size:7px;font-weight:700;">QR</div>
  </div>
  <div style="display:flex;gap:6mm;align-items:flex-start;border:1px solid #cbd5e1;border-radius:10px;padding:5mm;">
    <img src="{{student_photo}}" alt="Photo" data-role="photo" style="width:28mm;height:34mm;object-fit:cover;border-radius:6px;border:1.5px solid #1e3a8a;flex-shrink:0;" />
    <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:3mm;font-size:12px;">
      <div><span style="color:#64748b;display:block;font-size:10px;">Candidate Name</span><strong>{{student_name}}</strong></div>
      <div><span style="color:#64748b;display:block;font-size:10px;">Student / Admit ID</span><strong style="font-family:monospace;">{{student_id}}</strong></div>
      <div><span style="color:#64748b;display:block;font-size:10px;">Class / Program</span><strong>{{class_name}}</strong></div>
      <div><span style="color:#64748b;display:block;font-size:10px;">Roll Number</span><strong>{{roll_no}}</strong></div>
      <div><span style="color:#64748b;display:block;font-size:10px;">Exam Session</span><strong>{{session_name}}</strong></div>
      <div><span style="color:#64748b;display:block;font-size:10px;">Exam Center</span><strong>{{institution_name}}</strong></div>
    </div>
  </div>
  <div style="border:1px solid #cbd5e1;border-radius:10px;padding:5mm;background:#ffffff;">
    <div style="font-size:11px;font-weight:800;color:#1e3a8a;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:3mm;">Examination Routine / Schedule</div>
    <div data-gjs-exam-routine="#1e3a8a">{{exam_routine_table}}</div>
  </div>
  <div style="border:1px solid #e2e8f0;border-radius:10px;padding:5mm;background:#f8fafc;font-size:11.5px;line-height:1.7;">
    <div style="font-weight:800;margin-bottom:4px;color:#1e3a8a;">Important Examination Instructions</div>
    <div>1. Candidates must bring this printed Admit Card and valid Student ID to every exam hall.</div>
    <div>2. Arrive at least 20 minutes before the scheduled start time.</div>
    <div>3. Electronic devices, smartwatches, and unauthorized notes are strictly prohibited.</div>
  </div>
  <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;padding-top:10mm;">
    <div style="text-align:center;">
      <div style="width:45mm;border-bottom:1px solid #334155;height:8mm;"></div>
      <div style="font-size:11px;font-weight:700;margin-top:2px;">Candidate Signature</div>
    </div>
    <div style="text-align:center;">
      <div style="width:45mm;border-bottom:1px solid #334155;height:8mm;"></div>
      <div style="font-size:11px;font-weight:700;margin-top:2px;">Controller of Examinations</div>
    </div>
  </div>
</div>`,
      css: '',
    };
  }

  if (k.includes('poster')) {
    return {
      gjs: true,
      html: `<div data-print-frame="true" style="width:210mm;min-height:297mm;background:linear-gradient(160deg,#0f172a 0%,#1e3a8a 55%,#2563eb 100%);color:#ffffff;padding:16mm;box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:flex;flex-direction:column;justify-content:space-between;">
  <div style="display:flex;align-items:center;justify-content:space-between;">
    <div style="display:flex;align-items:center;gap:3mm;">
      <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:14mm;height:14mm;border-radius:8px;background:#ffffff;padding:1mm;object-fit:contain;" />
      <span style="font-size:16px;font-weight:800;">{{institution_name}}</span>
    </div>
    <span style="padding:4px 14px;border-radius:999px;background:#f59e0b;color:#0f172a;font-size:11px;font-weight:800;text-transform:uppercase;">Admissions Open</span>
  </div>
  <div style="text-align:center;padding:12mm 4mm;">
    <h1 style="font-size:48px;font-weight:900;line-height:1.1;margin:0 0 12px;">Shape Your Future With Excellence</h1>
    <p style="font-size:16px;line-height:1.6;opacity:0.9;max-width:150mm;margin:0 auto 20px;">Join our vibrant academic community for modern STEM laboratories, mentorship from experienced faculty, and globally competitive programs.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-top:16px;">
      <div style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.22);border-radius:12px;padding:14px;"><div style="font-size:20px;font-weight:800;">Smart Labs</div><div style="font-size:11px;opacity:0.85;">Science &amp; Computing</div></div>
      <div style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.22);border-radius:12px;padding:14px;"><div style="font-size:20px;font-weight:800;">Top Faculty</div><div style="font-size:11px;opacity:0.85;">Dedicated Mentors</div></div>
      <div style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.22);border-radius:12px;padding:14px;"><div style="font-size:20px;font-weight:800;">Scholarships</div><div style="font-size:11px;opacity:0.85;">Merit-Based Aid</div></div>
    </div>
  </div>
  <div style="background:#ffffff;color:#0f172a;border-radius:14px;padding:6mm 8mm;display:flex;align-items:center;justify-content:space-between;gap:6mm;">
    <div>
      <div style="font-size:16px;font-weight:800;">Apply Online Today</div>
      <div style="font-size:12px;color:#475569;margin-top:2px;">{{institution_address}}</div>
    </div>
    <div data-gjs-qr="{{qr_code}}" style="width:22mm;height:22mm;border:1.5px solid #1e3a8a;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#1e3a8a;flex-shrink:0;">SCAN APPLY</div>
  </div>
</div>`,
      css: '',
    };
  }

  // Formal A4 Portrait document (TC / Testimonial)
  const isTestimonial = k.includes('testimonial');
  const title = isTestimonial ? 'STUDENT TESTIMONIAL' : 'TRANSFER CERTIFICATE (TC)';
  const bodyText = isTestimonial
    ? 'This is to certify that <strong>{{student_name}}</strong> (ID: <strong>{{student_id}}</strong>, Roll: <strong>{{roll_no}}</strong>), child of <strong>{{guardian_name}}</strong>, was a bonafide student of class <strong>{{class_name}}</strong> during session <strong>{{session_name}}</strong>. Throughout their tenure, they demonstrated exemplary moral character, academic dedication, and active participation in campus activities.'
    : 'This is to certify that <strong>{{student_name}}</strong> (ID: <strong>{{student_id}}</strong>, Roll: <strong>{{roll_no}}</strong>), ward of <strong>{{guardian_name}}</strong>, was enrolled in class <strong>{{class_name}}</strong> during session <strong>{{session_name}}</strong>. All institutional dues have been duly cleared and they leave with good academic standing and moral character.';

  return {
    gjs: true,
    html: `<div data-print-frame="true" style="width:210mm;min-height:297mm;background:#faf8f5;padding:12mm;box-sizing:border-box;font-family:Georgia,'Times New Roman',serif;color:#101b3f;">
  <div style="min-height:273mm;border:2px solid #101b3f;padding:10mm;box-sizing:border-box;background:#ffffff;display:flex;flex-direction:column;justify-content:space-between;">
    <div style="text-align:center;border-bottom:1.5px solid #d97706;padding-bottom:6mm;">
      <img src="{{institution_logo}}" alt="Logo" data-role="logo" style="width:20mm;height:20mm;object-fit:contain;margin:0 auto 3mm;display:block;" />
      <h1 style="font-size:22px;margin:0;letter-spacing:0.04em;text-transform:uppercase;">{{institution_name}}</h1>
      <div style="font-size:11px;font-family:system-ui,sans-serif;color:#64748b;margin-top:2px;">{{institution_address}}</div>
      <div style="display:inline-block;margin-top:5mm;padding:4px 18px;background:#101b3f;color:#ffffff;font-family:system-ui,sans-serif;font-size:12px;font-weight:800;letter-spacing:0.12em;">${title}</div>
    </div>
    <div style="padding:10mm 2mm;font-size:14.5px;line-height:2;color:#1e293b;text-align:justify;">
      <div style="display:flex;justify-content:space-between;font-family:monospace;font-size:11px;color:#475569;margin-bottom:8mm;">
        <span>Ref No: <strong>{{certificate_no}}</strong></span>
        <span>Issue Date: <strong>{{issue_date}}</strong></span>
      </div>
      <p>${bodyText}</p>
      <p style="margin-top:6mm;">We wish them continued success and distinction in all future academic and personal endeavors.</p>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;padding-top:10mm;font-family:system-ui,sans-serif;">
      <div style="display:flex;align-items:center;gap:3mm;">
        <div data-gjs-qr="{{qr_code}}" style="width:20mm;height:20mm;border:1px solid #cbd5e1;display:flex;align-items:center;justify-content:center;font-size:8px;color:#475569;">QR VERIFY</div>
        <div style="font-size:9.5px;color:#64748b;">Scan to verify<br />official record</div>
      </div>
      <div style="text-align:center;">
        <div style="width:50mm;border-bottom:1px solid #101b3f;height:10mm;"></div>
        <div style="font-size:11px;font-weight:700;margin-top:2px;">Principal / Headmaster</div>
      </div>
    </div>
  </div>
</div>`,
    css: '',
  };
}

export function buildDemoTemplateGjs(taskKey: string, side: 'front' | 'back' = 'front'): GrapesStoredDocument {
  const k = String(taskKey || '').toLowerCase();
  if (
    k.includes('student_id') ||
    k.includes('teacher_id') ||
    k.includes('officer_id') ||
    k.includes('developer_id') ||
    k.includes('club_member') ||
    k.includes('club_id')
  ) {
    return buildDemoIdCardGjs(k, side);
  }
  return buildDemoDocumentGjs(k);
}
