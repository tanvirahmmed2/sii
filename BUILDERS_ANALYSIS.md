# Builders & Studios Architecture Analysis (`cricen`)

Current technical analysis of the **GrapesJS Website Builder**, **Dedicated Print/ID Card Template Canvas**, **Admin Page Builder**, **Visual Email Builder**, and supporting data/caching/storage subsystems in `d:\im\sii`.

> **Status Snapshot (Verified):**
> - Active visual engine: **Open-source GrapesJS Core (`grapesjs@0.23.9`, BSD-3-Clause — zero license key required)** styled with a custom **Studio Playground** UI (`src/lib/grapesjs/*`).
> - Removed engines & builders: `@puckeditor/core` / `@measured/puck`, `@craftjs/core` / `@craftjs/layers`, `ModularThemeStudio.tsx`, `LayeredTemplateStudio.tsx`, `puckConfig.tsx`, `AtomicBlocks.tsx`, `CardDocumentPrimitives.tsx`, and `src/component/builder/{Canvas,Navbar}.tsx` are **all deleted** (`0` legacy builder imports).
> - **Two dedicated builder canvases:**
>   - `GrapesStudio.tsx` (`1,093` lines) — responsive Websites, Email themes, and landing-page demo.
>   - `PrintTemplateCanvas.tsx` (`763` lines) — fixed-dimension CR80 (`86 × 54 mm` / `54 × 86 mm`) & A4 (`210 × 297 mm` / `297 × 210 mm`) drafting board for all 11 non-website templates.
> - **Custom Cards System removed:** `website_theme_cards` table **dropped** from PostgreSQL and `psql/website_tables.psql`; `/api/{developer,creator}/themes/*/cards` routes, `cardBridge.ts`, `CardRecordContext.tsx`, `cardSchemas.ts`, the `Cards & Tokens` builder tab, and `useStoredThemeCard` overrides on all 13 website card components removed. Website cards render natively using global design tokens (`card_styles` keeps only CSS tokens like `variant` and `radius`). Physical ID/Admit/Club Member card print templates remain intact.
> - **Live DB themes:** **2 themes × 30 pages each = 60 pages** (`#8 Star Shine`, `#9 Royal Heritage` [default]); `custom_themes` count = `0`; `website_theme_cards` exists = `false`.
> - **Full-width layout system:** All page, navbar, footer, GrapesJS block, seed, and live DB theme containers use `w-full` / `width: 100%` (no `max-w-7xl` / `max-w-6xl` / `max-w-5xl` layout caps).
> - **Pure Aiven Redis server caching:** Marketing home, domain home, and website theme/page caches hit Aiven Redis/Valkey directly (no L1 RAM cache short-circuit, no `localStorage`).
> - **Notice PDF handling:** Validated (`%PDF-` magic bytes, ≤ 25 MB), uploaded strictly as Cloudinary `resource_type: 'raw'` with sanitized `.pdf` `public_id`, and streamed inline or as attachments through `/api/[domain]/home/notices/[slug]/download`.
> - **TypeScript strict check (`tsc --noEmit --incremental false`):** **0 errors**.

---

## 1. Executive Summary & Builder Inventory

