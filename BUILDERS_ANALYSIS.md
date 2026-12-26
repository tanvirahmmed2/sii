# Builders & Studios Architecture Analysis (`cricen`)

Current post-migration technical analysis of the **Craft.js Theme Builder**, **Modular Theme IDE**, **Document/ID Card Studios**, **Visual Email Builder**, and every other builder/editor subsystem in `d:\im\sii`.

> **Status Snapshot (Verified):**
> - `@puckeditor/core` / `@measured/puck`: **completely removed** (`0` imports in `src/`, uninstalled from `package.json`).
> - Active visual engine: **`@craftjs/core` (`^0.2.12`)** + **`@craftjs/layers` (`^0.2.7`)** + **`styled-components` (`^6.7.0`)**.
> - Solid/prewritten theme composite blocks: **completely removed** (6 legacy block files deleted).
> - Orphaned prototype (`src/component/builder/{Canvas,Navbar}.tsx`): **deleted**.
> - Seeded atomic Craft.js themes in PostgreSQL: **4 themes × 30 pages each = 120 Craft.js pages** (`modular-campus-pro`, `modern-academy` [default], `royal-heritage`, `vanguard-campus`).
> - TypeScript strict check (`tsc --noEmit --incremental false`): **0 errors**.

---

## 1. Executive Summary & Builder Inventory

| Subsystem | Role / Audience | Primary Engine | Secondary / Legacy Mode | Core Entry & Component Files | Persistence Tables | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Theme Builder (Dual-Mode)** | Developers (base blueprints) & Creators (tenant clones) | **Modular Code IDE** (`ModularThemeStudio.tsx`, 1,289 lines) | **Craft.js Visual Studio** (`CraftThemeStudio.tsx`, 1,026 lines) | `src/lib/craft/*`, `src/component/themes/*`, `src/lib/themes/*`, `src/lib/themes/engine/*` | `website_themes`, `themes_pages`, `theme_files`, `website_theme_images`, `custom_themes`, `custom_pages`, `custom_theme_files`, `website_theme_*` | Active (dual-mode) |
| **2. Document / Certificate / Receipt Builder** | Developers only (admins restricted) | **Layered Canvas Studio** (`LayeredTemplateStudio.tsx`, 1,000 lines) | **Craft.js Document Studio** (`CraftDocumentStudio.tsx`, 261 lines) + legacy HTML/SVG fallback | `src/component/developer/templates/DeveloperTemplateBuilder.tsx` (122 lines), `src/component/templates/*` | 11 task pairs (`system_*_templates`, `website_*_templates`; `developer_id` is system-only) | Active |
| **3. ID Card Builder** | Developers only (admins restricted); Learner Cards also editable by staff | **Layered Canvas Studio** (`LayeredTemplateStudio.tsx`) | **Craft.js ID Card Studio** (`IdCardCraftStudio.tsx`, 256 lines) | `src/component/templates/IdCardCraftStudio.tsx`, `idCardPuckConfig.tsx`, `idCardPuckStarter.ts` | `system_{student,teacher,officer,developer,club_member}_id_templates` & website mirrors, `website_learner_card_templates` | Active |
| **4. Admin Page Builder** | Tenant Admins | **Craft.js Visual / JSON Editor** (`admin-panel/page-builder/page.tsx`) | Raw JSON toggle | `src/app/[domain]/(admins)/admin-panel/page-builder/page.tsx`, `src/app/api/[domain]/admin-panel/page-builder/route.ts` | `custom_themes`, `custom_pages`, `website_theme_{styles,navbars,sidebars,footers,cards,announcement_cards}` | Active (hardened with Zod + sanitization) |
| **5. Email & SMS Theme Builders** | Developers (CRUD) & Tenant Admins (assign + overrides) | **Craft.js Visual Email Builder** (`CraftEmailBuilder.tsx`, 233 lines) / HTML Code toggle & SMS merge-tag editor | — | `src/app/(developers)/developer/email-themes/page.tsx`, `sms-themes/page.tsx`, `admin-panel/communication-themes/page.tsx`, `src/lib/communications/themeRenderer.ts` | `platform_email_themes`, `platform_sms_themes`, `website_communication_theme_settings` | Active |
| **6. Marketing Home Visual Editor** | Public landing page visitors | **Craft.js Interactive Demo** (`VisualEditor.tsx`, 240 lines) | — | `src/component/marketing/home/pages/VisualEditor.tsx` (used in `src/app/(home)/page.tsx`) | None (ephemeral client state) | Active demo widget |
| **7. Course Content Studio** | Teachers & Tenant Admins | Tabbed CRUD studio (`contents`, `topics`, `videos`, `files`, `syllabus`, `learners`) | — | `src/component/website/courses/CourseContentStudio.tsx` | Course / topic / period / video / file tables | Active |
| **8. Desktop EXE Builder** | Tenant desktop app export | Binary payload appender | — | `src/lib/desktop/exeBuilder.ts`, `campus-webview-base.exe` | Stateless runtime generation | Active |

