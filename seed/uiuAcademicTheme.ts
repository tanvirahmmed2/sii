import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './db.ts';

interface GjsDoc {
  gjs: true;
  html: string;
  css: string;
}

interface PageSeed {
  title: string;
  slug: string;
  page_type: string;
  is_homepage: boolean;
  sort_order: number;
  puck_data: GjsDoc;
}

export const UIU_THEME_SPEC = {
  name: 'UIU Academic',
  slug: 'uiu-academic',
  category: 'University & Academic',
  description:
    'Authoritative university-inspired theme with a dark top utility strip, crisp sticky white navbar with dropdowns, vibrant academic orange accents, edge-to-edge hero, dynamic card grids, live campus statistics, and multi-column institutional footer.',
  is_default: false,
  primary: '#F37021',
  primaryHover: '#D95F16',
  secondary: '#1E293B',
  secondaryDark: '#0F172A',
  accent: '#0284C7',
  bg: '#FFFFFF',
  bgAlt: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#0F172A',
  muted: '#475569',
  border: '#E2E8F0',
  radius: '8px',
  radiusSm: '6px',
  btnRadius: '6px',
  headingFont: "'Inter', 'Roboto', system-ui, -apple-system, sans-serif",
  bodyFont: "'Inter', 'Roboto', system-ui, -apple-system, sans-serif",
};

const gjs = (html: string, css: string): GjsDoc => ({
  gjs: true,
  html: html.trim(),
  css: css.trim(),
});

export function buildUiuCss(): string {
  const s = UIU_THEME_SPEC;
  return `
:root {
  --primary: ${s.primary};
  --primary-hover: ${s.primaryHover};
  --secondary: ${s.secondary};
  --secondary-dark: ${s.secondaryDark};
  --accent: ${s.accent};
  --bg: ${s.bg};
  --bg-alt: ${s.bgAlt};
  --surface: ${s.surface};
  --fg: ${s.text};
  --muted: ${s.muted};
  --border: ${s.border};
  --radius: ${s.radius};
  --radius-sm: ${s.radiusSm};
  --btn-radius: ${s.btnRadius};
  --font-heading: ${s.headingFont};
  --font-body: ${s.bodyFont};
}
.dark, html.dark {
  --bg: #020617;
  --bg-alt: #0B1120;
  --surface: #0F172A;
  --fg: #F1F5F9;
  --muted: #94A3B8;
  --border: #1E293B;
}
.uiu-page {
  width: 100%;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--font-body);
  overflow-x: hidden;
  line-height: 1.5;
}
.uiu-container {
  width: 100%;
  padding-left: clamp(1rem, 4vw, 4rem);
  padding-right: clamp(1rem, 4vw, 4rem);
  box-sizing: border-box;
}
.uiu-section {
  width: 100%;
  padding: 52px 0;
  background: var(--bg);
}
.uiu-section-alt {
  width: 100%;
  padding: 52px 0;
  background: var(--bg-alt);
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}
.uiu-section-dark {
  width: 100%;
  padding: 52px 0;
  background: var(--secondary-dark);
  color: #F8FAFC;
}
.uiu-section-orange {
  width: 100%;
  padding: 48px 0;
  background: linear-gradient(135deg, ${s.primary} 0%, ${s.primaryHover} 100%);
  color: #FFFFFF;
}
/* Top Utility Strip */
.uiu-topbar {
  width: 100%;
  background: var(--secondary-dark);
  color: #E2E8F0;
  font-size: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.uiu-topbar-inner {
  width: 100%;
  padding: 8px clamp(1rem, 4vw, 4rem);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 20px;
  box-sizing: border-box;
}
.uiu-topbar-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}
.uiu-topbar a {
  color: #CBD5E1;
  text-decoration: none;
  font-weight: 500;
  white-space: nowrap;
}
.uiu-topbar a:hover {
  color: ${s.primary};
}
/* Sticky Main Navbar */
.uiu-navbar {
  position: sticky;
  top: 0;
  z-index: 40;
  width: 100%;
  background: var(--surface);
  color: var(--fg);
  border-bottom: 1px solid var(--border);
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.05);
}
.uiu-nav-inner {
  width: 100%;
  min-height: 70px;
  padding: 0 clamp(1rem, 4vw, 4rem);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  box-sizing: border-box;
}
.uiu-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--fg);
  font-weight: 800;
  font-size: 17px;
  letter-spacing: -0.02em;
  min-width: 0;
}
.uiu-brand-logo {
  width: 38px;
  height: 38px;
  object-fit: contain;
  border-radius: 6px;
  flex-shrink: 0;
}
.uiu-nav-links {
  display: flex;
  align-items: center;
  gap: 4px;
}
.uiu-nav-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 11px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 600;
  color: var(--fg);
  text-decoration: none;
  white-space: nowrap;
  background: transparent;
  border: 0;
  cursor: pointer;
}
.uiu-nav-link:hover {
  color: var(--primary);
  background: rgba(243, 112, 33, 0.08);
}
.uiu-dd {
  position: relative;
}
.uiu-dd-menu {
  position: absolute;
  top: 100%;
  left: 0;
  padding-top: 6px;
  min-width: 220px;
  z-index: 50;
}
.uiu-dd-panel {
  background: var(--surface);
  color: var(--fg);
  border: 1px solid var(--border);
  border-top: 3px solid var(--primary);
  border-radius: var(--radius);
  padding: 6px;
  box-shadow: 0 14px 32px rgba(15, 23, 42, 0.14);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.uiu-dd-item {
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--fg);
  text-decoration: none;
}
.uiu-dd-item:hover {
  background: var(--bg-alt);
  color: var(--primary);
}
.uiu-nav-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
/* Buttons */
.uiu-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 18px;
  border-radius: var(--btn-radius);
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  border: 1px solid transparent;
  cursor: pointer;
  transition: background-color 150ms ease, transform 150ms ease, border-color 150ms ease;
}
.uiu-btn:hover {
  transform: translateY(-1px);
}
.uiu-btn-primary {
  background: var(--primary);
  color: #FFFFFF;
}
.uiu-btn-primary:hover {
  background: var(--primary-hover);
}
.uiu-btn-secondary {
  background: var(--secondary);
  color: #FFFFFF;
}
.uiu-btn-outline {
  background: var(--surface);
  color: var(--fg);
  border-color: var(--border);
}
.uiu-btn-outline:hover {
  border-color: var(--primary);
  color: var(--primary);
}
.uiu-btn-ghost-light {
  background: rgba(255, 255, 255, 0.12);
  color: #FFFFFF;
  border-color: rgba(255, 255, 255, 0.35);
}
.uiu-btn-white {
  background: #FFFFFF;
  color: var(--secondary-dark);
}
.uiu-hamburger {
  display: none;
  padding: 8px 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--fg);
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
}
/* Hero */
.uiu-hero {
  width: 100%;
  padding: 76px 0 68px;
  background: linear-gradient(120deg, #0F172A 0%, #1E293B 58%, rgba(243, 112, 33, 0.88) 135%);
  color: #FFFFFF;
  border-bottom: 4px solid var(--primary);
}
.uiu-hero-grid {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 32px;
  align-items: center;
}
.uiu-eyebrow {
  display: inline-block;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #FFFFFF;
  background: var(--primary);
  padding: 4px 10px;
  border-radius: 4px;
}
.uiu-h1 {
  font-family: var(--font-heading);
  font-size: clamp(2rem, 3.8vw, 3.1rem);
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.025em;
  margin: 16px 0 14px;
}
.uiu-h2 {
  font-family: var(--font-heading);
  font-size: clamp(1.4rem, 2.2vw, 1.95rem);
  line-height: 1.2;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin: 0 0 6px;
  color: var(--fg);
}
.uiu-h2-light {
  color: #FFFFFF;
}
.uiu-h3 {
  font-family: var(--font-heading);
  font-size: 16px;
  line-height: 1.35;
  font-weight: 700;
  margin: 0;
  color: var(--fg);
}
.uiu-lead {
  font-size: 15.5px;
  line-height: 1.65;
  color: rgba(248, 250, 252, 0.88);
  margin: 0;
}
.uiu-muted {
  font-size: 13px;
  line-height: 1.55;
  color: var(--muted);
  margin: 0;
}
.uiu-hero-panel {
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-left: 4px solid var(--primary);
  border-radius: var(--radius);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.uiu-hero-img {
  width: 100%;
  height: 190px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  background: #1E293B;
}
.uiu-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 22px;
}
/* Grids & Cards */
.uiu-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
}
.uiu-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}
.uiu-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}
.uiu-card {
  background: var(--surface);
  color: var(--fg);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  transition: border-color 150ms ease, transform 150ms ease, box-shadow 150ms ease;
}
.uiu-card:hover {
  border-color: var(--primary);
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
}
.uiu-card-accent {
  border-top: 3px solid var(--primary);
}
.uiu-card-media {
  width: 100%;
  height: 175px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  background: var(--bg-alt);
}
.uiu-card-link {
  margin-top: auto;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--primary);
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.uiu-card-link:hover {
  text-decoration: underline;
}
.uiu-quick-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-top: 3px solid var(--primary);
  border-radius: var(--radius);
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-decoration: none;
  color: var(--fg);
  transition: transform 150ms ease, border-color 150ms ease, box-shadow 150ms ease;
}
.uiu-quick-card:hover {
  transform: translateY(-2px);
  border-color: var(--primary);
  box-shadow: 0 8px 18px rgba(243, 112, 33, 0.14);
}
.uiu-section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 24px;
  padding-bottom: 12px;
  border-bottom: 2px solid var(--border);
  position: relative;
}
.uiu-section-head-dark {
  border-bottom-color: rgba(255, 255, 255, 0.16);
}
.uiu-kicker {
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--primary);
}
.uiu-tag {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  background: rgba(243, 112, 33, 0.12);
  color: var(--primary);
}
.uiu-tag-sky {
  background: rgba(2, 132, 199, 0.12);
  color: var(--accent);
}
.uiu-date-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted);
}
.uiu-list-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.uiu-row-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-left: 4px solid var(--primary);
  border-radius: var(--radius-sm);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.uiu-row-card-alt {
  border-left-color: var(--accent);
}
/* Stats Band */
.uiu-stat-card {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-top: 3px solid var(--primary);
  border-radius: var(--radius);
  padding: 22px 20px;
  text-align: center;
}
.uiu-stat-num {
  font-family: var(--font-heading);
  font-size: 34px;
  font-weight: 800;
  line-height: 1.05;
  color: #FFFFFF;
}
.uiu-stat-label {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #CBD5E1;
  margin-top: 6px;
}
/* Page Header */
.uiu-page-header {
  width: 100%;
  padding: 46px 0 38px;
  background: linear-gradient(110deg, #0F172A 0%, #1E293B 75%, rgba(243, 112, 33, 0.72) 140%);
  color: #FFFFFF;
  border-bottom: 3px solid var(--primary);
}
.uiu-detail-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-top: 4px solid var(--primary);
  border-radius: var(--radius);
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.uiu-table-wrap {
  width: 100%;
  overflow-x: auto;
}
.uiu-input {
  width: 100%;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--fg);
  font-size: 13px;
  box-sizing: border-box;
}
/* Footer */
.uiu-footer {
  width: 100%;
  background: var(--secondary-dark);
  color: #E2E8F0;
  border-top: 4px solid var(--primary);
  padding: 52px 0 24px;
}
.uiu-footer-grid {
  display: grid;
  grid-template-columns: 1.5fr repeat(3, minmax(0, 1fr));
  gap: 32px;
}
.uiu-footer-heading {
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--primary);
  margin: 0 0 12px;
}
.uiu-footer a {
  color: #CBD5E1;
  text-decoration: none;
  font-size: 13px;
}
.uiu-footer a:hover {
  color: #FFFFFF;
  text-decoration: underline;
}
.uiu-footer-bottom {
  margin-top: 34px;
  padding-top: 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  color: #94A3B8;
}
/* Responsive */
@media (max-width: 1024px) {
  .uiu-nav-links {
    display: none;
  }
  .uiu-hamburger {
    display: inline-flex;
  }
  .uiu-hero-grid {
    grid-template-columns: 1fr;
  }
  .uiu-grid-4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .uiu-grid-3 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .uiu-footer-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 640px) {
  .uiu-section, .uiu-section-alt, .uiu-section-dark {
    padding: 34px 0;
  }
  .uiu-hero {
    padding: 44px 0 40px;
  }
  .uiu-grid-4, .uiu-grid-3, .uiu-grid-2, .uiu-footer-grid {
    grid-template-columns: 1fr;
  }
  .uiu-detail-card {
    padding: 18px;
  }
  .uiu-topbar-inner {
    font-size: 11px;
  }
}
`.trim();
}

