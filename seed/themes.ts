import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './db.ts';
import { seedUiuAcademicTheme } from './uiuAcademicTheme.ts';

export { seedUiuAcademicTheme };

interface GjsDoc {
  gjs: true;
  html: string;
  css: string;
}

interface ThemeSpec {
  name: string;
  slug: string;
  category: string;
  description: string;
  is_default: boolean;
  primary: string;
  secondary: string;
  accent: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  radius: string;
  btnRadius: string;
  headingFont: string;
  bodyFont: string;
  styleVariant: 'minimal' | 'heritage' | 'vanguard';
}

const gjs = (html: string, css: string): GjsDoc => ({
  gjs: true,
  html: html.trim(),
  css: css.trim(),
});

function buildThemeCss(t: ThemeSpec): string {
  const cardBorder =
    t.styleVariant === 'heritage'
      ? `2px solid ${t.border}; box-shadow: 0 2px 10px rgba(16, 27, 63, 0.06);`
      : t.styleVariant === 'vanguard'
        ? `1px solid ${t.border}; box-shadow: 0 12px 28px rgba(124, 58, 237, 0.08);`
        : `1px solid ${t.border}; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);`;

  const navBg =
    t.styleVariant === 'minimal'
      ? 'rgba(255, 255, 255, 0.88); backdrop-filter: blur(12px);'
      : t.styleVariant === 'heritage'
        ? t.primary
        : 'rgba(255, 255, 255, 0.94); backdrop-filter: blur(14px);';

  const navFg = t.styleVariant === 'heritage' ? '#f8fafc' : t.text;

  return `
:root {
  --primary: ${t.primary};
  --secondary: ${t.secondary};
  --accent: ${t.accent};
  --bg: ${t.bg};
  --surface: ${t.surface};
  --fg: ${t.text};
  --muted: ${t.muted};
  --border: ${t.border};
  --radius: ${t.radius};
  --btn-radius: ${t.btnRadius};
  --font-heading: ${t.headingFont};
  --font-body: ${t.bodyFont};
}
.gt-page { background: var(--bg); color: var(--fg); font-family: var(--font-body); width: 100%; overflow-x: hidden; }
.gt-container { width: 100%; margin: 0; padding: 0 24px; box-sizing: border-box; }
.gt-section { padding: 48px 0; width: 100%; }
.gt-section-alt { padding: 48px 0; width: 100%; background: var(--surface); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.gt-hero { padding: 64px 0 56px; border-bottom: 1px solid var(--border); background: ${
    t.styleVariant === 'vanguard'
      ? `linear-gradient(135deg, ${t.primary}14 0%, ${t.secondary}12 55%, ${t.accent}10 100%)`
      : t.styleVariant === 'heritage'
        ? `linear-gradient(180deg, ${t.primary} 0%, #172554 100%)`
        : `radial-gradient(circle at top right, ${t.accent}18, transparent 48%), var(--surface)`
  }; color: ${t.styleVariant === 'heritage' ? '#f8fafc' : 'var(--fg)'}; }