---

## 2. Shared Craft.js Core Layer (`src/lib/craft/*`)

All visual builders share one hardened Craft.js infrastructure:

| File | Lines | Responsibility |
| :--- | ---: | :--- |
| `src/lib/craft/types.ts` | 136 | Types for `Config`, `ComponentConfig`, `BlockField`, `CustomField`, `Viewports`, `CraftSerializedNodes`, `CraftBreakpoint`, and `ResponsiveStyleMap`. |
| `src/lib/craft/converter.ts` | 369 | `isCraftSerializedNodes()`, `hasLayoutContent()`, `extractAllLayoutNodes()`, `interpolateCraftSerializedNodes()`, and crash-proof `puckToCraftSerializedNodes()` (validates every `resolvedName` against the active `resolver`, prunes orphan `nodes`/`linkedNodes`, converts legacy Puck JSONB losslessly). |
| `src/lib/craft/responsive.ts` | 452 | Full per-breakpoint CSS engine (`responsive: { base, tablet, mobile }`): all Layout, Sizing/Flex-item (`flex`, `flexGrow`, `flexShrink`, `aspectRatio`), Spacing (shorthand + all 4 sides P/M), Position & Layer (`zIndex`, `transform`), Typography (`fontFamily`, `textTransform`, `textDecoration`, etc.), and Visuals (`backgroundColor`, safe `backgroundImage` via `sanitizeBackgroundImageValue()` for gradients & `http(s)`/`/` URLs, `border*`, `boxShadow`, `opacity`). Splits `WRAPPER_PROPS` (`[data-craft-id="<id>"]`) vs `INNER_PROPS` (`[data-craft-id="<id>"] > :not([data-craft-badge])`) with `!important`, `buildEditorCascadedCss()`, and `buildTreeResponsiveCss()` (`@media (max-width:1024px)` & `@media (max-width:640px)`). |
| `src/lib/craft/dataContext.tsx` | 151 | Shared runtime API-binding & route-injection layer: `CraftDataContext` / `useCraftDataScope()`, strict allowlist validator `isAllowedPublicEndpoint()` (against `MODULAR_API_CATALOG`, blocking traversal/admin/developer/creator), prototype-safe `getSafePath()`, `resolveBindingExpression()` (`{{ item.* }}`, `{{ data.* }}`, `{{ params.* }}`), `formatBoundValue()` (`date`, `date-iso`, `currency`, `truncate`, `upper`, `lower`), `sanitizeBoundUrl()` (always routes through `sanitizeSafeUrl()`), and `getCatalogKeysForEndpoint()`. |
| `src/lib/craft/craftAdapter.tsx` | 749 | Wraps block configs with `useNode()`, `SlotLayoutContext` (passes live `className`/`style` **directly** onto `<div data-craft-slot>` so `FlexBox`/`GridBox` never wrap children in an unstyled div), `INLINE_FLOW_COMPONENTS` (`w-auto shrink-0 max-w-full inline-block`), `NodeInteractiveControls` (Move Handle pill with free pointer drag on `absolute`/`relative`, Move Up/Down, Duplicate, Lock/Unlock, `px`/`%` toggle, Delete, and 3 resize handles `right`/`bottom`/`corner`), arrow-key nudging (`1px` / `Shift+Arrow` `10px`), dimmed **"Hidden on Desktop/Tablet/Mobile"** editor overlay, `CraftErrorBoundary`, `CraftMetaProvider`, and zero-inline-style read-only `CraftRender`. |
| `src/lib/craft/CraftInspector.tsx` | 1,576 | Three-tab Inspector (**`Content`**, **`CSS`**, **`Data`**) with an always-visible **Editing Viewport** bar (`Desktop` / `Tablet ≤1024px` / `Mobile ≤640px`, override counts, **Reset `<bp>`**) at the top. **CSS tab:** full per-breakpoint controls for all 6 style categories via `RespInput`, `RespSelect`, and `RespColor` (color swatch + token/hex input), inheritance badges (`← base` / `← tablet`), per-property Reset (`×`), and Quick Responsive Defaults (`Stack Mobile`, `Full Width Mobile`, `Hide Mobile`, `48 / 36 / 26 Heading`). **Content tab:** `LAYOUT_FIELD_TO_CSS` routes `FlexBox`/`GridBox` layout changes strictly into `props.responsive[bp]` when on `tablet`/`mobile` (never overwriting `base`). **Data tab:** allowlisted public endpoint picker, `dataFilters`, ancestor-aware **One-Click Key Picker**, formatter/fallback/`hideIfEmpty`, and dynamic route templates. |
| `src/lib/craft/CraftLayerTree.tsx` | 176 | Toggle between **Responsive Tree** (shows per-breakpoint hidden badges `D`/`T`/`M` and `z:<val>`) and **Drag Layers** (`@craftjs/layers` `<Layers expandRootOnLoad />`), with defensive guards against deleted/orphan IDs. |
| `src/lib/craft/CraftStudio.tsx` | 499 | Shared 3-pane studio shell (Blocks palette + Layers | responsive Canvas with Undo/Redo, live `<CraftLiveResponsiveStyles />`, and click-capture link redirect prevention | Inspector) with prominent `Editing: Desktop/Tablet/Mobile` toolbar badge, default breakpoint switcher when `viewports` is omitted, SSR client-mount guard (`mounted`), and aligned viewport ↔ `activeBreakpoint` thresholds (`≤640px` mobile, `≤1024px` tablet). |