export function buildUiuNavbarDoc(css: string): GjsDoc {
  return gjs(
    `<header style="width:100%;">
  <div class="uiu-topbar" data-gjs-api-endpoint="home/institution-info">
    <div class="uiu-topbar-inner">
      <div class="uiu-topbar-group">
        <span data-gjs-site-phone="true">+880 0000-000000</span>
        <span data-gjs-site-email="true">info@campus.edu</span>
        <span>EIIN: <span data-gjs-bind-field="eiin_number" data-gjs-bind-fallback="—">{{ data.eiin_number }}</span></span>
      </div>
      <div class="uiu-topbar-group">
        <a href="/notices">Notices</a>
        <a href="/alumni">Alumni</a>
        <a href="/pay">Pay Fees</a>
        <a href="/contact">Contact</a>
      </div>
    </div>
  </div>
  <div class="uiu-navbar">
    <div class="uiu-nav-inner">
      <a href="/" class="uiu-brand">
        <img data-gjs-site-logo="true" data-role="logo" src="" alt="Institution Logo" class="uiu-brand-logo" style="display:none;" />
        <span data-gjs-site-brand="true">Institution Portal</span>
      </a>
      <nav class="uiu-nav-links">
        <a href="/" class="uiu-nav-link">Home</a>
        <div class="uiu-dd" data-gjs-nav-dropdown="true">
          <button type="button" data-gjs-dropdown-toggle="true" class="uiu-nav-link">About ▾</button>
          <div data-gjs-dropdown-menu="true" class="uiu-dd-menu hidden">
            <div class="uiu-dd-panel">
              <a href="/about" class="uiu-dd-item">About Us</a>
              <a href="/institution-heads" class="uiu-dd-item">Institution Head</a>
              <a href="/board-members" class="uiu-dd-item">Governing Body</a>
              <a href="/infrastructure" class="uiu-dd-item">Infrastructure</a>
              <a href="/policies" class="uiu-dd-item">Policies</a>
            </div>
          </div>
        </div>
        <div class="uiu-dd" data-gjs-nav-dropdown="true">
          <button type="button" data-gjs-dropdown-toggle="true" class="uiu-nav-link">Academics ▾</button>
          <div data-gjs-dropdown-menu="true" class="uiu-dd-menu hidden">
            <div class="uiu-dd-panel">
              <a href="/academic" class="uiu-dd-item">Academic Overview</a>
              <a href="/department-info" class="uiu-dd-item">Departments</a>
              <a href="/class-info" class="uiu-dd-item">Classes & Cohorts</a>
              <a href="/courses" class="uiu-dd-item">Courses & Programs</a>
              <a href="/teachers" class="uiu-dd-item">Faculty Directory</a>
              <a href="/officers" class="uiu-dd-item">Officers</a>
            </div>
          </div>
        </div>
        <div class="uiu-dd" data-gjs-nav-dropdown="true">
          <button type="button" data-gjs-dropdown-toggle="true" class="uiu-nav-link">Admissions ▾</button>
          <div data-gjs-dropdown-menu="true" class="uiu-dd-menu hidden">
            <div class="uiu-dd-panel">
              <a href="/admissions" class="uiu-dd-item">Admission Circulars</a>
              <a href="/pay" class="uiu-dd-item">Tuition & Fee Payment</a>
              <a href="/faqs" class="uiu-dd-item">FAQs</a>
            </div>
          </div>
        </div>
        <div class="uiu-dd" data-gjs-nav-dropdown="true">
          <button type="button" data-gjs-dropdown-toggle="true" class="uiu-nav-link">Bulletins ▾</button>
          <div data-gjs-dropdown-menu="true" class="uiu-dd-menu hidden">
            <div class="uiu-dd-panel">
              <a href="/notices" class="uiu-dd-item">Notice Board</a>
              <a href="/news" class="uiu-dd-item">News & Press</a>
              <a href="/events" class="uiu-dd-item">Upcoming Events</a>
              <a href="/awards" class="uiu-dd-item">Awards & Honors</a>
            </div>
          </div>
        </div>
        <div class="uiu-dd" data-gjs-nav-dropdown="true">
          <button type="button" data-gjs-dropdown-toggle="true" class="uiu-nav-link">Campus Life ▾</button>
          <div data-gjs-dropdown-menu="true" class="uiu-dd-menu hidden">
            <div class="uiu-dd-panel">
              <a href="/clubs" class="uiu-dd-item">Clubs & Societies</a>
              <a href="/club-news" class="uiu-dd-item">Club News</a>
              <a href="/facilities" class="uiu-dd-item">Facilities</a>
              <a href="/hostels" class="uiu-dd-item">Hostels</a>
              <a href="/gallery" class="uiu-dd-item">Photo Gallery</a>
              <a href="/alumni" class="uiu-dd-item">Alumni Network</a>
            </div>
          </div>
        </div>
      </nav>
      <div class="uiu-nav-actions">
        <a href="/auth/access" class="uiu-btn uiu-btn-outline" style="padding:8px 14px;font-size:12px;">Portal Login</a>
        <a href="/admissions" class="uiu-btn uiu-btn-primary" style="padding:8px 15px;font-size:12px;">Apply / Pay Fees</a>
        <button type="button" data-gjs-sidebar-toggle="true" class="uiu-hamburger" aria-label="Open menu">☰</button>
      </div>
    </div>
  </div>
</header>`,
    css
  );
}