.gt-hero-grid { display: grid; grid-template-columns: ${t.styleVariant === 'vanguard' ? '1.35fr 0.65fr' : '1.15fr 0.85fr'}; gap: 28px; align-items: center; }
.gt-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; background: ${t.styleVariant === 'heritage' ? 'rgba(217,119,6,0.2)' : `${t.primary}14`}; color: ${t.styleVariant === 'heritage' ? '#fbbf24' : 'var(--primary)'}; border: 1px solid ${t.styleVariant === 'heritage' ? 'rgba(251,191,36,0.4)' : `${t.primary}30`}; }
.gt-h1 { font-family: var(--font-heading); font-size: 44px; line-height: 1.12; font-weight: 800; letter-spacing: -0.025em; margin: 14px 0 14px; }
.gt-h2 { font-family: var(--font-heading); font-size: 28px; line-height: 1.2; font-weight: 700; letter-spacing: -0.02em; margin: 0 0 8px; }
.gt-h3 { font-family: var(--font-heading); font-size: 17px; line-height: 1.3; font-weight: 700; margin: 0; color: var(--fg); }
.gt-lead { font-size: 15px; line-height: 1.65; color: ${t.styleVariant === 'heritage' ? '#cbd5e1' : 'var(--muted)'}; margin: 0; max-width: 640px; }
.gt-muted { font-size: 13px; line-height: 1.55; color: var(--muted); margin: 0; }
.gt-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px; }
.gt-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 20px; border-radius: var(--btn-radius); font-size: 13px; font-weight: 600; text-decoration: none; white-space: nowrap; transition: transform 150ms ease, opacity 150ms ease; border: 1px solid transparent; }
.gt-btn:hover { transform: translateY(-1px); opacity: 0.94; }
.gt-btn-primary { background: ${t.styleVariant === 'heritage' ? 'var(--accent)' : 'var(--primary)'}; color: #ffffff; }
.gt-btn-outline { background: var(--surface); color: var(--fg); border-color: var(--border); }
.gt-grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; }
.gt-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
.gt-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.gt-card { background: var(--surface); border-radius: var(--radius); border: ${cardBorder} padding: 20px; display: flex; flex-direction: column; gap: 10px; min-width: 0; transition: transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease; }
.gt-card:hover { transform: translateY(-2px); border-color: var(--primary); }
.gt-card-media { width: 100%; height: 170px; object-fit: cover; border-radius: calc(var(--radius) - 4px); background: var(--bg); }
.gt-card-link { font-size: 12px; font-weight: 700; color: var(--primary); text-decoration: none; margin-top: auto; display: inline-flex; align-items: center; gap: 4px; }
.gt-card-link:hover { text-decoration: underline; }
.gt-section-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 24px; }
.gt-stat-num { font-family: var(--font-heading); font-size: 30px; font-weight: 800; color: var(--primary); line-height: 1; }
.gt-meta { font-size: 11px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
.gt-page-header { padding: 48px 0 36px; border-bottom: 1px solid var(--border); background: ${t.styleVariant === 'heritage' ? t.primary : 'var(--surface)'}; color: ${t.styleVariant === 'heritage' ? '#f8fafc' : 'var(--fg)'}; }
.gt-navbar { position: sticky; top: 0; z-index: 40; width: 100%; background: ${navBg} color: ${navFg}; border-bottom: 1px solid ${t.styleVariant === 'heritage' ? 'rgba(255,255,255,0.12)' : 'var(--border)'}; }
.gt-nav-inner { width: 100%; margin: 0; padding: 0 24px; height: 66px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.gt-nav-links { display: flex; align-items: center; gap: 6px; }
.gt-nav-link { padding: 7px 11px; border-radius: 8px; font-size: 13px; font-weight: 600; text-decoration: none; color: inherit; white-space: nowrap; }
.gt-nav-link:hover { background: ${t.styleVariant === 'heritage' ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.06)'}; }
.gt-dd { position: relative; }
.gt-dd-menu { position: absolute; top: 100%; left: 0; padding-top: 6px; min-width: 210px; z-index: 50; }
.gt-dd-panel { background: var(--surface); color: var(--fg); border: 1px solid var(--border); border-radius: var(--radius); padding: 6px; box-shadow: 0 12px 30px rgba(15,23,42,0.16); display: flex; flex-direction: column; gap: 2px; }
.gt-dd-item { padding: 8px 12px; border-radius: 6px; font-size: 12px; font-weight: 500; text-decoration: none; color: var(--fg); }
.gt-dd-item:hover { background: var(--bg); color: var(--primary); }
.gt-footer { background: var(--secondary); color: #f8fafc; padding: 48px 0 28px; width: 100%; }
.gt-footer-grid { display: grid; grid-template-columns: 1.5fr repeat(3, 1fr); gap: 28px; }
.gt-footer a { color: #cbd5e1; text-decoration: none; font-size: 13px; }
.gt-footer a:hover { color: #ffffff; text-decoration: underline; }
.gt-table-wrap { width: 100%; overflow-x: auto; }
.gt-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.gt-table th, .gt-table td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--border); }
.gt-table th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); background: var(--bg); }
.gt-input { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg); color: var(--fg); font-size: 13px; box-sizing: border-box; }
.gt-detail-card { background: var(--surface); border-radius: var(--radius); border: ${cardBorder} padding: 32px; display: flex; flex-direction: column; gap: 16px; }
@media (max-width: 1024px) {
  .gt-hero-grid { grid-template-columns: 1fr; }
  .gt-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gt-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gt-footer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gt-nav-links { display: none; }
  .gt-h1 { font-size: 36px; }
}
@media (max-width: 640px) {
  .gt-section, .gt-section-alt { padding: 32px 0; }
  .gt-hero { padding: 40px 0 36px; }
  .gt-h1 { font-size: 28px; }
  .gt-h2 { font-size: 22px; }
  .gt-grid-4, .gt-grid-3, .gt-grid-2, .gt-footer-grid { grid-template-columns: 1fr; }
  .gt-detail-card { padding: 20px; }
}
`.trim();
}

function buildNavbarDoc(t: ThemeSpec, css: string): GjsDoc {
  return gjs(
    `<header class="gt-navbar">
  <div class="gt-nav-inner">
    <a href="/" style="display:inline-flex;align-items:center;gap:10px;font-weight:800;font-size:17px;text-decoration:none;color:inherit;letter-spacing:-0.02em;min-width:0;">
      <img data-gjs-site-logo="true" data-role="logo" src="" alt="Logo" style="width:32px;height:32px;object-fit:contain;border-radius:6px;display:none;flex-shrink:0;" />
      <span data-gjs-site-brand="true" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Campus Portal</span>
    </a>
    <nav class="gt-nav-links">
      <a href="/" class="gt-nav-link">Home</a>
      <div class="gt-dd" data-gjs-nav-dropdown="true">
        <button type="button" data-gjs-dropdown-toggle="true" class="gt-nav-link" style="background:transparent;border:0;cursor:pointer;">Academics ▾</button>
        <div data-gjs-dropdown-menu="true" class="gt-dd-menu hidden">
          <div class="gt-dd-panel">
            <a href="/academic" class="gt-dd-item">Academic Overview</a>
            <a href="/department-info" class="gt-dd-item">Departments</a>
            <a href="/class-info" class="gt-dd-item">Classes</a>
            <a href="/courses" class="gt-dd-item">Courses</a>
            <a href="/admissions" class="gt-dd-item">Admissions</a>
          </div>
        </div>
      </div>
      <div class="gt-dd" data-gjs-nav-dropdown="true">
        <button type="button" data-gjs-dropdown-toggle="true" class="gt-nav-link" style="background:transparent;border:0;cursor:pointer;">Campus ▾</button>
        <div data-gjs-dropdown-menu="true" class="gt-dd-menu hidden">
          <div class="gt-dd-panel">
            <a href="/teachers" class="gt-dd-item">Faculty</a>
            <a href="/officers" class="gt-dd-item">Officers</a>
            <a href="/clubs" class="gt-dd-item">Clubs & Societies</a>
            <a href="/facilities" class="gt-dd-item">Facilities</a>
            <a href="/hostels" class="gt-dd-item">Hostels</a>
            <a href="/gallery" class="gt-dd-item">Gallery</a>
          </div>
        </div>
      </div>
      <div class="gt-dd" data-gjs-nav-dropdown="true">
        <button type="button" data-gjs-dropdown-toggle="true" class="gt-nav-link" style="background:transparent;border:0;cursor:pointer;">Bulletins ▾</button>
        <div data-gjs-dropdown-menu="true" class="gt-dd-menu hidden">
          <div class="gt-dd-panel">
            <a href="/notices" class="gt-dd-item">Official Notices</a>
            <a href="/news" class="gt-dd-item">News & Press</a>
            <a href="/events" class="gt-dd-item">Events</a>
            <a href="/awards" class="gt-dd-item">Awards</a>
          </div>
        </div>
      </div>
      <a href="/contact" class="gt-nav-link">Contact</a>
    </nav>
    <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
      <a href="/auth/access" class="gt-btn gt-btn-outline" style="padding:7px 14px;font-size:12px;">Portal</a>
      <a href="/pay" class="gt-btn gt-btn-primary" style="padding:7px 14px;font-size:12px;">Pay Fees</a>
      <button type="button" data-gjs-sidebar-toggle="true" style="padding:7px 10px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--fg);cursor:pointer;" aria-label="Open menu">☰</button>
    </div>
  </div>
</header>`,
    css
  );
}

function buildSidebarDoc(css: string): GjsDoc {
  const linkGroups = [
    ['Core', [['Home', '/'], ['About', '/about'], ['Admissions', '/admissions'], ['Pay Fees', '/pay']]],
    ['Academics', [['Academic Overview', '/academic'], ['Departments', '/department-info'], ['Classes', '/class-info'], ['Courses', '/courses']]],
    ['People', [['Faculty', '/teachers'], ['Officers', '/officers'], ['Board Members', '/board-members'], ['Institution Heads', '/institution-heads'], ['Alumni', '/alumni']]],
    ['Bulletins', [['Notices', '/notices'], ['News', '/news'], ['Events', '/events'], ['Awards', '/awards']]],
    ['Campus Life', [['Clubs', '/clubs'], ['Club News', '/club-news'], ['Facilities', '/facilities'], ['Hostels', '/hostels'], ['Infrastructure', '/infrastructure'], ['Gallery', '/gallery']]],
    ['Support', [['FAQs', '/faqs'], ['Policies', '/policies'], ['Contact', '/contact']]],
  ] as const;

  const groupsHtml = linkGroups
    .map(
      ([grp, items]) =>
        `<div style="margin-bottom:14px;"><div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--muted);padding:0 10px 6px;">${grp}</div>${items
          .map(
            ([label, href]) =>
              `<a href="${href}" style="display:block;padding:8px 10px;border-radius:8px;font-size:13px;font-weight:500;color:var(--fg);text-decoration:none;">${label}</a>`
          )
          .join('')}</div>`
    )
    .join('');

  return gjs(
    `<aside data-position="right" style="width:100%;height:100%;display:flex;flex-direction:column;background:var(--surface);color:var(--fg);">
  <div style="padding:14px 16px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;">
    <span data-gjs-site-brand="true" style="font-weight:800;font-size:15px;">Campus Portal</span>
    <button type="button" data-gjs-sidebar-close="true" style="padding:4px 8px;border:1px solid var(--border);border-radius:6px;background:var(--bg);color:var(--fg);cursor:pointer;">✕</button>
  </div>
  <div style="flex:1;overflow-y:auto;padding:12px;">${groupsHtml}</div>