### Key Craft.js Safety Guarantees
1. **Connector chaining:** All user components attach `connectors.connect(connectors.drag(ref))` (slots attach `connect(ref)`).
2. **Serializable props only:** Runtime render helpers (`puck`, `craft`, slot renderers) are injected at render time and never persisted to JSONB.
3. **Zero resolver crashes:** Unknown/removed `resolvedName` entries and dangling node IDs are stripped during deserialization; `CraftErrorBoundary` isolates any unexpected render error.
4. **Immediate responsive updates & Undo/Redo:** Content inputs use `actions.history.throttle(500).setProp(...)`; responsive CSS inputs maintain local draft state and commit immediately via `actions.setProp` with explicit plain-object initialization so typing never drops keystrokes. `FlexBox`/`GridBox` layout edits on `tablet`/`mobile` never mutate `base`.
5. **No accidental link redirects in studios:** `CraftStudio` captures `click` and `auxclick` events on `a[href]` inside the canvas (`e.preventDefault()` without `stopPropagation()`) so designers can select, double-click edit, resize, and move links, buttons, navbars, and footers without navigating away.
6. **Zero inline responsive style clashes:** `CraftRender` emits zero inline `style={{ ... }}` attributes for responsive properties; `<style data-craft-responsive="true">` drives all breakpoints cleanly in both live storefront and editor preview.
7. **Strict binding & URL security:** Only public endpoints allowlisted in `MODULAR_API_CATALOG` can be bound; prototype keys are blocked; every interpolated dynamic route and image/PDF URL is sanitized through `sanitizeSafeUrl()`; `backgroundImage` only permits CSS gradients and `http(s)`/`/` `url(...)`.
8. **DB column compatibility:** Serialized Craft.js node maps (`query.serialize()`) are stored in the existing JSONB columns (`puck_data`, `navbar_data`, `sidebar_data`, `footer_data`, `card_styles`, `announcement_card`) — zero schema migration required. `normalizePuckData()` in `src/lib/themes/types.ts` and `migrateLegacyZonesToSlots()` in `src/lib/themes/puckMigrate.ts` both preserve Craft.js `{ ROOT: ... }` objects untouched.