export function buildUiuSidebarDoc(css: string): GjsDoc {
  const groups = [
    ['About', [['Home', '/'], ['About Us', '/about'], ['Institution Head', '/institution-heads'], ['Governing Body', '/board-members'], ['Infrastructure', '/infrastructure']]],
    ['Academics', [['Academic Overview', '/academic'], ['Departments', '/department-info'], ['Classes & Cohorts', '/class-info'], ['Courses', '/courses'], ['Faculty', '/teachers'], ['Officers', '/officers']]],
    ['Admissions & Fees', [['Admissions', '/admissions'], ['Pay Fees', '/pay'], ['Portal Login', '/auth/access']]],
    ['Bulletins', [['Notices', '/notices'], ['News & Press', '/news'], ['Events', '/events'], ['Awards', '/awards']]],
    ['Campus Life', [['Clubs', '/clubs'], ['Club News', '/club-news'], ['Facilities', '/facilities'], ['Hostels', '/hostels'], ['Gallery', '/gallery'], ['Alumni', '/alumni']]],
    ['Support', [['FAQs', '/faqs'], ['Policies', '/policies'], ['Contact', '/contact']]],
  ] as const;

  const body = groups
    .map(
      ([label, links]) =>
        `<div style="margin-bottom:14px;"><div style="font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:var(--primary);padding:0 10px 6px;">${label}</div>${links
          .map(
            ([txt, href]) =>
              `<a href="${href}" style="display:block;padding:8px 10px;border-radius:6px;font-size:13px;font-weight:600;color:var(--fg);text-decoration:none;">${txt}</a>`
          )
          .join('')}</div>`
    )
    .join('');

  return gjs(
    `<aside data-position="right" style="width:100%;height:100%;display:flex;flex-direction:column;background:var(--surface);color:var(--fg);">
  <div style="padding:14px 16px;background:var(--secondary-dark);color:#FFFFFF;border-bottom:3px solid var(--primary);display:flex;align-items:center;justify-content:space-between;">
    <span data-gjs-site-brand="true" style="font-weight:800;font-size:15px;">Institution Portal</span>
    <button type="button" data-gjs-sidebar-close="true" style="padding:4px 9px;border:1px solid rgba(255,255,255,0.25);border-radius:4px;background:transparent;color:#FFFFFF;cursor:pointer;">✕</button>
  </div>
  <div style="flex:1;overflow-y:auto;padding:14px;">${body}</div>
</aside>`,
    css
  );
}

export function buildUiuFooterDoc(css: string): GjsDoc {
  return gjs(
    `<footer class="uiu-footer">
  <div class="uiu-container">
    <div class="uiu-footer-grid">
      <div style="display:flex;flex-direction:column;gap:12px;" data-gjs-api-endpoint="home/institution-info">
        <div style="display:flex;align-items:center;gap:10px;">
          <img data-gjs-site-logo="true" data-role="logo" src="" alt="Institution Logo" style="width:40px;height:40px;object-fit:contain;border-radius:6px;background:#FFFFFF;padding:3px;display:none;" />
          <div data-gjs-site-brand="true" style="font-size:19px;font-weight:800;color:#FFFFFF;">Institution Portal</div>
        </div>
        <p style="font-size:13px;color:#CBD5E1;margin:0;line-height:1.6;">Committed to academic excellence, innovation, research, and transparent student services.</p>
        <div style="font-size:12.5px;color:#CBD5E1;display:flex;flex-direction:column;gap:5px;">
          <span data-gjs-site-address="true"></span>
          <span data-gjs-site-phone="true"></span>
          <span data-gjs-site-email="true"></span>
        </div>
      </div>
      <div>
        <div class="uiu-footer-heading">Academics</div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          <a href="/academic">Academic Structure</a>
          <a href="/department-info">Departments</a>
          <a href="/class-info">Classes & Cohorts</a>
          <a href="/courses">Courses & Programs</a>
          <a href="/teachers">Faculty Directory</a>
        </div>
      </div>
      <div>
        <div class="uiu-footer-heading">Admissions & Portals</div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          <a href="/admissions">Admission Circulars</a>
          <a href="/pay">Online Fee Payment</a>
          <a href="/notices">Official Notices</a>
          <a href="/events">Campus Events</a>
          <a href="/auth/access">Student / Faculty Portal</a>
        </div>
      </div>
      <div>
        <div class="uiu-footer-heading">Campus & Policies</div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          <a href="/clubs">Clubs & Societies</a>
          <a href="/facilities">Facilities & Labs</a>
          <a href="/hostels">Hostels</a>
          <a href="/faqs">FAQs</a>
          <a href="/policies">Institutional Policies</a>
          <a href="/contact">Contact Office</a>
        </div>
      </div>
    </div>
    <div class="uiu-footer-bottom">
      <span>© <span data-gjs-site-brand="true">Institution Portal</span>. All rights reserved.</span>
      <div style="display:flex;flex-wrap:wrap;gap:14px;">
        <a href="/policies">Privacy & Policies</a>
        <a href="/faqs">Help & FAQs</a>
        <a href="/contact">Contact</a>
      </div>
    </div>
  </div>
</footer>`,
    css
  );
}

function pageHead(kicker: string, title: string, subtitle: string): string {
  return `<section class="uiu-page-header">
  <div class="uiu-container">
    <span class="uiu-eyebrow">${kicker}</span>
    <h1 class="uiu-h1" style="margin-bottom:10px;">${title}</h1>
    <p class="uiu-lead">${subtitle}</p>
  </div>
</section>`;
}

function listSection(opts: {
  kicker?: string;
  heading: string;
  endpoint: string;
  limit?: number;
  cols: 'uiu-grid-4' | 'uiu-grid-3' | 'uiu-grid-2';
  emptyText: string;
  alt?: boolean;
  moreHref?: string;
  moreLabel?: string;
  cardHtml: string;
}): string {
  const secClass = opts.alt ? 'uiu-section-alt' : 'uiu-section';
  const more = opts.moreHref
    ? `<a href="${opts.moreHref}" class="uiu-btn uiu-btn-outline" style="padding:7px 14px;font-size:12px;">${opts.moreLabel || 'View All'} →</a>`
    : '';
  return `<section class="${secClass}">
  <div class="uiu-container">
    <div class="uiu-section-head">
      <div>
        ${opts.kicker ? `<div class="uiu-kicker">${opts.kicker}</div>` : ''}
        <h2 class="uiu-h2">${opts.heading}</h2>
      </div>
      ${more}
    </div>
    <div data-gjs-dynamic-list="true" data-gjs-api-endpoint="${opts.endpoint}" data-gjs-limit="${opts.limit ?? 8}" data-gjs-sort="desc" data-gjs-empty-text="${opts.emptyText}">
      <div data-gjs-item-template="true" class="${opts.cols}">
        <article class="uiu-card uiu-card-accent">${opts.cardHtml}</article>
      </div>
    </div>
  </div>
</section>`;
}

function detailSection(endpoint: string, backHref: string, backLabel: string, innerHtml: string): string {
  return `<section class="uiu-section">
  <div class="uiu-container">
    <div style="margin-bottom:18px;">
      <a href="${backHref}" class="uiu-btn uiu-btn-outline" style="padding:7px 14px;font-size:12px;">← ${backLabel}</a>
    </div>
    <article class="uiu-detail-card" data-gjs-api-endpoint="${endpoint}">
      ${innerHtml}
    </article>
  </div>
</section>`;
}

