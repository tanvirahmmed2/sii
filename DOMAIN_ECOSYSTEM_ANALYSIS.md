# Cricen Ltd — Full `[domain]` Multi-Tenant Ecosystem Analysis

> **Scope:** Ground-truth architectural, database, panel, API, caching, and security analysis of the `[domain]` tenant ecosystem across `psql/schema.psql`, `psql/website_tables.psql`, `src/proxy.ts`, `src/lib/middleware/*`, `src/app/[domain]/**`, and `src/app/api/[domain]/**`.
> **Generated:** 2026-12-29 · **Stack:** Next.js App Router, TypeScript strict, Tailwind CSS, raw PostgreSQL (`pg` Pool, parameterized SQL `$1, $2` — NO ORM), Aiven Redis/Valkey (TLS), Cloudinary, GrapesJS `0.23.9`.

---

## 1. Executive Snapshot

| Dimension | Verified Count / Status | Notes |
| --- | --- | --- |
| **Platform Schema (`psql/schema.psql`)** | **86** unique tables · **12** views (`1,989` lines) | SaaS core: creators, developers, packages, billing, equity, support, chats, system modules, notifications |
| **Tenant Schema (`psql/website_tables.psql`)** | **259** unique tables · **14** views (`7,399` lines) | **244 / 259** tables carry `website_id BIGINT`; **15** are intentionally global/template tables |
| **Total Schema Footprint** | **345** unique tables · **26** views | Zero duplicate `CREATE TABLE` definitions inside either file |
| **`[domain]` UI Pages (`src/app/[domain]/`)** | **376** `page.tsx` across **8** route groups | `(admins)` 227, `(officer)` 44, `(teacher)` 39, `(student)` 28, `(auth)` 26, `(learner)` 6, `(applicant)` 5, `(home)` 1 catch-all |
| **`[domain]` API Routes (`src/app/api/[domain]/`)** | **410** `route.ts` across **7** namespaces | `admin-panel` 169, `home` 83, `teacher` 52, `officer` 50, `student` 41, `applicant` 8, `learner` 7 |
| **Auth / Guard Helpers (`src/lib/middleware/`)** | **24** middleware modules | Dedicated guards per role & subsystem (`admin`, `teacher`, `officer`, `student`, `applicant`, `learner`, `hostel-auth`, `exam_auth`, `library_auth`, `clubAuth`, etc.) |
| **`home/*` Redis Coverage** | **69 / 83** direct cache hits in route files | Remaining 14 are transactional/auth/OTP/chat/download/webhook routes (plus `home/theme` delegating to cached `themeService`) |

---

## 2. End-to-End Request Lifecycle (`[domain]`)

```mermaid
flowchart TD
    Req["Incoming HTTP Request<br/>(Custom Domain / Subdomain / Path /:slug)"] --> Proxy["src/proxy.ts<br/>1. Validate Host header<br/>2. Skip static / _next / socketio<br/>3. Detect tenantDomain or reserved platform path<br/>4. Rewrite /api/* -> /api/:domain/* & /* -> /:domain/*<br/>5. Attach x-website-domain, x-domain, x-ssr-theme, x-ssr-lang"]
    Proxy --> Strip["Headers explicitly delete<br/>x-website-id (anti-spoofing)"]
    Strip --> AppLayout["src/app/[domain]/layout.tsx<br/>resolveWebsiteFromRequest()"]
    Strip --> ApiRoute["src/app/api/[domain]/*/route.ts<br/>resolveWebsiteFromRequest() + Role Guard"]
    AppLayout --> Resolver["src/lib/middleware/websiteResolver.ts<br/>1. Redis website:resolve:<alias><br/>2. DB websites + website_domains<br/>3. fetchWebsiteModulesCache()<br/>4. fetchWebsiteAcademicConfigCache()"]
    ApiRoute --> Resolver
    Resolver --> DB[("PostgreSQL (pg Pool)<br/>All tenant queries scoped<br/>by WHERE website_id = $1")]
    Resolver --> Redis[("Aiven Redis / Valkey (TLS)<br/>Modules, Academic Config,<br/>Themes, Pages, Sessions, API Cache")]
    AppLayout --> Provider["TenantWebsiteProvider<br/>CSS vars: --primary, --secondary,<br/>fonts, settings, module allowances"]
    Provider --> Panels["8 Route Groups:<br/>(home) | (auth) | (admins) | (teacher)<br/>(officer) | (student) | (applicant) | (learner)"]
```

### Key Routing Rules (`src/proxy.ts`)
- **Multi-mode Tenant Resolution:**
  1. **Custom domain / Subdomain** (`getWebsiteDomain(request)`): rewrites `/` → `/${tenantDomain}`, `/api/*` → `/api/${tenantDomain}/*` (skipping platform namespaces `/api/webhooks`, `/api/home`, `/api/developer`, `/api/creator`, `/api/auth`, `/api/payment`, `/api/seed`).
  2. **Path-based slug** (`/${slug}/...` when first segment is not in `PLATFORM_RESERVED`).
  3. **Legacy prefix rewrite** (`/websites/:slug`, `/website/:slug`, `/webite/:slug` → `/${slug}`).
  4. **Alias rewrites:** `/officer-panel/*` → `/officer/*`, `/student-verify/*` → `/admin-panel/student-verify`, `/:tenant/admission/payment(/:id)` → `/:tenant/pay/admission-fees(/:id)` (`308`).