---

## 3. Atomic Theme & Card Primitives (Zero Hardcoded Composite Blocks)

All 6 solid/prewritten composite block files (`PageBlocks.tsx`, `CampusModuleBlock.tsx`, `DynamicApiBlocks.tsx`, `CardDataBlocks.tsx`, `ChromeBlocks.tsx`, `TailwindBlocks.tsx`) have been **deleted**.

The shared Craft.js resolver (`src/component/themes/puckConfig.tsx`, 205 lines) registers **only atomic primitives**:

- **`src/component/themes/blocks/AtomicBlocks.tsx` (1,686 lines)**
  - **Layout & Structure:** `Section` & `Container` (with optional `ContainerDataScope` API binding), `FlexBox` & `GridBox` (pass layout classes directly to `<Content className={...} />` so children are direct flex/grid items), `Divider`, `Spacer`
  - **Content & Media:** `Heading`, `Text`, `Button`, `Link`, `Image` (optional linked wrapper), `Badge`, `Icon` — `Heading`, `Text`, `Button`, `Link`, and `Badge` all support double-click inline editing (`InlineEditableText`) plus `bindField`/`bindFallback`/`bindFormatter`/`hideIfEmpty` and `sanitizeBoundUrl()`
  - **Dynamic Data Binding:** `DynamicList` / `DataList` / `DataLoop` (allowlisted `/api/[domain]/home/*` feeds with `dataFilters`, SSR hydration via `initialDataMap`, search/filter toggle, empty states, providing `CraftDataContext` `{ item, data, endpoint }`) and `DynamicField` / `DataField` (single-record, container-scope, & item-context fields, formatters, links, images, and inline PDF preview/download for notices)
  - **Chrome Containers:** `Navbar` (sticky, announcement bar, nested `link` | `dropdown` children sanitized via `sanitizeSafeUrl()`, theme toggle, mobile menu trigger), `NavbarDropdown`, `Sidebar` (grouped drawer navigation), `Footer` (multi-column links, live contact info, policy links)
- **`src/component/themes/blocks/CardDocumentPrimitives.tsx` (347 lines)**
  - **Card / Document Layers:** `CardCanvas`, `TextLayer`, `ImageLayer`, `QrLayer` (pure-TS `generateQrMatrix`), `BarcodeLayer`, `SignatureLayer`, `ShapeLayer`

---

## 4. Seeded Atomic Craft.js Themes (`seed/themes.ts`, 1,148 lines)

All themes are composed **100% from atomic Craft.js primitives** with zero hardcoded institution names and live `/api/[domain]/home/*` bindings. Seeding is transactional (`BEGIN` / `ON CONFLICT DO UPDATE` / `COMMIT` / `ROLLBACK`) and idempotent.

