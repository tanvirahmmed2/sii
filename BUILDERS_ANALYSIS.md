# Builders & Studios Architecture Analysis (`cricen`)

Current technical analysis of the **GrapesJS Theme Builder**, **Modular Theme IDE**, **Document/ID Card Studios**, **Visual Email Builder**, and every other builder/editor subsystem in `d:\im\sii`.

> **Status Snapshot (Verified):**
> - Active visual engine: **Open-source GrapesJS Core (`grapesjs@0.23.9`, BSD-3-Clause — zero license key required)** styled with a custom **Studio Playground** UI (`src/lib/grapesjs/*`).
> - `@puckeditor/core` / `@measured/puck`: **completely removed** (`0` imports in `src/`, 103 packages uninstalled).
> - `@craftjs/core` / `@craftjs/layers` / `styled-components`: **completely removed** (`0` imports in `src/`, 16 packages uninstalled).
> - Solid/prewritten theme composite blocks & orphaned prototypes (`src/component/builder/{Canvas,Navbar}.tsx`): **deleted**.
> - Database compatibility (zero data loss): `toGrapesDocument()` converts native GrapesJS (`{ gjs: true, html, css, components, styles }`), legacy Puck (`{ root, content, zones }`), **and** legacy Craft.js (`{ ROOT: ... }`) JSONB rows seamlessly; `normalizePuckData()` and `migrateLegacyZonesToSlots()` preserve native GrapesJS documents untouched.
> - Seeded themes in PostgreSQL: **4 themes × 30 pages each = 120 pages** (`modular-campus-pro`, `modern-academy` [default], `royal-heritage`, `vanguard-campus`).
> - TypeScript strict check (`tsc --noEmit --incremental false`): **0 errors**.

---

## 1. Executive Summary & Builder Inventory

| Subsystem | Role / Audience | Primary Engine | Secondary / Legacy Mode | Core Entry & Component Files | Persistence Tables | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Theme Builder (Dual-Mode)** | Developers (base blueprints) & Creators (tenant clones) | **Modular Code IDE** (`ModularThemeStudio.tsx`) | **GrapesJS Visual Studio** (`GrapesThemeStudio.tsx`, 1,034 lines) | `src/lib/grapesjs/*`, `src/component/themes/GrapesPageRenderer.tsx`, `src/lib/themes/*`, `src/lib/themes/engine/*` | `website_themes`, `themes_pages`, `theme_files`, `website_theme_images`, `custom_themes`, `custom_pages`, `custom_theme_files`, `website_theme_*` | Active (dual-mode) |
| **2. Document / Certificate / Receipt Builder** | Developers only (admins restricted) | **Layered Canvas Studio** (`LayeredTemplateStudio.tsx`) | **GrapesJS Document Studio** (`GrapesDocumentStudio.tsx`, 244 lines) + legacy HTML/SVG fallback | `src/component/developer/templates/DeveloperTemplateBuilder.tsx`, `src/component/templates/*` | 11 task pairs (`system_*_templates`, `website_*_templates`; `developer_id` is system-only) | Active |
| **3. ID Card Builder** | Developers only (admins restricted); Learner Cards also editable by staff | **Layered Canvas Studio** (`LayeredTemplateStudio.tsx`) | **GrapesJS ID Card Studio** (`IdCardGrapesStudio.tsx`, 229 lines) | `src/component/templates/IdCardGrapesStudio.tsx`, `DocumentTemplateRenderer.tsx` | `system_{student,teacher,officer,developer,club_member}_id_templates` & website mirrors, `website_learner_card_templates` | Active |
| **4. Admin Page Builder** | Tenant Admins | **GrapesJS Visual / JSON Editor** (`admin-panel/page-builder/page.tsx`) | Raw JSON toggle | `src/app/[domain]/(admins)/admin-panel/page-builder/page.tsx`, `src/app/api/[domain]/admin-panel/page-builder/route.ts` | `custom_themes`, `custom_pages`, `website_theme_{styles,navbars,sidebars,footers,cards,announcement_cards}` | Active (hardened with Zod + sanitization) |
| **5. Email & SMS Theme Builders** | Developers (CRUD) & Tenant Admins (assign + overrides) | **GrapesJS Visual Email Builder** (`GrapesEmailBuilder.tsx`, 33 lines) / HTML Code toggle & SMS merge-tag editor | — | `src/app/(developers)/developer/email-themes/page.tsx`, `sms-themes/page.tsx`, `admin-panel/communication-themes/page.tsx`, `src/lib/communications/themeRenderer.ts` | `platform_email_themes`, `platform_sms_themes`, `website_communication_theme_settings` | Active |
| **6. Marketing Home Visual Editor** | Public landing page visitors | **GrapesJS Interactive Demo** (`VisualEditor.tsx`) | — | `src/component/marketing/home/pages/VisualEditor.tsx` | None (ephemeral client state) | Active demo widget |
| **7. Course Content Studio** | Teachers & Tenant Admins | Tabbed CRUD studio (`contents`, `topics`, `videos`, `files`, `syllabus`, `learners`) | — | `src/component/website/courses/CourseContentStudio.tsx` | Course / topic / period / video / file tables | Active |
| **8. Desktop EXE Builder** | Tenant desktop app export | Binary payload appender | — | `src/lib/desktop/exeBuilder.ts`, `campus-webview-base.exe` | Stateless runtime generation | Active |