</aside>`,
    css
  );
}

function buildFooterDoc(t: ThemeSpec, css: string): GjsDoc {
  return gjs(
    `<footer class="gt-footer">
  <div class="gt-container">
    <div class="gt-footer-grid">
      <div style="display:flex;flex-direction:column;gap:10px;" data-gjs-api-endpoint="home/institution-info">
        <div style="display:flex;align-items:center;gap:10px;">
          <img data-gjs-site-logo="true" data-role="logo" src="" alt="Logo" style="width:34px;height:34px;object-fit:contain;border-radius:6px;display:none;background:#ffffff;padding:2px;" />
          <div data-gjs-site-brand="true" style="font-size:20px;font-weight:800;">Campus Portal</div>
        </div>
        <p style="font-size:13px;color:#cbd5e1;margin:0;line-height:1.6;">Official digital academic portal delivering transparent notices, courses, admissions, and campus services.</p>
        <div style="font-size:12px;color:#cbd5e1;display:flex;flex-direction:column;gap:4px;">
          <span data-gjs-site-address="true"></span>
          <span data-gjs-site-email="true"></span>
          <span data-gjs-site-phone="true"></span>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:${t.accent};">Academics</div>
        <a href="/academic">Academic Config</a>
        <a href="/department-info">Departments</a>
        <a href="/courses">Courses</a>
        <a href="/admissions">Admissions</a>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:${t.accent};">Campus</div>
        <a href="/notices">Notices</a>
        <a href="/events">Events</a>
        <a href="/news">News</a>
        <a href="/teachers">Faculty</a>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:${t.accent};">Support</div>
        <a href="/faqs">FAQs</a>
        <a href="/policies">Policies</a>
        <a href="/contact">Contact</a>
        <a href="/pay">Pay Fees</a>
      </div>
    </div>
    <div style="margin-top:32px;padding-top:18px;border-top:1px solid rgba(255,255,255,0.12);display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;font-size:12px;color:#94a3b8;">
      <span>© ${new Date().getFullYear()} All rights reserved.</span>
      <span>Powered by Cricen Campus Cloud</span>
    </div>
  </div>
</footer>`,
    css
  );
}

const pageHead = (eyebrow: string, title: string, desc: string) => `
<section class="gt-page-header">
  <div class="gt-container">
    <span class="gt-badge">${eyebrow}</span>
    <h1 class="gt-h1">${title}</h1>
    <p class="gt-lead">${desc}</p>
  </div>
</section>`;

const dynamicCardSection = (opts: {
  id?: string;
  alt?: boolean;
  eyebrow?: string;
  heading: string;
  subtitle?: string;
  endpoint: string;
  limit?: number;
  cols?: 'gt-grid-2' | 'gt-grid-3' | 'gt-grid-4';
  viewAllHref?: string;
  viewAllLabel?: string;
  emptyText: string;
  cardHtml: string;
}) => `
<section${opts.id ? ` id="${opts.id}"` : ''} class="${opts.alt ? 'gt-section-alt' : 'gt-section'}">
  <div class="gt-container">
    <div class="gt-section-head">
      <div>
        ${opts.eyebrow ? `<span class="gt-badge">${opts.eyebrow}</span>` : ''}
        <h2 class="gt-h2" style="margin-top:${opts.eyebrow ? '8px' : '0'};">${opts.heading}</h2>
        ${opts.subtitle ? `<p class="gt-muted">${opts.subtitle}</p>` : ''}
      </div>
      ${opts.viewAllHref ? `<a href="${opts.viewAllHref}" class="gt-btn gt-btn-outline" style="padding:8px 14px;font-size:12px;">${opts.viewAllLabel || 'View All'} →</a>` : ''}
    </div>
    <div data-gjs-dynamic-list="true" data-gjs-api-endpoint="${opts.endpoint}" data-gjs-limit="${opts.limit ?? 6}" data-gjs-sort="desc" data-gjs-empty-text="${opts.emptyText}">
      <div data-gjs-item-template="true" class="${opts.cols || 'gt-grid-3'}">
        <article class="gt-card">
          ${opts.cardHtml}
        </article>
      </div>
    </div>
  </div>
</section>`;

const detailViewPage = (eyebrow: string, endpoint: string, backHref: string, backLabel: string, extraHtml = '') => `
<div class="gt-page">
  <section class="gt-section">
    <div class="gt-container" style="max-width:860px;">
      <a href="${backHref}" class="gt-btn gt-btn-outline" style="padding:7px 14px;font-size:12px;margin-bottom:20px;">← ${backLabel}</a>
      <article class="gt-detail-card" data-gjs-api-endpoint="${endpoint}">
        <span class="gt-badge">${eyebrow}</span>
        <h1 class="gt-h1" style="font-size:32px;margin:4px 0;" data-gjs-bind-field="title" data-gjs-bind-fallback="Loading record...">{{ data.title }}</h1>
        <span class="gt-meta" data-gjs-bind-field="published_date" data-gjs-bind-formatter="date" data-gjs-hide-empty="yes">{{ data.published_date }}</span>
        <p class="gt-muted" style="font-size:15px;line-height:1.75;white-space:pre-line;" data-gjs-bind-field="description" data-gjs-bind-fallback="Details are synced live from your campus portal.">{{ data.description }}</p>
        ${extraHtml}
      </article>
    </div>
  </section>