| Subsystem | Role / Audience | Primary Canvas / Engine | Core Entry & Component Files | Persistence Tables | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Website Theme Builder** *(renamed from Themes → Websites)* | Developers (base blueprints) & Creators (tenant clones) | **GrapesJS Responsive Studio** (`GrapesStudio.tsx` via `GrapesThemeStudio.tsx`, `994` lines) | `src/lib/grapesjs/GrapesStudio.tsx`, `src/component/themes/GrapesThemeStudio.tsx`, `src/component/themes/GrapesPageRenderer.tsx`, `src/lib/themes/*` | `website_themes`, `themes_pages`, `theme_files`, `website_theme_images`, `custom_themes`, `custom_pages`, `custom_theme_files`, `website_theme_{styles,navbars,sidebars,footers,announcement_cards}` | Active |
| **2. Document / Certificate / Receipt Builder** | Developers only (admins restricted) | **Dedicated Print Canvas** (`PrintTemplateCanvas.tsx` via `GrapesDocumentStudio.tsx`, `253` lines) | `src/component/developer/templates/DeveloperTemplateBuilder.tsx`, `src/component/templates/GrapesDocumentStudio.tsx`, `src/component/templates/DocumentTemplateRenderer.tsx` | `system_{student_tc,student_testimonial,student_certificate,payment_receipt,poster,admit_card}_templates` & website mirrors | Active |
| **3. ID Card Builder** | Developers only (admins restricted); Learner Cards also editable by staff | **Dedicated Print Canvas** (`PrintTemplateCanvas.tsx` via `IdCardGrapesStudio.tsx`, `260` lines) | `src/component/templates/IdCardGrapesStudio.tsx`, `src/component/templates/DocumentTemplateRenderer.tsx` | `system_{student,teacher,officer,developer,club_member}_id_templates` & website mirrors, `website_learner_card_templates` | Active |
| **4. Admin Page Builder** | Tenant Admins | **GrapesJS Visual / JSON Editor** (`admin-panel/page-builder/page.tsx`) | `src/app/[domain]/(admins)/admin-panel/page-builder/page.tsx`, `src/app/api/[domain]/admin-panel/page-builder/route.ts` | `custom_themes`, `custom_pages`, `website_theme_{styles,navbars,sidebars,footers,announcement_cards}` | Active (Zod + sanitization) |
| **5. Email & SMS Theme Builders** | Developers (CRUD) & Tenant Admins (assign + overrides) | **GrapesJS Visual Email Builder** (`GrapesEmailBuilder.tsx`) / HTML toggle & SMS merge-tag editor | `src/app/(developers)/developer/email-themes/page.tsx`, `sms-themes/page.tsx`, `admin-panel/communication-themes/page.tsx`, `src/lib/communications/themeRenderer.ts` | `platform_email_themes`, `platform_sms_themes`, `website_communication_theme_settings` | Active |
| **6. Marketing Home Visual Editor** | Public landing page visitors | **GrapesJS Interactive Demo** (`VisualEditor.tsx`, full-width) | `src/component/marketing/home/pages/VisualEditor.tsx` | None (ephemeral client state) | Active demo |
| **7. Course Content Studio** | Teachers & Tenant Admins | Tabbed CRUD studio (`contents`, `topics`, `videos`, `files`, `syllabus`, `learners`) | `src/component/website/courses/CourseContentStudio.tsx` | Course / topic / period / video / file tables | Active |
| **8. Desktop EXE Builder** | Tenant desktop app export | Binary payload appender | `src/lib/desktop/exeBuilder.ts`, `campus-webview-base.exe` | Stateless runtime generation | Active |

---

## 2. Shared GrapesJS Core Layer (`src/lib/grapesjs/*`)

All visual builders and live renderers share one open-source GrapesJS infrastructure:

| File | Lines | Responsibility |
| :--- | ---: | :--- |
| `src/lib/grapesjs/types.ts` | 154 | `GrapesStoredDocument` (`{ gjs: true, html, css, components, styles, assets }`), `GrapesBreakpoint`, `ResponsiveStyleMap`, `BuilderBlockSpec`, and shared config types. |
| `src/lib/grapesjs/converter.ts` | 478 | Universal converter `toGrapesDocument()` (native GrapesJS passthrough + legacy Puck `{ root, content, zones }` + legacy Craft.js `{ ROOT: ... }` → clean full-width semantic HTML + `@media` CSS preserving `data-gjs-*` bindings), `hasLayoutContent()`, `extractAllLayoutNodes()` for SSR `dataBatchResolver.ts`, and `interpolateLayoutData()` (with merge-tag synonym fallbacks). |
| `src/lib/grapesjs/responsive.ts` | 100 | Responsive style sanitizer/serializer (`sanitizeBackgroundImageValue()`, `buildResponsiveCssForNodeId()`) emitting `@media (max-width:1024px)` and `@media (max-width:640px)` rules during conversion. |
| `src/lib/grapesjs/dataContext.tsx` | 152 | Allowlisted public API-binding & dynamic route helpers (`isAllowedPublicEndpoint()` against `MODULAR_API_CATALOG`, prototype-safe `getSafePath()`, `resolveBindingExpression()`, `formatBoundValue()`, `sanitizeBoundUrl()`, `getCatalogKeysForEndpoint()`). |
| `src/lib/grapesjs/blocks.ts` | 260 | Full-width atomic drag-and-drop block catalogs per preset: **`theme`** (Layout, Content, Dynamic Data including `home/institution-info`, Notice PDF, Navbar, Footer), **`card`/`document`** (Card Frame, Merge Text, Photo, QR, Barcode, Signature, Shapes), and **`email`**. |
| `src/lib/grapesjs/grapes-studio.css` | 220 | Custom **Studio Playground** theme styling over `grapesjs/dist/css/grapes.min.css`, driven by centralized `globals.css` tokens (`--bg`, `--surface`, `--border`, `--fg`, `--primary`) with Light/Dark mode parity. |
| `src/lib/grapesjs/GrapesStudio.tsx` | 1,093 | 3-pane responsive Website / Email Studio (`w-[228px]` left, `flex-1 min-w-0` iframe canvas, `w-[280px]` right): Undo/Redo, Device Manager (`Desktop` / `Tablet 768px` / `Mobile 390px`), Live API Preview (`/api/preview/[...path]`), `Data` tab + `Fetch Live API Keys`, editable HTML/CSS modal, Cloudinary Asset Manager (`website_theme_images`), and `Ctrl+S`. |
| `src/lib/grapesjs/PrintTemplateCanvas.tsx` | 763 | Dedicated fixed-dimension CR80/A4 drafting board for all 11 non-website templates: native zoom (`115%` cards / `80%` A4), safe-margin guide (`3mm` / `10mm`), `[data-print-frame="true"]` clipping, `Print Test`, `Parts`/`Layers`/`Tags` (click-to-insert merge tags), `Style`/`Attrs`/`Code`, and synchronous `flushRef` save on `Front`/`Back` switch. |
| `src/lib/grapesjs/GrapesRender.tsx` | 397 | Production renderer: sanitizes HTML via **`sanitizeHtml()`**, scopes CSS under **`.gjs-render-scope`** via **`scopeCssToContainer()`**, hydrates `data-gjs-dynamic-list` / `data-gjs-api-endpoint` / `[data-gjs-site-brand|logo|address|email|phone]` from SSR `initialDataMap` / allowlisted `/api/[domain]/home/*`, renders scannable SVG QR codes (`generateQrMatrix()`), vector barcodes, and SVG photo/logo fallbacks, and wires Navbar dropdowns & mobile drawer toggles. |