---

## 2. Shared GrapesJS Core Layer (`src/lib/grapesjs/*`)

All visual builders and live renderers share one open-source GrapesJS infrastructure:

| File | Lines | Responsibility |
| :--- | ---: | :--- |
| `src/lib/grapesjs/types.ts` | 131 | `GrapesStoredDocument` (`{ gjs: true, html, css, components, styles, assets }`), `GrapesBreakpoint`, `ResponsiveStyleMap`, `BuilderBlockSpec`, and shared config types. |
| `src/lib/grapesjs/converter.ts` | 406 | Universal lossless converter `toGrapesDocument()` (native GrapesJS passthrough + Puck `{ root, content, zones }` + Craft.js `{ ROOT: ... }` → clean semantic HTML + `@media` CSS preserving `data-gjs-*` bindings), `hasLayoutContent()`, `extractAllLayoutNodes()` (parses `data-gjs-api-endpoint` + legacy formats for SSR `dataBatchResolver.ts`), and `interpolateLayoutData()`. |
| `src/lib/grapesjs/responsive.ts` | 91 | Legacy responsive style sanitizer/serializer (`sanitizeBackgroundImageValue()`, `buildResponsiveCssForNodeId()`) emitting `@media (max-width:1024px)` and `@media (max-width:640px)` rules during conversion. |
| `src/lib/grapesjs/dataContext.tsx` | 139 | Hardened allowlisted public API-binding & dynamic route helpers (`isAllowedPublicEndpoint()` against `MODULAR_API_CATALOG`, prototype-safe `getSafePath()`, `resolveBindingExpression()`, `formatBoundValue()`, `sanitizeBoundUrl()`, `getCatalogKeysForEndpoint()`). |
| `src/lib/grapesjs/blocks.ts` | 210 | Drag-and-drop atomic block catalogs per preset: **`theme`** (Layout: Section/Container/Flex Row/Flex Col/2-Col/3-Col/Divider/Spacer; Content: Heading/Text/Button/Link/Badge/Image; Dynamic Data: Dynamic List/Dynamic Field/Notice PDF; Chrome: Navbar/Footer), **`card`/`document`** (Card Frame/Merge Text/Photo/QR/Barcode/Signature + atomic layout), and **`email`** (Email Header/Heading/Paragraph/CTA Button/Divider/Spacer/Footer). |
| `src/lib/grapesjs/grapes-studio.css` | 144 | Sleek **Studio Playground** theme styling over `grapesjs/dist/css/grapes.min.css`, driven by centralized `globals.css` tokens (`--bg`, `--surface`, `--border`, `--fg`, `--primary`) with Light/Dark mode parity. |
| `src/lib/grapesjs/GrapesStudio.tsx` | 726 | Full `grapesjs.init(...)` 3-pane Studio Playground editor (`h-full overflow-hidden`, zero bottom cutoff): Undo/Redo, **Device Manager** (`Desktop` / `Tablet 768px` / `Mobile 390px` with real CSS `@media` rules), component outlines toggle, View HTML+CSS modal, Clear, Fullscreen, **Blocks / Layers / Extra (Merge Tags)** left tabs, isolated **iframe Canvas** injected with live theme CSS tokens, and **Styles (Selector + Style Manager) / Traits / Data (allowlisted endpoint + One-Click Key Picker + dynamic route)** right tabs. |
| `src/lib/grapesjs/GrapesRender.tsx` | 255 | Safe production renderer: sanitizes HTML via the strict allowlist tokenizer **`sanitizeHtml()`**, scopes CSS strictly under **`.gjs-render-scope`** via **`scopeCssToContainer()`**, hydrates `data-gjs-dynamic-list` & `data-gjs-api-endpoint` from SSR `initialDataMap` / allowlisted `/api/[domain]/home/*`, resolves `{{ item.* }}`/`{{ data.* }}`/`{{ params.* }}` safely in text nodes (never `innerHTML`), and handles interactive Navbar dropdowns and mobile drawer toggles. |