</div>`;

function buildAll30Pages(t: ThemeSpec, css: string): Array<{
  title: string;
  slug: string;
  page_type: string;
  is_homepage: boolean;
  sort_order: number;
  puck_data: GjsDoc;
}> {
  const mk = (
    title: string,
    slug: string,
    page_type: string,
    sort_order: number,
    html: string,
    is_homepage = false
  ) => ({
    title,
    slug,
    page_type,
    is_homepage,
    sort_order,
    puck_data: gjs(html, css),
  });

  return [
    // 1. Home
    mk(
      'Home',
      'home',
      'homepage',
      1,
      `<div class="gt-page">
  <section class="gt-hero">
    <div class="gt-container">
      <div class="gt-hero-grid">
        <div>
          <span class="gt-badge">Official Digital Campus</span>
          <h1 class="gt-h1" data-gjs-site-brand="true">Welcome to Our Campus</h1>
          <p class="gt-lead">Transparent academic operations, live notices, faculty directories, courses, admissions, and secure online fee payment.</p>
          <div class="gt-actions">
            <a href="/admissions" class="gt-btn gt-btn-primary">Apply for Admission</a>
            <a href="/notices" class="gt-btn gt-btn-outline">Official Notices</a>
            <a href="/pay" class="gt-btn gt-btn-outline">Pay Fees</a>
          </div>
        </div>
        <div class="gt-card" style="color:var(--fg);">
          <span class="gt-meta">Quick Highlights</span>
          <div class="gt-grid-2" data-gjs-api-endpoint="home/stats">
            <div><div class="gt-stat-num" data-gjs-bind-field="total_students" data-gjs-bind-fallback="1,200+">1,200+</div><div class="gt-muted">Students</div></div>
            <div><div class="gt-stat-num" data-gjs-bind-field="total_teachers" data-gjs-bind-fallback="85+">85+</div><div class="gt-muted">Faculty</div></div>
            <div><div class="gt-stat-num" data-gjs-bind-field="total_courses" data-gjs-bind-fallback="40+">40+</div><div class="gt-muted">Courses</div></div>
            <div><div class="gt-stat-num" data-gjs-bind-field="total_awards" data-gjs-bind-fallback="25+">25+</div><div class="gt-muted">Awards</div></div>
          </div>
        </div>
      </div>
    </div>
  </section>
  ${dynamicCardSection({
    alt: true,
    eyebrow: 'Bulletins',
    heading: 'Latest Official Notices',
    subtitle: 'Pinned circulars and time-sensitive directives from the Registrar.',
    endpoint: 'home/notices',
    limit: 3,
    cols: 'gt-grid-3',
    viewAllHref: '/notices',
    emptyText: 'No published notices at the moment.',
    cardHtml: `<span class="gt-meta" data-gjs-bind-field="published_date" data-gjs-bind-formatter="date">{{ item.published_date }}</span>
<h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3>
<p class="gt-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p>
<a href="/notices/{{ item.slug }}" data-gjs-href-template="/notices/{{ item.slug }}" class="gt-card-link">Read Notice →</a>`,
  })}
  ${dynamicCardSection({
    eyebrow: 'Courses',
    heading: 'Featured Academic Courses',
    subtitle: 'Publicly open programs guided by campus faculty.',
    endpoint: 'home/courses',
    limit: 3,
    cols: 'gt-grid-3',
    viewAllHref: '/courses',
    emptyText: 'No public courses available yet.',
    cardHtml: `<span class="gt-badge" data-gjs-bind-field="level" data-gjs-bind-fallback="Program">{{ item.level }}</span>
<h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3>
<p class="gt-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p>
<div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;">
  <span class="gt-meta" data-gjs-bind-field="price" data-gjs-bind-formatter="currency">{{ item.price }}</span>
  <a href="/courses/{{ item.slug }}" data-gjs-href-template="/courses/{{ item.slug }}" class="gt-card-link">Details →</a>
</div>`,
  })}
  ${dynamicCardSection({
    alt: true,
    eyebrow: 'Events',
    heading: 'Upcoming Campus Events',
    endpoint: 'home/events',
    limit: 3,
    cols: 'gt-grid-3',
    viewAllHref: '/events',
    emptyText: 'No upcoming events scheduled.',
    cardHtml: `<span class="gt-meta" data-gjs-bind-field="event_date" data-gjs-bind-formatter="date">{{ item.event_date }}</span>
<h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3>
<p class="gt-muted" data-gjs-bind-field="location" data-gjs-bind-fallback="Main Campus">{{ item.location }}</p>
<a href="/events/{{ item.slug }}" data-gjs-href-template="/events/{{ item.slug }}" class="gt-card-link">Event Details →</a>`,
  })}
  ${dynamicCardSection({
    eyebrow: 'Leadership',
    heading: 'Message from Institution Head',
    endpoint: 'home/institution-heads',
    limit: 1,
    cols: 'gt-grid-2',
    viewAllHref: '/institution-heads',
    emptyText: 'Leadership message coming soon.',
    cardHtml: `<div style="display:flex;align-items:flex-start;gap:14px;"><img data-gjs-bind-field="photo_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" data-role="photo" src="" alt="" style="width:72px;height:72px;border-radius:12px;object-fit:cover;flex-shrink:0;" /><div style="display:flex;flex-direction:column;gap:6px;min-width:0;"><span class="gt-badge" data-gjs-bind-field="title" data-gjs-bind-fallback="Principal">{{ item.title }}</span><h3 class="gt-h3" data-gjs-bind-field="full_name">{{ item.full_name }}</h3><p class="gt-muted" data-gjs-bind-field="message" data-gjs-bind-formatter="truncate">{{ item.message }}</p></div></div>`,
  })}
  ${dynamicCardSection({
    alt: true,
    eyebrow: 'Press',
    heading: 'Latest News & Stories',
    endpoint: 'home/news',
    limit: 3,
    cols: 'gt-grid-3',
    viewAllHref: '/news',
    emptyText: 'No news stories published yet.',
    cardHtml: `<img class="gt-card-media" src="" alt="" data-gjs-bind-field="image" data-gjs-hide-empty="yes" />
<span class="gt-meta" data-gjs-bind-field="category" data-gjs-bind-fallback="Campus">{{ item.category }}</span>
<h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3>
<p class="gt-muted" data-gjs-bind-field="summary" data-gjs-bind-formatter="truncate">{{ item.summary }}</p>
<a href="/news/{{ item.slug }}" data-gjs-href-template="/news/{{ item.slug }}" class="gt-card-link">Read Story →</a>`,
  })}
  <section class="gt-section">
    <div class="gt-container">
      <div class="gt-card" style="background:var(--primary);color:#ffffff;padding:36px;text-align:center;align-items:center;">
        <h2 class="gt-h2" style="color:#ffffff;">Ready to Join Our Academic Community?</h2>
        <p style="font-size:14px;opacity:0.92;max-width:560px;margin:0;">Explore admission guidelines, fee schedules, and online application steps for the upcoming session.</p>
        <div class="gt-actions" style="justify-content:center;">
          <a href="/admissions" class="gt-btn" style="background:#ffffff;color:var(--primary);">Start Application</a>
          <a href="/contact" class="gt-btn" style="border:1px solid rgba(255,255,255,0.4);color:#ffffff;">Contact Office</a>
        </div>
      </div>
    </div>
  </section>
</div>`,
      true
    ),

    // 2. About
    mk(
      'About',
      'about',
      'about',
      2,
      `<div class="gt-page">
  ${pageHead('Institution Profile', 'About Our Campus', 'Our mission, heritage, milestones, and academic collaborations.')}
  <section class="gt-section">
    <div class="gt-container">
      <div class="gt-card" data-gjs-api-endpoint="home/institution-info" style="display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:18px;">
        <div style="display:flex;align-items:center;gap:14px;min-width:220px;">
          <img data-gjs-bind-field="logo_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" data-role="logo" src="" alt="Institution Logo" style="width:60px;height:60px;object-fit:contain;border-radius:12px;border:1px solid var(--border);padding:4px;background:#ffffff;flex-shrink:0;" />
          <div>
            <span class="gt-badge" data-gjs-bind-field="institution_type" data-gjs-bind-fallback="Institution">{{ data.institution_type }}</span>
            <h2 class="gt-h2" data-gjs-bind-field="name">{{ data.name }}</h2>
            <p class="gt-meta" data-gjs-bind-field="address">{{ data.address }}</p>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;font-size:13px;">
          <span><strong>Email:</strong> <span data-gjs-bind-field="email">{{ data.email }}</span></span>
          <span><strong>Phone:</strong> <span data-gjs-bind-field="phone">{{ data.phone }}</span></span>
          <span><strong>EIIN:</strong> <span data-gjs-bind-field="eiin_number" data-gjs-bind-fallback="—">{{ data.eiin_number }}</span></span>
        </div>
      </div>
    </div>
  </section>
  ${dynamicCardSection({
    heading: 'Overview & Vision',
    endpoint: 'home/about',
    limit: 6,
    cols: 'gt-grid-2',
    emptyText: 'Institution overview details coming soon.',
    cardHtml: `<span class="gt-badge" data-gjs-bind-field="section_type" data-gjs-bind-fallback="Overview">{{ item.section_type }}</span>
<h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3>
<p class="gt-muted" data-gjs-bind-field="description">{{ item.description }}</p>`,
  })}
  ${dynamicCardSection({
    alt: true,
    heading: 'Campus Milestones',
    endpoint: 'home/milestones',
    limit: 6,
    cols: 'gt-grid-3',
    emptyText: 'No milestones added yet.',
    cardHtml: `<span class="gt-stat-num" data-gjs-bind-field="year">{{ item.year }}</span>
<h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3>
<p class="gt-muted" data-gjs-bind-field="description">{{ item.description }}</p>`,
  })}
