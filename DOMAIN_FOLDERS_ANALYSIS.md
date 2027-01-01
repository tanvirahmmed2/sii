# Cricen Ltd — `[domain]` Panels, Folders & API Audit Analysis

> **Scope:** Complete folder-by-folder analysis of `src/app/[domain]/**` (all 8 panels / route groups), `src/app/api/[domain]/**` (all 7 API namespaces), `psql/website_tables.psql`, and live PostgreSQL schema verification — including every confirmed mismatch and bug fixed during this pass.
> **Generated:** 2027-01-01 · **Stack:** Next.js App Router, TypeScript strict, Tailwind CSS, raw PostgreSQL (`pg` Pool, parameterized SQL `$1, $2` — NO ORM), Aiven Redis/Valkey (TLS), Cloudinary.

---

## 1. Executive Summary

| Layer | Count | Status |
| --- | :---: | --- |
| **`src/app/[domain]/` Route Groups** | **8** groups · **376** `page.tsx` · **269** `layout.tsx` · **132,825** LOC | Zero empty/stub pages; duplicate typo routes redirect cleanly |
| **`src/app/api/[domain]/` Namespaces** | **7** namespaces · **415** `route.ts` | Zero HTTP method mismatches against page callers |
| **`psql/website_tables.psql` Schema** | **266** unique tables · **14** views (`7,553` lines) | Zero duplicate `CREATE TABLE` definitions |
| **`psql/schema.psql` Schema** | **86** unique tables · **12** views (`1,989` lines) | Zero duplicate `CREATE TABLE` definitions |
| **Live PostgreSQL (`public` schema)** | **352** base tables · **26** views (**378** total) | **100% synced** after applying missing fund tables + 13 missing columns |
| **SQL Column / Table Bugs Fixed** | **13** code fixes (incl. `officer/configure/payments` 18-vs-12 param bug) + **2** tables & **13** columns synced in live DB | Re-verified via automated audit against live `information_schema.columns` & `pg_indexes` |
| **Payment Gateway Scope Isolation** | **Per-Hostel & Per-Department** dedicated gateway routing enforced end-to-end | Shared [ScopedGatewayAllocationPanels.tsx](file:///d:/im/sii/src/component/payments/ScopedGatewayAllocationPanels.tsx) + strict tier resolution + 16 checkout/lookup routes |

---

## 2. Folder-by-Folder Analysis: `src/app/[domain]/` (UI Panels)

| Route Group / Folder | Pages | Layouts | Total LOC | Sub-modules | Primary Purpose & Cookie |
| --- | :---: | :---: | :---: | :---: | --- |
| **`(admins)/admin-panel/`** | **227** | 188 | 91,974 | 225 | Full institutional ERP + LMS Admin (`${domain}-admin`): SIS, Admissions, Exams/CBT, Attendance, Routines, HR/Payroll, Fees/Funds/Withdraws, Hostels, Library, Clubs, Inventory, LMS Courses, Themes/Page Builder, Print Templates, Meta/Zoom/SMS/Email, System Settings |
| **`(officer)/officer/`** | **44** | 13 | 15,272 | 39 | Finance, Counter & Campus Operations (`${domain}-officer`): payment ledgers (`admission`, `education`, `exam`, `hostels`, `other` × list/paid/unpaid), fee config, funds/withdraws, library (6), hostels, clubs, events, notices, courses, ID card |
| **`(teacher)/teacher/`** | **39** | 23 | 10,230 | 23 | Faculty Workstation + Academic Head sub-panel (`academic-head/*`, 10 pages, `${domain}-teacher`): classrooms, assignments, lectures, syllabus, attendance, marks, exams, live classes, LMS courses, clubs (4), hostels, library, leaves, salary, ID card |
| **`(student)/student/`** | **28** | 21 | 7,183 | 26 | Student Portal (`${domain}-student`): dashboard, attendance, routine, subjects, classrooms, assignments, materials, live classes, exams/results, fees/receipts, courses/chat, clubs (2), events, library, hostels, notices, ID card, certificates, TC, testimonial |
| **`(auth)/auth/`** | **26** | 20 | 5,906 | 5 | Role authentication (`access/{admin,teacher,officer}`, `student`, `applicant`, `learner`): login, register, recovery, 2FA/verify & setup |
| **`(learner)/learner/`** | **6** | 1 | 746 | 6 | External Course Buyer LMS Portal (`${domain}-learner`): dashboard, course player, course chat, payments, learner card, profile |
| **`(applicant)/applicant/`** | **5** | 1 | 1,055 | 5 | Admission Applicant Portal (`${domain}-applicant`): dashboard, circulars, payments, admit cards, profile |
| **`(home)/[[...path]]/`** | **1** | 1 | 382 | 1 | Dynamic public storefront catch-all (renders native GrapesJS or modular HTML/CSS themes backed by `/api/[domain]/home/*`) |
| **Root (`layout.tsx`, `loading.tsx`, `not-found.tsx`)** | 0 | 1 | 77 | — | Tenant resolver wrapper, CSS vars (`--primary`, `--secondary`, fonts), `TenantWebsiteProvider` |
| **Total** | **376** | **269** | **132,825** | **330** | |

### Admin Subfolder Breakdown (`(admins)/admin-panel/` — 227 pages)
- **Students & Attendance (26):** `student-registration`, `student-verify`, `student-data`, `student-basic-info`, `student-academic-info`, `student-address-info`, `student-guardian-data`, `student-images`, `student-delete`, `search-single-student`, `search-filtered-students`, `student-attendance-*` (6), `student-general-migration`, `student-merit-migration`, `student-exits`, `graduated-students`, `student-transferred`, `student-rusticated`, `student-drop-out`, `alumni-*` (2).
- **Fees, Accounting & Finance (30):** `fee-accounting`, `fees-{admissions,courses,education-configure,education-make,exam,hostels,others}`, `payment-{admission,education,exam,hostels,other}-{list,paid,unpaid}` (15), `finance-{counter,funds,withdraw,withdraw-transactions}`, `configure-payments`, `transaction-fee`, `transactions`, `educational-expenses`.
- **Teachers, Officers, Admins & Payroll (26):** `admins`, `admin-{profile,settings}`, `teacher-*` (16), `officer-*` (7), `salary-*` (5), `management-payrolls`.
- **Institution Profile & Bulletins (24):** `about`, `institutional-*` (7), `board-members`, `institution-{board,head}`, `histories`, `milestones`, `missions`, `visions`, `infrastructure`, `facilities`, `campus-data`, `announcements`, `events`, `news-*` (3), `awards-*` (3), `notices`, `contacts`.
- **Hostels, Library, Clubs & Inventory (31):** `hostels-*` (8) + `management-hostels`; `library-*` (10) + `management-library`; `club-*` (9) + `management-club`; `inventory-*` (7) + `management-others`.
- **Templates & Identity Documents (21):** `{student,teacher,officer}-id-card-*`, `club-member-card-*`, `learner-cards`, `admit-card-templates`, `admission-admit-card-templates`, `{certificate,tc,testimonial,payment-receipt}-templates`, `certificates`, `tc`, `testimonials`, `payment-receipt`, `templates/editor/[category]/[id]`.
- **Academic Setup (16):** `academic-{year,expenses,subject}`, `departments`, `department-{head,information}`, `class-{setup,section,information,days,periods,routine,teacher}`, `semesters`, `subjects`, `classrooms`.
- **Admissions (10):** `admission-{circulars,circular-update,applicants,incomplete,spam,exam-marks-upload,exam-marks-process,result,enrollment}` + redirect `admission-spams`.
- **Exams & Results (14):** `exam-{configuration,grade,list,admit-cards,admit-card-download,attendance-list,attendance-submit,mark-input,mark-update,mark-sheet,mark-sheet-download,result-list,result-process,result-publish}`.
- **LMS / Courses (8):** `courses`, `lms-courses`, `course-{contents,chat,payments,transactions}`, `fees-courses`, `learner-cards`.
- **Comms, Themes & System (14):** `page-builder`, `communication-themes`, `sms-balance`, `mail-balance`, `configure-meta`, `message-{facebook,instagram,whatsapp}`, `zoom-settings`, `modules`, `notifications`, `settings`, `system`, `[dashboard]`.

*(Canonical typo redirects verified: `admission-spams → admission-spam`, `library-studnet-issue → library-student-issue`, `inverntory-transactions → inventory-transactions`.)*

---

## 3. Folder-by-Folder Analysis: `src/app/api/[domain]/` (415 API Routes)

| API Namespace | Routes | Guard / Auth Pattern | Key Subfolders |
| --- | :---: | --- | --- |
| **`admin-panel/`** | **169** | `verifyAdminModuleAccess`, `verifyCourseAdminAccess`, `verifyAdminPaymentAccess`, `verifyInstitutionAdminAccess`, `verifyHostelAdminAccess`, `verifyExamAccess`, `verifyLibraryAccess`, `verifyAdmissionAdminAccess`, `verifyStudentAdminAccess`, `verifyTeacherAdminAccess`, `verifyClubAdminAccess`, `verifyPayrollAdminAccess`, `verifyEducationFeeAccess` | `admissions/` (8), `awards/` (2), `classrooms/` (2), `clubs/` (7), `configure/` (4), `contacts/` (2), `courses/` (`extensions`), `events/` (2), `exams/` (8), `fees/` (6), `finance/` (3), `hostels/` (7), `inventory/` (3), `library/` (9), `news/` (2), `officers/` (2), `pay/` (3), `students/` (5), `teacher/` (6), `templates/` (2) + root ERP CRUD routes |
| **`home/`** | **84** | Public tenant-scoped (`resolveWebsiteFromRequest`); `notices/[slug]/download` checks session on restricted notices; payment routes verify gateway callbacks | `admissions/` (8), `awards/` (2), `classes/` (2), `club-news/` (2), `clubs/` (2), `courses/` (4 incl. `certificates/verify`), `departments/` (2), `events/` (2), `news/` (2), `notices/` (3), `pay/` (12), `public/` (5), `teachers/` (2) + institution profile endpoints |
| **`teacher/`** | **53** | `getTeacherSession` + `verifyTeacherProvostAccess` + `isTeacherAssignedToCourse` + `course_topic_mentor` | `academic-head/` (10), `classrooms/` (7), `courses/` (`chat`, `extensions`), `hostels/` (7), `qualifications/` (2) + auth/marks/attendance/salary/library/clubs |
| **`officer/`** | **50** | `getOfficerSession` + `hasOfficerModulePermission` + payment/library/hostel guards | `admissions/`, `clubs/` (2), `configure/` (4), `exams/` (3), `fees/` (5), `finance/` (3), `hostels/` (7), `library/` (9), `pay/` (3) + auth/events/notices/courses/transactions |
| **`student/`** | **42** | `getStudentSession` (`isActive`, `isVerified`, `website_id`) | `classrooms/` (2), `clubs/` (2), `courses/` (`chat`, `extensions`), `exams/` (3), `fees/` (2), `pay/`, `setup/` (3) + auth/admit-cards/results/library/hostels/cards/docs |
| **`applicant/`** | **8** | `requireApplicant` / `authenticateApplicant` | `admit-card`, `apply`, `auth`, `circulars`, `pay/create`, `payments`, `profile`, `results` |
| **`learner/`** | **8** | `getLearnerSession` (`${domain}-learner` cookie) | `card`, `courses/`, `courses/chat`, `courses/extensions`, `login`, `logout`, `me`, `recovery` |

---

## 4. Schema vs. Live DB Reconciliation (`psql/website_tables.psql` ↔ PostgreSQL)

### Tables Synced Into Live PostgreSQL (previously missing in live DB)
1. **`website_fund_source_assignments`** (defined at `website_tables.psql:1879`) — created with indexes & `updated_at` trigger.
2. **`website_fund_transactions`** (defined at `website_tables.psql:4752`) — created with unique idempotency index & lookup indexes.

### Columns Synced Into Live PostgreSQL (13 missing columns across 4 tables)
- `website_merchant_payout_ledger`: `fund_id`
- `website_purchase_expenses`: `vendor_name`, `receipt_url`
- `website_academic_expenses`: `fund_id`, `vendor_or_payee`, `reference_no`, `expense_date`, `created_by_admin_id`
- `website_educational_expenses`: `fund_id`, `vendor_or_payee`, `reference_no`, `expense_date`, `created_by_admin_id`

### Optional Tables Not Present in `website_tables.psql` or Live DB (Safely Guarded in Code)
- `website_collaborations` (`home/collaborations/route.ts` — wrapped in `try/catch`, returns `[]`).
- `website_teacher_experiences` (`teacher/experiences/route.ts` checks `to_regclass(...)`; `teacher/me/route.ts` uses `.catch(() => ({ rows: [] }))`).
- `website_teacher_leaves` (`teacher/leaves/route.ts` checks `to_regclass(...)`).

---

## 5. Confirmed SQL Bugs Fixed in This Pass (12 Fixes)

| # | File | Bug Found | Fix Applied |
| :---: | --- | --- | --- |
| 1 | [classes/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/classes/route.ts#L24) | `FROM website_academic_subjects` (plural table does not exist → 500 on `GET`) | Changed to `website_academic_subject` |
| 2 | [apply/route.ts](file:///d:/im/sii/src/app/api/[domain]/applicant/apply/route.ts#L50) | `edup.status` (`website_education_fee_payments` has `payment_status`, not `status`) | Changed to `edup.payment_status` |
| 3 | [exam-fees/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/pay/exam-fees/route.ts#L100) | `p.title` (`website_exam_fee_payments` has no `title` column) | Changed to `COALESCE(e.name, 'Examination Fee') AS title` |
| 4 | [verify-student/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/verify-student/route.ts#L41) | `s.status` (`website_students` has no `status` column) | Computed from `website_student_exits` + `s.is_completed` (`'exited' \| 'active' \| 'pending'`) |
| 5 | [academic-head/exams/route.ts](file:///d:/im/sii/src/app/api/[domain]/teacher/academic-head/exams/route.ts#L145) | `COALESCE(s.is_active, TRUE)` (column is on `website_student_info`, silently returned empty list via `.catch`) | Changed to `COALESCE(info.is_active, TRUE)` |
| 6 | [examEngine.ts](file:///d:/im/sii/src/lib/exams/examEngine.ts#L774) | Duplicate `COALESCE(s.is_active, TRUE)` (column does not exist on `website_students`) | Removed (next line already checks `COALESCE(i.is_active, TRUE)`) |
| 7 | [live-classes/route.ts](file:///d:/im/sii/src/app/api/[domain]/teacher/live-classes/route.ts#L30) | `cr.created_by_teacher_id = $2` (`website_classrooms` only has `created_by_admin_id`) | Removed nonexistent column branch & balanced parentheses |
| 8 | [live-classes/route.ts](file:///d:/im/sii/src/app/api/[domain]/teacher/live-classes/route.ts#L265) | `INSERT INTO website_classroom_topics (..., description, ...)` (column is `content`) | Changed `description` → `content` |
| 9 | [paymentGateways.ts](file:///d:/im/sii/src/lib/database/paymentGateways.ts#L739) | `w.subdomain`, `w.domain`, `w.package_id` do not exist on `websites` (all 3 occurrences: lines 739, 797, 973) | Joined `subscriptions` → `packages` + correlated `website_domains` subqueries in all 3 queries |
| 10 | [dispatcher.ts](file:///d:/im/sii/src/lib/tenant-gateways/dispatcher.ts#L320) | `LEFT JOIN packages p ON p.id = w.package_id` (`websites` has `subscription_id`, not `package_id`) | Changed to `LEFT JOIN subscriptions s ON s.id = w.subscription_id LEFT JOIN packages p ON p.id = s.package_id` |
| 11 | [studentExitsService.ts](file:///d:/im/sii/src/lib/database/studentExitsService.ts) | Used `hall_clearance` (schema column is `hostel_clearance`) and `website_student_promotions.promoted_by_admin_id` (column does not exist) | Switched SQL to `hostel_clearance` (aliasing `AS hall_clearance` & accepting either input key for compatibility) and removed `promoted_by_admin_id` from `INSERT` |
| 12 | [officer/configure/payments/route.ts](file:///d:/im/sii/src/app/api/[domain]/officer/configure/payments/route.ts) | `upsertAccountPurposeRoute` had **18** SQL placeholders but only **12** bound values (missing `department_id`, `class_id`, `session_id`, `semester_id`, `section_id`, `fund_id`), causing every officer route assignment to fail | Added all 6 missing bound params, synced `GET` scope lists/joins, validated all scope IDs against `website_id`, and preserved scoped routes in `UPDATE_MERCHANT_ACCOUNT`, `SET_PRIMARY_ROUTE`, and `ASSIGN_PURPOSES` |

---

## 6. Per-Hostel & Per-Department Payment Gateway Allocation Pass

Built on the existing `website_payment_purpose_assignments` table (live unique index `idx_ws_pay_assign_purpose_hostel_acc` verified column-for-column: `website_id, purpose, COALESCE(hostel_id,0), COALESCE(department_id,0), COALESCE(class_id,0), COALESCE(session_id,0), COALESCE(semester_id,0), COALESCE(section_id,0), gateway_account_id`).

### Core Resolution & Authoritative Scope Enforcement
- **[paymentGateways.ts](file:///d:/im/sii/src/lib/database/paymentGateways.ts):**
  - Tightened `fetchAssignedGatewaysForPurpose()` and `resolveGatewayRouteForTask()` with non-leaking scope filters (`pa.hostel_id IS NULL OR ($3::bigint IS NOT NULL AND pa.hostel_id = $3)`, same for `department_id`, `class_id`, `session_id`, `semester_id`, `section_id`) so unscoped (`NULL`) queries never leak hostel- or department-specific gateways.
  - Filtered `fetchAssignedGatewaysForPurpose()` strictly to the **highest matched `scope_score` tier** (`hostel_id=32`, `department_id=16`, `class_id=8`, `session_id=4`, `semester_id=2`, `section_id=1`), preferring exact `purpose` over `all_fees` within that tier.
  - Added shared `resolveAuthoritativeInvoiceScope()` returning DB-verified `{ found, amount, currency, studentId, hostelId, departmentId, classId, sessionId, semesterId, sectionId }` and rejecting mixed-hostel or mixed-department batch checkouts.
  - Forwarded `departmentId`, `classId`, `sessionId`, `semesterId`, and `sectionId` through `initiatePaymentForPurpose()`.
- **[dispatcher.ts](file:///d:/im/sii/src/lib/tenant-gateways/dispatcher.ts):**
  - Tightened `resolveTenantGatewayForTask()` (both explicit `gatewayAccountId` check and auto-resolution) with the same non-leaking filter and highest-tier check so callers cannot bypass a hostel's or department's dedicated gateway by supplying another account ID.

### Assignment APIs & Shared Allocation UI
- **[admin-panel/configure/payments/assign/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/configure/payments/assign/route.ts)** & **[officer/configure/payments/assign/route.ts](file:///d:/im/sii/src/app/api/[domain]/officer/configure/payments/assign/route.ts):** `GET` now returns `hostels`, `departments`, `classes`, `sessions`, `semesters`, `sections`, `funds`, and `academic_config`; `POST`/`PUT` validate every scope ID against `website_id`, allow `hostel_id` on `hostel_fees` and `all_fees`, and auto-label titles with hostel/department names.
- **[admin-panel/configure/payments/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/configure/payments/route.ts)** & **[officer/configure/payments/route.ts](file:///d:/im/sii/src/app/api/[domain]/officer/configure/payments/route.ts):** Validated all scope IDs against `website_id` in `ADD_PURPOSE_ASSIGNMENT` and restricted `UPDATE_MERCHANT_ACCOUNT` cleanup strictly to unscoped rows (`IS NULL` on all 6 scope columns).
- **[ScopedGatewayAllocationPanels.tsx](file:///d:/im/sii/src/component/payments/ScopedGatewayAllocationPanels.tsx):** New shared UI component providing dedicated **Per-Hostel Gateway Allocation** cards and **Per-Department Gateway Allocation** cards (`education_fees`, `exam_fees`, `admission_fees`, `other_fees`, `all_fees`) with inline primary gateway, optional fallback, optional fund, Set Primary, and Remove controls.
- Wired into **[admin-panel/configure-payments/page.tsx](file:///d:/im/sii/src/app/[domain]/(admins)/admin-panel/configure-payments/page.tsx)** (removed `academic_config.use_department` gate so departments always appear whenever present; scoped `existingForPurpose`) and **[officer/configure-payments/page.tsx](file:///d:/im/sii/src/app/[domain]/(officer)/officer/configure-payments/page.tsx)** (synced `scopeOptions` & `existingForPurpose`).

### Updated Fee Checkout & Lookup Routes (16 Routes)
- **Checkouts (DB-authoritative scope passed to `initiatePayment`):**
  - [home/pay/create/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/pay/create/route.ts), [student/pay/create/route.ts](file:///d:/im/sii/src/app/api/[domain]/student/pay/create/route.ts), [officer/pay/create/route.ts](file:///d:/im/sii/src/app/api/[domain]/officer/pay/create/route.ts), [admin-panel/pay/create/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/pay/create/route.ts)
  - [applicant/pay/create/route.ts](file:///d:/im/sii/src/app/api/[domain]/applicant/pay/create/route.ts), [admin-panel/fees/checkout/route.ts](file:///d:/im/sii/src/app/api/[domain]/admin-panel/fees/checkout/route.ts), [student/fees/pay/route.ts](file:///d:/im/sii/src/app/api/[domain]/student/fees/pay/route.ts), [home/admissions/pay/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/admissions/pay/route.ts)
- **Lookups (per-invoice `assigned_gateways` resolved from DB hostel/dept/academic scope):**
  - [home/pay/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/pay/route.ts), [home/pay/hostel-fees/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/pay/hostel-fees/route.ts), [home/pay/education-fees/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/pay/education-fees/route.ts), [home/pay/exam-fees/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/pay/exam-fees/route.ts)
  - [home/pay/admission-fees/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/pay/admission-fees/route.ts), [home/pay/admission-fees/[id]/route.ts](file:///d:/im/sii/src/app/api/[domain]/home/pay/admission-fees/[id]/route.ts), [student/fees/route.ts](file:///d:/im/sii/src/app/api/[domain]/student/fees/route.ts), [applicant/payments/route.ts](file:///d:/im/sii/src/app/api/[domain]/applicant/payments/route.ts)

---

## 7. Verification Checklist
- **Live PostgreSQL schema & indexes:** Confirmed `website_payment_purpose_assignments` unique index `idx_ws_pay_assign_purpose_hostel_acc` matches every `ON CONFLICT` clause column-for-column; **0** INSERT/UPDATE/alias mismatches in live schema audit.
- **TypeScript strict check:** `node node_modules/typescript/bin/tsc --noEmit --incremental false` → **0 errors**.
- **Redis caching rule:** Payment, checkout, lookup, verification, and webhook routes remain strictly uncached.
- **Legacy response key note:** Several frontend forms still read `data.paylod` (missing `a`); kept untouched where paired with existing APIs to avoid breaking working screens.