| ID | Theme Name | Slug | Default | Primary / Secondary / Accent | Typography / Radius | Pages (Craft.js) | Chrome & Announcement |
| :-: | :--- | :--- | :---: | :--- | :--- | :---: | :--- |
| `4` | **Modular Campus Pro** | `modular-campus-pro` | No | Modular IDE theme (`#1E3A8A` / `#0F172A` / `#0284C7`) | `sans` / `12px` | 30 / 30 | `Navbar_1`, `Footer_1`, `Sidebar_1`, `#2563EB` |
| `5` | **Modern Academy** | `modern-academy` | **Yes** | `#2563EB` / `#0F172A` / `#06B6D4` (Bg `#F8FAFC`) | `sans` / `12px` | 30 / 30 | `Navbar_1`, `Footer_1`, `Sidebar_1`, `#2563EB` |
| `6` | **Royal Heritage** | `royal-heritage` | No | `#101B3F` / `#1E293B` / `#D97706` (Bg `#FAF8F5`) | `serif` + `sans` / `8px` | 30 / 30 | `Navbar_1`, `Footer_1`, `Sidebar_1`, `#D97706` |
| `7` | **Vanguard Campus** | `vanguard-campus` | No | `#7C3AED` / `#0EA5E9` / `#F43F5E` (Bg `#F4F4F5`) | `sans` / `18px` (pill CTA) | 30 / 30 | `Navbar_1`, `Footer_1`, `Sidebar_1`, `#F43F5E` |

**Complete 30-page suite per theme:** `home`, `about`, `academic`, `department-info`, `class-info`, `teachers`, `officers`, `board-members`, `institution-heads`, `alumni`, `notices`, `notices/[slug]` (inline PDF preview & download), `news`, `news/[slug]`, `events`, `events/[slug]`, `courses`, `courses/[slug]`, `admissions`, `clubs`, `club-news`, `facilities`, `hostels` (public capacity only, zero occupant PII), `infrastructure`, `gallery`, `awards`, `faqs`, `policies`, `contact`, `pay`.

**Announcement Popup Integration:** `src/component/website/CampusAnnouncementPopup.tsx` merges the active theme's `announcement_card` defaults (`accentColor`, `borderRadius`, `backgroundColor`, `textColor`, `showCloseButton`) with per-announcement `style_config`.

---

## 5. Theme Builder Modes & Live Storefront Resolution

- **Developer editor:** `src/app/(developers)/developer/themes/builder/[id]/page.tsx` — defaults to `ModularThemeStudio`, switches to `CraftThemeStudio` via `?editor=visual`. List page labels updated from legacy `"Puck"` to **`"Craft.js Studio"` / `"Visual"`**.
- **Creator editor:** `src/app/(creator)/creator/[id]/themes/editor/[themeId]/page.tsx` — same dual-mode toggle. List page updated to **`"Edit in Craft.js Studio"`**.
- **Storefront renderer:** `src/component/themes/CraftPageRenderer.tsx` (183 lines) renders Craft.js JSON (`enabled={false}`) on `[domain]/(home)/[[...path]]/page.tsx`, `/themes/[id]/preview`, and `Navbar`/`Sidebar`/`Footer` bars, preserving `dataBatchResolver.ts` (591 lines) SSR prefetching (`initialDataMap` covering `DynamicList`/`DataList`/`DataLoop`, `DynamicField`/`DataField`, and container `dataEndpoint` bindings).
- **Modular vs Craft.js chrome:** `src/component/themes/TenantHomeChrome.tsx` (53 lines) hides `<Navbar />`, `<Sidebar />`, and `<Footer />` **only** when the current pathname matches a published modular route — fallback Craft.js and built-in sub-pages retain full navigation chrome.
- **Database tables verified against `psql/website_tables.psql`:** `website_themes`, `themes_pages`, `website_theme_images`, `custom_themes`, `custom_pages`, `theme_files`, `custom_theme_files`, and all 6 `website_theme_*` override tables align 1:1 with API and frontend keys.

---

## 6. Document, ID Card, Email & `/packages` Updates