- **Header Sanitization:** Deletes any inbound `x-website-id` header before setting `x-website-domain` / `x-domain` and SSR appearance headers (`x-ssr-scope`, `x-ssr-theme`, `x-ssr-lang`).
- **Tenant-Scoped Cookies (`src/lib/middleware/tenantCookie.ts`):** Every panel uses a domain-prefixed cookie (`${domain}-admin`, `${domain}-teacher`, `${domain}-officer`, `${domain}-student`, `${domain}-learner`, `${domain}-applicant`) so sessions cannot bleed across institutions in the same browser.
- **Lifecycle Enforcement (`websiteResolver.ts` + `websiteLifecycle.ts`):**
  - Checks `subscriptions.status IN ('active', 'trailing')` + `grace_period` window + `websites.subscription_expires_at`.
  - Expired/inactive tenants automatically flip `is_maintenance_mode = TRUE` and `is_published = FALSE`.
  - Triggers `ensureLifecycleSynced()` lazily to expire subscriptions, expire `package_trials`, create post-trial unpaid `purchases`/`payments`, and send creator/developer notifications.

---

## 3. Database Architecture (`schema.psql` + `website_tables.psql`)

### 3.1 Platform Anchor (`psql/schema.psql` — 86 tables, 12 views)

The `[domain]` ecosystem connects to the SaaS platform through **6 core anchor chains**:

| Platform Domain | Key Tables | Role in `[domain]` |
| --- | --- | --- |
| **Platform RBAC & Developers** | `modules`, `developer_roles`, `developers`, `developer_role_permissions`, `developer_login_sessions`, `developer_login_activities`, `developer_activity_logs`, `developer_ids`, `system_developer_id_templates` | Manages platform super-admins who verify institutions, curate themes/templates, and inspect tenants |
| **Creators & Tenant Master** | `creators`, `creator_login_sessions`, `creator_login_activities`, `websites`, `website_domains`, `website_information` | **One `websites` row = one `[domain]` tenant.** `website_domains` stores verified subdomains & custom domains (`CNAME -> domains.cricen.com`) |
| **Packages, Quotas & Add-ons** | `packages`, `package_features`, `website_control_modules`, `package_control_modules`, `addon_packages`, `subscriptions`, `package_trials`, `website_credit_ledger` | Controls **panel flags** (`is_available_*_panel`), **numeric limits** (`max_students`, `max_teachers`, `max_admins`, `max_officers`, `max_storage_mb`, `max_courses`, `monthly_sms_limit`, `monthly_mail_limit`), and **allowed admin control modules** |
| **Platform Billing & Equity** | `currencies`, `promos`, `promo_usages`, `purchases`, `purchase_items`, `payments`, `payment_transactions`, `wishlists`, `platform_balances`, `cashflows`, `shareholders`, `withdraws`, `share_classes`, `shares`, `investments`, `share_transfers`, `dividend_declarations`, `expenses`, `expense_transactions` | Handles SaaS subscription billing (completely isolated from tenant student/fee ledgers) |
| **Communications & Theme Templates** | `platform_email_themes`, `platform_sms_themes`, `sms_logs`, `email_logs`, `custom_emails`, `otp_dispatch_logs`, `contact_update_verifications`, `developer_notifications`, `creator_notifications`, `admin_notifications` | Supplies developer-curated email/SMS themes and audit logs; `admin_notifications` carries `website_id` |
| **Marketing, Security & Ops** | `security_rate_limits`, `security_attack_logs`, `subscribers`, `blogs`, `blog_images`, `contacts`, `reviews`, `policies`, `faq`, `updates`, `creator_updates`, `tutorials`, `reports`, `supports`, `support_messages`, `support_images`, `live_chats`, `live_chat_messages`, `internal_chats`, `chat_participants`, `chat_messages`, `chat_images`, `developer_tasks`, `task_comments`, `notices`, `meta_conversations`, `meta_messages`, `leads`, `payrolls`, `developer_payrolls`, `payroll_payments`, `allowed_modules`, `career`, `career_application` | Platform growth, helpdesk, internal chat, security rate-limiting, and attack logging |

**Platform Compatibility Views (12):** `module_permissions`, `creator_login_session`, `currency`, `payment_transaction`, `wishlist`, `subscription`, `live_chat`, `live_chat_message`, `tasks`, `facebook_messages`, `instagram_messages`, `whatsapp_messages`.

---

### 3.2 Tenant Schema (`psql/website_tables.psql` — 259 tables, 14 views)