---

## 3. Institution Info, Redis Caching & Security Highlights

1. **Institution Info API (`/api/[domain]/home/institution-info`):** Returns tenant name, logo, favicon, address, email, phone, EIIN, social links, and the single active `institution_head` (enforced by PostgreSQL unique partial index `idx_ws_institution_heads_one_active` and `LIMIT 1` in `home/institution-heads`, `dataBatchResolver.ts`, and `dynamicDataBinder.ts`). Registered in `apiCatalog.ts`, `apiDataSources.ts`, `liveApiFetchCache.ts`, `api/preview/[...path]`, `blocks.ts`, and `GrapesRender.tsx`.
2. **Pure Aiven Redis Server Caching (`src/lib/redis/redisClient.ts`):** `fetchFromRedisServer()` and `fetchWithCache()` hit Aiven Redis/Valkey with TLS directly (zero L1 RAM short-circuits in `redisClient.ts` or `websiteResolver.ts`, zero `localStorage`). Covers public `/api/home/*`, tenant `/api/[domain]/home/*`, `[domain]/(home)/[[...path]]/page.tsx`, `dataBatchResolver.ts` (`website:<id>:batch:<hash>`), `dynamicDataBinder.ts`, `themeFilesService.ts`, and `institution-info`.
3. **Strict Allowlist HTML Sanitizer (`src/lib/security/sanitizeHtml.ts`) & Scoped CSS (`scopeCssToContainer()`):** Character-by-character allowlist tokenizer protects GrapesJS pages, modular `.tpl` templates, blogs, notices, and classrooms; brace-aware CSS scoping prevents theme CSS leakage outside `.gjs-render-scope` / `.cricen-theme-modular-page`.
4. **Notice PDF Pipeline:** `validatePdfInput()` verifies size (≤ 25 MB), MIME/extension, and `%PDF-` magic bytes; `uploadPdf()` stores raw bytes in Cloudinary (`resource_type: 'raw'`); `deletePdf()` tries `'raw'` then falls back to `'image'` for legacy uploads; `/api/[domain]/home/notices/[slug]/download` proxies both inline preview (`?inline=1`) and attachment downloads with strict headers (`Content-Type: application/pdf`, `Content-Disposition`, `Content-Length`, `X-Content-Type-Options: nosniff`) and RBAC checks on restricted notices.
5. **Allowlisted Public Endpoints & Prototype Safety:** `GrapesStudio`, `GrapesRender`, and `/api/preview/[...path]` allow only approved `home/*` catalog routes; `getSafePath()` blocks `__proto__`, `constructor`, and `prototype`; all resolved `href`/`src`/`pdf` URLs pass `sanitizeSafeUrl()`.

---

## 4. Current Themes in PostgreSQL