- **Templates (`DeveloperTemplateBuilder.tsx`, 122 lines):** Routes across `LayeredTemplateStudio` (default for new templates), `IdCardCraftStudio` (double-sided CR80 `86 × 54 mm`), and `CraftDocumentStudio` (A4/Letter/Poster). Admins remain restricted from editing templates; `AdminTemplateEditorRestrictedPage` contrast bug fixed.
- **Visual Email Builder (`CraftEmailBuilder.tsx`, 233 lines):** Atomic Craft.js blocks (`EmailHeader`, `EmailHeading`, `EmailText`, `EmailButton`, `EmailDivider`, `EmailSpacer`, `EmailFooter`) compiling escaped, table-based email-safe HTML into `formState.html_template`. Wired as a **`Visual (Craft.js)` / `HTML Code`** toggle in `src/app/(developers)/developer/email-themes/page.tsx`.
- **Marketing Home Demo (`VisualEditor.tsx`, 240 lines):** Upgraded to real `@craftjs/core` with undo/redo.
- **Packages Showcase (`src/component/marketing/home/cards/Package.tsx`, 340 lines & `src/app/(home)/packages/page.tsx`):** Removed all module/capability checklists and module counts; displays clean core quotas (`null`/`-1` → `Unlimited`) and clearly shows both the free trial badge/offer and post-trial regular price (`Then {{symbol}}{{price}} / month after {{days}}-day trial`).

---

## 7. Audit Bug Resolution Log