Every tenant record is strictly partitioned by `website_id BIGINT NOT NULL REFERENCES websites(id) ON DELETE CASCADE` (**244 of 259 tables**).

#### The 15 Tables Intentionally Without `website_id`
1. **10 System Print Templates (`system_*_templates`):** `system_student_id_templates`, `system_teacher_id_templates`, `system_officer_id_templates`, `system_student_tc_templates`, `system_student_testimonial_templates`, `system_student_certificate_templates`, `system_payment_receipt_templates`, `system_poster_templates`, `system_admit_card_templates`, `system_club_member_card_templates` (plus `system_developer_id_templates` in `schema.psql`).
2. **4 Base Theme Tables:** `website_themes`, `themes_pages`, `website_theme_images`, `theme_files` (developer-curated master themes cloned into tenant `custom_themes` / `custom_pages` / `custom_theme_files`).
3. **1 Global Gateway Catalog:** `website_payment_gateways` (registry of supported gateway providers).

#### Complete Tenant Table Breakdown by Functional Domain

| Domain | Count | Tables |
| --- | :---: | --- |
| **1. Tenant Admins & RBAC** | 10 | `website_admins`, `website_admin_pay_scale`, `website_admin_experiences`, `website_modules_permissions`, `admin_sessions`, `website_admin_login_activities`, `website_admin_salaries`, `website_admin_salary_payments`, `website_admin_attendance`, `website_admin_leaves` |
| **2. Academic Hierarchy & Schedule** | 13 | `website_academic_configs`, `website_departments`, `website_department_information`, `website_sessions`, `website_classes`, `website_class_information`, `website_sections`, `website_semesters`, `website_subjects`, `website_academic_subject`, `website_days`, `website_periods`, `website_routines` |
| **3. Teachers & Academic Heads** | 9 | `website_teacher_designation`, `website_teachers`, `website_academic_head`, `website_teacher_academics`, `website_teacher_login_activities`, `website_teacher_login_sessions`, `website_teacher_qualifications`, `website_teacher_attendance`, `website_teacher_settings` |
| **4. Officers & RBAC** | 3 | `website_officers`, `website_officer_permissions`, `website_officer_login_sessions` |
| **5. Teacher & Officer Payroll** | 6 | `website_teacher_payrolls`, `website_teacher_salaries`, `website_teacher_salary_payments`, `website_officer_payrolls`, `website_officer_salaries`, `website_officer_salary_payments` |
| **6. Students, Lifecycle & Exits** | 13 | `website_students`, `website_student_info`, `website_student_addresses`, `website_student_guardians`, `website_student_pictures`, `website_student_signatures`, `website_student_attendances`, `website_student_login_activities`, `website_student_login_sessions`, `website_student_promotions`, `website_subject_registrations`, `website_student_exits`, `website_alumni_records` |
| **7. Guardians / Parents** *(DB Ready)* | 2 | `website_parents`, `website_parent_student_links` |
| **8. Admissions & Applicants** | 14 | `website_applicant_accounts`, `website_applicant_sessions`, `website_admissions`, `website_admission_exams`, `website_admission_exam_subjects`, `website_admission_fees`, `website_admission_applicants`, `website_admission_applicant_info`, `website_admission_applicant_guardians`, `website_admission_applicant_addresses`, `website_admission_applicant_images`, `website_admission_fee_payments`, `website_admission_exam_marks`, `website_admission_results` |
| **9. Exams, Marks, Results & CBT** | 17 | `website_exam_grades`, `website_exams`, `website_exam_scopes`, `website_exam_subjects`, `website_exam_routines`, `website_exam_fees`, `website_exam_candidates`, `website_exam_candidate_subjects`, `website_exam_fee_payments`, `website_student_exam_marks`, `website_student_exam_results`, `website_exam_mark_sheet`, `website_exam_papers`, `website_questions`, `website_question_options`, `website_exam_attempts`, `website_exam_proctor_logs` |
| **10. Classrooms (In-Campus LMS)** | 7 | `website_classrooms`, `website_classroom_topics`, `website_classroom_syllabus`, `website_classroom_assignments`, `website_classroom_assignment_submissions`, `website_classroom_lectures`, `website_classroom_notes` |
| **11. Public Courses / LMS & Learners** | 24 | `website_courses`, `website_course_modules`, `website_course_lessons`, `website_video_assets`, `website_live_classes`, `website_lesson_progress`, `website_course_instructors`, `website_course_discounts`, `website_course_learners`, `website_course_learner_sessions`, `website_course_enrollments`, `website_learner_card_templates`, `website_learner_cards`, `website_course_payments`, `website_course_payment_transactions`, `website_course_contents`, `website_course_playlists`, `website_course_videos`, `website_course_files`, `website_course_content_progress`, `website_course_discussions`, `website_course_topics`, `course_topic_mentor`, `website_course_periods` |
| **12. Hostels** | 8 | `website_hostels`, `website_hostel_rooms`, `website_hostel_seats`, `website_hostel_admission_fees`, `website_hostel_fees`, `website_hostel_allocations`, `website_hostel_applications`, `website_hostel_fee_payments` |
| **13. Library & Circulation** | 9 | `website_book_category`, `website_book_writers`, `website_book_publishers`, `website_book_shelves`, `website_books`, `website_book_teacher_issues`, `website_book_teacher_returns`, `website_book_student_issues`, `website_book_student_returns` |
| **14. Clubs & Events** | 10 | `website_clubs_category`, `website_clubs`, `website_club_notices`, `website_club_news`, `website_club_chats`, `website_club_chat_messages`, `website_student_club_members`, `website_events`, `website_events_applicants`, `website_events_interested` |
| **15. Finance, Fees, Gateways & Funds** | 27 | `website_currencies`, `website_payment_gateways`, `website_payment_gateway_accounts`, `website_funds`, `website_fund_source_assignments`, `website_fund_transactions`, `website_payment_purpose_assignments`, `website_payment_transactions`, `website_transaction_fee`, `website_merchant_payout_ledger`, `website_balance_withdraws`, `website_fee_trigger_configs`, `website_fee_heads`, `website_fee_structures`, `website_fee_waivers`, `website_student_invoices`, `website_student_invoice_items`, `website_student_ledgers`, `website_student_wallets`, `website_refund_requests`, `website_other_fees`, `website_other_fee_payments`, `website_education_fee_types`, `website_education_fees`, `website_education_fee_payments`, `website_academic_expenses`, `website_educational_expenses` |
| **16. Communications, Meta & Zoom** | 16 | `website_email_verifications`, `website_monthly_usages`, `website_sent_sms`, `website_sent_mails`, `website_communication_theme_settings`, `website_mailer_accounts`, `website_sms_accounts`, `website_communication_purpose_assignments`, `website_meta`, `website_meta_conversations`, `website_meta_messages`, `website_zoom_credentials`, `website_zoom_settings`, `website_contacts`, `website_contact_replies`, `website_notices` |
| **17. Institutional Profile & Content** | 16 | `website_abouts`, `website_missions`, `website_visions`, `website_milestons`, `website_insfrastructure`, `website_board_members`, `website_institution_heads`, `website_institution_board`, `website_histories`, `website_campus_data`, `website_facilities`, `website_awards`, `website_award_images`, `website_news`, `website_news_images`, `website_announcements` |
| **18. Themes & Visual Builder (GrapesJS)** | 12 | `website_themes`, `themes_pages`, `website_theme_images`, `custom_themes`, `custom_pages`, `theme_files`, `custom_theme_files`, `website_theme_styles`, `website_theme_navbars`, `website_theme_sidebars`, `website_theme_footers`, `website_theme_announcement_cards` |
| **19. Templates, ID Cards & Issued Docs** | 29 | 10 `system_*_templates` + 10 `website_*_templates` (`student_id`, `teacher_id`, `officer_id`, `student_tc`, `student_testimonial`, `student_certificate`, `payment_receipt`, `poster`, `admit_card`, `club_member_card`) + `website_class_student_id_templates`, `website_issued_documents`, `website_student_ids`, `website_teacher_ids`, `website_officer_ids`, `website_club_member_ids`, `website_student_tcs`, `website_student_certificates`, `website_student_testimonials` |
| **20. Transport, Inventory & Infra Ops** | 14 | `website_transport_routes`, `website_transport_vehicles`, `website_transport_allocations`, `website_inventory_items`, `website_inventory_suppliers`, `website_inventory_stocks`, `website_purchase_expenses`, `website_storage_usages`, `website_feature_flags`, `website_media_files`, `website_audit_logs`, `website_api_keys`, `website_webhook_events`, `website_background_jobs` |