</div>`
    ),

    // 3. Academic (strict single primary-column view + academic expenses table!)
    mk(
      'Academic',
      'academic',
      'academic',
      3,
      `<div class="gt-page">
  ${pageHead('Academics', 'Academic Structure & Fee Schedule', 'Live primary academic configuration and tuition/expense transparency.')}
  ${dynamicCardSection({
    heading: 'Academic Programs',
    endpoint: 'home/academic-config',
    limit: 12,
    cols: 'gt-grid-3',
    emptyText: 'Academic configuration has not been published yet.',
    cardHtml: `<span class="gt-badge" data-gjs-bind-field="code" data-gjs-bind-fallback="Program">{{ item.code }}</span>
<h3 class="gt-h3" data-gjs-bind-field="name">{{ item.name }}</h3>
<p class="gt-muted" data-gjs-bind-field="description" data-gjs-bind-fallback="Official academic unit.">{{ item.description }}</p>`,
  })}
  <section class="gt-section-alt">
    <div class="gt-container">
      <div class="gt-section-head"><div><span class="gt-badge">Transparency</span><h2 class="gt-h2" style="margin-top:8px;">Academic Expense Schedule</h2></div></div>
      <div class="gt-card gt-table-wrap" data-gjs-dynamic-list="true" data-gjs-api-endpoint="home/academic-expenses" data-gjs-limit="20" data-gjs-empty-text="No published fee expenses yet.">
        <div data-gjs-item-template="true" class="gt-grid-3">
          <div class="gt-card" style="padding:14px;">
            <span class="gt-meta" data-gjs-bind-field="category" data-gjs-bind-fallback="Fee">{{ item.category }}</span>
            <h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3>
            <div class="gt-stat-num" style="font-size:22px;" data-gjs-bind-field="amount" data-gjs-bind-formatter="currency">{{ item.amount }}</div>
          </div>
        </div>
      </div>
    </div>
  </section>