---

## 3. Security & Hardening Highlights

1. **Strict Allowlist HTML Sanitizer (`src/lib/security/sanitizeHtml.ts`):** Replaced regex tag-stripping with a character-by-character tokenizer dropping full subtrees for executable/embedded tags (`script`, `style`, `iframe`, `svg`, `math`, `object`, `embed`, `form`, etc.), allowlisting tags/attributes, entity-decoding URLs before `sanitizeSafeUrl()`, sanitizing inline `style` per declaration, forcing `rel="noopener noreferrer"` on `_blank` links and `type="button"` on buttons, escaping stray `<`/`>` in text nodes, and auto-closing dangling tags. Protects **both** GrapesJS live rendering **and** modular `.tpl` templates, blogs, notices, and classrooms.
2. **Scoped CSS Isolation (`scopeCssToContainer()` in `src/lib/themes/engine/templateEngine.ts`):** Brace-aware CSS parser stripping comments, dropping `@import`/`@charset`/`@namespace`, recursively scoping `@media`/`@supports`/`@container`/`@layer`/`@document`, rewriting `:root`/`html`/`body`/`*`, and prefixing all selectors under `.cricen-theme-modular-page` (modular pages) or `.gjs-render-scope` (GrapesJS pages).
3. **Prototype Safety & Strict Equality (`templateEngine.ts` & `dataContext.tsx`):** Blocks `__proto__`, `constructor`, and `prototype`; uses `Object.prototype.hasOwnProperty.call(...)` instead of `part in cursor`; uses strict `===` / `!==` in `evaluateCondition()`.
4. **Allowlisted Public Endpoints & Safe Routes:** `GrapesStudio` and `GrapesRender` only permit public `home/*` endpoints in `MODULAR_API_CATALOG` and sanitize every resolved `href`/`src`/`pdf` through `sanitizeSafeUrl()`.
5. **Dual-Mode Theme Chrome Isolation:** `TenantHomeChrome.tsx` hides `<Navbar />`, `<Sidebar />`, and `<Footer />` **only** when the current pathname matches a published modular route — fallback GrapesJS and built-in sub-pages retain full navigation chrome.

---

## 4. Seeded Themes in PostgreSQL (`seed/themes.ts`)

| ID | Theme Name | Slug | Default | Primary / Secondary / Accent | Typography / Radius | Pages | Chrome & Announcement |
| :-: | :--- | :--- | :---: | :--- | :--- | :---: | :--- |
| `4` | **Modular Campus Pro** | `modular-campus-pro` | No | Modular IDE theme (`#1E3A8A` / `#0F172A` / `#0284C7`) | `sans` / `12px` | 30 / 30 | `Navbar_1`, `Footer_1`, `Sidebar_1`, `#2563EB` |
| `5` | **Modern Academy** | `modern-academy` | **Yes** | `#2563EB` / `#0F172A` / `#06B6D4` (Bg `#F8FAFC`) | `sans` / `12px` | 30 / 30 | `Navbar_1`, `Footer_1`, `Sidebar_1`, `#2563EB` |
| `6` | **Royal Heritage** | `royal-heritage` | No | `#101B3F` / `#1E293B` / `#D97706` (Bg `#FAF8F5`) | `serif` + `sans` / `8px` | 30 / 30 | `Navbar_1`, `Footer_1`, `Sidebar_1`, `#D97706` |
| `7` | **Vanguard Campus** | `vanguard-campus` | No | `#7C3AED` / `#0EA5E9` / `#F43F5E` (Bg `#F4F4F5`) | `sans` / `18px` (pill CTA) | 30 / 30 | `Navbar_1`, `Footer_1`, `Sidebar_1`, `#F43F5E` |

All 120 existing pages render and edit losslessly inside GrapesJS via `toGrapesDocument()`, and save back cleanly as native `GrapesStoredDocument` (`{ gjs: true, html, css, components, styles }`).