**Tenant Compatibility Views (14):** `announcements`, `website_depart_information`, `website_depart_infomrtaion` *(typo alias)*, `website_designations`, `website_student`, `events`, `events_applicants`, `website_event_interests`, `website_events_interests`, `website_milestones`, `website_infrastructure`, `website_students_tcs`, `website_admit_card_templetes` *(typo alias)*, `system_admit_card_templetes` *(typo alias)*.

> **Schema Design Note:** `website_academic_configs` drives **dynamic academic hierarchy adaptation** per tenant across 5 presets (`DEPT_SESSION_SEC`, `DEPT_SEMESTER_SEC`, `CLASS_SEC`, `DEPT_CLASS_SEC`, `CUSTOM`) with customizable `labels` JSONB and `primary_col`, letting a single `[domain]` codebase serve Schools, Colleges, Universities, Madrasahs, and Coaching Centers seamlessly.

---

## 4. `[domain]` Panel & Route Architecture (`src/app/[domain]/` — 376 Pages)

### 4.1 Route Group Matrix

| Route Group | Base URL | Pages | Auth Cookie | Package Gate | Purpose |
| --- | --- | :---: | --- | --- | --- |
| **`(home)`** | `/:domain/*` | **1** catch-all (`[[...path]]/page.tsx`) | Public | `websites.status = 'active'` | Dynamic GrapesJS + modular storefront renderer (30+ routes: home, about, academic, teachers, notices, events, news, courses, admissions, clubs, hostels, pay, verify, etc.) |
| **`(auth)`** | `/:domain/auth/*` | **26** | Unauthenticated | Tenant active | Dedicated login, register, recovery, 2FA/verify & setup flows for **Admin, Teacher, Officer, Student, Applicant, Learner** |
| **`(admins)`** | `/:domain/admin-panel/*` | **227** | `${domain}-admin` | `is_available_admin_panel` + `package_control_modules` | Full institutional ERP: SIS, admissions, exams/CBT, attendance, routines, HR/payroll, fees/accounting/funds/withdraws, hostels, library, clubs, inventory, LMS courses, Meta/Zoom/SMS/Email, themes/page-builder, templates, audit |
| **`(officer)`** | `/:domain/officer/*` | **44** | `${domain}-officer` | `is_available_officer_panel` + `website_officer_permissions` | Finance & counter operations workstation: payment lists (admission/education/exam/hostel/other × list/paid/unpaid), fee config, funds/withdraws, library (6 pages), hostels, clubs, events, notices, courses, ID card |
| **`(teacher)`** | `/:domain/teacher/*` | **39** | `${domain}-teacher` | `is_available_teacher_panel` | Faculty workstation + **Academic Head** sub-panel (`academic-head/*`, 10 pages): classrooms, assignments, lectures, syllabus, attendance, marks, exams, live classes, LMS courses, clubs (4), hostels, library, leaves, salary, ID card |
| **`(student)`** | `/:domain/student/*` | **28** | `${domain}-student` | `is_available_student_panel` | Student portal: dashboard, attendance, routine, subjects, classrooms, assignments, materials, live classes, exams/results, fees/receipts, courses/chat, clubs (2), events, library, hostels, notices, ID card, certificates, TC, testimonial |
| **`(learner)`** | `/:domain/learner/*` | **6** | `${domain}-learner` | `is_available_learner_panel` + `is_course_allowed` | Public course buyer / external learner LMS portal: courses player, course chat, payments, learner card, profile |
| **`(applicant)`** | `/:domain/applicant/*` | **5** | `${domain}-applicant` | `is_available_applicant_panel` | Admission applicant portal: circulars, payments, admit cards, profile |

