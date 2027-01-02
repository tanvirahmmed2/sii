# Cricen Ltd — Full API & Frontend Audit Checklist

> **Generated:** 2027-01-01 · **Scope:** All `src/app/api/[domain]/**` routes (415), all `src/app/[domain]/**` pages & layouts (645), shared contexts, and panel navigation bars.

---

## 1. Root Causes Fixed in This Performance Pass

| Issue | Root Cause | Fix Applied | Impact |
| --- | --- | --- | --- |
| **6 Extra API Calls on Every Tenant Page** | [WebsiteContext.tsx](file:///d:/im/sii/src/component/helper/WebsiteContext.tsx) unconditionally fired `home/website-settings`, `home/designations`, `home/departments`, `home/classes`, `home/clubs`, and `home/academic-config` on every mount (even though **0** components read `departments`, `classes`, `sessions`, `sections`, `clubs`, `designations`, or `academicConfig` from context) | Removed unconditional mount `useEffect`; hydrated `websiteSettings` & `academicConfig` from SSR `initialWebsite`; added per-resource in-flight deduplication (`runDeduped`) | **-6 API calls** on every single refresh across all 376 `[domain]` pages |
| **Marketing Currencies Call Inside Tenant Portals** | [Context.tsx](file:///d:/im/sii/src/component/helper/Context.tsx) fetched `/api/home/currencies` even on tenant `[domain]` pages | Guarded with `if (isTenantScope(pathnameRef.current)) return;` + `AbortController` | **-1 API call** on every tenant page refresh |
| **Wasted Student Clubs Call in Sidebar** | [student/Sidebar.tsx](file:///d:/im/sii/src/component/website/bars/student/Sidebar.tsx) fetched `student/clubs` on every student page into an unused `isClubMember` state | Removed dead state & fetch completely | **-1 API call** on every student page load |
| **Duplicate Notifications Call** | [usePanelNotifications.ts](file:///d:/im/sii/src/lib/notifications/usePanelNotifications.ts) had no in-flight dedupe (StrictMode / re-render fired `?limit=60` twice) | Added module-level `sharedNotifInFlight` promise deduplication | **2 → 1** notification fetch on mount |
| **Duplicate Admissions / Applicants Fetches** | [admission-applicants/page.tsx](file:///d:/im/sii/src/app/[domain]/(admins)/admin-panel/admission-applicants/page.tsx) lacked `AbortController` cleanup | Added `AbortController` cleanup to both `admissions` and `applicants` effects | Cancels stale duplicate requests immediately |
| **DB Query on Every Applicants GET** | [resultPublishHelper.ts](file:///d:/im/sii/src/lib/admissions/resultPublishHelper.ts) ran `autoPublishDueResults` against PostgreSQL before Redis cache check on every `GET` | Throttled via Aiven Redis 60s cooldown (`website:{id}:adm:auto_publish_check`) | Eliminates unnecessary DB write/check load on every refresh |
| **Repeated Role/Profile Fetches in Sidebars** | [teacher/Sidebar.tsx](file:///d:/im/sii/src/component/website/bars/teacher/Sidebar.tsx) & [officer/Sidebar.tsx](file:///d:/im/sii/src/component/website/bars/officer/Sidebar.tsx) re-fetched role checks on every navigation | Added module-level in-flight deduplication (plus 60s role flag cache for teacher sidebar) | Eliminates redundant sidebar API bursts |
| **Library / Exam Shotgun Mount Fetches** | [library-books/page.tsx](file:///d:/im/sii/src/app/[domain]/(admins)/admin-panel/library-books/page.tsx), [exam-admit-cards/page.tsx](file:///d:/im/sii/src/app/[domain]/(admins)/admin-panel/exam-admit-cards/page.tsx), [exam-list/page.tsx](file:///d:/im/sii/src/app/[domain]/(admins)/admin-panel/exam-list/page.tsx) | Lazy-loaded modal lookups (`writers`, `publishers`, `students?limit=200`) + added `AbortController` cleanup | Drops mount requests & eliminates race conditions |

---

## 2. Refresh Call Count Before vs After (`/admin-panel/admission-applicants`)

| Endpoint | Before | After |
| --- | :---: | :---: |
| `GET /api/home/currencies` | 1 (3.5s) | **0** (skipped on tenant scope) |
| `GET /api/abc/home/departments` | 1 (8.6s) | **0** (removed eager context fetch) |
| `GET /api/abc/home/website-settings` | 1 (11.5s) | **0** (hydrated from SSR `initialWebsite`) |
| `GET /api/abc/home/designations` | 1 (11.5s) | **0** (removed eager context fetch) |
| `GET /api/abc/home/clubs` | 1 (10.4s) | **0** (removed eager context fetch) |
| `GET /api/abc/home/academic-config` | 1 (7.0s) | **0** (hydrated from SSR `initialWebsite`) |
| `GET /api/abc/home/classes` | 1 (15.6s) | **0** (removed eager context fetch) |
| `GET /api/abc/admin-panel/notifications?limit=60` | 2 (7.1s + 4.0s) | **1** (in-flight deduped) |
| `GET /api/abc/admin-panel/admissions` | 2 (8.1s + 5.5s) | **1** (`AbortController` guarded) |
| `GET /api/abc/admin-panel/admissions/applicants` | 2 (7.6s + 5.7s) | **1** (`AbortController` + Redis-throttled auto-publish) |
| **Total API Calls per Refresh** | **13 API calls** | **3 API calls (-77%)** |

---

## 3. Shared Contexts, Helpers & Panel Bars Audited

### Helper Contexts
- [x] `src/component/helper/Context.tsx`
- [x] `src/component/helper/RichTextDisplay.tsx`
- [x] `src/component/helper/TiptapEditor.tsx`
- [x] `src/component/helper/ToastProvider.tsx`
- [x] `src/component/helper/WebsiteContext.tsx`
- [x] `src/component/helper/WebsiteMetrics.ts`

### Panel Navigation Bars & Sidebars
- [x] `src/component/website/bars/Footer.tsx`
- [x] `src/component/website/bars/Navbar.tsx`
- [x] `src/component/website/bars/Sidebar.tsx`
- [x] `src/component/website/bars/admin/Navbar.tsx`
- [x] `src/component/website/bars/admin/Sidebar.tsx`
- [x] `src/component/website/bars/learner/LearnerShell.tsx`
- [x] `src/component/website/bars/officer/Navbar.tsx`
- [x] `src/component/website/bars/officer/OfficerShell.tsx`
- [x] `src/component/website/bars/officer/Sidebar.tsx`
- [x] `src/component/website/bars/student/Navbar.tsx`
- [x] `src/component/website/bars/student/Sidebar.tsx`
- [x] `src/component/website/bars/teacher/Navbar.tsx`
- [x] `src/component/website/bars/teacher/Sidebar.tsx`

### Shared Realtime / Admissions Helpers
- [x] `src/lib/notifications/usePanelNotifications.ts`
- [x] `src/lib/admissions/resultPublishHelper.ts`
- [x] `src/lib/redis/apiCache.ts`
- [x] `src/lib/database/paymentGateways.ts`
- [x] `src/lib/tenant-gateways/dispatcher.ts`
- [x] `src/lib/database/studentExitsService.ts`

---

## 3B. Student Panel Deep Audit, Security, Redis & Speed Pass (42 APIs · 28 UI Pages)

> **Verified against live PostgreSQL schema (`live_schema.json`):** `badTables: []`, `aliasColIssues: []`, `uiWithoutAbort: []`, zero cross-panel API calls, zero `console.log`s.

### Critical Security & Logic Bugs Fixed
| File | Issue Found | Fix Applied |
| --- | --- | --- |
| [student/assignments/route.ts](file:///d:/im/sii/src/app/api/[domain]/student/assignments/route.ts) | `GET` lacked academic scope filtering; earlier patch referenced nonexistent `a.section_id` on `website_classroom_assignments`; `POST` lacked assignment class-scope check | Verified live schema (no `section_id` on `website_classroom_assignments`), joined `website_classrooms cr` for optional `cr.section_id` scoping on both `GET` & `POST`, cached `GET` (`90s`), invalidated on `POST` |
| [student/fees/route.ts](file:///d:/im/sii/src/app/api/[domain]/student/fees/route.ts) | `syncAutoEducationFees` & `generateHostelRecurringBills` ran **before** authentication check on every `GET` (unauthenticated DB load) + missing cross-tenant guard | Moved auth + `session.website_id` check first; throttled background fee syncs via Aiven Redis (`website:{id}:fees:auto_sync`, `120s` TTL); fee rows remain **100% live** |
| [student/exams/attempt/route.ts](file:///d:/im/sii/src/app/api/[domain]/student/exams/attempt/route.ts) | Missing cross-tenant check on `GET`/`POST` and missing student academic-scope check on `POST` | Added `session.website_id` check on `GET`/`POST`, academic scope verification on `POST`, and `student_exams`/`student_results` cache invalidation on submit |
| [student/clubs/moderator/route.ts](file:///d:/im/sii/src/app/api/[domain]/student/clubs/moderator/route.ts) | N+1 query loop fetching club news & notices per club | Batched into 2 parallel `ANY($1::bigint[])` queries + invalidated `student_clubs` namespace on mutations |
| [student/clubs/page.tsx](file:///d:/im/sii/src/app/[domain]/(student)/student/clubs/page.tsx) & [moderator/page.tsx](file:///d:/im/sii/src/app/[domain]/(student)/student/clubs/moderator/page.tsx) | `selectedChatClubId` / `selectedClubId` in `useCallback` deps triggered **duplicate mount API calls** (and loaded club chat even when not on chat tab) | Decoupled initial list fetch from selected ID; lazy-loaded `chat_club_id` only when `activeTab === 'chat'` |
| [student/materials/page.tsx](file:///d:/im/sii/src/app/[domain]/(student)/student/materials/page.tsx) | Used `dangerouslySetInnerHTML` with regex tag stripping on `mat.description` | Replaced with safe plain-text rendering |
| [student/page.tsx](file:///d:/im/sii/src/app/[domain]/(student)/student/page.tsx) | Duplicate `useTenantWebsite()` call | Consolidated destructure + added `AbortController` |
| Cross-Tenant Guards Added | Missing `session.website_id !== website.id` check | Added to `routine`, `results`, `subjects`, `exams`, `exams/apply`, `exams/attempt`, `receipts`, `materials`, `fees`, `fees/pay`, `pay/create`, `profile` (`GET`/`PUT`), `me` (`GET`/`PUT`), `testimonial` (`POST`) |
| Profile Cache Invalidation | `profile` & `me` `PUT` did not invalidate ID card / cards / dashboard / profile caches | Added parallel invalidation of `actor_student`, `student_profile`, `student_dashboard`, and `invalidateDocumentsCache(website.id)` |

### Aiven Redis Coverage (`api/[domain]/student/**` — 29 Redis-backed · 11 sensitive uncached · 2 delegate/enrollment-gated)
- **Cached Read Routes (shared or per-student, short TTLs):** `admit-cards` (`90s`), `assignments` (`90s`), `attendance` (`90s`), `cards` (`60s`), `certificates` (`60s`), `classrooms` & `classrooms/[id]` (helper), `clubs` non-chat listing (`60s`), `dashboard` non-financial data (`60s`, unpaid fee counts stay **live**), `events` (`60s`), `exams` (`60s`), `fees` sync throttle (`120s`, invoices stay **live**), `hostels` public listing (`120s`, allocation/invoice stay **live**), `id-card` (`60s`), `library` (`30s`), `live-classes` (`45s`), `materials` scope-shared (`120s`), `me` (`180s`), `notices` (helper), `profile` (`120s`), `receipts` template only (`300s`, receipts stay **live**), `results` (`180s`), `routine` scope-shared (`300s`), `subjects` (cached), `tc` (`60s`), `testimonial` (`60s`).
- **Strictly Uncached (Sensitive):** `login`, `logout`, `recovery`, `resend-2fa`, `verify-2fa`, `setup`, `setup/send-code`, `setup/verify-code`, `fees/pay`, `pay/create`, `courses/chat`, club chat messages inside `clubs`, payment receipt rows inside `receipts`, unpaid fee counts inside `dashboard`.

### Student UI `AbortController` Coverage (**23 / 23** active pages)
- Added `AbortController` cleanup & `AbortError` handling to all **23** data-fetching pages: `page.tsx`, `assignments`, `attendance`, `cards`, `certificates`, `classrooms`, `clubs`, `clubs/moderator`, `courses`, `events`, `exams`, `fees` (also decoupled `searchParams` effect), `hostels`, `id-card`, `live-classes`, `materials`, `profile`, `receipts`, `results`, `routine`, `subjects`, `tc`, `testimonial`. (Remaining 5 pages — `course-chat`, `course-payments`, `courses/[id]`, `library`, `notices` — are thin wrappers delegating to shared components.)

---

## 3C. Teacher Panel Deep Audit, Security, Redis & Speed Pass (53 APIs · 39 UI Pages)

> **Verified against live PostgreSQL schema (`live_schema.json`):** `missingCrossTenant: []`, `uiCrossPanel: []`, `uiConsoleLogs: []`, zero runtime bad-table queries (`experiences` & `leaves` safely gate on `to_regclass`; removed guaranteed-failing `website_teacher_experiences` query from `teacher/me`).

### Critical Security, Performance & Bug Fixes
| File | Issue Found | Fix Applied |
| --- | --- | --- |
| [teacher/attendance/route.ts](file:///d:/im/sii/src/app/api/[domain]/teacher/attendance/route.ts) | N+1 sequential `INSERT` loop (60 round-trips for a 60-student class) + missing Redis invalidation | Replaced with **single batched multi-row `INSERT ... ON CONFLICT`** + invalidates `student_attendance` & `student_dashboard` namespaces |
| [teacher/hostels/rooms/route.ts](file:///d:/im/sii/src/app/api/[domain]/teacher/hostels/rooms/route.ts) | N+1 `for` loop generating seats one query at a time | Replaced with single `generate_series(1, $5)` bulk `INSERT` |
| [teacher/me/route.ts](file:///d:/im/sii/src/app/api/[domain]/teacher/me/route.ts) | Queried nonexistent `website_teacher_experiences` table (guaranteed errored SQL on cache miss) + missing cross-tenant guard + incomplete `PUT` invalidation | Removed failing query (returns `[]`), added `session.website_id` checks on `GET`/`PUT`, invalidated `teacher_dashboard` & `invalidateDocumentsCache(website.id)` on `PUT` |
| [teacher/study-materials/route.ts](file:///d:/im/sii/src/app/api/[domain]/teacher/study-materials/route.ts) & [lesson-plans/route.ts](file:///d:/im/sii/src/app/api/[domain]/teacher/lesson-plans/route.ts) | Missing cross-tenant guards & missing `student_materials` Redis invalidation | Added cross-tenant guards, `90s` Redis caches, and cross-panel invalidation (`teacher_study_materials` + `student_materials`) on mutations |
| [teacher/qualifications/route.ts](file:///d:/im/sii/src/app/api/[domain]/teacher/qualifications/route.ts) & [[id]/route.ts](file:///d:/im/sii/src/app/api/[domain]/teacher/qualifications/[id]/route.ts) | Missing cross-tenant guards & `POST`/`PUT`/`DELETE` did not invalidate `actor_teacher` cache | Added `session.website_id` checks + `invalidateApiRedisNamespace('actor_teacher', ...)` |
| [teacher/marks/route.ts](file:///d:/im/sii/src/app/api/[domain]/teacher/marks/route.ts) | Missing cross-tenant guard & did not invalidate `student_results` cache on marks save | Added `session.website_id` guard + `invalidateApiRedisNamespace('student_results', websiteId)` |
| Cross-Tenant Guards Added | Missing `session.website_id !== website.id` check | Added across **all** flagged teacher routes (`dashboard`, `schedule`, `subjects`, `me`, `lesson-plans`, `study-materials`, `qualifications`, `qualifications/[id]`, `experiences`, `leaves`, `marks`, `exams`) |
| XSS Sanitization (`dangerouslySetInnerHTML`) | 4 unsanitized HTML sinks in [classrooms/[id]/page.tsx](file:///d:/im/sii/src/app/[domain]/(teacher)/teacher/classrooms/[id]/page.tsx), [clubs/news/page.tsx](file:///d:/im/sii/src/app/[domain]/(teacher)/teacher/clubs/news/page.tsx), [clubs/notice/page.tsx](file:///d:/im/sii/src/app/[domain]/(teacher)/teacher/clubs/notice/page.tsx) | Wrapped all 4 sinks in `sanitizeHtml()` |
| Duplicate Mount API Calls Fixed | [clubs/news/page.tsx](file:///d:/im/sii/src/app/[domain]/(teacher)/teacher/clubs/news/page.tsx), [clubs/notice/page.tsx](file:///d:/im/sii/src/app/[domain]/(teacher)/teacher/clubs/notice/page.tsx), [clubs/members/page.tsx](file:///d:/im/sii/src/app/[domain]/(teacher)/teacher/clubs/members/page.tsx), [academic-head/announcements/page.tsx](file:///d:/im/sii/src/app/[domain]/(teacher)/teacher/academic-head/announcements/page.tsx) re-fetched on mount due to selected ID in `useCallback` deps; [profile/page.tsx](file:///d:/im/sii/src/app/[domain]/(teacher)/teacher/profile/page.tsx) redundantly fetched `qualifications` after `teacher/me` | Removed selected IDs from `useCallback` deps; hydrated qualifications directly from `teacher/me` |
| Infinite Spinner Fix | [lessons/page.tsx](file:///d:/im/sii/src/app/[domain]/(teacher)/teacher/lessons/page.tsx) never called `setLoading(false)` when `class_subject_id` was missing | Added `setLoading(false)` fallback + safeguarded `data.paylod?.` accesses in `attendance`, `attendance/record`, `leaves`, `salary` |

### Aiven Redis Coverage (`api/[domain]/teacher/**` — **31** Redis-backed · **10** sensitive uncached · **4** re-exports · **8** uncached/dynamic)
- **Newly Cached / Invalidated Routes:** `dashboard` (`60s`, `salaryReceived` kept **live**), `schedule` (`180s`), `attendance-dropdowns` (`120s`), `attendance` (`POST` invalidates student caches), `exams` (`60s`), `lesson-plans` (`90s` + invalidation), `study-materials` (`90s` + invalidates `student_materials`), `qualifications` & `[id]` (invalidates `actor_teacher`), `marks` (invalidates `student_results`), `academic-head/overview` (`60s`, fee totals kept **live**), `academic-head/routines` (`120s`), `academic-head/results` (`60s`).
- **Strictly Uncached (Sensitive):** `login`, `logout`, `recovery`, `resend-2fa`, `verify-2fa`, `verify`, `salary`, `courses/chat`, `academic-head/payments`, `salaryReceived` in `dashboard`, fee totals in `academic-head/overview`.

### Teacher UI `AbortController` Coverage (**31 / 31** active pages)
- Added `AbortController` cleanup & `AbortError` handling across all **31** data-fetching pages (`page.tsx`, all 10 `academic-head/*`, `attendance`, `attendance/record`, `classrooms`, `classrooms/[id]`, `clubs`, `clubs/members`, `clubs/news`, `clubs/notice`, `courses`, `hostels`, `id-card`, `leaves`, `lessons`, `live-classes`, `marks`, `materials`, `profile`, `salary`, `schedule`, `subjects`). (Remaining 8 pages are thin wrappers delegating to shared components.)

---

## 3D. Learner Panel Deep Audit, Security, Redis & Speed Pass (8 APIs · 6 UI Pages + Shell)

> **Verified end-to-end against live PostgreSQL schema:** Zero bad tables, zero cross-tenant gaps (every route verifies `session.website_id === website.id`), `authenticateLearner` enforces rate limiting & account lockout.

### Bugs & Optimizations Fixed
| File | Issue Found | Fix Applied |
| --- | --- | --- |
| [learner/me/route.ts](file:///d:/im/sii/src/app/api/[domain]/learner/me/route.ts) | `GET` uncached; `PUT` uploaded Cloudinary photo **before** checking `current_password` (could orphan assets) and did not invalidate `actor_learner` or `invalidateDocumentsCache(website.id)` | Cached `GET` (`120s`), moved password verification **before** photo upload on `PUT`, added `actor_learner` + `invalidateDocumentsCache` invalidations |
| [learner/courses/route.ts](file:///d:/im/sii/src/app/api/[domain]/learner/courses/route.ts) | Re-queried published course media (`contents`, `playlists`, `videos`, `files`, `topics`, `periods`) on every learner open; `POST` progress update did not invalidate `actor_learner` cache | Cached shared course media bundle (`90s`, post-enrollment check) while keeping `progress`, `live_classes`, `payments`, and `transactions` **live**; invalidated `actor_learner` on `POST` |
| [LearnerShell.tsx](file:///d:/im/sii/src/component/website/bars/learner/LearnerShell.tsx) | Un-deduped `learner/me` fetch on mount without `AbortController` | Added module-level in-flight dedupe (`sharedLearnerMeInFlight`) + abort guard on `setLearner` |
| [learner/page.tsx](file:///d:/im/sii/src/app/[domain]/(learner)/learner/page.tsx), [card/page.tsx](file:///d:/im/sii/src/app/[domain]/(learner)/learner/card/page.tsx), [profile/page.tsx](file:///d:/im/sii/src/app/[domain]/(learner)/learner/profile/page.tsx) | Lacked `AbortController` cleanup | Added `AbortController` + `AbortError` handling (other 3 pages — `course-chat`, `courses/[id]`, `payments` — are thin wrappers delegating to shared components) |

---

## 3E. Officer Panel Deep Audit, Security, Redis & Speed Pass (50 APIs · 44 UI Pages)

> **Verified end-to-end against live PostgreSQL schema:** Zero bad tables, zero cross-tenant gaps (every route uses domain-specific RBAC helpers such as `verifyEducationFeeAccess`, `verifyHostelAdminAccess`, `verifyAdminOrOfficerAccess`, `verifyAdminPaymentAccess`, or `getOfficerSession` with explicit `website_id` checks), zero `console.log` statements, and zero `dangerouslySetInnerHTML` sinks.

### Bugs, N+1 Queries & Optimizations Fixed
| File | Issue Found | Fix Applied |
| --- | --- | --- |
| [officer/dashboard/route.ts](file:///d:/im/sii/src/app/api/[domain]/officer/dashboard/route.ts) | Executed 4 permission-gated calendar queries directly against PostgreSQL on every dashboard load | Cached calendar payload under `api:officer_dashboard:${website.id}:${permMask}:calendar` (`60s` TTL) |
| [officer/fees/education/meta/route.ts](file:///d:/im/sii/src/app/api/[domain]/officer/fees/education/meta/route.ts) | Re-queried 6 reference tables + `academicConfig` on every fee page mount | Cached metadata bundle under `api:officer_edu_fee_meta:${website.id}:default` (`180s` TTL) |
| [officer/fees/education/payments/route.ts](file:///d:/im/sii/src/app/api/[domain]/officer/fees/education/payments/route.ts) | Ran `syncAutoEducationFees(website.id)` against PostgreSQL on every list fetch | Throttled auto-sync via Aiven Redis (`website:${website.id}:fees:auto_sync`, `120s` TTL) while keeping payment invoice rows **100% live** |
| [officer/hostels/rooms/route.ts](file:///d:/im/sii/src/app/api/[domain]/officer/hostels/rooms/route.ts) | N+1 `for` loop inserting hostel seats one row at a time | Replaced with single bulk `INSERT ... SELECT generate_series(1, $5)` query |
| [officer/page.tsx](file:///d:/im/sii/src/app/[domain]/(officer)/officer/page.tsx) | Fired redundant `officer/me` alongside `officer/dashboard` (which already returns `permissions` + `calendarEvents`) | Removed duplicate `officer/me` call (`2 → 1` mount call) and added `AbortController` |
| [officer/library/books/page.tsx](file:///d:/im/sii/src/app/[domain]/(officer)/officer/library/books/page.tsx) | Eagerly fetched `writers` & `publishers` dropdowns on page mount before opening modal | Lazy-loaded `writers` & `publishers` when `bookModalOpen` opens + added `AbortController` |
| [officer/fees-education-configure/page.tsx](file:///d:/im/sii/src/app/[domain]/(officer)/officer/fees-education-configure/page.tsx) | Bare `onClick={loadData}` incompatible with `loadData(signal?: AbortSignal)` | Wrapped as `onClick={() => loadData()}` (and wrapped `onClick={() => ...}` across all edited Officer pages) |

### Aiven Redis Coverage (`api/[domain]/officer/**` — **34** Redis-wired · **12** sensitive uncached · **4** uncached/dynamic)
- **Redis-cached/throttled/invalidated (34):** `admissions/fees`, `clubs`, `clubs/members`, `configure/payments`, `configure/payments/currencies`, `courses`, `dashboard`, `events`, `events/applicants`, `exams/fees`, `exams/meta`, `fees/education` (`invalidateAutoEducationFeeSync`), `fees/education/meta`, `fees/education/payments` (`120s` auto-sync throttle; invoice rows live), `finance/counter`, `hostels`, `hostels/allocations`, `hostels/applications`, `hostels/fees`, `hostels/reports`, `hostels/rooms`, `hostels/seats`, `id-card`, `library/books`, `library/categories`, `library/publishers`, `library/search-targets`, `library/shelves`, `library/stats`, `library/student-circulation`, `library/teacher-circulation`, `library/writers`, `me`, `notices`.
- **Strictly uncached sensitive routes (12):** `configure/payments/assign`, `configure/payments/test`, `exams/payments`, `finance/withdraws`, `login`, `logout`, `pay/check`, `pay/create`, `pay/verify`, `recovery`, `transactions`, `verify`.
- **Uncached dynamic/financial reads (4):** `fee-accounting`, `fees/education/make-due`, `fees/others`, `finance/funds`.

### Officer UI `AbortController` Coverage (**42 / 42** active pages)
All 42 data-fetching Officer UI pages now pass `signal` to `fetch()` with `AbortError` suppression and clean `onClick={() => ...}` wrappers (the remaining 2 pages — `events/page.tsx` and `notices/page.tsx` — are thin wrappers).

---

## 3F. Admin Panel Deep Audit, Security, Redis & Speed Pass (170 APIs · 227 UI Pages)

> **Verified end-to-end against live PostgreSQL schema:** Zero bad tables, zero interpolated SQL, zero `console.log` statements, zero unsanitized `dangerouslySetInnerHTML` sinks (`11 → 0`), zero cross-panel API calls (`teacher-assign`, `teacher-qualifications`, `teacher-settings` only hit `admin-panel/teacher/*`), and zero unauthenticated endpoints (5 exit wrappers delegate to `studentExitsService.ts`).

### Critical Security, N+1 & Performance Fixes
| File | Issue Found | Fix Applied |
| --- | --- | --- |
| [hostel-auth.ts](file:///d:/im/sii/src/lib/middleware/hostel-auth.ts) & [admin.ts](file:///d:/im/sii/src/lib/middleware/admin.ts) | `hostel-auth.ts` passed `auth.adminSession` instead of `auth` to `getAdminModuleActionPermissions()`, causing `canCreate`/`canEdit`/`canDelete` to always return `false` (hiding **Add Hostel** / **Add Room** / **Add Seat** buttons for every admin); also missed `'hostels-room'` slug | Fixed to pass `auth`, hardened `getAdminModuleActionPermissions()` to accept either `{ adminSession }` or `adminSession`, and added `'hostels-room'` to `HOSTEL_SECTION_MODULES` |
| [exam_auth.ts](file:///d:/im/sii/src/lib/middleware/exam_auth.ts) | Did not normalize `'update' → 'edit'` action | Normalized `action === 'update' ? 'edit' : action` |
| [parent-transport-inventory/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/parent-transport-inventory/route.ts) | Checked `getAdminSession` only (missing module RBAC on `GET`/`POST`/`DELETE`); ran 4 sequential queries | Switched to `verifyAdminModuleAccess` (`PTI_MODULES`), parallelized into `Promise.all`, cached `GET` (`120s` TTL), invalidated on `POST`/`DELETE` |
| [clubs/moderator/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/clubs/moderator/route.ts), [inventory/suppliers/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/inventory/suppliers/route.ts), [templates/keywords/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/templates/keywords/route.ts) | Uncached heavy bundle, supplier ledger summary, and `information_schema.columns` introspection | Cached in Aiven Redis (`90s`, `120s`, `3600s` TTL) with mutation invalidations; kept club chat messages **100% live** |
| [clubs/members/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/clubs/members/route.ts), [teacher/designations/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/teacher/designations/route.ts), [admissions/exam-marks/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/admissions/exam-marks/route.ts), [admissions/exam-marks/process/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/admissions/exam-marks/process/route.ts) | N+1 loops (and missing `website_id` filters in `exam-marks/process` `UPDATE`/`DELETE` + missing tenant join in `clubs/members`) | Converted all 4 to bulk multi-row SQL (`VALUES`/`ANY`) with strict `website_id` tenant scoping |
| All 8 remaining Hostel UI pages (`hostels-list`, `hostels-allocations`, `hostels-applicants`, `hostels-unallocations`, `hostels-report`, `hostels-report-fees`, `hostels-report-vacancy`, `management-hostels`) | Missing `AbortController` cleanup & bare `onClick={loadData}` handlers | Added `AbortController` + `AbortError` handling & wrapped `onClick={() => ...}` (`uiWithAbortCount`: `26 → 34`) |
| 11 Admin UI pages (`board-members`, `campus-data`, `class-information`, `department-information`, `facilities`, `histories`, `institutional-about`, `institutional-infrastructure`, `institutional-milestones`, `institutional-missions`, `institutional-visions`) | Rendered `item.bio` / `item.description` via unsanitized `dangerouslySetInnerHTML` (stored XSS risk) | Wrapped all **11** sinks with allowlist-based `sanitizeHtml()` (`src/lib/security/sanitizeHtml.ts`) |
| [admin-panel/dashboard/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/dashboard/route.ts) | Executed 15 PostgreSQL queries on every dashboard load (even finance sums for non-finance admins) | Cached 11 core/counts/calendar/log queries in Aiven Redis (`60s` TTL) and skipped the 4 live `SUM()` finance queries unless `canViewFinance` is true |
| [admin-panel/fees/education/meta/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/fees/education/meta/route.ts) | Re-queried 6 reference tables + `academicConfig` on every fee page mount | Cached metadata bundle under `api:admin_edu_fee_meta:${website.id}:default` (`180s` TTL) |
| [admin-panel/fees/education/payments/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/fees/education/payments/route.ts) | Ran `syncAutoEducationFees(website.id)` on every payment list `GET` | Throttled auto-sync via Aiven Redis (`website:${website.id}:fees:auto_sync`, `120s` TTL); payment invoice rows remain **100% live** |
| [admin-panel/hostels/rooms/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/hostels/rooms/route.ts) | N+1 `for` loop inserting hostel seats one row at a time | Replaced with single bulk `INSERT ... SELECT generate_series(1, $5)` query |
| [admin-panel/students/attendance/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/students/attendance/route.ts) | N+1 `for` loop upserting student attendance row by row | Replaced with single batched multi-row `INSERT ... SELECT ... JOIN website_students` + invalidated `student_attendance` & `student_dashboard` caches |
| [admin-panel/teacher/attendance/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/teacher/attendance/route.ts) | N+1 `for` loop upserting teacher attendance row by row | Replaced with single batched multi-row `INSERT ... SELECT ... JOIN website_teachers` using exact `::varchar` casts for `in_time`/`out_time` |
| [admin-panel/days/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/days/route.ts) & [admin-panel/periods/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/periods/route.ts) | N+1 single & nested `for` loops seeding days and syncing periods across active days | Replaced with bulk `VALUES` / `CROSS JOIN ... WHERE NOT EXISTS` SQL + cached `GET` (`300s` TTL) + invalidated `admin_days`, `admin_periods`, and `admin_routines` |
| [routines/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/routines/route.ts), [class-teacher/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/class-teacher/route.ts), [clubs/category/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/clubs/category/route.ts), [clubs/news/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/clubs/news/route.ts), [clubs/notices/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/clubs/notices/route.ts), [class-information/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/class-information/route.ts), [department-information/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/department-information/route.ts) | Uncached heavy multi-table reference & schedule reads | Added Aiven Redis caching (`120s`–`180s` TTL) + immediate namespace invalidation on `POST`/`PUT`/`DELETE` |
| 24 hottest Admin UI pages (`page.tsx`, `configure-payments`, `exam-list`, `library-books`, `hostels-room`, `teacher-assign`, `management-library`, `classrooms`, `fees-education-configure`, `fees-education-make`, `payment-education-{list,paid,unpaid}`, `club-moderator`, `courses`, `teacher-list`, `admins`, `fees-hostels`, `library-teacher-issue`, `student-academic-info`, `club-members`, `class-routine`, `class-teacher`, `teacher-attendance-take`) | Missing `AbortController` cleanup and bare `onClick={load*}` handlers | Added/completed `AbortController` + `AbortError` suppression and wrapped bare `onClick` handlers (`uiWithAbortCount`: `4 → 26`) |

### Aiven Redis Coverage (`api/[domain]/admin-panel/**` — **123** Redis-wired · `25` remaining uncached dynamic/export/quota/fee reads)
- Increased Redis-wired routes from **106 → 123** (`+17` high-traffic routes) and cut `uncachedReads` from **41 → 25**.
- Eliminated **9** major N+1 database loops (`nPlusOneHints`: `36 → 27`).
- Payment rows, financial `SUM()` balances, ledgers, quotas, auth, OTPs, chats, and exports remain **100% live** (never stale-cached).

---

## 3G. Applicant, Public Home, Auth & Root Deep Audit Pass

> **Verified end-to-end against live PostgreSQL schema:** Zero interpolated SQL, zero `console.log` statements, zero N+1 loops, and zero cross-panel API calls across `applicant`, `home`, `(auth)`, and `(root)`.

| Scope | APIs / Files | Findings & Fixes Applied |
| --- | :---: | --- |
| **Applicant** (`applicant/*`) | 8 APIs · 5 pages | All 5 read/write routes verified on `requireApplicant` + `website_id` scoping. Cached published circulars + exam subjects (`90s` TTL) in [circulars/route.ts](file:///d:/im/sii/src/app/api/[domain]/applicant/circulars/route.ts) (applicant applications remain **live**). In [profile/route.ts](file:///d:/im/sii/src/app/api/[domain]/applicant/profile/route.ts), cached `actor_applicant` (`90s` TTL), invalidated on `PUT`, and moved `currentPassword` verification **before** Cloudinary photo upload (prevents orphaned files on wrong password). Added `AbortController` + `AbortError` handling across all **4** active UI pages (`admit-cards`, `circulars`, `payments`, `profile`). |
| **Public Home** (`home/*`) | 84 APIs · 3 files | **62** routes directly Redis-backed (plus [theme/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/theme/route.ts) via `getActiveTenantFrontendTheme` Redis cache). Removed failing PostgreSQL query against unprovisioned `website_collaborations` table in [collaborations/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/collaborations/route.ts) (returns empty list cleanly with zero DB errors) and confirmed [home/[[...path]]/page.tsx](file:///d:/im/sii/src/app/[domain]/(home)/[[...path]]/page.tsx) routes HTML through `renderModularPage` (`sanitizeRenderedTemplateHtml` + `.cricen-theme-modular-page` CSS scoping). |
| **Auth** (`(auth)/*`) | 47 files (26 pages) | Clean: `0` `dangerouslySetInnerHTML`, `0` `console.log`, `0` un-aborted effect fetches, `0` bare `onClick` handlers. |
| **Root** (`(root)/*`) | 0 `.ts/.tsx` files | Minimal route group placeholder (empty). |

---

## 3H. Developer & Creator Panel Deep Audit, `schema.psql` Fixes, Redis & Speed Pass

> **Scope:** `src/app/api/developer/**` (**100** routes), `src/app/api/creator/**` (**43** routes), `src/app/(developers)/developer/**` (**189** files / **95** pages), `src/app/(creator)/creator/**` (**51** files / **24** pages), verified directly against `psql/schema.psql` (**86** tables) and `psql/website_tables.psql` (**266** tables) with `0` schema diffs against `live_schema.json`.

| Area | Files Modified / Audited | Fixes & Optimizations Applied |
| --- | --- | --- |
| **`schema.psql` Allowlist Bugs** | [developer/creators/route.ts](file:///d:/im/sii/src/app/api/developer/creators/route.ts), [developer/payments/route.ts](file:///d:/im/sii/src/app/api/developer/payments/route.ts) | Removed nonexistent `bio` and `is_verified` from `SAFE_CREATOR_RETURN` & `ALLOWED_CREATOR_COLUMNS` on `creators` (canonical column: `email_verified`). Removed nonexistent `subscription_id` from `ALLOWED_PAYMENT_COLUMNS` on `payments` (canonical FK: `purchase_id`). Confirmed `check_allowlists.mjs` reports `OK` for every real table allowlist (`developer/subscriptions/route.ts` intentionally updates `purchases`) and `check_dev_creator_cols.mjs` reports `[]` (`0` SQL column mismatches). |
| **Developer API Redis Caching** | [developer/overview/route.ts](file:///d:/im/sii/src/app/api/developer/overview/route.ts), [developer/creators/route.ts](file:///d:/im/sii/src/app/api/developer/creators/route.ts), [developer/features/route.ts](file:///d:/im/sii/src/app/api/developer/features/route.ts), [developer/websites/route.ts](file:///d:/im/sii/src/app/api/developer/websites/route.ts), [developer/roles/route.ts](file:///d:/im/sii/src/app/api/developer/roles/route.ts), [developer/templates/keywords/route.ts](file:///d:/im/sii/src/app/api/developer/templates/keywords/route.ts), [developer/updates/[slug]/route.ts](file:///d:/im/sii/src/app/api/developer/updates/[slug]/route.ts), [developer/blogs/[slug]/route.ts](file:///d:/im/sii/src/app/api/developer/blogs/[slug]/route.ts) | Cached 10 non-financial count queries on `overview` (`60s` TTL; `payments` revenue sums remain **100% live**), creator directory `GET` (`60s` TTL; email lookup live), features catalog `GET` (`180s` TTL), websites directory `GET` (`60s` TTL), roles/permissions matrix `GET` (`180s` TTL), and template schema keywords `GET` (`3600s` TTL — eliminates repeated `information_schema.columns` scans) with `invalidateApiRedisNamespace` on mutations. Added missing `invalidateMarketingHomeCache` / `invalidateCache` calls on `updates/[slug]` and `blogs/[slug]` `PUT`/`DELETE`. Developer Redis-wired count: **35 / 100** routes. |
| **Developer API Bulk SQL & Parallel Lookups** | [developer/roles/route.ts](file:///d:/im/sii/src/app/api/developer/roles/route.ts), [developer/admins/route.ts](file:///d:/im/sii/src/app/api/developer/admins/route.ts), [developer/devs/route.ts](file:///d:/im/sii/src/app/api/developer/devs/route.ts), [developer/payroll/route.ts](file:///d:/im/sii/src/app/api/developer/payroll/route.ts), [developer/templates/route.ts](file:///d:/im/sii/src/app/api/developer/templates/route.ts), [developer/templates/[id]/route.ts](file:///d:/im/sii/src/app/api/developer/templates/[id]/route.ts) | Converted N+1 loops to bulk `UNNEST` / `INSERT ... SELECT` SQL across `roles` (`update_permissions` + `create_role`), `admins` (create + `update_permissions`), `devs` (`update_permissions`), and `payroll` (run item allocations — `GET` remains uncached). Parallelized 10-table `ALL_TASKS` lookups via `Promise.all` in `templates` and `templates/[id]`. `nPlusOneHints`: `14 → 10`. |
| **Creator API Bulk SQL + Redis Caching** | [creator/websites/[domain]/days/route.ts](file:///d:/im/sii/src/app/api/creator/websites/[domain]/days/route.ts), [creator/websites/[domain]/periods/route.ts](file:///d:/im/sii/src/app/api/creator/websites/[domain]/periods/route.ts), [creator/websites/[domain]/subjects/route.ts](file:///d:/im/sii/src/app/api/creator/websites/[domain]/subjects/route.ts), [creator/websites/[domain]/department-information/route.ts](file:///d:/im/sii/src/app/api/creator/websites/[domain]/department-information/route.ts) | Replaced N+1 seed/reset loops with bulk `VALUES` upserts (`days`) and `CROSS JOIN ... WHERE NOT EXISTS` (`periods`). Added shared Aiven Redis caching aligned with Admin panel namespaces (`admin_days` 300s, `admin_periods` 300s, `subjects` 180s, `admin_dept_info` 180s) plus cross-panel invalidations (`admin_routines`, `student_subjects`, `teacher_subjects`). Creator Redis-wired count: **25 / 43** routes (`packages` & `promos` already backed by `fetchPackagesList`/`fetchPublicPromos`). |
| **Creator UI `AbortController` (`6/6` Active)** | [payments/[paymentId]/page.tsx](file:///d:/im/sii/src/app/(creator)/creator/[id]/payments/[paymentId]/page.tsx), [payments/[paymentId]/pay/page.tsx](file:///d:/im/sii/src/app/(creator)/creator/[id]/payments/[paymentId]/pay/page.tsx), [themes/page.tsx](file:///d:/im/sii/src/app/(creator)/creator/[id]/themes/page.tsx), [workspace/page.tsx](file:///d:/im/sii/src/app/(creator)/creator/[id]/workspace/page.tsx), [workspace/new/page.tsx](file:///d:/im/sii/src/app/(creator)/creator/[id]/workspace/new/page.tsx), [workspace/[domain]/page.tsx](file:///d:/im/sii/src/app/(creator)/creator/[id]/workspace/[domain]/page.tsx) | Added `AbortController` + `AbortError` handling across **all 6** active Creator UI pages (`uiWithoutAbortCount: 0`, `uiDirectOnClick: 0`, `uiDangerousHtml: 0`, `uiConsoleLogs: 0`). Fixed UI typo `'private isntitution'` → `'private institution'` in `workspace/page.tsx`. |
| **Developer UI `AbortController` (`60/60` Active)** | All **60** active Developer data-fetching pages (`uiWithoutAbortCount: 0`) | Upgraded all **60** active Developer pages (initial 6 core + all **54** secondary pages) to `AbortController` + `AbortError` cancellation and wrapped all **31** bare `onClick={fetch*|load*}` handlers (`directOnClick: 0`). Verified `0` XSS sinks and `0` `console.log`s across all 189 Developer UI files. |
| **Auth & Security Audit** | All 143 Developer + Creator APIs | Verified all `missingAuth` scanner flags are legitimate (`getAuthenticatedUser`, re-exports `developers`/`live-chats`, `emailRouteHandler`, public cached catalogs `packages`/`promos`/`currencies`, `check-domain`, or `verifyAdminModuleAccess` on all 10 `creator/websites/[domain]/*` routes). Only `pg_class`/`pg_namespace` system catalog reads appeared in `modules/route.ts` table introspection. |

---

## 4. Complete API Route Inventory (`src/app/api/[domain]/**` — 415 routes)

> Legend: `Redis: Yes` = uses Aiven Redis caching/invalidation · `No-Cache (Sensitive)` = payment/auth/OTP/chat/download/ledger excluded by design · `No` = read/utility route without direct Redis call.

### `api/[domain]/admin-panel/` (170 routes · 123 Redis-wired)

| Checked | Route | Methods | Redis |
| :---: | --- | :---: | :---: |
| [x] | `admin-panel/about/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/academic-config/route.ts` | `GET,POST` | Yes |
| [x] | `admin-panel/academic-expenses/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/academic-progression/route.ts` | `GET,POST,DELETE` | Yes |
| [x] | `admin-panel/academic-subject/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/admins/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/admissions/applicants/export/route.ts` | `GET` | No |
| [x] | `admin-panel/admissions/applicants/route.ts` | `GET,PUT,DELETE` | Yes |
| [x] | `admin-panel/admissions/enrollment/route.ts` | `GET,POST` | Yes |
| [x] | `admin-panel/admissions/exam-marks/process/route.ts` | `POST` | Yes |
| [x] | `admin-panel/admissions/exam-marks/route.ts` | `GET,POST` | Yes |
| [x] | `admin-panel/admissions/fees/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/admissions/pay/route.ts` | `POST` | Yes |
| [x] | `admin-panel/admissions/results/publish/route.ts` | `GET,POST` | Yes |
| [x] | `admin-panel/admissions/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/alumni/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/announcements/route.ts` | `GET,POST,PUT,PATCH,DELETE` | Yes |
| [x] | `admin-panel/awards/images/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/awards/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/board-members/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/campus-data/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/cbt-exams/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/certificates/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/class-information/route.ts` | `GET,POST,PUT,DELETE` | Yes (180s) |
| [x] | `admin-panel/class-teacher/route.ts` | `GET,POST,PUT,DELETE` | Yes (120s) |
| [x] | `admin-panel/classes/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/classrooms/meta/route.ts` | `GET` | No |
| [x] | `admin-panel/classrooms/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/club-member-ids/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/clubs/category/route.ts` | `GET,POST,PUT,DELETE` | Yes (180s) |
| [x] | `admin-panel/clubs/chat/route.ts` | `GET,POST` | Yes |
| [x] | `admin-panel/clubs/members/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/clubs/moderator/route.ts` | `GET,POST` | Yes (bundle 90s; chat live) |
| [x] | `admin-panel/clubs/news/route.ts` | `GET,POST,PUT,DELETE` | Yes (120s) |
| [x] | `admin-panel/clubs/notices/route.ts` | `GET,POST,PUT,DELETE` | Yes (120s) |
| [x] | `admin-panel/clubs/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/communication-themes/route.ts` | `GET,PUT` | Yes |
| [x] | `admin-panel/configure/meta/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/configure/payments/assign/route.ts` | `GET,POST,PUT,DELETE` | No-Cache (Sensitive) |
| [x] | `admin-panel/configure/payments/currencies/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/configure/payments/route.ts` | `GET,POST` | Yes |
| [x] | `admin-panel/configure/payments/test/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `admin-panel/contacts/reply/route.ts` | `GET,POST` | No |
| [x] | `admin-panel/contacts/route.ts` | `GET,POST,PATCH,DELETE` | No |
| [x] | `admin-panel/courses/extensions/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/courses/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/dashboard/route.ts` | `GET` | Yes (core 60s; finance live) |
| [x] | `admin-panel/days/route.ts` | `GET,POST,PUT,DELETE` | Yes (300s) |
| [x] | `admin-panel/department-information/route.ts` | `GET,POST,PUT,DELETE` | Yes (180s) |
| [x] | `admin-panel/departments/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/dept-heads/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/educational-expenses/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/events/applicants/route.ts` | `GET,PUT,DELETE` | Yes |
| [x] | `admin-panel/events/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/exams/candidates/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/exams/fees/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/exams/grades/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/exams/marks/route.ts` | `GET,POST` | Yes |
| [x] | `admin-panel/exams/meta/route.ts` | `GET` | No |
| [x] | `admin-panel/exams/payments/route.ts` | `GET,POST,PUT,DELETE` | No-Cache (Sensitive) |
| [x] | `admin-panel/exams/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/exams/routines/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/exams/subjects/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/facilities/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/fee-accounting/route.ts` | `GET,POST,DELETE` | No |
| [x] | `admin-panel/fees/checkout/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `admin-panel/fees/education/make-due/route.ts` | `GET,POST` | No |
| [x] | `admin-panel/fees/education/meta/route.ts` | `GET` | Yes (180s) |
| [x] | `admin-panel/fees/education/payments/route.ts` | `GET,POST,PATCH,DELETE` | Yes (sync throttle; rows live) |
| [x] | `admin-panel/fees/education/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/fees/others/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/finance/counter/route.ts` | `GET,POST` | Yes |
| [x] | `admin-panel/finance/funds/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/finance/withdraws/route.ts` | `GET,POST,PUT` | No-Cache (Sensitive) |
| [x] | `admin-panel/graduated-students/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/histories/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/hostels/allocations/route.ts` | `GET,POST,PUT` | Yes |
| [x] | `admin-panel/hostels/applications/route.ts` | `GET,PUT` | Yes |
| [x] | `admin-panel/hostels/fees/route.ts` | `GET,POST,DELETE` | Yes |
| [x] | `admin-panel/hostels/reports/route.ts` | `GET` | No |
| [x] | `admin-panel/hostels/rooms/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/hostels/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/hostels/seats/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/infrastructure/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/institution-board/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/institution-head/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/inventory/expenses/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/inventory/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/inventory/suppliers/route.ts` | `GET,POST,PUT,DELETE` | Yes (120s) |
| [x] | `admin-panel/learner-cards/route.ts` | `GET,POST,PATCH,DELETE` | Yes |
| [x] | `admin-panel/library/books/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/library/categories/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/library/publishers/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/library/search-targets/route.ts` | `GET` | No |
| [x] | `admin-panel/library/shelves/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/library/stats/route.ts` | `GET` | No |
| [x] | `admin-panel/library/student-circulation/route.ts` | `GET,POST,DELETE` | Yes |
| [x] | `admin-panel/library/teacher-circulation/route.ts` | `GET,POST,DELETE` | Yes |
| [x] | `admin-panel/library/writers/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/lms-courses/route.ts` | `GET,POST,DELETE` | Yes |
| [x] | `admin-panel/login/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `admin-panel/logout/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `admin-panel/mail-balance/route.ts` | `GET` | No |
| [x] | `admin-panel/me/route.ts` | `GET,PUT` | Yes |
| [x] | `admin-panel/messages/route.ts` | `GET,POST,PUT,DELETE` | No-Cache (Sensitive) |
| [x] | `admin-panel/milestones/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/missions/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/modules/control/route.ts` | `GET,PATCH` | No |
| [x] | `admin-panel/modules/route.ts` | `GET,PATCH` | No |
| [x] | `admin-panel/news/images/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/news/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/notices/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/notifications/route.ts` | `GET,POST,DELETE` | No |
| [x] | `admin-panel/officer-ids/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/officer-payrolls/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/officer-salaries/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/officer-salary-payments/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/officers/resend-invite/route.ts` | `POST` | No |
| [x] | `admin-panel/officers/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/page-builder/route.ts` | `GET,POST,DELETE` | Yes |
| [x] | `admin-panel/parent-transport-inventory/route.ts` | `GET,POST,DELETE` | Yes (120s) |
| [x] | `admin-panel/pay/check/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `admin-panel/pay/create/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `admin-panel/pay/verify/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `admin-panel/periods/route.ts` | `GET,POST,PUT,DELETE` | Yes (300s) |
| [x] | `admin-panel/recovery/route.ts` | `POST,PUT` | No-Cache (Sensitive) |
| [x] | `admin-panel/resend-2fa/route.ts` | `POST` | No |
| [x] | `admin-panel/routines/route.ts` | `GET,POST,PUT,DELETE` | Yes (120s) |
| [x] | `admin-panel/sections/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/security-audit/route.ts` | `GET,POST,DELETE` | No |
| [x] | `admin-panel/semesters/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/sessions/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/settings/route.ts` | `GET,PUT` | Yes |
| [x] | `admin-panel/sms-balance/route.ts` | `GET,POST` | No |
| [x] | `admin-panel/student-dropouts/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/student-exits/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/student-ids/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/student-rusticated/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/student-transferred/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/students/attendance/route.ts` | `GET,POST` | Yes (invalidates student cache) |
| [x] | `admin-panel/students/bulk/route.ts` | `POST` | Yes |
| [x] | `admin-panel/students/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/students/template/route.ts` | `GET` | No |
| [x] | `admin-panel/students/verify/route.ts` | `GET,PUT` | Yes |
| [x] | `admin-panel/subjects/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/system/route.ts` | `GET,PUT` | Yes |
| [x] | `admin-panel/tc/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/teacher-ids/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/teacher-payrolls/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/teacher-salaries/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `admin-panel/teacher-salary-payments/route.ts` | `GET,POST,PUT,DELETE` | No-Cache (Sensitive) |
| [x] | `admin-panel/teacher/assign/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/teacher/attendance/route.ts` | `GET,POST,PUT` | No |
| [x] | `admin-panel/teacher/designations/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/teacher/qualifications/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/teacher/resend-verification/route.ts` | `POST` | No |
| [x] | `admin-panel/teacher/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/teacher/settings/route.ts` | `GET,POST,PUT` | Yes |
| [x] | `admin-panel/templates/keywords/route.ts` | `GET` | Yes (schema 3600s) |
| [x] | `admin-panel/templates/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/tenant-quotas/route.ts` | `GET,POST,DELETE` | No |
| [x] | `admin-panel/testimonials/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/themes/route.ts` | `GET` | No |
| [x] | `admin-panel/transaction-fee/route.ts` | `GET,POST,PUT,DELETE` | No-Cache (Sensitive) |
| [x] | `admin-panel/transactions/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `admin-panel/usage/route.ts` | `GET` | No |
| [x] | `admin-panel/verify-2fa/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `admin-panel/verify/route.ts` | `POST,PUT` | No-Cache (Sensitive) |
| [x] | `admin-panel/visions/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `admin-panel/zoom/route.ts` | `GET,POST,PUT` | No |

### `api/[domain]/applicant/` (8 routes · 4 Redis-wired)

| Checked | Route | Methods | Redis |
| :---: | --- | :---: | :---: |
| [x] | `applicant/admit-card/route.ts` | `GET` | No |
| [x] | `applicant/apply/route.ts` | `GET,POST` | No |
| [x] | `applicant/auth/route.ts` | `GET,POST` | Yes |
| [x] | `applicant/circulars/route.ts` | `GET` | Yes (shared 90s; my apps live) |
| [x] | `applicant/pay/create/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `applicant/payments/route.ts` | `GET` | No-Cache (Sensitive) |
| [x] | `applicant/profile/route.ts` | `GET,PUT` | Yes (90s) |
| [x] | `applicant/results/route.ts` | `GET` | No |

### `api/[domain]/home/` (84 routes · 62 Redis-wired + `theme` helper cache)

| Checked | Route | Methods | Redis |
| :---: | --- | :---: | :---: |
| [x] | `home/about/route.ts` | `GET` | Yes |
| [x] | `home/abouts/route.ts` | `GET` | Yes |
| [x] | `home/academic-config/route.ts` | `GET` | Yes |
| [x] | `home/academic-expenses/route.ts` | `GET` | No |
| [x] | `home/academic-subject-teachers/route.ts` | `GET` | No |
| [x] | `home/academic-subject/route.ts` | `GET` | No |
| [x] | `home/admission-status/route.ts` | `GET` | Yes |
| [x] | `home/admissions/admit-card/route.ts` | `GET` | No |
| [x] | `home/admissions/lookup/route.ts` | `POST` | No |
| [x] | `home/admissions/pay/route.ts` | `POST` | Yes |
| [x] | `home/admissions/results/route.ts` | `GET` | Yes |
| [x] | `home/admissions/route.ts` | `GET` | Yes |
| [x] | `home/admissions/send-otp/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `home/admissions/upload/route.ts` | `GET,POST` | No |
| [x] | `home/admissions/verify-otp/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `home/alumni/route.ts` | `GET` | No |
| [x] | `home/announcements/route.ts` | `GET` | No |
| [x] | `home/apply/route.ts` | `GET,POST` | Yes |
| [x] | `home/awards/[slug]/route.ts` | `GET` | No |
| [x] | `home/awards/route.ts` | `GET` | No |
| [x] | `home/board-members/route.ts` | `GET` | Yes |
| [x] | `home/campus-data/route.ts` | `GET` | Yes |
| [x] | `home/class-info/route.ts` | `GET` | Yes |
| [x] | `home/classes/[slug]/route.ts` | `GET` | Yes |
| [x] | `home/classes/route.ts` | `GET` | Yes |
| [x] | `home/club-news/[slug]/route.ts` | `GET` | No |
| [x] | `home/club-news/route.ts` | `GET` | No |
| [x] | `home/clubs/[slug]/route.ts` | `GET` | No |
| [x] | `home/clubs/route.ts` | `GET` | No |
| [x] | `home/collaborations/route.ts` | `GET` | N/A (table unprovisioned; empty response) |
| [x] | `home/contact/route.ts` | `GET,POST` | Yes |
| [x] | `home/courses/certificates/verify/route.ts` | `GET` | No-Cache (Sensitive) |
| [x] | `home/courses/chat/route.ts` | `GET,POST,PUT,DELETE` | No-Cache (Sensitive) |
| [x] | `home/courses/enroll/route.ts` | `POST` | Yes |
| [x] | `home/courses/route.ts` | `GET` | No |
| [x] | `home/department-info/route.ts` | `GET` | Yes |
| [x] | `home/departments/[slug]/route.ts` | `GET` | Yes |
| [x] | `home/departments/route.ts` | `GET` | Yes |
| [x] | `home/designations/route.ts` | `GET` | No |
| [x] | `home/download-exe/route.ts` | `GET` | No-Cache (Sensitive) |
| [x] | `home/events/[slug]/route.ts` | `GET` | No |
| [x] | `home/events/route.ts` | `GET,POST` | Yes |
| [x] | `home/facilities/route.ts` | `GET` | Yes |
| [x] | `home/faqs/route.ts` | `GET` | Yes |
| [x] | `home/gallery/route.ts` | `GET` | Yes |
| [x] | `home/grades/route.ts` | `GET` | Yes |
| [x] | `home/histories/route.ts` | `GET` | Yes |
| [x] | `home/hostels/route.ts` | `GET` | Yes |
| [x] | `home/infrastructure/route.ts` | `GET` | Yes |
| [x] | `home/institution-heads/route.ts` | `GET` | Yes |
| [x] | `home/institution-info/route.ts` | `GET` | Yes |
| [x] | `home/milestones/route.ts` | `GET` | Yes |
| [x] | `home/missions/route.ts` | `GET` | Yes |
| [x] | `home/news/[slug]/route.ts` | `GET` | No |
| [x] | `home/news/route.ts` | `GET` | No |
| [x] | `home/notices/[slug]/download/route.ts` | `GET` | No-Cache (Sensitive) |
| [x] | `home/notices/[slug]/route.ts` | `GET` | No |
| [x] | `home/notices/route.ts` | `GET` | No |
| [x] | `home/officers/route.ts` | `GET` | No |
| [x] | `home/pay/admission-fees/[id]/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `home/pay/admission-fees/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `home/pay/callback/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `home/pay/check/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `home/pay/create/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `home/pay/education-fees/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `home/pay/exam-fees/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `home/pay/hostel-fees/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `home/pay/route.ts` | `GET` | No-Cache (Sensitive) |
| [x] | `home/pay/validate/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `home/pay/verify/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `home/pay/webhook/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `home/policies/route.ts` | `GET` | Yes |
| [x] | `home/public/results/route.ts` | `GET` | No |
| [x] | `home/public/route.ts` | `GET` | Yes |
| [x] | `home/public/verify/id-card/route.ts` | `GET` | Yes |
| [x] | `home/public/verify/tc/route.ts` | `GET` | Yes |
| [x] | `home/public/verify/testimonial/route.ts` | `GET` | Yes |
| [x] | `home/stats/route.ts` | `GET` | Yes |
| [x] | `home/teachers/[username]/route.ts` | `GET` | No |
| [x] | `home/teachers/route.ts` | `GET` | No |
| [x] | `home/theme/route.ts` | `GET` | Yes (via `getActiveTenantFrontendTheme`) |
| [x] | `home/verify-student/route.ts` | `GET` | Yes |
| [x] | `home/visions/route.ts` | `GET` | Yes |
| [x] | `home/website-settings/route.ts` | `GET,PUT` | Yes |

### `api/[domain]/learner/` (8 routes · 3 Redis-backed, 4 sensitive uncached, 1 dynamic)

| Checked | Route | Methods | Redis |
| :---: | --- | :---: | :---: |
| [x] | `learner/card/route.ts` | `GET` | Yes (`60s`, `fetchDocumentsCache`) |
| [x] | `learner/courses/chat/route.ts` | `GET,POST,PUT,DELETE` | No-Cache (Sensitive) |
| [x] | `learner/courses/extensions/route.ts` | `GET,POST` | No (enrollment-gated dynamic) |
| [x] | `learner/courses/route.ts` | `GET,POST` | Yes (course media `90s`; progress/payments live) |
| [x] | `learner/login/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `learner/logout/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `learner/me/route.ts` | `GET,PUT` | Yes (`120s` + invalidation) |
| [x] | `learner/recovery/route.ts` | `POST` | No-Cache (Sensitive) |

### `api/[domain]/officer/` (50 routes · 34 Redis-wired, 12 sensitive uncached, 4 uncached)

| Checked | Route | Methods | Redis |
| :---: | --- | :---: | :---: |
| [x] | `officer/admissions/fees/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/clubs/members/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/clubs/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/configure/payments/assign/route.ts` | `GET,POST,PUT,DELETE` | No-Cache (Sensitive) |
| [x] | `officer/configure/payments/currencies/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/configure/payments/route.ts` | `GET,POST` | Yes |
| [x] | `officer/configure/payments/test/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `officer/courses/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/dashboard/route.ts` | `GET` | Yes (calendar 60s) |
| [x] | `officer/events/applicants/route.ts` | `GET,PUT,DELETE` | Yes |
| [x] | `officer/events/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/exams/fees/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/exams/meta/route.ts` | `GET` | Yes |
| [x] | `officer/exams/payments/route.ts` | `GET,POST,PUT,DELETE` | No-Cache (Sensitive) |
| [x] | `officer/fee-accounting/route.ts` | `GET,POST,DELETE` | No |
| [x] | `officer/fees/education/make-due/route.ts` | `GET,POST` | No |
| [x] | `officer/fees/education/meta/route.ts` | `GET` | Yes (180s) |
| [x] | `officer/fees/education/payments/route.ts` | `GET,POST,PATCH,DELETE` | Yes (sync throttle; rows live) |
| [x] | `officer/fees/education/route.ts` | `GET,POST,PUT,DELETE` | Yes (invalidates sync) |
| [x] | `officer/fees/others/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `officer/finance/counter/route.ts` | `GET,POST` | Yes |
| [x] | `officer/finance/funds/route.ts` | `GET` | No |
| [x] | `officer/finance/withdraws/route.ts` | `GET,POST,PUT` | No-Cache (Sensitive) |
| [x] | `officer/hostels/allocations/route.ts` | `GET,POST,PUT` | Yes |
| [x] | `officer/hostels/applications/route.ts` | `GET,PUT` | Yes |
| [x] | `officer/hostels/fees/route.ts` | `GET,POST` | Yes |
| [x] | `officer/hostels/reports/route.ts` | `GET` | Yes |
| [x] | `officer/hostels/rooms/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/hostels/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/hostels/seats/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/id-card/route.ts` | `GET` | Yes |
| [x] | `officer/library/books/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/library/categories/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/library/publishers/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/library/search-targets/route.ts` | `GET` | Yes |
| [x] | `officer/library/shelves/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/library/stats/route.ts` | `GET` | Yes |
| [x] | `officer/library/student-circulation/route.ts` | `GET,POST,DELETE` | Yes |
| [x] | `officer/library/teacher-circulation/route.ts` | `GET,POST,DELETE` | Yes |
| [x] | `officer/library/writers/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `officer/login/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `officer/logout/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `officer/me/route.ts` | `GET,PUT` | Yes |
| [x] | `officer/notices/route.ts` | `GET` | Yes |
| [x] | `officer/pay/check/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `officer/pay/create/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `officer/pay/verify/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `officer/recovery/route.ts` | `POST,PUT` | No-Cache (Sensitive) |
| [x] | `officer/transactions/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `officer/verify/route.ts` | `POST,PUT` | No-Cache (Sensitive) |

### `api/[domain]/student/` (42 routes · 29 Redis-backed, 11 sensitive uncached, 2 delegate/enrollment-gated)

| Checked | Route | Methods | Redis |
| :---: | --- | :---: | :---: |
| [x] | `student/admit-cards/route.ts` | `GET` | Yes (`90s`) |
| [x] | `student/assignments/route.ts` | `GET,POST` | Yes (`90s` + invalidation) |
| [x] | `student/attendance/route.ts` | `GET` | Yes (`90s`) |
| [x] | `student/cards/route.ts` | `GET` | Yes (`60s`, `fetchDocumentsCache`) |
| [x] | `student/certificates/route.ts` | `GET` | Yes (`60s`, `fetchDocumentsCache`) |
| [x] | `student/classrooms/[id]/route.ts` | `GET` | Yes (helper cache) |
| [x] | `student/classrooms/route.ts` | `GET` | Yes (helper cache) |
| [x] | `student/clubs/moderator/route.ts` | `GET,POST` | Yes (invalidation + batched) |
| [x] | `student/clubs/route.ts` | `GET,POST,DELETE` | Yes (`60s`, chat uncached) |
| [x] | `student/courses/chat/route.ts` | `GET,POST,PUT,DELETE` | No-Cache (Sensitive) |
| [x] | `student/courses/extensions/route.ts` | `GET,POST` (re-export) | No-Cache (Delegate) |
| [x] | `student/courses/route.ts` | `GET,POST` | No (enrollment-gated) |
| [x] | `student/dashboard/route.ts` | `GET` | Yes (`60s`, fees live) |
| [x] | `student/events/route.ts` | `GET,POST` | Yes (`60s` + invalidation) |
| [x] | `student/exams/apply/route.ts` | `POST` | Yes (invalidation) |
| [x] | `student/exams/attempt/route.ts` | `GET,POST` | Yes (invalidation on submit) |
| [x] | `student/exams/route.ts` | `GET` | Yes (`60s`) |
| [x] | `student/fees/pay/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `student/fees/route.ts` | `GET` | Yes (sync throttle only; rows live) |
| [x] | `student/hostels/route.ts` | `GET,POST` | Yes (list `120s`; alloc/invoice live) |
| [x] | `student/id-card/route.ts` | `GET` | Yes (`60s`, `fetchDocumentsCache`) |
| [x] | `student/library/route.ts` | `GET` | Yes (`30s`, `fetchLibraryCache`) |
| [x] | `student/live-classes/route.ts` | `GET` | Yes (`45s`) |
| [x] | `student/login/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `student/logout/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `student/materials/route.ts` | `GET` | Yes (`120s`, scope-shared) |
| [x] | `student/me/route.ts` | `GET,PUT` | Yes (`180s` + invalidation) |
| [x] | `student/notices/route.ts` | `GET` | Yes (`fetchNoticesCache`) |
| [x] | `student/pay/create/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `student/profile/route.ts` | `GET,PUT` | Yes (`120s` + invalidation) |
| [x] | `student/receipts/route.ts` | `GET` | Yes (template `300s`; rows live) |
| [x] | `student/recovery/route.ts` | `POST,PUT` | No-Cache (Sensitive) |
| [x] | `student/resend-2fa/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `student/results/route.ts` | `GET` | Yes (`180s`) |
| [x] | `student/routine/route.ts` | `GET` | Yes (`300s`, scope-shared) |
| [x] | `student/setup/route.ts` | `GET,POST,PUT` | No-Cache (Sensitive) |
| [x] | `student/setup/send-code/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `student/setup/verify-code/route.ts` | `GET,POST` | No-Cache (Sensitive) |
| [x] | `student/subjects/route.ts` | `GET` | Yes |
| [x] | `student/tc/route.ts` | `GET` | Yes (`60s`, `fetchDocumentsCache`) |
| [x] | `student/testimonial/route.ts` | `GET,POST` | Yes (`60s` + invalidation) |
| [x] | `student/verify-2fa/route.ts` | `POST` | No-Cache (Sensitive) |

### `api/[domain]/teacher/` (53 routes · 31 Redis-backed, 10 sensitive uncached, 4 re-exports)

| Checked | Route | Methods | Redis |
| :---: | --- | :---: | :---: |
| [x] | `teacher/academic-head/admissions/route.ts` | `GET` | No |
| [x] | `teacher/academic-head/announcements/route.ts` | `GET,POST,PUT,PATCH,DELETE` | Yes |
| [x] | `teacher/academic-head/classrooms/route.ts` | `GET` | No |
| [x] | `teacher/academic-head/enrollment/route.ts` | `GET,POST` | Yes |
| [x] | `teacher/academic-head/exams/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `teacher/academic-head/overview/route.ts` | `GET` | Yes (`60s`, fee totals live) |
| [x] | `teacher/academic-head/payments/route.ts` | `GET` | No-Cache (Sensitive) |
| [x] | `teacher/academic-head/results/route.ts` | `GET` | Yes (`60s`) |
| [x] | `teacher/academic-head/routines/route.ts` | `GET` | Yes (`120s`) |
| [x] | `teacher/academic-head/students/route.ts` | `GET` | No |
| [x] | `teacher/attendance-dropdowns/route.ts` | `GET` | Yes (`120s`) |
| [x] | `teacher/attendance/route.ts` | `GET,POST` | Yes (batched write + invalidation) |
| [x] | `teacher/classrooms/[id]/assignments/route.ts` | `re-export` | Delegate |
| [x] | `teacher/classrooms/[id]/lectures/route.ts` | `re-export` | Delegate |
| [x] | `teacher/classrooms/[id]/notes/route.ts` | `re-export` | Delegate |
| [x] | `teacher/classrooms/[id]/route.ts` | `GET` | No |
| [x] | `teacher/classrooms/[id]/syllabus/route.ts` | `re-export` | Delegate |
| [x] | `teacher/classrooms/[id]/topics/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `teacher/classrooms/route.ts` | `GET,POST` | Yes |
| [x] | `teacher/clubs/route.ts` | `GET,POST` | Yes |
| [x] | `teacher/courses/chat/route.ts` | `GET,POST,PUT,DELETE` | No-Cache (Sensitive) |
| [x] | `teacher/courses/extensions/route.ts` | `GET,POST,PUT,DELETE` | No |
| [x] | `teacher/courses/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `teacher/dashboard/route.ts` | `GET` | Yes (`60s`, salary live) |
| [x] | `teacher/exams/route.ts` | `GET,POST,PUT,DELETE` | Yes (`60s`) |
| [x] | `teacher/experiences/route.ts` | `POST,PUT,DELETE` | No (`to_regclass` gated) |
| [x] | `teacher/hostels/allocations/route.ts` | `POST,PUT` | Yes |
| [x] | `teacher/hostels/applications/route.ts` | `PUT` | Yes |
| [x] | `teacher/hostels/fees/route.ts` | `POST,DELETE` | Yes |
| [x] | `teacher/hostels/rooms/route.ts` | `POST,PUT,DELETE` | Yes (bulk `generate_series`) |
| [x] | `teacher/hostels/route.ts` | `GET` | No (live provost ops) |
| [x] | `teacher/hostels/seats/route.ts` | `POST,PUT,DELETE` | Yes |
| [x] | `teacher/id-card/route.ts` | `GET` | Yes (`fetchDocumentsCache`) |
| [x] | `teacher/leaves/route.ts` | `GET,POST` | No (`to_regclass` gated) |
| [x] | `teacher/lesson-plans/route.ts` | `GET,POST` | Yes (`90s` + invalidation) |
| [x] | `teacher/library/route.ts` | `GET` | Yes (`fetchLibraryCache`) |
| [x] | `teacher/live-classes/route.ts` | `GET,POST,PUT,DELETE` | Yes |
| [x] | `teacher/login/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `teacher/logout/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `teacher/marks/route.ts` | `GET,POST` | Yes (invalidates `student_results`) |
| [x] | `teacher/me/route.ts` | `GET,PUT` | Yes (`180s` + invalidation) |
| [x] | `teacher/notices/route.ts` | `GET` | Yes (`fetchNoticesCache`) |
| [x] | `teacher/qualifications/[id]/route.ts` | `PUT,DELETE` | Yes (invalidates `actor_teacher`) |
| [x] | `teacher/qualifications/route.ts` | `GET,POST` | Yes (invalidates `actor_teacher`) |
| [x] | `teacher/recovery/route.ts` | `POST,PUT` | No-Cache (Sensitive) |
| [x] | `teacher/resend-2fa/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `teacher/salary/route.ts` | `GET` | No-Cache (Sensitive) |
| [x] | `teacher/schedule/route.ts` | `GET` | Yes (`180s`) |
| [x] | `teacher/students-list/route.ts` | `GET` | No (live attendance roster) |
| [x] | `teacher/study-materials/route.ts` | `GET,POST,PUT,DELETE` | Yes (`90s` + invalidates students) |
| [x] | `teacher/subjects/route.ts` | `GET` | Yes (`120s`) |
| [x] | `teacher/verify-2fa/route.ts` | `POST` | No-Cache (Sensitive) |
| [x] | `teacher/verify/route.ts` | `POST,PUT` | No-Cache (Sensitive) |

---

## 5. Complete Frontend Page & Layout Inventory (`src/app/[domain]/**` — 645 files)

### `src/app/[domain]/(admins)/` (415 files)

| Checked | File | Direct `fetch()` Calls | `AbortController` |
| :---: | --- | :---: | :---: |
| [x] | `(admins)/admin-panel/about/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/about/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/academic-expenses/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/academic-subject/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/academic-subject/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/academic-year/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/academic-year/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/admin-profile/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admin-profile/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/admin-settings/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admin-settings/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/admins/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/admission-admit-card-templates/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-admit-card-templates/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-applicants/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-applicants/page.tsx` | 3 | Yes |
| [x] | `(admins)/admin-panel/admission-circular-update/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-circular-update/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/admission-circulars/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-circulars/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/admission-enrollment/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-enrollment/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/admission-exam-marks-process/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-exam-marks-process/page.tsx` | 4 | — |
| [x] | `(admins)/admin-panel/admission-exam-marks-upload/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-exam-marks-upload/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/admission-incomplete/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-incomplete/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/admission-result/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-result/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/admission-spam/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-spam/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/admission-spams/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admission-spams/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admit-card-templates/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/admit-card-templates/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/alumni-create/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/alumni-create/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/alumni-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/alumni-list/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/announcements/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/announcements/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/awards-create/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/awards-create/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/awards-list/[slug]/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/awards-list/[slug]/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/awards-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/awards-list/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/board-members/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/board-members/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/campus-data/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/campus-data/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/certificate-templates/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/certificate-templates/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/certificates/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/certificates/page.tsx` | 5 | — |
| [x] | `(admins)/admin-panel/class-days/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/class-days/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/class-information/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/class-information/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/class-periods/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/class-periods/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/class-routine/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/class-routine/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/class-section/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/class-section/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/class-setup/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/class-setup/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/class-teacher/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/class-teacher/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/classrooms/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/classrooms/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/club-category/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/club-category/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/club-create/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/club-create/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/club-images/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/club-images/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/club-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/club-list/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/club-member-card-download/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/club-member-card-templates/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/club-members/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/club-members/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/club-moderator/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/club-moderator/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/club-news/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/club-news/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/club-notices/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/club-notices/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/communication-themes/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/configure-meta/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/configure-meta/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/configure-payments/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/configure-payments/page.tsx` | 4 | — |
| [x] | `(admins)/admin-panel/contacts/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/contacts/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/course-chat/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/course-chat/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/course-contents/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/course-contents/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/course-payments/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/course-payments/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/course-transactions/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/course-transactions/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/courses/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/courses/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/department-head/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/department-head/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/department-information/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/department-information/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/departments/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/departments/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/educational-expenses/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/events/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/events/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-admit-card-download/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-admit-card-download/page.tsx` | 5 | — |
| [x] | `(admins)/admin-panel/exam-admit-cards/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-admit-cards/page.tsx` | 3 | Yes |
| [x] | `(admins)/admin-panel/exam-attendance-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-attendance-list/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-attendance-submit/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-attendance-submit/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-configuration/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-configuration/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-grade/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-grade/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/exam-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-list/page.tsx` | 4 | Yes |
| [x] | `(admins)/admin-panel/exam-mark-input/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-mark-input/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-mark-sheet-download/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-mark-sheet-download/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-mark-sheet/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-mark-sheet/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-mark-update/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-mark-update/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-result-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-result-list/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-result-process/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-result-process/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-result-publish/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/exam-result-publish/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/facilities/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/facilities/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/fee-accounting/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/fees-admissions/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/fees-admissions/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/fees-courses/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/fees-education-configure/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/fees-education-configure/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/fees-education-make/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/fees-education-make/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/fees-exam/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/fees-exam/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/fees-hostels/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/fees-others/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/fees-others/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/finance-counter/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/finance-funds/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/finance-withdraw-transactions/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/finance-withdraw/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/graduated-students/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/histories/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/histories/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/hostels-allocations/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/hostels-applicants/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/hostels-list/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/hostels-report-fees/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/hostels-report-vacancy/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/hostels-report/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/hostels-room/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/hostels-unallocations/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/institution-board/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/institution-head/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/institutional-about/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional-about/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional-board-members/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional-board-members/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional-infrastructure/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional-infrastructure/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional-milestones/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional-milestones/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional-missions/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional-missions/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional-visions/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional-visions/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/institutional/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/inventory-expenses/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/inventory-expenses/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/inventory-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/inventory-list/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/inventory-new/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/inventory-new/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/inventory-supplier/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/inventory-supplier/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/inventory-transactions/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/inventory-transactions/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/inventory-unpaid/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/inventory-unpaid/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/inverntory-transactions/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/inverntory-transactions/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/learner-cards/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/library-book-category/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/library-book-category/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/library-book-writer/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/library-book-writer/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/library-books-publishers/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/library-books-publishers/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/library-books/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/library-books/page.tsx` | 5 | Yes |
| [x] | `(admins)/admin-panel/library-bookshelf/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/library-bookshelf/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/library-student-issue/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/library-student-issue/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/library-student-return/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/library-student-return/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/library-studnet-issue/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/library-studnet-issue/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/library-teacher-issue/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/library-teacher-issue/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/library-teacher-return/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/library-teacher-return/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/lms-courses/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/lms-courses/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/mail-balance/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/mail-balance/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/management-club/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/management-club/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/management-hostels/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/management-library/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/management-library/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/management-others/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/management-others/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/management-payrolls/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/management-payrolls/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/message-facebook/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/message-facebook/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/message-instagram/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/message-instagram/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/message-whatsapp/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/message-whatsapp/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/modules/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/modules/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/news-create/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/news-create/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/news-list/[slug]/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/news-list/[slug]/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/news-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/news-list/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/notices/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/notices/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/notifications/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/officer-id-card-download/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/officer-id-card-download/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/officer-id-card-templates/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/officer-id-card-templates/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/officer-id-card/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/officer-id-card/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/officer-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/officer-list/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/officer-payroll/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/officer-payroll/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/officer-registration/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/officer-registration/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/officer-update/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/officer-update/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/page-builder/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/page-builder/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/payment-admission-list/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/payment-admission-paid/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/payment-admission-unpaid/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/payment-education-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/payment-education-list/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/payment-education-paid/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/payment-education-paid/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/payment-education-unpaid/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/payment-education-unpaid/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/payment-exam-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/payment-exam-list/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/payment-exam-paid/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/payment-exam-paid/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/payment-exam-unpaid/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/payment-exam-unpaid/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/payment-hostels-list/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/payment-hostels-paid/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/payment-hostels-unpaid/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/payment-other-list/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/payment-other-paid/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/payment-other-unpaid/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/payment-receipt-templates/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/payment-receipt-templates/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/payment-receipt/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/payment-receipt/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/salary-officer-payments/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/salary-officer-payments/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/salary-officers/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/salary-officers/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/salary-payrolls/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/salary-payrolls/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/salary-teacher-payments/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/salary-teacher-payments/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/salary-teacher/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/salary-teacher/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/search-filtered-students/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/search-filtered-students/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/search-single-student/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/search-single-student/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/semesters/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/settings/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/settings/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/sms-balance/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/sms-balance/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-academic-info/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-academic-info/page.tsx` | 7 | — |
| [x] | `(admins)/admin-panel/student-address-info/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-address-info/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-attendance-leave/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-attendance-leave/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/student-attendance-take/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-attendance-take/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-attendance-update/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-attendance-update/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-basic-info/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-basic-info/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-daily-attendance-report/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-daily-attendance-report/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-data/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-data/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-delete/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-delete/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-drop-out/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-drop-out/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/student-exits/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-exits/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/student-general-migration/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-general-migration/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-guardian-data/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-guardian-data/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-id-card-download/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-id-card-download/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/student-id-card-templates/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-id-card-templates/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-images/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-images/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-merit-migration/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-merit-migration/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-monthly-attendance-report/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-monthly-attendance-report/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/student-registration/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-registration/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/student-rusticated/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-rusticated/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/student-transferred/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-transferred/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/student-verify/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-verify/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/student-yearly-attendance-report/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/student-yearly-attendance-report/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/subjects/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/subjects/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/system/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/system/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/tc-templates/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/tc-templates/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/tc/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/tc/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/teacher-assign/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-assign/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/teacher-attendance-leave/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-attendance-leave/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-attendance-take/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-attendance-take/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/teacher-attendance-update/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-attendance-update/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-daily-attendance-report/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-daily-attendance-report/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-designations/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-designations/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/teacher-id-card-download/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-id-card-download/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/teacher-id-card-templates/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-id-card-templates/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-id-card/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-id-card/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-list/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-list/page.tsx` | 4 | — |
| [x] | `(admins)/admin-panel/teacher-monthly-attendance-report/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-monthly-attendance-report/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-payroll/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-payroll/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-qualifications/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-qualifications/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/teacher-registration/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-registration/page.tsx` | 4 | — |
| [x] | `(admins)/admin-panel/teacher-settings/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-settings/page.tsx` | 1 | — |
| [x] | `(admins)/admin-panel/teacher-update/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-update/page.tsx` | 4 | — |
| [x] | `(admins)/admin-panel/teacher-yearly-attendance-report/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/teacher-yearly-attendance-report/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/templates/editor/[category]/[id]/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/testimonial-templates/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/testimonial-templates/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/testimonials/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/testimonials/page.tsx` | 3 | — |
| [x] | `(admins)/admin-panel/transaction-fee/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/transaction-fee/page.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/transactions/layout.tsx` | 0 | — |
| [x] | `(admins)/admin-panel/transactions/page.tsx` | 2 | — |
| [x] | `(admins)/admin-panel/zoom-settings/page.tsx` | 1 | — |

### `src/app/[domain]/(applicant)/` (6 files)

| Checked | File | Direct `fetch()` Calls | `AbortController` |
| :---: | --- | :---: | :---: |
| [x] | `(applicant)/applicant/admit-cards/page.tsx` | 1 | — |
| [x] | `(applicant)/applicant/circulars/page.tsx` | 3 | — |
| [x] | `(applicant)/applicant/layout.tsx` | 0 | — |
| [x] | `(applicant)/applicant/page.tsx` | 0 | — |
| [x] | `(applicant)/applicant/payments/page.tsx` | 2 | — |
| [x] | `(applicant)/applicant/profile/page.tsx` | 1 | — |

### `src/app/[domain]/(auth)/` (46 files)

| Checked | File | Direct `fetch()` Calls | `AbortController` |
| :---: | --- | :---: | :---: |
| [x] | `(auth)/auth/access/admin/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/admin/login/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/admin/login/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/admin/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/admin/recovery/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/admin/recovery/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/admin/verify/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/admin/verify/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/officer/forget-password/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/officer/forget-password/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/officer/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/officer/login/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/officer/login/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/officer/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/officer/verify/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/officer/verify/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/teacher/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/teacher/login/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/teacher/login/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/teacher/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/teacher/recovery/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/teacher/recovery/page.tsx` | 0 | — |
| [x] | `(auth)/auth/access/teacher/verify/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/access/teacher/verify/page.tsx` | 0 | — |
| [x] | `(auth)/auth/applicant/login/page.tsx` | 0 | — |
| [x] | `(auth)/auth/applicant/page.tsx` | 0 | — |
| [x] | `(auth)/auth/applicant/recovery/page.tsx` | 0 | — |
| [x] | `(auth)/auth/applicant/register/page.tsx` | 0 | — |
| [x] | `(auth)/auth/applicant/verify/page.tsx` | 0 | — |
| [x] | `(auth)/auth/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/learner/login/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/learner/login/page.tsx` | 0 | — |
| [x] | `(auth)/auth/learner/page.tsx` | 0 | — |
| [x] | `(auth)/auth/learner/recovery/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/learner/recovery/page.tsx` | 0 | — |
| [x] | `(auth)/auth/page.tsx` | 0 | — |
| [x] | `(auth)/auth/student/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/student/login/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/student/login/page.tsx` | 0 | — |
| [x] | `(auth)/auth/student/page.tsx` | 0 | — |
| [x] | `(auth)/auth/student/recovery/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/student/recovery/page.tsx` | 0 | — |
| [x] | `(auth)/auth/student/setup/layout.tsx` | 0 | — |
| [x] | `(auth)/auth/student/setup/page.tsx` | 0 | — |

### `src/app/[domain]/(home)/` (2 files)

| Checked | File | Direct `fetch()` Calls | `AbortController` |
| :---: | --- | :---: | :---: |
| [x] | `(home)/[[...path]]/page.tsx` | 0 | — |
| [x] | `(home)/layout.tsx` | 0 | — |

### `src/app/[domain]/(learner)/` (7 files)

| Checked | File | Direct `fetch()` Calls | `AbortController` |
| :---: | --- | :---: | :---: |
| [x] | `(learner)/learner/card/page.tsx` | 0 | — |
| [x] | `(learner)/learner/course-chat/page.tsx` | 0 | — |
| [x] | `(learner)/learner/courses/[id]/page.tsx` | 0 | — |
| [x] | `(learner)/learner/layout.tsx` | 0 | — |
| [x] | `(learner)/learner/page.tsx` | 0 | — |
| [x] | `(learner)/learner/payments/page.tsx` | 0 | — |
| [x] | `(learner)/learner/profile/page.tsx` | 0 | — |

### `src/app/[domain]/(officer)/` (57 files)

| Checked | File | Direct `fetch()` Calls | `AbortController` |
| :---: | --- | :---: | :---: |
| [x] | `(officer)/officer/club/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/club/page.tsx` | 3 | — |
| [x] | `(officer)/officer/configure-payments/page.tsx` | 4 | — |
| [x] | `(officer)/officer/course-payments/page.tsx` | 1 | — |
| [x] | `(officer)/officer/course-transactions/page.tsx` | 1 | — |
| [x] | `(officer)/officer/events/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/events/page.tsx` | 0 | — |
| [x] | `(officer)/officer/fee-accounting/page.tsx` | 1 | — |
| [x] | `(officer)/officer/fees-admissions/page.tsx` | 1 | — |
| [x] | `(officer)/officer/fees-courses/page.tsx` | 1 | — |
| [x] | `(officer)/officer/fees-education-configure/page.tsx` | 3 | — |
| [x] | `(officer)/officer/fees-education-make/page.tsx` | 3 | — |
| [x] | `(officer)/officer/fees-exam/page.tsx` | 2 | — |
| [x] | `(officer)/officer/fees-hostels/page.tsx` | 1 | — |
| [x] | `(officer)/officer/fees-others/page.tsx` | 1 | — |
| [x] | `(officer)/officer/finance-counter/page.tsx` | 1 | — |
| [x] | `(officer)/officer/finance-withdraw-transactions/page.tsx` | 1 | — |
| [x] | `(officer)/officer/finance-withdraw/page.tsx` | 1 | — |
| [x] | `(officer)/officer/hostels/page.tsx` | 5 | — |
| [x] | `(officer)/officer/id-card/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/id-card/page.tsx` | 1 | — |
| [x] | `(officer)/officer/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/library/books/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/library/books/page.tsx` | 5 | — |
| [x] | `(officer)/officer/library/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/library/page.tsx` | 5 | — |
| [x] | `(officer)/officer/library/setup/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/library/setup/page.tsx` | 1 | — |
| [x] | `(officer)/officer/library/shelves/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/library/shelves/page.tsx` | 1 | — |
| [x] | `(officer)/officer/library/student-circulation/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/library/student-circulation/page.tsx` | 2 | — |
| [x] | `(officer)/officer/library/teacher-circulation/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/library/teacher-circulation/page.tsx` | 2 | — |
| [x] | `(officer)/officer/notices/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/notices/page.tsx` | 0 | — |
| [x] | `(officer)/officer/page.tsx` | 2 | — |
| [x] | `(officer)/officer/payment-admission-list/page.tsx` | 1 | — |
| [x] | `(officer)/officer/payment-admission-paid/page.tsx` | 1 | — |
| [x] | `(officer)/officer/payment-admission-unpaid/page.tsx` | 1 | — |
| [x] | `(officer)/officer/payment-education-list/page.tsx` | 2 | — |
| [x] | `(officer)/officer/payment-education-paid/page.tsx` | 2 | — |
| [x] | `(officer)/officer/payment-education-unpaid/page.tsx` | 2 | — |
| [x] | `(officer)/officer/payment-exam-list/page.tsx` | 2 | — |
| [x] | `(officer)/officer/payment-exam-paid/page.tsx` | 1 | — |
| [x] | `(officer)/officer/payment-exam-unpaid/page.tsx` | 1 | — |
| [x] | `(officer)/officer/payment-hostels-list/page.tsx` | 1 | — |
| [x] | `(officer)/officer/payment-hostels-paid/page.tsx` | 1 | — |
| [x] | `(officer)/officer/payment-hostels-unpaid/page.tsx` | 1 | — |
| [x] | `(officer)/officer/payment-other-list/page.tsx` | 1 | — |
| [x] | `(officer)/officer/payment-other-paid/page.tsx` | 1 | — |
| [x] | `(officer)/officer/payment-other-unpaid/page.tsx` | 1 | — |
| [x] | `(officer)/officer/profile/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/profile/page.tsx` | 1 | — |
| [x] | `(officer)/officer/settings/layout.tsx` | 0 | — |
| [x] | `(officer)/officer/settings/page.tsx` | 1 | — |
| [x] | `(officer)/officer/transactions/page.tsx` | 2 | — |

### `src/app/[domain]/(root)/` (1 files)

| Checked | File | Direct `fetch()` Calls | `AbortController` |
| :---: | --- | :---: | :---: |
| [x] | `layout.tsx` | 0 | — |

### `src/app/[domain]/(student)/` (49 files)

| Checked | File | Direct `fetch()` Calls | `AbortController` |
| :---: | --- | :---: | :---: |
| [x] | `(student)/student/assignments/layout.tsx` | 0 | — |
| [x] | `(student)/student/assignments/page.tsx` | 0 | — |
| [x] | `(student)/student/attendance/layout.tsx` | 0 | — |
| [x] | `(student)/student/attendance/page.tsx` | 0 | — |
| [x] | `(student)/student/cards/layout.tsx` | 0 | — |
| [x] | `(student)/student/cards/page.tsx` | 0 | — |
| [x] | `(student)/student/certificates/layout.tsx` | 0 | — |
| [x] | `(student)/student/certificates/page.tsx` | 0 | — |
| [x] | `(student)/student/classrooms/layout.tsx` | 0 | — |
| [x] | `(student)/student/classrooms/page.tsx` | 0 | — |
| [x] | `(student)/student/clubs/layout.tsx` | 0 | — |
| [x] | `(student)/student/clubs/moderator/layout.tsx` | 0 | — |
| [x] | `(student)/student/clubs/moderator/page.tsx` | 1 | — |
| [x] | `(student)/student/clubs/page.tsx` | 2 | — |
| [x] | `(student)/student/course-chat/page.tsx` | 0 | — |
| [x] | `(student)/student/course-payments/page.tsx` | 0 | — |
| [x] | `(student)/student/courses/[id]/page.tsx` | 0 | — |
| [x] | `(student)/student/courses/page.tsx` | 1 | — |
| [x] | `(student)/student/events/layout.tsx` | 0 | — |
| [x] | `(student)/student/events/page.tsx` | 1 | — |
| [x] | `(student)/student/exams/layout.tsx` | 0 | — |
| [x] | `(student)/student/exams/page.tsx` | 4 | — |
| [x] | `(student)/student/fees/layout.tsx` | 0 | — |
| [x] | `(student)/student/fees/page.tsx` | 1 | — |
| [x] | `(student)/student/hostels/page.tsx` | 1 | — |
| [x] | `(student)/student/id-card/layout.tsx` | 0 | — |
| [x] | `(student)/student/id-card/page.tsx` | 1 | — |
| [x] | `(student)/student/layout.tsx` | 0 | — |
| [x] | `(student)/student/library/layout.tsx` | 0 | — |
| [x] | `(student)/student/library/page.tsx` | 0 | — |
| [x] | `(student)/student/live-classes/page.tsx` | 1 | — |
| [x] | `(student)/student/materials/layout.tsx` | 0 | — |
| [x] | `(student)/student/materials/page.tsx` | 0 | — |
| [x] | `(student)/student/notices/page.tsx` | 0 | — |
| [x] | `(student)/student/page.tsx` | 0 | — |
| [x] | `(student)/student/profile/layout.tsx` | 0 | — |
| [x] | `(student)/student/profile/page.tsx` | 1 | — |
| [x] | `(student)/student/receipts/layout.tsx` | 0 | — |
| [x] | `(student)/student/receipts/page.tsx` | 1 | — |
| [x] | `(student)/student/results/layout.tsx` | 0 | — |
| [x] | `(student)/student/results/page.tsx` | 1 | — |
| [x] | `(student)/student/routine/layout.tsx` | 0 | — |
| [x] | `(student)/student/routine/page.tsx` | 1 | — |
| [x] | `(student)/student/subjects/layout.tsx` | 0 | — |
| [x] | `(student)/student/subjects/page.tsx` | 1 | — |
| [x] | `(student)/student/tc/layout.tsx` | 0 | — |
| [x] | `(student)/student/tc/page.tsx` | 1 | — |
| [x] | `(student)/student/testimonial/layout.tsx` | 0 | — |
| [x] | `(student)/student/testimonial/page.tsx` | 1 | — |

### `src/app/[domain]/(teacher)/` (62 files)

| Checked | File | Direct `fetch()` Calls | `AbortController` |
| :---: | --- | :---: | :---: |
| [x] | `(teacher)/teacher/academic-head/admissions/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/academic-head/announcements/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/academic-head/announcements/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/academic-head/classrooms/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/academic-head/enrollment/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/academic-head/exams/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/academic-head/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/academic-head/payments/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/academic-head/results/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/academic-head/routines/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/academic-head/students/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/assignments/[id]/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/assignments/[id]/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/assignments/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/assignments/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/attendance/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/attendance/page.tsx` | 2 | — |
| [x] | `(teacher)/teacher/attendance/record/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/attendance/record/page.tsx` | 3 | — |
| [x] | `(teacher)/teacher/classrooms/[id]/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/classrooms/[id]/page.tsx` | 3 | — |
| [x] | `(teacher)/teacher/classrooms/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/classrooms/page.tsx` | 1 | — |
| [x] | `(teacher)/teacher/clubs/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/clubs/members/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/clubs/members/page.tsx` | 1 | — |
| [x] | `(teacher)/teacher/clubs/news/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/clubs/news/page.tsx` | 2 | — |
| [x] | `(teacher)/teacher/clubs/notice/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/clubs/notice/page.tsx` | 2 | — |
| [x] | `(teacher)/teacher/clubs/page.tsx` | 1 | — |
| [x] | `(teacher)/teacher/course-chat/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/course-contents/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/courses/[id]/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/courses/page.tsx` | 1 | — |
| [x] | `(teacher)/teacher/exams/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/exams/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/hostels/page.tsx` | 6 | — |
| [x] | `(teacher)/teacher/id-card/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/id-card/page.tsx` | 1 | — |
| [x] | `(teacher)/teacher/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/leaves/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/leaves/page.tsx` | 1 | — |
| [x] | `(teacher)/teacher/lessons/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/lessons/page.tsx` | 1 | — |
| [x] | `(teacher)/teacher/library/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/library/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/live-classes/page.tsx` | 1 | — |
| [x] | `(teacher)/teacher/marks/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/marks/page.tsx` | 2 | — |
| [x] | `(teacher)/teacher/materials/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/materials/page.tsx` | 1 | — |
| [x] | `(teacher)/teacher/notices/page.tsx` | 0 | — |
| [x] | `(teacher)/teacher/page.tsx` | 2 | — |
| [x] | `(teacher)/teacher/profile/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/profile/page.tsx` | 2 | — |
| [x] | `(teacher)/teacher/salary/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/salary/page.tsx` | 1 | — |
| [x] | `(teacher)/teacher/schedule/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/schedule/page.tsx` | 1 | — |
| [x] | `(teacher)/teacher/subjects/layout.tsx` | 0 | — |
| [x] | `(teacher)/teacher/subjects/page.tsx` | 1 | — |


---

## 6. Developer & Creator API Route Inventory (`src/app/api/{developer,creator}/**` — 143 routes)

### `api/developer/` (100 routes · 35 Redis-wired)

| Checked | Route | Methods | Redis |
| :---: | --- | :---: | :---: |
| [x] | `/api/developer/admins` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/balance` | GET, POST | No-Cache (Sensitive) |
| [x] | `/api/developer/blogs/[slug]` | GET, PUT, DELETE | Yes |
| [x] | `/api/developer/blogs` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/cashflow` | GET, POST | No-Cache (Sensitive) |
| [x] | `/api/developer/chats/[id]/messages` | GET, POST | No-Cache (Sensitive) |
| [x] | `/api/developer/chats` | GET, POST, PATCH, PUT | No-Cache (Sensitive) |
| [x] | `/api/developer/console` | GET | No |
| [x] | `/api/developer/contacts/[id]` | GET, DELETE | No |
| [x] | `/api/developer/contacts/reply` | POST | No |
| [x] | `/api/developer/contacts` | GET, POST, PUT, PATCH, DELETE | No |
| [x] | `/api/developer/creators/[id]` | GET, PUT, PATCH | No |
| [x] | `/api/developer/creators` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/custom-email` | GET, POST, DELETE | No |
| [x] | `/api/developer/database-backup` | GET, POST | No |
| [x] | `/api/developer/developer-ids` | GET, POST, PUT, DELETE | No |
| [x] | `/api/developer/developers` | re-export | No |
| [x] | `/api/developer/devs/list` | GET, POST, DELETE | Yes |
| [x] | `/api/developer/devs` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/dividends/distribute` | POST | No |
| [x] | `/api/developer/email-themes` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/emails/[audience]` | GET, POST | No |
| [x] | `/api/developer/emails` | GET, POST | No |
| [x] | `/api/developer/expenses` | GET, POST, PUT, DELETE | No-Cache (Sensitive) |
| [x] | `/api/developer/expenses/transactions` | GET, POST | No-Cache (Sensitive) |
| [x] | `/api/developer/faqs` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/features` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/investments` | GET, POST | No |
| [x] | `/api/developer/investments/withdraw` | POST | No-Cache (Sensitive) |
| [x] | `/api/developer/leads` | GET, POST, PUT, PATCH, DELETE | No |
| [x] | `/api/developer/live-chats` | re-export | No-Cache (Sensitive) |
| [x] | `/api/developer/live_chats` | GET, POST, PUT, DELETE, PATCH | No-Cache (Sensitive) |
| [x] | `/api/developer/me/login` | POST | No-Cache (Sensitive) |
| [x] | `/api/developer/me/logout` | POST | Yes |
| [x] | `/api/developer/me/recovery` | POST | Yes |
| [x] | `/api/developer/me/resend-code` | POST | No |
| [x] | `/api/developer/me` | GET, PUT, PATCH, POST | Yes |
| [x] | `/api/developer/me/verify` | GET, POST | Yes |
| [x] | `/api/developer/meta/config` | GET | No-Cache (Sensitive) |
| [x] | `/api/developer/meta/conversations` | GET, PATCH, PUT, DELETE, POST | No-Cache (Sensitive) |
| [x] | `/api/developer/meta/messages` | GET, POST | No-Cache (Sensitive) |
| [x] | `/api/developer/module-search` | GET | Yes |
| [x] | `/api/developer/modules` | GET | No |
| [x] | `/api/developer/monthly-accounting` | GET | No-Cache (Sensitive) |
| [x] | `/api/developer/my-salaries` | GET | No |
| [x] | `/api/developer/notice-board` | GET | No |
| [x] | `/api/developer/notices/[id]` | GET, PUT, PATCH, DELETE | No |
| [x] | `/api/developer/notices` | GET, POST, PATCH, PUT | No |
| [x] | `/api/developer/notifications` | GET, POST, PATCH, DELETE | No |
| [x] | `/api/developer/overview` | GET | Yes |
| [x] | `/api/developer/packages/[slug]` | GET, PUT, DELETE | Yes |
| [x] | `/api/developer/packages` | GET, POST, PUT, DELETE, PATCH | Yes |
| [x] | `/api/developer/payments/manual-approve` | POST | No-Cache (Sensitive) |
| [x] | `/api/developer/payments` | GET, POST, PUT, DELETE | No-Cache (Sensitive) |
| [x] | `/api/developer/payroll/[id]` | GET, PUT, DELETE, PATCH | No |
| [x] | `/api/developer/payroll/allocations` | GET, POST, PUT, PATCH, DELETE | No |
| [x] | `/api/developer/payroll/payments` | GET, POST, DELETE | No-Cache (Sensitive) |
| [x] | `/api/developer/payroll` | GET, POST | No |
| [x] | `/api/developer/permissions` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/policies` | GET, POST, PUT, PATCH, DELETE | Yes |
| [x] | `/api/developer/profile` | GET, PUT, DELETE, PATCH, POST | Yes |
| [x] | `/api/developer/promos` | GET, POST, PUT, PATCH, DELETE | Yes |
| [x] | `/api/developer/purchases` | GET, POST, PUT, DELETE | No-Cache (Sensitive) |
| [x] | `/api/developer/reports` | GET, POST, PUT, PATCH, DELETE | No |
| [x] | `/api/developer/reviews` | GET, PUT, PATCH, DELETE | Yes |
| [x] | `/api/developer/roles` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/route.ts` | GET, PUT, POST | Yes |
| [x] | `/api/developer/seed` | GET, POST | No-Cache (Sensitive) |
| [x] | `/api/developer/sessions` | GET, DELETE | Yes |
| [x] | `/api/developer/shareholders` | GET, POST, PUT, DELETE | No |
| [x] | `/api/developer/sms-themes` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/spams` | GET, POST, PUT, DELETE | No |
| [x] | `/api/developer/subscribers` | GET, POST, PUT, PATCH, DELETE | No |
| [x] | `/api/developer/subscriptions/[id]` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/subscriptions` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/support/[id]/messages` | POST | No |
| [x] | `/api/developer/support/[id]` | GET, PUT, DELETE, PATCH | No |
| [x] | `/api/developer/support` | GET, PUT, PATCH, DELETE | No |
| [x] | `/api/developer/tasks/[id]/comments` | GET, POST, DELETE | No |
| [x] | `/api/developer/tasks/[id]` | GET, PUT, PATCH, DELETE | No |
| [x] | `/api/developer/tasks` | GET, POST, PATCH, PUT | No |
| [x] | `/api/developer/templates/[id]` | GET, PUT, DELETE, POST | No |
| [x] | `/api/developer/templates/id-data` | GET | No |
| [x] | `/api/developer/templates/keywords` | GET | Yes |
| [x] | `/api/developer/templates` | GET, POST | No |
| [x] | `/api/developer/tenant-modules` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/developer/themes/[id]/files/[fileId]` | PATCH, DELETE | No |
| [x] | `/api/developer/themes/[id]/files` | GET, POST | No |
| [x] | `/api/developer/themes/[id]/images` | GET, POST, DELETE | Yes |
| [x] | `/api/developer/themes/[id]/pages` | GET, POST, DELETE | No |
| [x] | `/api/developer/themes/[id]` | GET, PATCH, DELETE | No |
| [x] | `/api/developer/themes` | GET, POST, PATCH, DELETE | No |
| [x] | `/api/developer/themes/upload` | POST, DELETE | No |
| [x] | `/api/developer/tutorials/[id]` | PUT, DELETE | No |
| [x] | `/api/developer/tutorials` | GET, POST, PUT, PATCH, DELETE | Yes |
| [x] | `/api/developer/updates/[slug]` | GET, PUT, DELETE | Yes |
| [x] | `/api/developer/updates` | GET, POST, PUT, PATCH, DELETE | Yes |
| [x] | `/api/developer/websites/[id]` | GET, PUT, PATCH, DELETE | No |
| [x] | `/api/developer/websites` | GET, POST, PUT, PATCH, DELETE | Yes |
| [x] | `/api/developer/withdraws` | GET, POST, PUT | No-Cache (Sensitive) |

### `api/creator/` (43 routes · 25 Redis-wired)

| Checked | Route | Methods | Redis |
| :---: | --- | :---: | :---: |
| [x] | `/api/creator/addons` | GET | Yes |
| [x] | `/api/creator/auth` | GET, POST | Yes |
| [x] | `/api/creator/currencies` | GET | Yes |
| [x] | `/api/creator/me` | GET | No |
| [x] | `/api/creator/notifications` | GET, POST, PATCH, DELETE | No |
| [x] | `/api/creator/packages` | GET | Yes |
| [x] | `/api/creator/payments/initiate` | POST | No-Cache (Sensitive) |
| [x] | `/api/creator/payments/paystation/initiate` | POST | No-Cache (Sensitive) |
| [x] | `/api/creator/payments` | GET, POST, DELETE | No-Cache (Sensitive) |
| [x] | `/api/creator/profile` | GET, POST | Yes |
| [x] | `/api/creator/promos` | GET | Yes |
| [x] | `/api/creator/promos/validate` | POST | Yes |
| [x] | `/api/creator/purchases` | GET, POST, DELETE | No-Cache (Sensitive) |
| [x] | `/api/creator/reviews` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/creator/route.ts` | GET, POST | No |
| [x] | `/api/creator/sessions` | GET, POST, DELETE | Yes |
| [x] | `/api/creator/subscriptions` | GET, POST | Yes |
| [x] | `/api/creator/support` | GET, POST | No |
| [x] | `/api/creator/themes/[themeId]/files/[fileId]` | PATCH, DELETE | No |
| [x] | `/api/creator/themes/[themeId]/files` | GET, POST | No |
| [x] | `/api/creator/themes/[themeId]/pages` | GET, POST, DELETE | No |
| [x] | `/api/creator/themes/[themeId]` | GET, PATCH, DELETE | No |
| [x] | `/api/creator/themes` | GET, POST, PATCH, DELETE | Yes |
| [x] | `/api/creator/themes/upload` | POST | No |
| [x] | `/api/creator/tickets/[ticketId]` | GET, POST | No |
| [x] | `/api/creator/updates` | GET, POST, PATCH | Yes |
| [x] | `/api/creator/website-settings` | GET, POST | No |
| [x] | `/api/creator/websites/[domain]/academic-config` | GET, POST | Yes |
| [x] | `/api/creator/websites/[domain]/academic-subjects` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/creator/websites/[domain]/classes` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/creator/websites/[domain]/days` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/creator/websites/[domain]/department-information` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/creator/websites/[domain]/departments` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/creator/websites/[domain]/dept-heads` | re-export | No |
| [x] | `/api/creator/websites/[domain]/periods` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/creator/websites/[domain]/routines` | GET, POST, PUT, DELETE | No |
| [x] | `/api/creator/websites/[domain]/sections` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/creator/websites/[domain]/sessions` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/creator/websites/[domain]/subjects` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/creator/websites/admins` | GET, POST, PUT, DELETE | Yes |
| [x] | `/api/creator/websites/check-domain` | GET, POST | No |
| [x] | `/api/creator/websites` | GET, POST | Yes |
| [x] | `/api/creator/wishlist` | GET, POST, DELETE | Yes |