---

## 5. Complete Audit Resolution Log

| # | Issue | Status | Fix Location |
| :-: | :--- | :---: | :--- |
| 1 | Detail-route slug slicing bug (`notices/`, `events/`, `news/`) | **Fixed** | `src/lib/themes/engine/dynamicDataBinder.ts` |
| 2 | Single-notice binding missing `expiry_date` & public `target_audience` filters | **Fixed** | `src/lib/themes/engine/dynamicDataBinder.ts` |
| 3 | Unsanitized CSS/JSON, missing Zod, missing cache bust on `DELETE`, duplicate `is_homepage` in Admin Page Builder | **Fixed** | `src/app/api/[domain]/admin-panel/page-builder/route.ts` |
| 4 | Modular chrome hidden on fallback visual sub-pages | **Fixed** | `src/app/[domain]/(home)/layout.tsx` + `src/component/themes/TenantHomeChrome.tsx` |
| 5 | Stale Redis cache on developer master `theme_files` edits | **Fixed** | `src/lib/themes/engine/themeFilesService.ts` |
| 6 | `ModularThemeStudio` `'notices'` default mismatch, broken `AbortController`, `sandbox="allow-same-origin"`, unvalidated color hex | **Fixed** | `src/component/themes/ModularThemeStudio.tsx` |
| 7 | `normalizePuckData()` / `migrateLegacyZonesToSlots()` wiping non-Puck JSONB trees | **Fixed** | `src/lib/themes/types.ts`, `src/lib/themes/puckMigrate.ts` (preserves both `gjs: true` & legacy Craft.js graphs) |
| 8 | Primary-on-primary low-contrast styling on restricted template editor page | **Fixed** | `src/app/[domain]/(admins)/admin-panel/templates/editor/[category]/[id]/page.tsx` |
| 9 | Viewport cutoff / bottom clipping on `/developer/themes/builder/[id]?editor=visual` | **Fixed** | `h-full`/`h-screen`/`flex-1 min-h-0 overflow-hidden` across builder layout & `GrapesStudio.tsx` |
| 10 | Regex-based HTML sanitization & unscoped CSS on modular `.tpl`/`.css` pages | **Fixed** | `src/lib/security/sanitizeHtml.ts` (allowlist tokenizer) + `scopeCssToContainer()` in `templateEngine.ts` + `<style data-modular-theme-css="true">` in `[[...path]]/page.tsx` |
| 11 | Prototype-chain `part in cursor` & loose `==`/`!=` in modular template engine | **Fixed** | `src/lib/themes/engine/templateEngine.ts` (`hasOwnProperty` + forbidden keys + `===`/`!==`) |
| 12 | Full replacement of Craft.js and Puck Editor with open-source **GrapesJS (`0.23.9`)** Studio Playground | **Fixed** | `src/lib/grapesjs/*`, `GrapesThemeStudio.tsx`, `GrapesPageRenderer.tsx`, `GrapesDocumentStudio.tsx`, `IdCardGrapesStudio.tsx`, `GrapesEmailBuilder.tsx`, `VisualEditor.tsx`, `admin-panel/page-builder/page.tsx` |
| 13 | Residual unused `custom_fabric_data` columns & legacy `presets.ts` / `homePagesPreset.ts` references | **Open (Low)** | `src/lib/templates/documentPuckService.ts`, `src/lib/themes/{presets,homePagesPreset}.ts` |
| 14 | Admin Page Builder does not yet expose `custom_theme_files` (modular `.tpl`/`.css` mode) | **Open (Low)** | `src/app/[domain]/(admins)/admin-panel/page-builder/page.tsx` |

---

## 6. Recommended Future Improvements

1. **Optional DB seed upgrade:** Re-seed themes directly as native `{ gjs: true, html, css, components, styles }` JSON when ready so `toGrapesDocument()` doesn't convert legacy Craft.js nodes at render time.
2. **Rich GrapesJS asset manager:** Wire `editor.AssetManager` directly to `website_theme_images` (Cloudinary upload, unused-image filter, and delete) inside `GrapesThemeStudio`.
3. **Optional legacy cleanup:** Remove unused `custom_fabric_data` DB columns and rename legacy `puckConfig.tsx` / `puckFields.tsx` / `puckMigrate.ts` filenames in a dedicated cleanup PR.