### 4.2 Detailed Breakdown of `(admins)` (227 Pages)
- **Institution & Content (24):** `about`, `institutional-*` (7), `board-members`, `institution-board`, `institution-head`, `histories`, `milestones`, `missions`, `visions`, `infrastructure`, `facilities`, `campus-data`, `announcements`, `events`, `news-*` (3), `awards-*` (3), `notices`, `contacts`, `alumni-*` (2).
- **Academic Setup (14):** `academic-year`, `academic-expenses`, `academic-subject`, `departments`, `department-head`, `department-information`, `class-setup`, `class-section`, `class-information`, `class-days`, `class-periods`, `class-routine`, `class-teacher`, `semesters`, `subjects`, `classrooms`.
- **Students & Lifecycle (26):** `student-registration`, `student-verify`, `student-data`, `student-basic-info`, `student-academic-info`, `student-address-info`, `student-guardian-data`, `student-images`, `student-delete`, `search-single-student`, `search-filtered-students`, `student-attendance-*` (6), `student-general-migration`, `student-merit-migration`, `student-exits`, `graduated-students`, `student-transferred`, `student-rusticated`, `student-drop-out`.
- **Teachers, Officers, Admins & Payroll (26):** `admins`, `admin-profile`, `admin-settings`, `teacher-*` (16 incl. designations, qualifications, attendance, payroll, IDs), `officer-*` (7 incl. payroll, IDs), `salary-*` (5), `management-payrolls`.
- **Admissions (9):** `admission-circulars`, `admission-circular-update`, `admission-applicants`, `admission-incomplete`, `admission-spam`/`spams`, `admission-exam-marks-upload`, `admission-exam-marks-process`, `admission-result`, `admission-enrollment`.
- **Exams & Results (14):** `exam-configuration`, `exam-grade`, `exam-list`, `exam-admit-cards`, `exam-admit-card-download`, `exam-attendance-list`, `exam-attendance-submit`, `exam-mark-input`, `exam-mark-update`, `exam-mark-sheet`, `exam-mark-sheet-download`, `exam-result-list`, `exam-result-process`, `exam-result-publish`.
- **Fees, Accounting, Payments & Finance (30):** `fee-accounting`, `fees-admissions`, `fees-courses`, `fees-education-configure`, `fees-education-make`, `fees-exam`, `fees-hostels`, `fees-others`, `payment-{admission,education,exam,hostels,other}-{list,paid,unpaid}` (15), `finance-counter`, `finance-funds`, `finance-withdraw`, `finance-withdraw-transactions`, `configure-payments`, `transaction-fee`, `transactions`, `educational-expenses`.
- **Hostels, Library, Clubs & Inventory (31):** `hostels-*` (8) + `management-hostels`; `library-*` (10, note typo duplicate `library-studnet-issue`) + `management-library`; `club-*` (9) + `management-club`; `inventory-*` (7, note typo duplicate `inverntory-transactions`) + `management-others`.
- **LMS / Courses (5):** `lms-courses`, `courses`, `course-contents`, `course-chat`, `course-payments`, `course-transactions`.
- **Templates & Identity Documents (21):** `student-id-card-*`, `teacher-id-card-*`, `officer-id-card-*`, `club-member-card-*`, `learner-cards`, `admit-card-templates`, `admission-admit-card-templates`, `certificate-templates`, `certificates`, `tc-templates`, `tc`, `testimonial-templates`, `testimonials`, `payment-receipt-templates`, `payment-receipt`, `templates/editor/[category]/[id]`.
- **Comms, Themes & System (14):** `page-builder`, `communication-themes`, `sms-balance`, `mail-balance`, `configure-meta`, `message-facebook`, `message-instagram`, `message-whatsapp`, `zoom-settings`, `modules`, `notifications`, `settings`, `system`, `[dashboard]`.