| ID | Theme Name | Slug | Default | Primary / Secondary / Accent | Surface / Radius | Heading Font | Pages |
| :-: | :--- | :--- | :---: | :--- | :--- | :--- | :---: |
| `8` | **Star Shine** | `star-shine` | No | `#2563EB` / `#0F172A` / `#06B6D4` | `#F8FAFC` / `12px` | `'Inter', system-ui, sans-serif` | 30 |
| `9` | **Royal Heritage** | `royal-heritage` | **Yes** | `#101B3F` / `#1E293B` / `#D97706` | `#FAF8F5` / `8px` | `Georgia, 'Times New Roman', serif` | 30 |

All 60 theme pages, plus global `navbar_data`, `sidebar_data`, `footer_data`, and `announcement_card`, are stored as full-width native GrapesJS documents and render identically on desktop, tablet, and mobile. `custom_themes` count is `0`.

---

## 5. Audit & Migration Resolution Log

| # | Issue / Milestone | Status | Location |
| :-: | :--- | :---: | :--- |
| 1 | Detail-route slug slicing bug & single-notice `expiry_date`/`target_audience` filters | **Fixed** | `src/lib/themes/engine/dynamicDataBinder.ts` |
| 2 | Admin Page Builder Zod validation, sanitization, `is_homepage` clearing & `DELETE` cache bust | **Fixed** | `src/app/api/[domain]/admin-panel/page-builder/route.ts` |
| 3 | Modular chrome hidden on fallback visual sub-pages | **Fixed** | `src/app/[domain]/(home)/layout.tsx`, `src/component/themes/TenantHomeChrome.tsx` |
| 4 | Stale Redis cache on master `theme_files` edits | **Fixed** | `src/lib/themes/engine/themeFilesService.ts` |
| 5 | Regex HTML sanitization, unscoped CSS & prototype lookup (`in`) / loose equality | **Fixed** | `src/lib/security/sanitizeHtml.ts`, `src/lib/themes/engine/templateEngine.ts` |
| 6 | Full migration to open-source **GrapesJS (`0.23.9`)**; deleted Puck, Craft.js, `ModularThemeStudio`, `LayeredTemplateStudio`, and dead prototypes | **Fixed** | `src/lib/grapesjs/*`, `src/component/themes/*`, `src/component/templates/*` |
| 7 | Separate builder canvases: responsive **Websites** (`GrapesStudio`) vs fixed CR80/A4 **Print Templates** (`PrintTemplateCanvas`) + 11 seeded demos | **Fixed** | `src/lib/grapesjs/{GrapesStudio,PrintTemplateCanvas}.tsx`, `seed/seed_grapes_demos.ts` |
| 8 | New `/api/[domain]/home/institution-info` & single active institution head enforcement | **Fixed** | `src/app/api/[domain]/home/institution-info/route.ts`, `src/lib/grapesjs/GrapesRender.tsx` |
| 9 | Pure Aiven Redis server caching across marketing home, domain home & themes (removed L1 RAM short-circuits) | **Fixed** | `src/lib/redis/redisClient.ts`, `src/lib/middleware/websiteResolver.ts` |
| 10 | Full-width layout sweep (removed `max-w-7xl` / `max-w-6xl` / `max-w-5xl` across pages, navbar, footer, blocks, seeds & DB themes) | **Fixed** | `src/`, `seed/{themes,modularThemes}.ts`, live DB `#8` & `#9` |
| 11 | Notice PDF Cloudinary `resource_type: 'raw'` upload, `%PDF-` validation, and proxy preview/download | **Fixed** | `src/lib/database/cloudinary.ts`, `admin-panel/notices/route.ts`, `home/notices/[slug]/download/route.ts`, `NoticeDetailView.tsx`, `NoticeCard.tsx` |
| 12 | Removed custom cards system (`website_theme_cards` table dropped, APIs/bridge/schema/builder tab/overrides deleted) | **Fixed** | `psql/website_tables.psql`, `src/lib/themes/{themeService,types,validation}.ts`, `GrapesThemeStudio.tsx`, `admin-panel/page-builder/*`, `src/component/website/cards/*` |
| 13 | Residual unused `custom_fabric_data` columns & legacy `puck*` filenames | **Open (Low)** | `src/lib/templates/documentPuckService.ts`, `src/component/themes/puckFields.tsx`, `src/lib/themes/puckMigrate.ts` |
| 14 | Admin Page Builder does not yet expose `custom_theme_files` (modular `.tpl`/`.css` mode) | **Open (Low)** | `src/app/[domain]/(admins)/admin-panel/page-builder/page.tsx` |