</div>`
    ),

    // 4. Department Info
    mk(
      'Departments',
      'department-info',
      'departments',
      4,
      `<div class="gt-page">${pageHead('Academics', 'Departments', 'Academic departments, curricula, and leadership.')}${dynamicCardSection({
        heading: 'All Departments',
        endpoint: 'home/departments',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No departments published yet.',
        cardHtml: `<span class="gt-badge" data-gjs-bind-field="code" data-gjs-bind-fallback="Dept">{{ item.code }}</span><h3 class="gt-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="gt-muted" data-gjs-bind-field="description">{{ item.description }}</p>`,
      })}</div>`
    ),

    // 5. Class Info
    mk(
      'Classes',
      'class-info',
      'classes',
      5,
      `<div class="gt-page">${pageHead('Academics', 'Classes & Cohorts', 'Active academic classes, capacity, and details.')}${dynamicCardSection({
        heading: 'Class Directory',
        endpoint: 'home/classes',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No classes configured yet.',
        cardHtml: `<span class="gt-badge" data-gjs-bind-field="code" data-gjs-bind-fallback="Class">{{ item.code }}</span><h3 class="gt-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="gt-muted" data-gjs-bind-field="description">{{ item.description }}</p>`,
      })}</div>`
    ),

    // 6. Teachers
    mk(
      'Faculty',
      'teachers',
      'teachers',
      6,
      `<div class="gt-page">${pageHead('People', 'Faculty Directory', 'Experienced educators and academic mentors.')}${dynamicCardSection({
        heading: 'Our Teachers',
        endpoint: 'home/teachers',
        limit: 30,
        cols: 'gt-grid-4',
        emptyText: 'No faculty profiles published yet.',
        cardHtml: `<img class="gt-card-media" src="" alt="" data-gjs-bind-field="photo_url" data-gjs-hide-empty="yes" style="height:190px;object-fit:cover;" /><span class="gt-meta" data-gjs-bind-field="designation" data-gjs-bind-fallback="Faculty">{{ item.designation }}</span><h3 class="gt-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="gt-muted" data-gjs-bind-field="email">{{ item.email }}</p>`,
      })}</div>`
    ),

    // 7. Officers
    mk(
      'Officers',
      'officers',
      'officers',
      7,
      `<div class="gt-page">${pageHead('People', 'Administrative Officers', 'Key administrative contacts supporting campus operations.')}${dynamicCardSection({
        heading: 'Officers Directory',
        endpoint: 'home/officers',
        limit: 24,
        cols: 'gt-grid-4',
        emptyText: 'No officer profiles published yet.',
        cardHtml: `<img class="gt-card-media" src="" alt="" data-gjs-bind-field="photo_url" data-gjs-hide-empty="yes" style="height:180px;object-fit:cover;" /><span class="gt-meta" data-gjs-bind-field="designation" data-gjs-bind-fallback="Officer">{{ item.designation }}</span><h3 class="gt-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="gt-muted" data-gjs-bind-field="department">{{ item.department }}</p>`,
      })}</div>`
    ),

    // 8. Board Members
    mk(
      'Board Members',
      'board-members',
      'board',
      8,
      `<div class="gt-page">${pageHead('Governance', 'Governing Body & Board', 'Strategic leadership overseeing institutional governance.')}${dynamicCardSection({
        heading: 'Board Members',
        endpoint: 'home/board-members',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No board members published yet.',
        cardHtml: `<img class="gt-card-media" src="" alt="" data-gjs-bind-field="photo_url" data-gjs-hide-empty="yes" /><span class="gt-badge" data-gjs-bind-field="designation">{{ item.designation }}</span><h3 class="gt-h3" data-gjs-bind-field="full_name">{{ item.full_name }}</h3><p class="gt-muted" data-gjs-bind-field="organization">{{ item.organization }}</p>`,
      })}</div>`
    ),

    // 9. Institution Head (Single Active)
    mk(
      'Institution Head',
      'institution-heads',
      'heads',
      9,
      `<div class="gt-page">${pageHead('Governance', 'Institution Head', 'Message and profile of our current principal and academic leader.')}${dynamicCardSection({
        heading: 'Current Institution Head',
        endpoint: 'home/institution-heads',
        limit: 1,
        cols: 'gt-grid-2',
        emptyText: 'No active institution head assigned yet.',
        cardHtml: `<div style="display:flex;align-items:flex-start;gap:16px;"><img data-gjs-bind-field="photo_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" data-role="photo" src="" alt="" style="width:96px;height:96px;border-radius:14px;object-fit:cover;flex-shrink:0;" /><div style="display:flex;flex-direction:column;gap:8px;min-width:0;"><span class="gt-badge" data-gjs-bind-field="title">{{ item.title }}</span><h3 class="gt-h3" data-gjs-bind-field="full_name">{{ item.full_name }}</h3><span class="gt-meta" data-gjs-bind-field="designation">{{ item.designation }}</span><p class="gt-muted" data-gjs-bind-field="message">{{ item.message }}</p></div></div>`,
      })}</div>`
    ),

    // 10. Alumni
    mk(
      'Alumni',
      'alumni',
      'alumni',
      10,
      `<div class="gt-page">${pageHead('Community', 'Alumni Network', 'Celebrating graduates making an impact across industries.')}${dynamicCardSection({
        heading: 'Notable Alumni',
        endpoint: 'home/alumni',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No alumni stories published yet.',
        cardHtml: `<span class="gt-meta" data-gjs-bind-field="batch" data-gjs-bind-fallback="Alumni">{{ item.batch }}</span><h3 class="gt-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="gt-muted" data-gjs-bind-field="designation">{{ item.designation }}</p>`,
      })}</div>`
    ),

    // 11. Notices List
    mk(
      'Notices',
      'notices',
      'notices',
      11,
      `<div class="gt-page">${pageHead('Bulletins', 'Official Notices & Circulars', 'Stay updated with verified announcements and downloadable PDFs.')}${dynamicCardSection({
        heading: 'All Notices',
        endpoint: 'home/notices',
        limit: 30,
        cols: 'gt-grid-3',
        emptyText: 'No active notices found.',
        cardHtml: `<span class="gt-meta" data-gjs-bind-field="published_date" data-gjs-bind-formatter="date">{{ item.published_date }}</span><h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="gt-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p><a href="/notices/{{ item.slug }}" data-gjs-href-template="/notices/{{ item.slug }}" class="gt-card-link">Open Notice & PDF →</a>`,
      })}</div>`
    ),

    // 12. Notice Detail (with inline PDF preview & download!)
    mk(
      'Notice Detail',
      'notices/[slug]',
      'notice-detail',
      12,
      detailViewPage(
        'Official Notice',
        'home/notices/[slug]',
        '/notices',
        'All Notices',
        `<div data-gjs-bind-field="file_url" data-gjs-render-as="pdf" style="margin-top:8px;"></div>`
      )
    ),

    // 13. News List
    mk(
      'News',
      'news',
      'news',
      13,
      `<div class="gt-page">${pageHead('Press Room', 'Campus News & Updates', 'Achievements, research highlights, and campus stories.')}${dynamicCardSection({
        heading: 'All News Articles',
        endpoint: 'home/news',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No news articles published yet.',
        cardHtml: `<img class="gt-card-media" src="" alt="" data-gjs-bind-field="image" data-gjs-hide-empty="yes" /><span class="gt-meta" data-gjs-bind-field="category" data-gjs-bind-fallback="News">{{ item.category }}</span><h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="gt-muted" data-gjs-bind-field="summary" data-gjs-bind-formatter="truncate">{{ item.summary }}</p><a href="/news/{{ item.slug }}" data-gjs-href-template="/news/{{ item.slug }}" class="gt-card-link">Read Article →</a>`,
      })}</div>`
    ),

    // 14. News Detail
    mk(
      'News Detail',
      'news/[slug]',
      'news-detail',
      14,
      detailViewPage('Campus News', 'home/news/[slug]', '/news', 'All News')
    ),

    // 15. Events List
    mk(
      'Events',
      'events',
      'events',
      15,
      `<div class="gt-page">${pageHead('Calendar', 'Campus Events', 'Workshops, seminars, sports meets, and cultural programs.')}${dynamicCardSection({
        heading: 'All Events',
        endpoint: 'home/events',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No events scheduled right now.',
        cardHtml: `<span class="gt-meta" data-gjs-bind-field="event_date" data-gjs-bind-formatter="date">{{ item.event_date }}</span><h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="gt-muted" data-gjs-bind-field="location" data-gjs-bind-fallback="Main Campus">{{ item.location }}</p><a href="/events/{{ item.slug }}" data-gjs-href-template="/events/{{ item.slug }}" class="gt-card-link">Event Details →</a>`,
      })}</div>`
    ),

    // 16. Event Detail
    mk(
      'Event Detail',
      'events/[slug]',
      'event-detail',
      16,
      detailViewPage('Campus Event', 'home/events/[slug]', '/events', 'All Events')
    ),

    // 17. Courses Catalog
    mk(
      'Courses',
      'courses',
      'courses',
      17,
      `<div class="gt-page">${pageHead('Learning', 'Courses Catalog', 'Browse open public courses with syllabus, duration, and mentor details.')}${dynamicCardSection({
        heading: 'Available Courses',
        endpoint: 'home/courses',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No courses available yet.',
        cardHtml: `<img class="gt-card-media" src="" alt="" data-gjs-bind-field="thumbnail_url" data-gjs-hide-empty="yes" /><span class="gt-badge" data-gjs-bind-field="level" data-gjs-bind-fallback="All Levels">{{ item.level }}</span><h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="gt-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p><div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;"><span class="gt-meta" data-gjs-bind-field="price" data-gjs-bind-formatter="currency">{{ item.price }}</span><a href="/courses/{{ item.slug }}" data-gjs-href-template="/courses/{{ item.slug }}" class="gt-card-link">Enroll Info →</a></div>`,
      })}</div>`
    ),

    // 18. Course Detail
    mk(
      'Course Detail',
      'courses/[slug]',
      'course-detail',
      18,
      detailViewPage(
        'Course',
        'home/courses/[slug]',
        '/courses',
        'All Courses',
        `<div class="gt-actions"><a href="/auth/access" class="gt-btn gt-btn-primary">Enroll via Portal</a></div>`
      )
    ),

    // 19. Admissions
    mk(
      'Admissions',
      'admissions',
      'admissions',
      19,
      `<div class="gt-page">${pageHead('Admissions', 'Admissions & Enrollment', 'Open admission windows, eligibility requirements, and key deadlines.')}${dynamicCardSection({
        heading: 'Active Admission Windows',
        endpoint: 'home/admission-status',
        limit: 10,
        cols: 'gt-grid-2',
        emptyText: 'Admissions are currently closed. Check back for the next session.',
        cardHtml: `<span class="gt-badge" data-gjs-bind-field="status">{{ item.status }}</span><h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="gt-muted" data-gjs-bind-field="description">{{ item.description }}</p><span class="gt-meta" data-gjs-bind-field="end_date" data-gjs-bind-formatter="date">{{ item.end_date }}</span>`,
      })}</div>`
    ),

    // 20. Clubs
    mk(
      'Clubs',
      'clubs',
      'clubs',
      20,
      `<div class="gt-page">${pageHead('Campus Life', 'Clubs & Societies', 'Student-led clubs fostering leadership, creativity, and STEM excellence.')}${dynamicCardSection({
        heading: 'Active Clubs',
        endpoint: 'home/clubs',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No clubs published yet.',
        cardHtml: `<span class="gt-badge" data-gjs-bind-field="category" data-gjs-bind-fallback="Club">{{ item.category }}</span><h3 class="gt-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="gt-muted" data-gjs-bind-field="description">{{ item.description }}</p>`,
      })}</div>`
    ),

    // 21. Club News
    mk(
      'Club News',
      'club-news',
      'club-news',
      21,
      `<div class="gt-page">${pageHead('Campus Life', 'Club News & Activities', 'Latest announcements and achievements from campus societies.')}${dynamicCardSection({
        heading: 'Club Feed',
        endpoint: 'home/club-news',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No club news posted yet.',
        cardHtml: `<span class="gt-meta" data-gjs-bind-field="published_date" data-gjs-bind-formatter="date">{{ item.published_date }}</span><h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="gt-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p>`,
      })}</div>`
    ),

    // 22. Facilities
    mk(
      'Facilities',
      'facilities',
      'facilities',
      22,
      `<div class="gt-page">${pageHead('Campus Life', 'Campus Facilities', 'Labs, libraries, sports arenas, and student amenities.')}${dynamicCardSection({
        heading: 'Facilities Directory',
        endpoint: 'home/facilities',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No facilities listed yet.',
        cardHtml: `<h3 class="gt-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="gt-muted" data-gjs-bind-field="description">{{ item.description }}</p>`,
      })}</div>`
    ),

    // 23. Hostels (public capacity only — zero occupant PII)
    mk(
      'Hostels',
      'hostels',
      'hostels',
      23,
      `<div class="gt-page">${pageHead('Campus Life', 'Residential Hostels', 'Public hostel buildings, capacities, and amenities (no occupant PII shown).')}${dynamicCardSection({
        heading: 'Hostel Overview',
        endpoint: 'home/hostels',
        limit: 12,
        cols: 'gt-grid-3',
        emptyText: 'No hostel information published yet.',
        cardHtml: `<span class="gt-badge" data-gjs-bind-field="gender" data-gjs-bind-fallback="Residence">{{ item.gender }}</span><h3 class="gt-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="gt-muted" data-gjs-bind-field="description">{{ item.description }}</p>`,
      })}</div>`
    ),

    // 24. Infrastructure
    mk(
      'Infrastructure',
      'infrastructure',
      'infrastructure',
      24,
      `<div class="gt-page">${pageHead('Campus', 'Infrastructure', 'Buildings, smart classrooms, and technical infrastructure.')}${dynamicCardSection({
        heading: 'Campus Assets',
        endpoint: 'home/infrastructure',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No infrastructure entries yet.',
        cardHtml: `<h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="gt-muted" data-gjs-bind-field="description">{{ item.description }}</p>`,
      })}</div>`
    ),

    // 25. Gallery
    mk(
      'Gallery',
      'gallery',
      'gallery',
      25,
      `<div class="gt-page">${pageHead('Media', 'Photo Gallery', 'Visual highlights from events, labs, and campus celebrations.')}${dynamicCardSection({
        heading: 'Gallery',
        endpoint: 'home/gallery',
        limit: 30,
        cols: 'gt-grid-3',
        emptyText: 'No gallery images uploaded yet.',
        cardHtml: `<img class="gt-card-media" src="" alt="" data-gjs-bind-field="image_url" style="height:210px;object-fit:cover;" /><h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3>`,
      })}</div>`
    ),

    // 26. Awards
    mk(
      'Awards',
      'awards',
      'awards',
      26,
      `<div class="gt-page">${pageHead('Recognition', 'Awards & Honors', 'National and international recognitions earned by our community.')}${dynamicCardSection({
        heading: 'Honors List',
        endpoint: 'home/awards',
        limit: 24,
        cols: 'gt-grid-3',
        emptyText: 'No awards published yet.',
        cardHtml: `<span class="gt-stat-num" style="font-size:24px;" data-gjs-bind-field="year">{{ item.year }}</span><h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="gt-muted" data-gjs-bind-field="issuer">{{ item.issuer }}</p>`,
      })}</div>`
    ),

    // 27. FAQs
    mk(
      'FAQs',
      'faqs',
      'faqs',
      27,
      `<div class="gt-page">${pageHead('Support', 'Frequently Asked Questions', 'Quick answers about admissions, fees, and campus policies.')}${dynamicCardSection({
        heading: 'Common Questions',
        endpoint: 'home/faqs',
        limit: 30,
        cols: 'gt-grid-2',
        emptyText: 'No FAQs published yet.',
        cardHtml: `<h3 class="gt-h3" data-gjs-bind-field="question">{{ item.question }}</h3><p class="gt-muted" data-gjs-bind-field="answer">{{ item.answer }}</p>`,
      })}</div>`
    ),

    // 28. Policies
    mk(
      'Policies',
      'policies',
      'policies',
      28,
      `<div class="gt-page">${pageHead('Compliance', 'Institutional Policies', 'Academic integrity, privacy, code of conduct, and fee policies.')}${dynamicCardSection({
        heading: 'Published Policies',
        endpoint: 'home/policies',
        limit: 24,
        cols: 'gt-grid-2',
        emptyText: 'No policies published yet.',
        cardHtml: `<h3 class="gt-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="gt-muted" data-gjs-bind-field="content" data-gjs-bind-formatter="truncate">{{ item.content }}</p>`,
      })}</div>`
    ),

    // 29. Contact
    mk(
      'Contact',
      'contact',
      'contact',
      29,
      `<div class="gt-page">
  ${pageHead('Support', 'Contact Campus Office', 'Reach admissions, registrar, or accounts for assistance.')}
  <section class="gt-section">
    <div class="gt-container">
      <div class="gt-grid-2">
        <div class="gt-card" data-gjs-api-endpoint="home/institution-info">
          <div style="display:flex;align-items:center;gap:12px;">
            <img data-gjs-bind-field="logo_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" data-role="logo" src="" alt="Institution Logo" style="width:52px;height:52px;object-fit:contain;border-radius:10px;border:1px solid var(--border);padding:4px;background:#ffffff;" />
            <div>
              <span class="gt-badge" data-gjs-bind-field="institution_type" data-gjs-bind-fallback="Institution">{{ data.institution_type }}</span>
              <h2 class="gt-h2" data-gjs-bind-field="name">{{ data.name }}</h2>
            </div>
          </div>
          <p class="gt-muted"><strong>EIIN:</strong> <span data-gjs-bind-field="eiin_number" data-gjs-bind-fallback="—">{{ data.eiin_number }}</span></p>
          <p class="gt-muted"><strong>Email:</strong> <span data-gjs-bind-field="email">{{ data.email }}</span></p>
          <p class="gt-muted"><strong>Phone:</strong> <span data-gjs-bind-field="phone">{{ data.phone }}</span></p>
          <p class="gt-muted"><strong>Address:</strong> <span data-gjs-bind-field="address">{{ data.address }}</span></p>
        </div>
        <div class="gt-card">
          <h2 class="gt-h2">Send an Inquiry</h2>
          <input class="gt-input" type="text" placeholder="Full Name" />
          <input class="gt-input" type="email" placeholder="Email Address" />
          <textarea class="gt-input" rows="4" placeholder="How can we help you?"></textarea>
          <a href="/contact" class="gt-btn gt-btn-primary">Submit Message</a>
        </div>
      </div>
    </div>
  </section>