> **Minor Route Hygiene Findings:** Duplicate typo routes exist in `(admins)`: `admission-spam` + `admission-spams`, `library-student-issue` + `library-studnet-issue`, `inventory-transactions` + `inverntory-transactions`.

---

## 5. `/api/[domain]/*` Ecosystem Inventory (410 Routes)

| Namespace | Routes | Auth Mechanism | Redis Usage | Functional Scope |
| --- | :---: | --- | --- | --- |
| **`/api/[domain]/admin-panel/*`** | **169** | `verifyAdminModuleAccess`, `hasAdminModulePermission`, `verifyInstitutionAdminAccess`, `verifyAdminPaymentAccess`, `verifyHostelAdminAccess`, `verifyExamAccess`, `verifyLibraryAccess`, `verifyAdmissionAdminAccess`, `verifyStudentAdminAccess`, `verifyTeacherAdminAccess`, `verifyClubAdminAccess`, `verifyPayrollAdminAccess`, `verifyEducationFeeAccess` | Cache invalidations on mutations (`invalidateWebsiteCache`, `invalidateWebsiteThemeAndPagesCache`, `invalidateInstitutionCache`, `invalidateWebsitePurposeRoutingCache`, `invalidateWebsiteModulesCache`) | Complete CRUD for every ERP module listed in §4.2, plus `security-audit`, `tenant-quotas`, `usage`, `modules/control`, `parent-transport-inventory`, `page-builder`, `templates/*`, `cbt-exams`, `zoom`, `configure/meta`, `configure/payments/*`, `pay/*` |
| **`/api/[domain]/home/*`** | **83** | Public (tenant-scoped via `resolveWebsiteFromRequest`); `notices/[slug]/download` checks session for restricted notices; `pay/webhook` verifies gateway callback | **69 / 83** direct cache hits via `fetchFromRedisServer` (all payment/checkout/OTP/upload/chat/download endpoints excluded) | Public storefront API backing GrapesJS themes & modular pages: institution profile (`institution-info`, `about*`, `missions`, `visions`, `histories`, `milestones`, `infrastructure`, `facilities`, `campus-data`, `board-members`, `institution-heads`, `collaborations`), academics (`academic-config`, `academic-expenses`, `academic-subject*`, `classes*`, `departments*`, `class-info`, `department-info`, `designations`, `grades`, `stats`), bulletins (`notices*`, `news*`, `events*`, `awards*`, `announcements`, `gallery`, `alumni`, `faqs`, `policies`, `contact`), people (`teachers*`, `officers`), clubs (`clubs*`, `club-news*`), hostels, courses (`courses`, `courses/enroll`, `courses/chat`), admissions (`admissions*`, OTP, upload, lookup, admit-card, results), verification (`verify-student`, `public/verify/{id-card,tc,testimonial}`, `public/results`), payments (`pay/*`, `admission-fees*`, `education-fees`, `exam-fees`, `hostel-fees`, `create`, `validate`, `check`, `verify`, `callback`, `webhook`), `theme`, `website-settings`, `download-exe` |
| **`/api/[domain]/teacher/*`** | **52** | `getTeacherSession` + `verifyTeacherProvostAccess` + `createTeacherMaterialHandlers` + `academic-head` guard | Read-light session/profile | `login`/`logout`/`me`/`recovery`/`verify`/`verify-2fa`/`resend-2fa`, `dashboard`, `schedule`, `subjects`, `students-list`, `attendance*`, `exams`, `marks`, `lesson-plans`, `study-materials`, `leaves`, `salary`, `qualifications*`, `experiences`, `id-card`, `notices`, `library`, `live-classes`, `clubs`, `courses*`, `classrooms` + 6 nested sub-routes (`topics`, `syllabus`, `assignments`, `lectures`, `notes`), `hostels/*` (6), `academic-head/*` (10) |
| **`/api/[domain]/officer/*`** | **50** | `getOfficerSession` + `hasOfficerModulePermission` + payment/library/hostel guards | `invalidateWebsitePurposeRoutingCache` / `invalidateWebsiteCache` | `login`/`logout`/`me`/`recovery`/`verify`, `dashboard`, `id-card`, `notices`, `events*`, `clubs*`, `courses`, `admissions/fees`, `exams/{fees,meta,payments}`, `fees/education/*` (4), `fees/others`, `fee-accounting`, `finance/{counter,funds,withdraws}`, `configure/payments/*` (4), `pay/{create,check,verify}`, `transactions`, `hostels/*` (7), `library/*` (9) |
| **`/api/[domain]/student/*`** | **41** | `getStudentSession` (enforces `isActive`, `isVerified`, `website_id`) | Session cache in Redis | `login`/`logout`/`me`/`recovery`/`setup*` (3)/`verify-2fa`/`resend-2fa`, `dashboard`, `profile`, `attendance`, `routine`, `subjects`, `classrooms*`, `assignments`, `materials`, `live-classes`, `exams*` (`apply`, `attempt`), `admit-cards`, `results`, `fees*` (`pay`), `receipts`, `courses*` (`chat`), `clubs*` (`moderator`), `events`, `hostels`, `library`, `notices`, `id-card`, `cards`, `certificates`, `tc`, `testimonial`, `pay/create` |
| **`/api/[domain]/applicant/*`** | **8** | `requireApplicant` / `authenticateApplicant` | — | `auth`, `profile`, `circulars`, `apply`, `payments`, `pay/create`, `admit-card`, `results` |
| **`/api/[domain]/learner/*`** | **7** | `getLearnerSession` | — | `login`, `logout`, `me`, `recovery`, `courses`, `courses/chat`, `card` |