export function buildUiu30Pages(css: string): PageSeed[] {
  const mk = (
    title: string,
    slug: string,
    page_type: string,
    sort_order: number,
    html: string,
    is_homepage = false
  ): PageSeed => ({
    title,
    slug,
    page_type,
    is_homepage,
    sort_order,
    puck_data: gjs(html, css),
  });

  return [
    // 1. HOME (/)
    mk(
      'Home',
      'home',
      'home',
      1,
      `<div class="uiu-page">
  <section class="uiu-hero">
    <div class="uiu-container">
      <div class="uiu-hero-grid">
        <div>
          <span class="uiu-eyebrow">Center of Excellence in Education</span>
          <h1 class="uiu-h1">Shaping Leaders Through Research, Discipline & Innovation</h1>
          <p class="uiu-lead">Explore accredited academic programs, official notices, upcoming campus events, faculty directories, and seamless online fee services—all powered by live institutional records.</p>
          <div class="uiu-actions">
            <a href="/admissions" class="uiu-btn uiu-btn-primary">Apply for Admission</a>
            <a href="/notices" class="uiu-btn uiu-btn-ghost-light">Explore Notices</a>
            <a href="/pay" class="uiu-btn uiu-btn-white">Pay Fees Online</a>
          </div>
        </div>
        <div class="uiu-hero-panel" data-gjs-api-endpoint="home/institution-info">
          <img class="uiu-hero-img" src="" alt="Campus" data-gjs-bind-field="logo_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" data-role="logo" style="object-fit:contain;background:#FFFFFF;padding:12px;" />
          <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:${UIU_THEME_SPEC.primary};">Official Campus Portal</div>
          <div data-gjs-bind-field="name" data-gjs-bind-fallback="Welcome to Our Campus" style="font-size:22px;font-weight:800;color:#FFFFFF;">{{ data.name }}</div>
          <div data-gjs-bind-field="address" style="font-size:13px;color:#CBD5E1;">{{ data.address }}</div>
        </div>
      </div>
    </div>
  </section>

  <section class="uiu-section-alt" style="padding:32px 0;">
    <div class="uiu-container">
      <div class="uiu-grid-4">
        <a href="/courses" class="uiu-quick-card">
          <span class="uiu-kicker">01 • Academics</span>
          <h3 class="uiu-h3">Programs & Courses</h3>
          <p class="uiu-muted">Browse departments, classes, and published curricula.</p>
        </a>
        <a href="/notices" class="uiu-quick-card">
          <span class="uiu-kicker">02 • Bulletins</span>
          <h3 class="uiu-h3">Official Notices</h3>
          <p class="uiu-muted">Read circulars, exam routines, and download PDFs.</p>
        </a>
        <a href="/admissions" class="uiu-quick-card">
          <span class="uiu-kicker">03 • Enrollment</span>
          <h3 class="uiu-h3">Admissions</h3>
          <p class="uiu-muted">Review requirements, timelines, and circulars.</p>
        </a>
        <a href="/pay" class="uiu-quick-card">
          <span class="uiu-kicker">04 • Accounts</span>
          <h3 class="uiu-h3">Online Fee Pay</h3>
          <p class="uiu-muted">Check server-verified dues and pay securely.</p>
        </a>
      </div>
    </div>
  </section>

  <section class="uiu-section">
    <div class="uiu-container">
      <div class="uiu-grid-2">
        <div>
          <div class="uiu-section-head">
            <div><div class="uiu-kicker">Bulletin</div><h2 class="uiu-h2">Notice Board</h2></div>
            <a href="/notices" class="uiu-card-link">All Notices →</a>
          </div>
          <div data-gjs-dynamic-list="true" data-gjs-api-endpoint="home/notices" data-gjs-limit="5" data-gjs-sort="desc" data-gjs-empty-text="No official notices published yet.">
            <div data-gjs-item-template="true" class="uiu-list-stack">
              <article class="uiu-row-card">
                <div class="uiu-date-row">
                  <span class="uiu-tag">Notice</span>
                  <span data-gjs-bind-field="published_date" data-gjs-bind-formatter="date">{{ item.published_date }}</span>
                </div>
                <h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3>
                <a href="/notices/{{ item.slug }}" data-gjs-href-template="/notices/{{ item.slug }}" class="uiu-card-link">Read Notice & PDF →</a>
              </article>
            </div>
          </div>
        </div>
        <div>
          <div class="uiu-section-head">
            <div><div class="uiu-kicker">Calendar</div><h2 class="uiu-h2">Upcoming Events</h2></div>
            <a href="/events" class="uiu-card-link">All Events →</a>
          </div>
          <div data-gjs-dynamic-list="true" data-gjs-api-endpoint="home/events" data-gjs-limit="5" data-gjs-sort="desc" data-gjs-empty-text="No upcoming events scheduled.">
            <div data-gjs-item-template="true" class="uiu-list-stack">
              <article class="uiu-row-card uiu-row-card-alt">
                <div class="uiu-date-row">
                  <span class="uiu-tag uiu-tag-sky" data-gjs-bind-field="location" data-gjs-bind-fallback="Campus">Event</span>
                  <span data-gjs-bind-field="event_date" data-gjs-bind-formatter="date">{{ item.event_date }}</span>
                </div>
                <h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3>
                <a href="/events/{{ item.slug }}" data-gjs-href-template="/events/{{ item.slug }}" class="uiu-card-link">Event Details →</a>
              </article>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="uiu-section-alt">
    <div class="uiu-container">
      <div class="uiu-detail-card" data-gjs-api-endpoint="home/institution-info" style="display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;gap:28px;">
        <img data-gjs-bind-field="head_image" data-gjs-render-as="image" data-gjs-hide-empty="yes" src="" alt="Institution Head" style="width:150px;height:150px;border-radius:8px;object-fit:cover;border:3px solid var(--primary);flex-shrink:0;" />
        <div style="flex:1;min-width:260px;display:flex;flex-direction:column;gap:8px;">
          <span class="uiu-tag" data-gjs-bind-field="head_title" data-gjs-bind-fallback="Head of Institution">{{ data.head_title }}</span>
          <h2 class="uiu-h2" data-gjs-bind-field="head_name" data-gjs-bind-fallback="Message from the Leadership">{{ data.head_name }}</h2>
          <p class="uiu-muted" style="font-size:14.5px;line-height:1.7;" data-gjs-bind-field="head_message" data-gjs-bind-fallback="Committed to cultivating academic rigor, integrity, and lifelong curiosity in every learner.">{{ data.head_message }}</p>
          <a href="/institution-heads" class="uiu-card-link" style="margin-top:4px;">Read Full Leadership Profile →</a>
        </div>
      </div>
    </div>
  </section>

  ${listSection({
    kicker: 'Press & Research',
    heading: 'Featured News & Highlights',
    endpoint: 'home/news',
    limit: 4,
    cols: 'uiu-grid-4',
    moreHref: '/news',
    moreLabel: 'All News',
    emptyText: 'No featured news articles published yet.',
    cardHtml: `<img class="uiu-card-media" src="" alt="" data-gjs-bind-field="image_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" />
<div class="uiu-date-row"><span class="uiu-tag" data-gjs-bind-field="category" data-gjs-bind-fallback="News">News</span><span data-gjs-bind-field="published_date" data-gjs-bind-formatter="date">{{ item.published_date }}</span></div>
<h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3>
<p class="uiu-muted" data-gjs-bind-field="summary" data-gjs-bind-formatter="truncate">{{ item.summary }}</p>
<a href="/news/{{ item.slug }}" data-gjs-href-template="/news/{{ item.slug }}" class="uiu-card-link">Read Story →</a>`,
  })}

  ${listSection({
    kicker: 'Curriculum',
    heading: 'Academic Programs & Courses',
    endpoint: 'home/courses',
    limit: 6,
    cols: 'uiu-grid-3',
    alt: true,
    moreHref: '/courses',
    moreLabel: 'View All Courses',
    emptyText: 'No published courses available right now.',
    cardHtml: `<img class="uiu-card-media" src="" alt="" data-gjs-bind-field="thumbnail_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" />
<div class="uiu-date-row"><span class="uiu-tag uiu-tag-sky" data-gjs-bind-field="category" data-gjs-bind-fallback="Program">Program</span><strong style="color:var(--primary);" data-gjs-bind-field="price" data-gjs-bind-formatter="currency">{{ item.price }}</strong></div>
<h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3>
<p class="uiu-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p>
<a href="/courses/{{ item.slug }}" data-gjs-href-template="/courses/{{ item.slug }}" class="uiu-card-link">View Course →</a>`,
  })}

  <section class="uiu-section-dark">
    <div class="uiu-container">
      <div class="uiu-section-head uiu-section-head-dark">
        <div><div class="uiu-kicker">At a Glance</div><h2 class="uiu-h2 uiu-h2-light">Campus Statistics</h2></div>
      </div>
      <div class="uiu-grid-4" data-gjs-api-endpoint="home/stats">
        <div class="uiu-stat-card"><div class="uiu-stat-num" data-gjs-bind-field="totalStudents" data-gjs-bind-fallback="0">{{ data.totalStudents }}</div><div class="uiu-stat-label">Active Students</div></div>
        <div class="uiu-stat-card"><div class="uiu-stat-num" data-gjs-bind-field="totalTeachers" data-gjs-bind-fallback="0">{{ data.totalTeachers }}</div><div class="uiu-stat-label">Faculty Members</div></div>
        <div class="uiu-stat-card"><div class="uiu-stat-num" data-gjs-bind-field="totalDepartments" data-gjs-bind-fallback="0">{{ data.totalDepartments }}</div><div class="uiu-stat-label">Departments</div></div>
        <div class="uiu-stat-card"><div class="uiu-stat-num" data-gjs-bind-field="totalClasses" data-gjs-bind-fallback="0">{{ data.totalClasses }}</div><div class="uiu-stat-label">Academic Cohorts</div></div>
      </div>
    </div>
  </section>

  ${listSection({
    kicker: 'Recognition',
    heading: 'Achievements & Awards',
    endpoint: 'home/awards',
    limit: 3,
    cols: 'uiu-grid-3',
    moreHref: '/awards',
    moreLabel: 'All Awards',
    emptyText: 'No institutional awards published yet.',
    cardHtml: `<span class="uiu-tag">Award</span><h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p><a href="/awards/{{ item.slug }}" data-gjs-href-template="/awards/{{ item.slug }}" class="uiu-card-link">View Award →</a>`,
  })}

  ${listSection({
    kicker: 'Student Life',
    heading: 'Clubs & Societies',
    endpoint: 'home/clubs',
    limit: 4,
    cols: 'uiu-grid-4',
    alt: true,
    moreHref: '/clubs',
    moreLabel: 'Explore Clubs',
    emptyText: 'No clubs published yet.',
    cardHtml: `<span class="uiu-tag uiu-tag-sky" data-gjs-bind-field="category" data-gjs-bind-fallback="Club">Club</span><h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p><a href="/clubs/{{ item.slug }}" data-gjs-href-template="/clubs/{{ item.slug }}" class="uiu-card-link">Visit Club →</a>`,
  })}

  <section class="uiu-section-orange">
    <div class="uiu-container" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:20px;">
      <div>
        <h2 class="uiu-h2 uiu-h2-light">Ready to Join Our Next Academic Cohort?</h2>
        <p style="margin:6px 0 0;color:rgba(255,255,255,0.92);font-size:14.5px;">Review admission circulars, eligibility requirements, and fee structures online.</p>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <a href="/admissions" class="uiu-btn uiu-btn-white">View Admissions</a>
        <a href="/contact" class="uiu-btn uiu-btn-ghost-light">Contact Office</a>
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
      `<div class="uiu-page">
  ${pageHead('About', 'Institutional Profile & Vision', 'History, mission, vision, milestones, and academic partnerships.')}
  ${listSection({ kicker: 'Overview', heading: 'About Our Institution', endpoint: 'home/abouts', limit: 6, cols: 'uiu-grid-2', emptyText: 'About content coming soon.', cardHtml: `<h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="description">{{ item.description }}</p>` })}
  ${listSection({ kicker: 'Direction', heading: 'Mission & Vision', endpoint: 'home/missions', limit: 4, cols: 'uiu-grid-2', alt: true, emptyText: 'Mission statement coming soon.', cardHtml: `<span class="uiu-tag">Mission</span><h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="description">{{ item.description }}</p>` })}
  ${listSection({ kicker: 'Timeline', heading: 'Milestones & History', endpoint: 'home/milestones', limit: 8, cols: 'uiu-grid-4', emptyText: 'Milestones will be published soon.', cardHtml: `<span class="uiu-kicker" data-gjs-bind-field="year">{{ item.year }}</span><h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="description">{{ item.description }}</p>` })}
  ${listSection({ kicker: 'Partnerships', heading: 'Collaborations', endpoint: 'home/collaborations', limit: 6, cols: 'uiu-grid-3', alt: true, emptyText: 'No partner collaborations listed yet.', cardHtml: `<h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted" data-gjs-bind-field="description">{{ item.description }}</p>` })}
</div>`
    ),

    // 3. Academic (strict single primary column + academic expenses)
    mk(
      'Academic',
      'academic',
      'academic',
      3,
      `<div class="uiu-page">
  ${pageHead('Academics', 'Academic Configuration & Fee Schedule', 'Live primary institutional structure and transparent expense records.')}
  <section class="uiu-section">
    <div class="uiu-container">
      <div class="uiu-detail-card" data-gjs-api-endpoint="home/academic-config">
        <span class="uiu-tag" data-gjs-bind-field="hierarchy_type" data-gjs-bind-fallback="Academic Structure">{{ data.hierarchy_type }}</span>
        <h2 class="uiu-h2">Active Academic Hierarchy</h2>
        <p class="uiu-muted">This portal strictly follows the active primary academic configuration configured in the administration panel.</p>
      </div>
    </div>
  </section>
  ${listSection({
    kicker: 'Transparency',
    heading: 'Academic Expenses & Fee Schedule',
    endpoint: 'home/academic-expenses',
    limit: 24,
    cols: 'uiu-grid-3',
    alt: true,
    emptyText: 'No published academic expenses yet.',
    cardHtml: `<span class="uiu-tag uiu-tag-sky" data-gjs-bind-field="category" data-gjs-bind-fallback="Fee">{{ item.category }}</span><h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><div style="font-size:22px;font-weight:800;color:var(--primary);" data-gjs-bind-field="amount" data-gjs-bind-formatter="currency">{{ item.amount }}</div>`,
  })}
</div>`
    ),

    // 4. Department Info
    mk(
      'Departments',
      'department-info',
      'departments',
      4,
      `<div class="uiu-page">${pageHead('Academics', 'Academic Departments', 'Faculties, academic units, and specialized study tracks.')}${listSection({ heading: 'Departments Directory', endpoint: 'home/departments', limit: 24, cols: 'uiu-grid-3', emptyText: 'No departments published yet.', cardHtml: `<span class="uiu-tag" data-gjs-bind-field="code" data-gjs-bind-fallback="Dept">{{ item.code }}</span><h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted" data-gjs-bind-field="description">{{ item.description }}</p>` })}</div>`
    ),

    // 5. Class Info
    mk(
      'Classes',
      'class-info',
      'classes',
      5,
      `<div class="uiu-page">${pageHead('Academics', 'Classes & Cohorts', 'Active academic grade levels, sections, and cohorts.')}${listSection({ heading: 'Class Directory', endpoint: 'home/classes', limit: 24, cols: 'uiu-grid-3', emptyText: 'No classes configured yet.', cardHtml: `<span class="uiu-tag uiu-tag-sky" data-gjs-bind-field="code" data-gjs-bind-fallback="Class">{{ item.code }}</span><h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted" data-gjs-bind-field="description">{{ item.description }}</p>` })}</div>`
    ),

    // 6. Teachers
    mk(
      'Faculty',
      'teachers',
      'teachers',
      6,
      `<div class="uiu-page">${pageHead('People', 'Faculty Directory', 'Dedicated educators, lecturers, and academic mentors.')}${listSection({ heading: 'Faculty Members', endpoint: 'home/teachers', limit: 32, cols: 'uiu-grid-4', emptyText: 'No faculty profiles published yet.', cardHtml: `<img class="uiu-card-media" src="" alt="" data-gjs-bind-field="photo_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" style="height:200px;" /><span class="uiu-kicker" data-gjs-bind-field="designation" data-gjs-bind-fallback="Faculty">{{ item.designation }}</span><h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted" data-gjs-bind-field="email">{{ item.email }}</p>` })}</div>`
    ),

    // 7. Officers
    mk(
      'Officers',
      'officers',
      'officers',
      7,
      `<div class="uiu-page">${pageHead('People', 'Administrative Officers', 'Staff supporting academic, examination, and campus services.')}${listSection({ heading: 'Officers Directory', endpoint: 'home/officers', limit: 24, cols: 'uiu-grid-4', emptyText: 'No officer profiles published yet.', cardHtml: `<img class="uiu-card-media" src="" alt="" data-gjs-bind-field="photo_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" style="height:185px;" /><span class="uiu-kicker" data-gjs-bind-field="designation" data-gjs-bind-fallback="Officer">{{ item.designation }}</span><h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted" data-gjs-bind-field="department">{{ item.department }}</p>` })}</div>`
    ),

    // 8. Board Members
    mk(
      'Board Members',
      'board-members',
      'board-members',
      8,
      `<div class="uiu-page">${pageHead('Governance', 'Governing Body & Board Members', 'Trustees and institutional leadership overseeing academic policy.')}${listSection({ heading: 'Board of Governors', endpoint: 'home/board-members', limit: 24, cols: 'uiu-grid-3', emptyText: 'No board members published yet.', cardHtml: `<img class="uiu-card-media" src="" alt="" data-gjs-bind-field="photo_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" style="height:200px;" /><span class="uiu-tag" data-gjs-bind-field="designation" data-gjs-bind-fallback="Member">{{ item.designation }}</span><h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted" data-gjs-bind-field="bio">{{ item.bio }}</p>` })}</div>`
    ),

    // 9. Institution Heads (single active head)
    mk(
      'Institution Head',
      'institution-heads',
      'institution-heads',
      9,
      `<div class="uiu-page">${pageHead('Leadership', 'Message from the Head of Institution', 'Official greeting and vision from the institution head.')}<section class="uiu-section"><div class="uiu-container"><article class="uiu-detail-card" data-gjs-api-endpoint="home/institution-info" style="display:flex;flex-direction:row;flex-wrap:wrap;gap:28px;align-items:flex-start;"><img src="" alt="Institution Head" data-gjs-bind-field="head_image" data-gjs-render-as="image" data-gjs-hide-empty="yes" style="width:190px;height:210px;object-fit:cover;border-radius:8px;border:3px solid var(--primary);" /><div style="flex:1;min-width:260px;display:flex;flex-direction:column;gap:10px;"><span class="uiu-tag" data-gjs-bind-field="head_title" data-gjs-bind-fallback="Head of Institution">{{ data.head_title }}</span><h2 class="uiu-h2" data-gjs-bind-field="head_name">{{ data.head_name }}</h2><p class="uiu-muted" style="font-size:15px;line-height:1.75;" data-gjs-bind-field="head_message">{{ data.head_message }}</p></div></article></div></section></div>`
    ),

    // 10. Alumni
    mk(
      'Alumni',
      'alumni',
      'alumni',
      10,
      `<div class="uiu-page">${pageHead('Community', 'Alumni Network', 'Celebrating graduates making an impact across industries worldwide.')}${listSection({ heading: 'Notable Alumni', endpoint: 'home/alumni', limit: 24, cols: 'uiu-grid-4', emptyText: 'No alumni stories published yet.', cardHtml: `<span class="uiu-tag uiu-tag-sky" data-gjs-bind-field="batch" data-gjs-bind-fallback="Alumni">{{ item.batch }}</span><h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted" data-gjs-bind-field="current_role">{{ item.current_role }}</p>` })}</div>`
    ),

    // 11. Notices List
    mk(
      'Notices',
      'notices',
      'notices',
      11,
      `<div class="uiu-page">${pageHead('Bulletins', 'Official Notice Board', 'Circulars, routines, announcements, and downloadable PDF notices.')}${listSection({ heading: 'Latest Circulars', endpoint: 'home/notices', limit: 24, cols: 'uiu-grid-2', emptyText: 'No active notices published.', cardHtml: `<div class="uiu-date-row"><span class="uiu-tag" data-gjs-bind-field="target_audience" data-gjs-bind-fallback="All">{{ item.target_audience }}</span><span data-gjs-bind-field="published_date" data-gjs-bind-formatter="date">{{ item.published_date }}</span></div><h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p><a href="/notices/{{ item.slug }}" data-gjs-href-template="/notices/{{ item.slug }}" class="uiu-card-link">View Notice & Download PDF →</a>` })}</div>`
    ),

    // 12. Notice Detail (PDF download link safely hydrated via data-gjs-render-as="pdf")
    mk(
      'Notice Detail',
      'notices/[slug]',
      'notice-detail',
      12,
      `<div class="uiu-page">${pageHead('Notice', 'Official Notice Detail', 'Complete circular text and attached PDF document.')}${detailSection(
        'home/notices/[slug]',
        '/notices',
        'Back to Notice Board',
        `<div class="uiu-date-row"><span class="uiu-tag" data-gjs-bind-field="target_audience" data-gjs-bind-fallback="All">{{ data.target_audience }}</span><span data-gjs-bind-field="published_date" data-gjs-bind-formatter="date">{{ data.published_date }}</span></div>
<h2 class="uiu-h2" data-gjs-bind-field="title">{{ data.title }}</h2>
<p class="uiu-muted" style="font-size:14.5px;line-height:1.75;" data-gjs-bind-field="description">{{ data.description }}</p>
<div style="padding-top:12px;border-top:1px solid var(--border);" data-gjs-bind-field="file_url" data-gjs-render-as="pdf"></div>`
      )}</div>`
    ),

    // 13. News List
    mk(
      'News',
      'news',
      'news',
      13,
      `<div class="uiu-page">${pageHead('Bulletins', 'News & Press Releases', 'Campus highlights, research updates, and achievements.')}${listSection({ heading: 'Latest Stories', endpoint: 'home/news', limit: 18, cols: 'uiu-grid-3', emptyText: 'No news articles published yet.', cardHtml: `<img class="uiu-card-media" src="" alt="" data-gjs-bind-field="image_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" /><div class="uiu-date-row"><span class="uiu-tag" data-gjs-bind-field="category" data-gjs-bind-fallback="News">News</span><span data-gjs-bind-field="published_date" data-gjs-bind-formatter="date">{{ item.published_date }}</span></div><h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="summary" data-gjs-bind-formatter="truncate">{{ item.summary }}</p><a href="/news/{{ item.slug }}" data-gjs-href-template="/news/{{ item.slug }}" class="uiu-card-link">Read Story →</a>` })}</div>`
    ),

    // 14. News Detail
    mk(
      'News Detail',
      'news/[slug]',
      'news-detail',
      14,
      `<div class="uiu-page">${pageHead('News', 'Article Detail', 'Full institutional press release.')}${detailSection(
        'home/news/[slug]',
        '/news',
        'Back to News',
        `<span class="uiu-tag" data-gjs-bind-field="category" data-gjs-bind-fallback="News">{{ data.category }}</span><h2 class="uiu-h2" data-gjs-bind-field="title">{{ data.title }}</h2><img src="" alt="" data-gjs-bind-field="image_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" style="width:100%;max-height:420px;object-fit:cover;border-radius:8px;" /><p class="uiu-muted" style="font-size:14.5px;line-height:1.75;" data-gjs-bind-field="content">{{ data.content }}</p>`
      )}</div>`
    ),

    // 15. Events List
    mk(
      'Events',
      'events',
      'events',
      15,
      `<div class="uiu-page">${pageHead('Calendar', 'Campus Events', 'Seminars, workshops, conferences, and cultural programs.')}${listSection({ heading: 'Events Schedule', endpoint: 'home/events', limit: 18, cols: 'uiu-grid-3', emptyText: 'No events scheduled yet.', cardHtml: `<div class="uiu-date-row"><span class="uiu-tag uiu-tag-sky" data-gjs-bind-field="location" data-gjs-bind-fallback="Campus">Event</span><span data-gjs-bind-field="event_date" data-gjs-bind-formatter="date">{{ item.event_date }}</span></div><h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p><a href="/events/{{ item.slug }}" data-gjs-href-template="/events/{{ item.slug }}" class="uiu-card-link">Event Details →</a>` })}</div>`
    ),

    // 16. Event Detail
    mk(
      'Event Detail',
      'events/[slug]',
      'event-detail',
      16,
      `<div class="uiu-page">${pageHead('Event', 'Event Details', 'Schedule, venue, and program information.')}${detailSection(
        'home/events/[slug]',
        '/events',
        'Back to Events',
        `<div class="uiu-date-row"><span class="uiu-tag uiu-tag-sky" data-gjs-bind-field="location" data-gjs-bind-fallback="Campus">{{ data.location }}</span><span data-gjs-bind-field="event_date" data-gjs-bind-formatter="date">{{ data.event_date }}</span></div><h2 class="uiu-h2" data-gjs-bind-field="title">{{ data.title }}</h2><p class="uiu-muted" style="font-size:14.5px;line-height:1.75;" data-gjs-bind-field="description">{{ data.description }}</p>`
      )}</div>`
    ),

    // 17. Courses List
    mk(
      'Courses',
      'courses',
      'courses',
      17,
      `<div class="uiu-page">${pageHead('Curriculum', 'Courses & Programs', 'Published academic programs, workshops, and online courses.')}${listSection({ heading: 'Available Courses', endpoint: 'home/courses', limit: 24, cols: 'uiu-grid-3', emptyText: 'No courses available yet.', cardHtml: `<img class="uiu-card-media" src="" alt="" data-gjs-bind-field="thumbnail_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" /><div class="uiu-date-row"><span class="uiu-tag" data-gjs-bind-field="category" data-gjs-bind-fallback="Course">Course</span><strong style="color:var(--primary);" data-gjs-bind-field="price" data-gjs-bind-formatter="currency">{{ item.price }}</strong></div><h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p><a href="/courses/{{ item.slug }}" data-gjs-href-template="/courses/{{ item.slug }}" class="uiu-card-link">View Course →</a>` })}</div>`
    ),

    // 18. Course Detail
    mk(
      'Course Detail',
      'courses/[slug]',
      'course-detail',
      18,
      `<div class="uiu-page">${pageHead('Course', 'Program Overview', 'Syllabus highlights, fee details, and enrollment.')}${detailSection(
        'home/courses/[slug]',
        '/courses',
        'Back to Courses',
        `<div class="uiu-date-row"><span class="uiu-tag" data-gjs-bind-field="category" data-gjs-bind-fallback="Program">{{ data.category }}</span><strong style="font-size:20px;color:var(--primary);" data-gjs-bind-field="price" data-gjs-bind-formatter="currency">{{ data.price }}</strong></div><h2 class="uiu-h2" data-gjs-bind-field="title">{{ data.title }}</h2><p class="uiu-muted" style="font-size:14.5px;line-height:1.75;" data-gjs-bind-field="description">{{ data.description }}</p><div class="uiu-actions"><a href="/pay" class="uiu-btn uiu-btn-primary">Enroll / Pay Fees</a></div>`
      )}</div>`
    ),

    // 19. Admissions
    mk(
      'Admissions',
      'admissions',
      'admissions',
      19,
      `<div class="uiu-page">${pageHead('Enrollment', 'Admissions & Circulars', 'Active admission intake status, timelines, and requirements.')}<section class="uiu-section"><div class="uiu-container"><div class="uiu-detail-card" data-gjs-api-endpoint="home/admission-status"><span class="uiu-tag">Intake Status</span><h2 class="uiu-h2" data-gjs-bind-field="title" data-gjs-bind-fallback="Admissions Information">{{ data.title }}</h2><p class="uiu-muted" data-gjs-bind-field="message" data-gjs-bind-fallback="Check the latest admission circulars and deadlines below.">{{ data.message }}</p><div class="uiu-actions"><a href="/notices" class="uiu-btn uiu-btn-primary">Admission Notices</a><a href="/pay" class="uiu-btn uiu-btn-outline">Pay Application Fee</a></div></div></div></section>${listSection({ kicker: 'Academic', heading: 'Published Departments', endpoint: 'home/departments', limit: 12, cols: 'uiu-grid-3', alt: true, emptyText: 'No departments listed yet.', cardHtml: `<h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted" data-gjs-bind-field="description">{{ item.description }}</p>` })}</div>`
    ),

    // 20. Clubs
    mk(
      'Clubs',
      'clubs',
      'clubs',
      20,
      `<div class="uiu-page">${pageHead('Campus Life', 'Clubs & Societies', 'Student-led clubs fostering leadership, debate, tech, and culture.')}${listSection({ heading: 'Active Clubs', endpoint: 'home/clubs', limit: 24, cols: 'uiu-grid-3', emptyText: 'No clubs published yet.', cardHtml: `<span class="uiu-tag uiu-tag-sky" data-gjs-bind-field="category" data-gjs-bind-fallback="Club">{{ item.category }}</span><h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted" data-gjs-bind-field="description">{{ item.description }}</p><a href="/clubs/{{ item.slug }}" data-gjs-href-template="/clubs/{{ item.slug }}" class="uiu-card-link">Explore Club →</a>` })}</div>`
    ),

    // 21. Club News
    mk(
      'Club News',
      'club-news',
      'club-news',
      21,
      `<div class="uiu-page">${pageHead('Campus Life', 'Club News & Activities', 'Latest announcements and events from student organizations.')}${listSection({ heading: 'Recent Club Updates', endpoint: 'home/club-news', limit: 20, cols: 'uiu-grid-3', emptyText: 'No club news published yet.', cardHtml: `<span class="uiu-tag" data-gjs-bind-field="club_name" data-gjs-bind-fallback="Club News">{{ item.club_name }}</span><h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p><a href="/club-news/{{ item.slug }}" data-gjs-href-template="/club-news/{{ item.slug }}" class="uiu-card-link">Read Update →</a>` })}</div>`
    ),

    // 22. Facilities
    mk(
      'Facilities',
      'facilities',
      'facilities',
      22,
      `<div class="uiu-page">${pageHead('Campus', 'Campus Facilities & Labs', 'Libraries, research laboratories, auditoriums, and sports complexes.')}${listSection({ heading: 'Featured Facilities', endpoint: 'home/facilities', limit: 24, cols: 'uiu-grid-3', emptyText: 'No facilities published yet.', cardHtml: `<img class="uiu-card-media" src="" alt="" data-gjs-bind-field="image_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" /><h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted" data-gjs-bind-field="description">{{ item.description }}</p>` })}</div>`
    ),

    // 23. Hostels (public capacity only — zero occupant PII)
    mk(
      'Hostels',
      'hostels',
      'hostels',
      23,
      `<div class="uiu-page">${pageHead('Residential', 'Campus Hostels & Capacity', 'Safe residential facilities and public capacity overview.')}${listSection({ heading: 'Residential Halls', endpoint: 'home/hostels', limit: 16, cols: 'uiu-grid-3', emptyText: 'No hostel information published yet.', cardHtml: `<span class="uiu-tag uiu-tag-sky" data-gjs-bind-field="type" data-gjs-bind-fallback="Hostel">{{ item.type }}</span><h3 class="uiu-h3" data-gjs-bind-field="name">{{ item.name }}</h3><p class="uiu-muted"><strong>Capacity:</strong> <span data-gjs-bind-field="capacity" data-gjs-bind-fallback="—">{{ item.capacity }}</span></p>` })}</div>`
    ),

    // 24. Infrastructure
    mk(
      'Infrastructure',
      'infrastructure',
      'infrastructure',
      24,
      `<div class="uiu-page">${pageHead('Campus', 'Campus Infrastructure', 'Buildings, smart classrooms, labs, and campus utilities.')}${listSection({ heading: 'Infrastructure Overview', endpoint: 'home/infrastructure', limit: 20, cols: 'uiu-grid-3', emptyText: 'No infrastructure entries published yet.', cardHtml: `<img class="uiu-card-media" src="" alt="" data-gjs-bind-field="image_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" /><h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="description">{{ item.description }}</p>` })}</div>`
    ),

    // 25. Gallery
    mk(
      'Gallery',
      'gallery',
      'gallery',
      25,
      `<div class="uiu-page">${pageHead('Media', 'Photo Gallery', 'Moments from convocations, seminars, sports, and campus life.')}${listSection({ heading: 'Featured Photos', endpoint: 'home/gallery', limit: 24, cols: 'uiu-grid-4', emptyText: 'No gallery images uploaded yet.', cardHtml: `<img class="uiu-card-media" src="" alt="" data-gjs-bind-field="image_url" data-gjs-render-as="image" style="height:190px;" /><h3 class="uiu-h3" style="font-size:14px;" data-gjs-bind-field="title">{{ item.title }}</h3>` })}</div>`
    ),

    // 26. Awards
    mk(
      'Awards',
      'awards',
      'awards',
      26,
      `<div class="uiu-page">${pageHead('Recognition', 'Awards & Achievements', 'Honors earned by our students, faculty, and institution.')}${listSection({ heading: 'Institutional Awards', endpoint: 'home/awards', limit: 24, cols: 'uiu-grid-3', emptyText: 'No awards published yet.', cardHtml: `<span class="uiu-tag">Award</span><h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="description" data-gjs-bind-formatter="truncate">{{ item.description }}</p><a href="/awards/{{ item.slug }}" data-gjs-href-template="/awards/{{ item.slug }}" class="uiu-card-link">View Award →</a>` })}</div>`
    ),

    // 27. FAQs
    mk(
      'FAQs',
      'faqs',
      'faqs',
      27,
      `<div class="uiu-page">${pageHead('Support', 'Frequently Asked Questions', 'Quick answers about admissions, fees, portals, and academics.')}${listSection({ heading: 'Common Questions', endpoint: 'home/faqs', limit: 30, cols: 'uiu-grid-2', emptyText: 'No FAQs published yet.', cardHtml: `<h3 class="uiu-h3" data-gjs-bind-field="question">{{ item.question }}</h3><p class="uiu-muted" data-gjs-bind-field="answer">{{ item.answer }}</p>` })}</div>`
    ),

    // 28. Policies
    mk(
      'Policies',
      'policies',
      'policies',
      28,
      `<div class="uiu-page">${pageHead('Governance', 'Institutional Policies', 'Academic regulations, code of conduct, and privacy documents.')}${listSection({ heading: 'Published Policies', endpoint: 'home/policies', limit: 24, cols: 'uiu-grid-2', emptyText: 'No policies published yet.', cardHtml: `<h3 class="uiu-h3" data-gjs-bind-field="title">{{ item.title }}</h3><p class="uiu-muted" data-gjs-bind-field="content" data-gjs-bind-formatter="truncate">{{ item.content }}</p>` })}</div>`
    ),

    // 29. Contact (uses allowlisted tags only — no <form>/<textarea> stripped by sanitizeHtml)
    mk(
      'Contact',
      'contact',
      'contact',
      29,
      `<div class="uiu-page">
  ${pageHead('Support', 'Contact Campus Office', 'Reach admissions, registrar, or accounts for assistance.')}
  <section class="uiu-section">
    <div class="uiu-container">
      <div class="uiu-grid-2">
        <div class="uiu-detail-card" data-gjs-api-endpoint="home/institution-info">
          <div style="display:flex;align-items:center;gap:14px;">
            <img data-gjs-bind-field="logo_url" data-gjs-render-as="image" data-gjs-hide-empty="yes" data-role="logo" src="" alt="Institution Logo" style="width:54px;height:54px;object-fit:contain;border-radius:6px;border:1px solid var(--border);padding:4px;background:#FFFFFF;" />
            <div>
              <span class="uiu-tag" data-gjs-bind-field="institution_type" data-gjs-bind-fallback="Institution">{{ data.institution_type }}</span>
              <h2 class="uiu-h2" data-gjs-bind-field="name">{{ data.name }}</h2>
            </div>
          </div>
          <p class="uiu-muted"><strong>EIIN:</strong> <span data-gjs-bind-field="eiin_number" data-gjs-bind-fallback="—">{{ data.eiin_number }}</span></p>
          <p class="uiu-muted"><strong>Address:</strong> <span data-gjs-bind-field="address">{{ data.address }}</span></p>
          <p class="uiu-muted"><strong>Phone:</strong> <span data-gjs-bind-field="phone">{{ data.phone }}</span></p>
          <p class="uiu-muted"><strong>Email:</strong> <span data-gjs-bind-field="email">{{ data.email }}</span></p>
        </div>
        <div class="uiu-detail-card">
          <span class="uiu-tag uiu-tag-sky">Direct Office Desk</span>
          <h2 class="uiu-h2">Visit or Message Us</h2>
          <p class="uiu-muted">Please reach out using the official campus email or phone number listed beside this panel, or log in to the student/guardian portal for support tickets.</p>
          <div class="uiu-actions">
            <a href="/auth/access" class="uiu-btn uiu-btn-primary">Open Portal Support</a>
            <a href="/faqs" class="uiu-btn uiu-btn-outline">Browse FAQs</a>
          </div>
        </div>
      </div>
    </div>
  </section>
</div>`
    ),

    // 30. Pay Fees
    mk(
      'Pay Fees',
      'pay',
      'pay',
      30,
      `<div class="uiu-page">
  ${pageHead('Accounts', 'Online Fee Payment', 'Server-verified fee lookup and instant digital receipt generation.')}
  <section class="uiu-section">
    <div class="uiu-container">
      <div class="uiu-detail-card">
        <span class="uiu-tag">Secure Payment</span>
        <h2 class="uiu-h2">Lookup Student / Applicant Dues</h2>
        <p class="uiu-muted">Enter your Student ID or Roll Number on the secure checkout portal to retrieve live server-computed invoices. Zero amounts are ever trusted from the browser.</p>
        <div class="uiu-actions">
          <a href="/pay" class="uiu-btn uiu-btn-primary">Check Payable Amount</a>
          <a href="/auth/access" class="uiu-btn uiu-btn-outline">Student Portal Login</a>
        </div>
      </div>
    </div>
  </section>
</div>`
    ),
  ];
}

export async function seedUiuAcademicTheme(): Promise<{
  theme_id: number;
  slug: string;
  pages_upserted: number;
}> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const css = buildUiuCss();
    const navbarData = buildUiuNavbarDoc(css);
    const sidebarData = buildUiuSidebarDoc(css);
    const footerData = buildUiuFooterDoc(css);
    const announcementCard = {
      accentColor: UIU_THEME_SPEC.primary,
      backgroundColor: '#FFFFFF',
      textColor: '#0F172A',
      borderRadius: '8px',
      showCloseButton: true,
    };
    const designTokens = {
      primaryColor: UIU_THEME_SPEC.primary,
      secondaryColor: UIU_THEME_SPEC.secondary,
      accentColor: UIU_THEME_SPEC.accent,
      backgroundColor: UIU_THEME_SPEC.bg,
      surfaceColor: UIU_THEME_SPEC.surface,
      textColor: UIU_THEME_SPEC.text,
      mutedTextColor: UIU_THEME_SPEC.muted,
      borderColor: UIU_THEME_SPEC.border,
      borderRadius: UIU_THEME_SPEC.radius,
      buttonRadius: UIU_THEME_SPEC.btnRadius,
      headingFont: UIU_THEME_SPEC.headingFont,
      bodyFont: UIU_THEME_SPEC.bodyFont,
      customCss: '',
    };
    const cardStyles = {
      variant: 'bordered',
      radius: UIU_THEME_SPEC.radius,
    };

    const themeRes = await client.query(
      `INSERT INTO website_themes (
         name, slug, category, description,
         is_default, is_active, is_published, status,
         design_tokens, navbar_data, sidebar_data, footer_data, announcement_card,
         card_styles
       ) VALUES (
         $1, $2, $3, $4,
         FALSE, TRUE, TRUE, 'published',
         $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb,
         $10::jsonb
       )
       ON CONFLICT (slug) DO UPDATE SET
         name = EXCLUDED.name,
         category = EXCLUDED.category,
         description = EXCLUDED.description,
         is_active = TRUE,
         is_published = TRUE,
         status = 'published',
         design_tokens = EXCLUDED.design_tokens,
         navbar_data = EXCLUDED.navbar_data,
         sidebar_data = EXCLUDED.sidebar_data,
         footer_data = EXCLUDED.footer_data,
         announcement_card = EXCLUDED.announcement_card,
         card_styles = EXCLUDED.card_styles,
         updated_at = CURRENT_TIMESTAMP
       RETURNING id`,
      [
        UIU_THEME_SPEC.name,
        UIU_THEME_SPEC.slug,
        UIU_THEME_SPEC.category,
        UIU_THEME_SPEC.description,
        JSON.stringify(designTokens),
        JSON.stringify(navbarData),
        JSON.stringify(sidebarData),
        JSON.stringify(footerData),
        JSON.stringify(announcementCard),
        JSON.stringify(cardStyles),
      ]
    );

    const themeId = Number(themeRes.rows[0].id);
    const pages = buildUiu30Pages(css);

    for (const page of pages) {
      await client.query(
        `INSERT INTO themes_pages (
           theme_id, title, slug, page_type, is_homepage, is_published, sort_order, puck_data
         ) VALUES ($1, $2, $3, $4, $5, TRUE, $6, $7::jsonb)
         ON CONFLICT (theme_id, slug) DO UPDATE SET
           title = EXCLUDED.title,
           page_type = EXCLUDED.page_type,
           is_homepage = EXCLUDED.is_homepage,
           is_published = TRUE,
           sort_order = EXCLUDED.sort_order,
           puck_data = EXCLUDED.puck_data,
           updated_at = CURRENT_TIMESTAMP`,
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
    }

    await client.query('COMMIT');
    return { theme_id: themeId, slug: UIU_THEME_SPEC.slug, pages_upserted: pages.length };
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
  seedUiuAcademicTheme()
    .then(async (res) => {
      console.log('✅ Seeded UIU Academic theme:', JSON.stringify(res));
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('❌ Failed to seed UIU Academic theme:', err);
      await pool.end().catch(() => {});
      process.exit(1);
    });
}