| # | Issue | Status | Fix Location |
| :-: | :--- | :---: | :--- |
| 1 | Detail-route slug slicing bug (`notices/`, `events/`, `news/`) | **Fixed** | `src/lib/themes/engine/dynamicDataBinder.ts` (slices from normalized `clean`) |
| 2 | Single-notice binding missing `expiry_date` & public `target_audience` filters | **Fixed** | `src/lib/themes/engine/dynamicDataBinder.ts` |
| 3 | Unsanitized CSS/JSON, missing Zod, missing cache bust on `DELETE`, duplicate `is_homepage` in Admin Page Builder | **Fixed** | `src/app/api/[domain]/admin-panel/page-builder/route.ts` |
| 4 | Modular chrome hidden on fallback Craft.js sub-pages | **Fixed** | `src/app/[domain]/(home)/layout.tsx` + `src/component/themes/TenantHomeChrome.tsx` |
| 5 | Stale Redis cache on developer master `theme_files` edits | **Fixed** | `src/lib/themes/engine/themeFilesService.ts` (`invalidateWebsiteThemeAndPagesCache()`) |
| 6 | `ModularThemeStudio` `'notices'` default mismatch, broken `AbortController` race guard, `sandbox="allow-same-origin"`, unvalidated color hex | **Fixed** | `src/component/themes/ModularThemeStudio.tsx` (`home/notices`, real `AbortController` + seq, `sandbox=""`, hex validation) |
| 7 | `normalizePuckData()` / `migrateLegacyZonesToSlots()` / `TenantThemedHomePage` / `cardBridge` emptying Craft.js `{ ROOT: ... }` trees | **Fixed** | `src/lib/themes/types.ts`, `puckMigrate.ts`, `TenantThemedHomePage.tsx`, `cardBridge.ts` |
| 8 | Primary-on-primary low-contrast styling on restricted template editor page | **Fixed** | `src/app/[domain]/(admins)/admin-panel/templates/editor/[category]/[id]/page.tsx` |
| 9 | Stale `"Puck"` UI copy on developer/creator theme list pages | **Fixed** | `src/app/(developers)/developer/themes/page.tsx`, `src/app/(creator)/creator/[id]/themes/page.tsx` |
| 10 | Responsive CSS controls not visually applying on canvas / storefront (outer-wrapper targeting, Tailwind specificity, throttled controlled inputs, missing editor `<style>`, missing `data-craft-id`) | **Fixed** | `src/lib/craft/responsive.ts`, `craftAdapter.tsx`, `CraftStudio.tsx`, `CraftInspector.tsx` |
| 11 | Clicking links/buttons inside theme editor canvas redirected away from studio | **Fixed** | `src/lib/craft/CraftStudio.tsx` (`onClickCapture` / `onAuxClickCapture` `e.preventDefault()` keeping selection bubbling) |
| 12 | `FlexBox` / `GridBox` row children stacked vertically due to unstyled `div[data-craft-slot]` wrapper & full-width child wrappers | **Fixed** | `src/lib/craft/craftAdapter.tsx` (`SlotLayoutContext`, `INLINE_FLOW_COMPONENTS`), `src/component/themes/blocks/AtomicBlocks.tsx` (direct `<Content className={...} />`) |
| 13 | Missing interactive resize handles, free pointer drag (`absolute`/`relative`), inline double-click editing, and flexible API-key/route injection | **Fixed** | `src/lib/craft/craftAdapter.tsx`, `src/lib/craft/dataContext.tsx`, `src/component/themes/blocks/AtomicBlocks.tsx`, `src/lib/craft/CraftInspector.tsx` (**Data** tab), `src/lib/themes/dataBatchResolver.ts` |
| 14 | Incomplete per-breakpoint CSS controls, missing per-property reset, Content-tab overwriting Desktop `base`, and hidden-block discoverability | **Fixed** | `src/lib/craft/responsive.ts` (added `flex`, `fontFamily`, `textTransform`, `textDecoration`, safe `backgroundImage`/`Size`/`Position`/`Repeat`), `src/lib/craft/CraftInspector.tsx` (6 full style groups, `RespColor`, per-property `×` reset, Quick Defaults, `LAYOUT_FIELD_TO_CSS`), `src/lib/craft/CraftStudio.tsx` (prominent viewport bar), `src/lib/craft/craftAdapter.tsx` (dimmed **"Hidden on ..."** overlay) |
| 15 | Regex-based HTML sanitization & unscoped CSS on live **modular** `.tpl`/`.css` pages | **Open** | `src/lib/themes/engine/templateEngine.ts` + `src/app/[domain]/(home)/[[...path]]/page.tsx` (consider DOM/AST allowlist sanitizer + CSS scoping) |
| 16 | Prototype-chain `part in cursor` & loose `==`/`!=` in modular template engine | **Open** | `src/lib/themes/engine/templateEngine.ts` |
| 17 | Residual unused `custom_fabric_data` columns & legacy `presets.ts` / `homePagesPreset.ts` references | **Open (Low)** | `src/lib/templates/documentPuckService.ts`, `src/lib/themes/{presets,homePagesPreset}.ts` (converter safely strips unknown block names) |
| 18 | Admin Page Builder does not yet expose `custom_theme_files` (modular `.tpl`/`.css` mode) | **Open (Low)** | `src/app/[domain]/(admins)/admin-panel/page-builder/page.tsx` |

---

## 8. Remaining Recommended Follow-Ups

1. **Harden modular `.tpl`/`.css` rendering (`templateEngine.ts`):** Replace regex HTML stripping with a strict parser/allowlist sanitizer, scope modular CSS under `.cricen-theme-modular-page`, use `Object.prototype.hasOwnProperty.call` in `getPathValue`, and switch `==`/`!=` to strict comparison.
2. **Optional legacy cleanup:** Prune stale composite references in `src/lib/themes/presets.ts` and `src/lib/themes/homePagesPreset.ts`, rename legacy `puckConfig.tsx` / `puckFields.tsx` / `puckMigrate.ts` filenames only when ready for a dedicated import-rename PR, and drop `custom_fabric_data` columns in a future DB migration if unused.
3. **Admin modular file editing (optional):** Add a `Modular Files` tab inside `admin-panel/page-builder` if tenant admins should edit `custom_theme_files` directly.