---

## 6. Cross-Cutting Subsystems & Shared Libraries (`src/lib/`)

1. **Dynamic Storefront & Theme Engine (`src/lib/themes/` + `src/lib/grapesjs/`):**
   - `src/app/[domain]/(home)/[[...path]]/page.tsx` supports **two modes** transparently:
     - **Modular HTML/CSS file themes** (`theme_files` / `custom_theme_files`, compiled via `templateEngine.ts` with allowlist `sanitizeHtml()` and `.cricen-theme-modular-page` CSS scoping).
     - **Native GrapesJS `{ gjs: true, html, css }` themes** (`website_themes` / `custom_themes` + `themes_pages` / `custom_pages` + chrome tables `website_theme_{navbars,sidebars,footers,announcement_cards}`).
   - Server-side prefetching via `dataBatchResolver.ts` + `dynamicDataBinder.ts` prevents client waterfalls.
   - Public Redis page cache via `fetchWebsitePageCache()`.
2. **Templates & Official Print Documents (`src/lib/templates/`):**
   - 10 tenant-clonable categories (`student_id`, `teacher_id`, `officer_id`, `student_tc`, `student_testimonial`, `student_certificate`, `payment_receipt`, `poster`, `admit_card`, `club_member_card`) + `developer_id` (platform-only).
   - Native GrapesJS docs with strict physical print dimensions (`CR80 86×54mm`, `A4 Landscape 297×210mm`, `A4 Portrait 210×297mm`), `{{exam_routine_table}}` auto-table support on admit cards, vector QR & barcode hydration, and **21 seeded templates per system table** (`1` demo + `20` simple presets).
3. **Multi-Tenant Payment Gateways & Finance (`src/lib/tenant-gateways/`, `src/lib/fees/`, `src/lib/database/paymentGateways.ts`):**
   - Supports per-website gateway accounts (`website_payment_gateway_accounts`) with AES-256-GCM encrypted credentials (`crypto.ts`, masked `'••••••••'` on reads).
   - Routes payments by purpose (`website_payment_purpose_assignments`) into funds (`website_funds`, `website_fund_source_assignments`).
   - Tracks counter collector settlements (`finance/counter`), merchant payout ledger (`website_merchant_payout_ledger`), and withdrawals (`website_balance_withdraws`).
   - All payment/checkout/webhook endpoints are strictly **excluded** from Redis response caching.
4. **Communications, Meta & Zoom (`src/lib/communications/`, `src/lib/meta/`, `src/lib/zoom/`):**
   - Per-website encrypted mailer (`platform_brevo`, `brevo`, `smtp`, `resend`, `sendgrid`, `mailgun`) & SMS accounts (`platform_zendsms`, `zendsms`, `bulksmsbd`, `sslwireless`, `twilio`, `custom_http`).
   - Event-driven routing via `website_communication_purpose_assignments` (`education_fee_due`, `attendance_report`, `hostel_fee`, `new_course_launch`, `absent_report`, `result`, `notice`, `exam`) with `auto`/`manual` modes and monthly quota tracking (`website_monthly_usages`).
   - Institutional Meta inbox (`website_meta*`: Facebook, Instagram, WhatsApp) and Zoom credentials (`website_zoom_credentials` / `website_zoom_settings`).