</div>`
    ),

    // 30. Fee Payment
    mk(
      'Pay Fees',
      'pay',
      'pay',
      30,
      `<div class="gt-page">
  ${pageHead('Accounts', 'Online Fee Payment', 'Server-verified fee lookup and instant payment receipt generation.')}
  <section class="gt-section">
    <div class="gt-container" style="max-width:720px;">
      <div class="gt-card" style="padding:28px;">
        <span class="gt-badge">Secure Checkout</span>
        <h2 class="gt-h2">Lookup Student / Applicant Dues</h2>
        <p class="gt-muted">Enter your Roll / Registration ID to fetch live server-computed fee invoices.</p>
        <input class="gt-input" type="text" placeholder="Student ID / Roll Number" />
        <div class="gt-actions">
          <a href="/pay" class="gt-btn gt-btn-primary">Check Payable Amount</a>
          <a href="/auth/access" class="gt-btn gt-btn-outline">Student Portal Login</a>
        </div>
      </div>
    </div>
  </section>
</div>`
    ),
  ];
}

const THEMES: ThemeSpec[] = [
  {
    name: 'Modern Academy',
    slug: 'modern-academy',
    category: 'Minimal Precision',
    description: 'Magic UI-inspired crisp borders, glassmorphic sticky navbar, geometric sans typography, and responsive card grids.',
    is_default: true,
    primary: '#2563EB',
    secondary: '#0F172A',
    accent: '#06B6D4',
    bg: '#F8FAFC',
    surface: '#FFFFFF',
    text: '#0F172A',
    muted: '#475569',
    border: '#E2E8F0',
    radius: '12px',
    btnRadius: '10px',
    headingFont: "'Inter', system-ui, -apple-system, sans-serif",
    bodyFont: "'Inter', system-ui, -apple-system, sans-serif",
    styleVariant: 'minimal',
  },
  {
    name: 'Royal Heritage',
    slug: 'royal-heritage',
    category: 'Classic Institutional',
    description: 'Authoritative serif headings, navy and gold institutional tokens, framed card borders, and formal academic layouts.',
    is_default: false,
    primary: '#101B3F',
    secondary: '#1E293B',
    accent: '#D97706',
    bg: '#FAF8F5',
    surface: '#FFFFFF',
    text: '#0F172A',
    muted: '#475569',
    border: '#D6D3D1',
    radius: '8px',
    btnRadius: '8px',
    headingFont: "Georgia, 'Times New Roman', serif",
    bodyFont: "'Inter', system-ui, -apple-system, sans-serif",
    styleVariant: 'heritage',
  },
  {
    name: 'Vanguard Campus',
    slug: 'vanguard-campus',
    category: 'Bold Contemporary',
    description: 'Asymmetric modern hero grids, vibrant violet/sky/rose accents, pill CTAs, and layered contemporary media cards.',
    is_default: false,
    primary: '#7C3AED',
    secondary: '#0EA5E9',
    accent: '#F43F5E',
    bg: '#F4F4F5',
    surface: '#FFFFFF',
    text: '#18181B',
    muted: '#52525B',
    border: '#E4E4E7',
    radius: '18px',
    btnRadius: '999px',
    headingFont: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
    bodyFont: "'Inter', system-ui, -apple-system, sans-serif",
    styleVariant: 'vanguard',
  },
];

export async function seedThemes(): Promise<{ themes_seeded: number; pages_seeded: number }> {
  const client = await pool.connect();
  let themesSeeded = 0;
  let pagesSeeded = 0;

  try {
    await client.query('BEGIN');

    // Clean wipe of existing base themes & child rows inside the transaction.
    // All tenant foreign keys (`custom_themes.theme_id`, `custom_pages.source_theme_page_id`,
    // `custom_theme_files.source_file_id`, `website_theme_*.source_theme_id`) use ON DELETE SET NULL.
    await client.query(`DELETE FROM themes_pages`);
    await client.query(`DELETE FROM theme_files`);
    await client.query(`DELETE FROM website_theme_images`);
    await client.query(`DELETE FROM website_themes`);

    for (const spec of THEMES) {
      const css = buildThemeCss(spec);
      const navbarData = buildNavbarDoc(spec, css);
      const sidebarData = buildSidebarDoc(css);
      const footerData = buildFooterDoc(spec, css);
      const announcementCard = {
        accentColor: spec.accent,
        backgroundColor: spec.surface,
        textColor: spec.text,
        borderRadius: spec.radius,
        showCloseButton: true,
      };
      const designTokens = {
        primaryColor: spec.primary,
        secondaryColor: spec.secondary,
        accentColor: spec.accent,
        backgroundColor: spec.bg,
        surfaceColor: spec.surface,
        textColor: spec.text,
        mutedTextColor: spec.muted,
        borderColor: spec.border,
        borderRadius: spec.radius,
        buttonRadius: spec.btnRadius,
        headingFont: spec.headingFont,
        bodyFont: spec.bodyFont,
        customCss: '',
      };

      const themeRes = await client.query(
        `INSERT INTO website_themes (
           name, slug, category, description,
           is_default, is_active, is_published, status,
           design_tokens, navbar_data, sidebar_data, footer_data, announcement_card,
           card_styles
         ) VALUES (
           $1, $2, $3, $4,
           $5, TRUE, TRUE, 'published',
           $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb, $10::jsonb,
           '{}'::jsonb
         ) RETURNING id`,
        [
          spec.name,
          spec.slug,
          spec.category,
          spec.description,
          spec.is_default,
          JSON.stringify(designTokens),
          JSON.stringify(navbarData),
          JSON.stringify(sidebarData),
          JSON.stringify(footerData),
          JSON.stringify(announcementCard),
        ]
      );

      const themeId = Number(themeRes.rows[0].id);
      themesSeeded += 1;

      const pages = buildAll30Pages(spec, css);
      for (const page of pages) {
        await client.query(
          `INSERT INTO themes_pages (
             theme_id, title, slug, page_type, is_homepage, is_published, sort_order, puck_data
           ) VALUES ($1, $2, $3, $4, $5, TRUE, $6, $7::jsonb)`,
          [
            themeId,
            page.title,
            page.slug,
            page.page_type,
            page.is_homepage,
            page.sort_order,
            JSON.stringify(page.puck_data),
          ]
        );
        pagesSeeded += 1;
      }
    }

    await client.query('COMMIT');
    const uiu = await seedUiuAcademicTheme();
    themesSeeded += 1;
    pagesSeeded += uiu.pages_upserted;
    console.log(`✅ Cleared old themes & seeded ${themesSeeded} native GrapesJS themes (${pagesSeeded} pages).`);
    return { themes_seeded: themesSeeded, pages_seeded: pagesSeeded };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

const isMain =
  typeof process !== 'undefined' &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  seedThemes()
    .then((res) => {
      console.log(JSON.stringify(res));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    })
    .finally(() => {
      pool.end();
    });
}