5. **Academic & Exam Engines (`src/lib/academic/`, `src/lib/exams/`, `src/lib/admissions/`, `src/lib/classrooms/`, `src/lib/hostels/`):**
   - `academicConfig.ts` normalizes the active hierarchy preset and filters public home routes (`isHomeAcademicPathAllowed`).
   - `examEngine.ts` handles exam scope eligibility (`website_exam_scopes`), candidate registrations, routines, marks, grading, and merit processing.
   - All file uploads (logos, photos, notice PDFs, assignment submissions) go through `src/lib/database/cloudinary.ts` (`resource_type: 'raw'` for PDFs with `%PDF-` magic-byte check & signed download URLs).
6. **Pure Aiven Redis Caching (`src/lib/redis/`):**
   - `redisClient.ts`: website modules, academic config, theme & pages, institution cache, panel session cache, rate limits.
   - `apiCache.ts`: `buildApiCacheKey()`, `fetchApiRedisCache()`, and non-blocking `SCAN`-based `invalidateApiRedisNamespace()`.

---

## 7. Concrete Issues & Architectural Findings Discovered

These findings were verified directly in the files read during this analysis (not assumed):

| Severity | Location | Finding | Recommended Fix |
| :---: | --- | --- | --- |
| **HIGH (Perf)** | [websiteResolver.ts](file:///d:/im/sii/src/lib/middleware/websiteResolver.ts#L71) vs [L577](file:///d:/im/sii/src/lib/middleware/websiteResolver.ts#L577) | **Silent 100% Redis Resolver Cache Miss:** `getCachedWebsiteFromRedis()` checks `parsed._resolverVersion !== 2`, while `fetchWebsiteFromDb()` writes `website._resolverVersion = 4`. Every request misses `website:resolve:*` and re-queries PostgreSQL for the website row. | Align both to a shared `const RESOLVER_CACHE_VERSION = 4` (and remove unused writes to `gResolver.__platformWebsiteCache` if Redis is the sole cache). |
| **HIGH (Security)** | [proxy.ts](file:///d:/im/sii/src/proxy.ts#L16), [admin.ts](file:///d:/im/sii/src/lib/middleware/admin.ts#L27), [creator.ts](file:///d:/im/sii/src/lib/middleware/creator.ts#L33), [developer.ts](file:///d:/im/sii/src/lib/middleware/developer.ts#L31), [learners.ts](file:///d:/im/sii/src/lib/middleware/learners.ts#L17), [officer.ts](file:///d:/im/sii/src/lib/middleware/officer.ts#L8), [teacher.ts](file:///d:/im/sii/src/lib/middleware/teacher.ts#L23) | **Hardcoded Fallback JWT Secrets:** All 7 files fall back to predictable string literals (`*_jwt_secret_key_2026`) if `JWT_SECRET` is missing; `officer.ts` even shares `'developer_superadmin_jwt_secret_key_2026'`. | Throw on startup in production when `JWT_SECRET` is unset, and derive role-scoped keys if separated secrets are desired. |
| **MEDIUM (Perf)** | [websiteResolver.ts](file:///d:/im/sii/src/lib/middleware/websiteResolver.ts#L118-L120) | **Blocking Redis `KEYS` Command:** `removeWebsiteFromRedis()` (when called with no identifier) uses `client.keys('website:resolve:*')` and `client.keys('website:aliases:*')`, which blocks Redis under scale. | Replace with cursor-based `client.scan(...)` matching [apiCache.ts](file:///d:/im/sii/src/lib/redis/apiCache.ts). |
| **LOW (Schema)** | `psql/website_tables.psql` | **Duplicate Section Numbers & Typo Table/View Names:** Section labels (`SECTION 14`, `15`, `16`, `17`) repeat; tables `website_milestons` and `website_insfrastructure` and alias views `website_depart_infomrtaion`, `website_admit_card_templetes`, `system_admit_card_templetes` retain legacy typos. | Keep views for backward compatibility, renumber comment sections chronologically, and avoid referencing typo views in new code. |
| **LOW (Schema)** | `psql/website_tables.psql` | **Dual Zoom Tables & Orphaned/Future Portal Tables:** Both `website_zoom_credentials` and `website_zoom_settings` exist; `website_parents` / `website_parent_student_links`, `website_transport_*`, `website_api_keys`, `website_webhook_events`, `website_background_jobs` exist in SQL without dedicated panel route groups yet (partially consolidated under `admin-panel/parent-transport-inventory`). | Consolidate Zoom settings into one canonical encrypted table and build dedicated `(parent)` / transport / API-key UIs only when prioritized. |
| **LOW (Routes)** | `src/app/[domain]/(admins)/admin-panel/` | **Duplicate Typo Admin Pages:** `admission-spam` + `admission-spams`, `library-student-issue` + `library-studnet-issue`, `inventory-transactions` + `inverntory-transactions`. | Redirect the typo paths to the canonical pages and remove duplicates. |
