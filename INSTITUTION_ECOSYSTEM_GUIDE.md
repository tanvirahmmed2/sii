# Cricen Ltd — Institution Management System (Campus ERP) Ecosystem Guide

> **Purpose:** Standalone architectural and operational guide to the **Institution Management System (Campus ERP)** living inside `src/app/[domain]/**` and `src/app/api/[domain]/**`. For the **Course Management System (LMS)** that currently shares the same tenant database and auth layer, see [COURSE_ECOSYSTEM_GUIDE.md](file:///d:/im/sii/COURSE_ECOSYSTEM_GUIDE.md).
> **Verified Against:** `psql/schema.psql` (**86** platform tables), `psql/website_tables.psql` (**235** Institution tables out of **266** total), `src/proxy.ts`, `src/lib/middleware/*`, `src/app/[domain]/**`, and `src/app/api/[domain]/**`.

---

## 1. Scope & Identity

The **Institution Ecosystem** is a full multi-tenant Campus ERP designed for **Schools, Colleges, Universities, Madrasahs, and Coaching Centers**. Every tenant (`[domain]`) maps to **one row in `websites`**, isolated in PostgreSQL via `website_id BIGINT NOT NULL REFERENCES websites(id) ON DELETE CASCADE` and cached in Aiven Redis/Valkey.

### Ecosystem Scale
| Layer | Institution ERP Footprint |
| --- | --- |
| **Database Tables** | **235** tables in `psql/website_tables.psql` (+ `websites` / `website_domains` / `subscriptions` / `packages` anchors in `psql/schema.psql`) |
| **UI Panels** | Public Storefront `(home)`, Auth `(auth)`, Admin ERP `(admins)` (~220 pages), Officer Workstation `(officer)` (~41 pages), Teacher + Academic Head `(teacher)` (~34 pages), Student Portal `(student)` (~24 pages), Applicant Portal `(applicant)` (5 pages) |
| **Auth Actors & Cookies** | `${domain}-admin`, `${domain}-teacher`, `${domain}-officer`, `${domain}-student`, `${domain}-applicant` (all signed via `resolveJwtSecret(role)` in [jwtSecret.ts](file:///d:/im/sii/src/lib/security/jwtSecret.ts)) |
| **Package Gates** | `is_available_admin_panel`, `is_available_officer_panel`, `is_available_teacher_panel`, `is_available_student_panel`, `is_available_applicant_panel`, `package_control_modules` |

---

## 2. High-Level Architecture

```mermaid
flowchart TD
    Visitor["Public / Portal Request<br/>(custom domain / subdomain / :slug)"] --> Proxy["src/proxy.ts<br/>Host check + x-website-id strip<br/>Rewrite to /:domain/* or /api/:domain/*"]
    Proxy --> Resolver["websiteResolver.ts<br/>Redis website:resolve:alias (v4)<br/>+ Modules + Academic Config"]
    Resolver --> Config["website_academic_configs<br/>Hierarchy preset + dynamic labels"]
    Config --> Storefront["Public Storefront (home)<br/>Modular HTML / Native GrapesJS<br/>+ 80+ /api/:domain/home/* endpoints"]
    Config --> Admin["Admin Panel (admins)<br/>ERP Configuration, SIS, HR,<br/>Exams, Fees, Themes, Templates"]
    Config --> Officer["Officer Panel (officer)<br/>Fee Counter, Funds, Withdraws,<br/>Library, Hostels, Clubs"]
    Config --> Teacher["Teacher Panel (teacher)<br/>Classrooms, Attendance, Marks,<br/>+ Academic Head (10 pages)"]
    Config --> Student["Student Panel (student)<br/>Routine, Classrooms, Results,<br/>Fees, Library, Hostels, IDs/TC"]
    Config --> Applicant["Applicant Panel (applicant)<br/>Circulars, Apply, Pay, Admit Card"]
```

---

## 3. Adaptive Academic Hierarchy (`website_academic_configs`)

A single codebase adapts to any institution type using `website_academic_configs` (one row per `website_id`, cached in Redis via `fetchWebsiteAcademicConfigCache`):

| Preset | Active Levels | Typical Institution |
| --- | --- | --- |
| `CLASS_SEC` | Session → Class → Section | Primary / High School |
| `DEPT_CLASS_SEC` | Department → Session → Class → Section | College (Science / Arts / Commerce) |
| `DEPT_SEMESTER_SEC` | Department → Semester → Section | University / Polytechnic |
| `DEPT_SESSION_SEC` | Department → Session → Section | Honors / Degree Program |
| `CUSTOM` | Admin-toggled combination + custom `labels` JSONB | Coaching / Vocational / Madrasah |

`isHomeAcademicPathAllowed()` enforces visibility on public storefront routes, and every admin/teacher/student module reads `labels` dynamically instead of hardcoding "Class" vs "Department".

---

## 4. Complete End-to-End Operational Processes

### 4.1 Tenant Onboarding & Configuration
1. **Creator** purchases a package (or trial) on Cricen → creates a `websites` row + subdomain in `website_domains` (`is_primary = TRUE`).
2. **Developer** verifies institutional documents (`website_information`) and optionally binds a verified custom domain (`CNAME → domains.cricen.com`).
3. **Tenant Super Admin** logs into `/:domain/auth/access/admin/login`, sets up:
   - Institution profile (`websites`, `website_abouts`, `website_missions`, `website_visions`, `website_histories`, `website_milestons`, `website_insfrastructure`, `website_facilities`, `website_campus_data`, `website_institution_heads`, `website_board_members`, `website_institution_board`).
   - Academic hierarchy (`website_academic_configs`), `website_departments`, `website_sessions`, `website_semesters`, `website_classes`, `website_sections`, `website_subjects`, `website_academic_subject`, `website_days`, `website_periods`.
   - Sub-admins & granular RBAC (`website_admins` + `website_modules_permissions` against `website_control_modules`).
   - Payment gateways (`website_payment_gateway_accounts`, AES-256-GCM encrypted) + fund accounts (`website_funds`) + purpose routing (`website_payment_purpose_assignments`).
   - Mailer/SMS accounts (`website_mailer_accounts`, `website_sms_accounts`) + event triggers (`website_communication_purpose_assignments`).

### 4.2 Admissions → Enrollment Lifecycle
```mermaid
flowchart LR
    A["Admin creates Circular<br/>website_admissions<br/>+ Exam & Fee configs"] --> B["Applicant registers<br/>website_applicant_accounts<br/>+ OTP verification"]
    B --> C["Submit Application<br/>website_admission_applicants<br/>+ info / guardian / addr / images"]
    C --> D{"Fee Paid?"}
    D -- "No" --> Spam["Isolated in<br/>admin-panel/admission-spam<br/>(Cash Clear / Remind / Delete)"]
    D -- "Yes (Gateway or Cash)" --> E["website_admission_fee_payments<br/>+ Issue Admit Card<br/>(exam_routine_table)"]
    E --> F["Exam Marks Upload & Process<br/>website_admission_exam_marks<br/>-> website_admission_results"]
    F --> G["Publish Merit List & Enroll<br/>Promotes to website_students<br/>+ info/guardian/addr/images"]
```
- **Strict isolation:** Unpaid applicants (`status = 'unpaid'`) are excluded from the main applicants desk and routed to canonical `admin-panel/admission-spam` (typo `admission-spams` now server-redirects).
- **Admit cards:** Public lookup (`GET /api/[domain]/home/admissions/admit-card`) and applicant portal render native GrapesJS admit card templates with `{{exam_routine_table}}` placed strictly **after** candidate details.

### 4.3 Daily Academics, Classrooms & Attendance
1. **Routines & Assignments:** Admin links teachers to classes (`website_teacher_academics`), subjects, days, and periods (`website_routines`).
2. **In-Campus Classrooms** *(distinct from public LMS courses!)*: Teachers operate `website_classrooms` → `website_classroom_topics`, `website_classroom_syllabus`, `website_classroom_assignments` + `website_classroom_assignment_submissions`, `website_classroom_lectures`, `website_classroom_notes`.
3. **Attendance:** Daily/monthly/yearly attendance tracked separately for **Students** (`website_student_attendances`), **Teachers** (`website_teacher_attendance`), and **Admins** (`website_admin_attendance`), with leave records (`website_admin_leaves`).
4. **Academic Head Sub-Panel (`teacher/academic-head/*`, 10 pages):** Designated teachers in `website_academic_head` gain scoped oversight of admissions, announcements, classrooms, enrollment, exams, overview, payments, results, routines, and students.

### 4.4 Exams, CBT, Marks, Results & Promotions
1. **Setup:** `website_exam_grades` + `website_exams` + `website_exam_scopes` (eligibility by department/class/session/semester) + `website_exam_subjects` + `website_exam_routines` + `website_exam_fees`.
2. **Registration & Admit Cards:** Eligible students apply (`website_exam_candidates`, `website_exam_candidate_subjects`), pay exam fees (`website_exam_fee_payments`), and download admit cards.
3. **Optional CBT Mode:** `website_exam_papers` → `website_questions` → `website_question_options` → `website_exam_attempts` → `website_exam_proctor_logs`.
4. **Grading & Publish:** Teachers/admins enter marks (`website_student_exam_marks`), process GPA/grades (`website_student_exam_results`, `website_exam_mark_sheet`), and publish results to Student Portal & public lookup (`GET /api/[domain]/home/public/results`).
5. **Progression & Exits:** General/merit migrations (`website_student_promotions`), or exits (`website_student_exits`: graduated, transferred, rusticated, dropout) with configurable post-exit login limits and `website_alumni_records`.

### 4.5 Institutional Finance, Fees, Counter & Withdraws
- **Fee Domains (non-course):**
  1. **Education Fees:** `website_education_fee_types` → `website_education_fees` → `website_education_fee_payments` (auto/manual trigger via `website_fee_trigger_configs`).
  2. **Admission Fees:** `website_admission_fees` → `website_admission_fee_payments`.
  3. **Exam Fees:** `website_exam_fees` → `website_exam_fee_payments`.
  4. **Hostel Fees:** `website_hostel_admission_fees` / `website_hostel_fees` → `website_hostel_fee_payments`.
  5. **Other Fees:** `website_other_fees` → `website_other_fee_payments`.
  6. **Structured Billing/Wallet:** `website_fee_heads`, `website_fee_structures`, `website_fee_waivers`, `website_student_invoices`, `website_student_invoice_items`, `website_student_ledgers`, `website_student_wallets`, `website_refund_requests`.
- **Fund Routing & Ledger:** Payments route through `website_payment_purpose_assignments` into `website_funds` (`website_fund_transactions`), track collector ownership in `finance/counter`, compute institutional transaction fee rules (`website_transaction_fee`), and settle merchant payouts (`website_merchant_payout_ledger`) & withdrawals (`website_balance_withdraws`).
- **Expenses & Payroll:** Academic/educational expenses (`website_academic_expenses`, `website_educational_expenses`), inventory purchase expenses (`website_purchase_expenses`), and staff payroll (`website_{admin,teacher,officer}_salaries` + `*_salary_payments` + `*_payrolls`).
- **Zero Financial Caching:** Every payment, checkout, callback, validate, verify, and webhook endpoint bypasses Redis response caching.

### 4.6 Campus Operations Subsystems
- **Hostels (8 tables):** `website_hostels` → `website_hostel_rooms` → `website_hostel_seats` → `website_hostel_applications` → `website_hostel_allocations` + hostel fees/payments. Teacher provosts use `verifyTeacherProvostAccess`. Public `home/hostels` exposes capacity only (zero occupant PII).
- **Library (9 tables):** Catalog (`website_book_category`, `website_book_writers`, `website_book_publishers`, `website_book_shelves`, `website_books`) + Student & Teacher circulation (`website_book_{student,teacher}_{issues,returns}`). *(Canonical issue route: `admin-panel/library-student-issue`.)*
- **Clubs & Events (10 tables):** `website_clubs_category` → `website_clubs`, `website_club_notices`, `website_club_news`, `website_student_club_members`, `website_club_chats` + `website_club_chat_messages`, `website_club_member_ids`. Events: `website_events`, `website_events_applicants`, `website_events_interested`.
- **Inventory & Transport (7 tables):** `website_inventory_items`, `website_inventory_suppliers`, `website_inventory_stocks`, `website_purchase_expenses` *(canonical ledger: `admin-panel/inventory-transactions`)*; `website_transport_routes`, `website_transport_vehicles`, `website_transport_allocations`.
- **Communications, Meta & Zoom:** `website_notices` (with Cloudinary raw PDF preview/download), `website_announcements`, `website_news*`, `website_awards*`, `website_contacts*`, `website_meta*` (FB/IG/WA inbox), `website_monthly_usages` (quota enforcement), `website_sent_sms`, `website_sent_mails`, `website_zoom_credentials` / `website_zoom_settings`.

### 4.7 Storefront Themes & Print Templates
- **Storefront Themes (12 tables):** Base developer themes (`website_themes`, `themes_pages`, `theme_files`, `website_theme_images`) cloned into tenant `custom_themes`, `custom_pages`, `custom_theme_files`, plus chrome tables (`website_theme_{styles,navbars,sidebars,footers,announcement_cards}`). Rendered via native GrapesJS `0.23.9` (`sanitizeHtml` + `.gjs-render-scope`) or modular HTML engine (`.cricen-theme-modular-page`) with SSR prefetching (`dataBatchResolver.ts`) and Aiven Redis page cache.
- **Official Print Documents (28 tables):** 10 `system_*_templates` + 10 `website_*_templates` (`student_id`, `teacher_id`, `officer_id`, `student_tc`, `student_testimonial`, `student_certificate`, `payment_receipt`, `poster`, `admit_card`, `club_member_card`) + issued records (`website_student_ids`, `website_teacher_ids`, `website_officer_ids`, `website_club_member_ids`, `website_student_tcs`, `website_student_certificates`, `website_student_testimonials`, `website_issued_documents`). Strict physical sizes (`CR80 86×54mm`, `A4 297×210mm`, `A4 210×297mm`), QR/barcode hydration, and public read-only verification (`/api/[domain]/home/public/verify/{id-card,tc,testimonial}`).

---

## 5. Institution Ecosystem Table Inventory (235 Tables)

| Domain | Count | Tables |
| --- | :---: | --- |
| **Admins & RBAC** | 10 | `website_admins`, `website_admin_pay_scale`, `website_admin_experiences`, `website_modules_permissions`, `admin_sessions`, `website_admin_login_activities`, `website_admin_salaries`, `website_admin_salary_payments`, `website_admin_attendance`, `website_admin_leaves` |
| **Academic Structure & Routines** | 13 | `website_academic_configs`, `website_departments`, `website_department_information`, `website_sessions`, `website_classes`, `website_class_information`, `website_sections`, `website_semesters`, `website_subjects`, `website_academic_subject`, `website_days`, `website_periods`, `website_routines` |
| **Teachers & Academic Heads** | 9 | `website_teacher_designation`, `website_teachers`, `website_academic_head`, `website_teacher_academics`, `website_teacher_login_activities`, `website_teacher_login_sessions`, `website_teacher_qualifications`, `website_teacher_attendance`, `website_teacher_settings` |
| **Officers & RBAC** | 3 | `website_officers`, `website_officer_permissions`, `website_officer_login_sessions` |
| **Payroll** | 6 | `website_teacher_payrolls`, `website_teacher_salaries`, `website_teacher_salary_payments`, `website_officer_payrolls`, `website_officer_salaries`, `website_officer_salary_payments` |
| **Students, Parents & Alumni** | 15 | `website_students`, `website_student_info`, `website_student_addresses`, `website_student_guardians`, `website_student_pictures`, `website_student_signatures`, `website_student_attendances`, `website_student_login_activities`, `website_student_login_sessions`, `website_student_promotions`, `website_subject_registrations`, `website_student_exits`, `website_alumni_records`, `website_parents`, `website_parent_student_links` |
| **Admissions & Applicants** | 14 | `website_applicant_accounts`, `website_applicant_sessions`, `website_admissions`, `website_admission_exams`, `website_admission_exam_subjects`, `website_admission_fees`, `website_admission_applicants`, `website_admission_applicant_info`, `website_admission_applicant_guardians`, `website_admission_applicant_addresses`, `website_admission_applicant_images`, `website_admission_fee_payments`, `website_admission_exam_marks`, `website_admission_results` |
| **Exams, Results & CBT** | 17 | `website_exam_grades`, `website_exams`, `website_exam_scopes`, `website_exam_subjects`, `website_exam_routines`, `website_exam_fees`, `website_exam_candidates`, `website_exam_candidate_subjects`, `website_exam_fee_payments`, `website_student_exam_marks`, `website_student_exam_results`, `website_exam_mark_sheet`, `website_exam_papers`, `website_questions`, `website_question_options`, `website_exam_attempts`, `website_exam_proctor_logs` |
| **In-Campus Classrooms** | 7 | `website_classrooms`, `website_classroom_topics`, `website_classroom_syllabus`, `website_classroom_assignments`, `website_classroom_assignment_submissions`, `website_classroom_lectures`, `website_classroom_notes` |
| **Hostels** | 8 | `website_hostels`, `website_hostel_rooms`, `website_hostel_seats`, `website_hostel_admission_fees`, `website_hostel_fees`, `website_hostel_allocations`, `website_hostel_applications`, `website_hostel_fee_payments` |
| **Library** | 9 | `website_book_category`, `website_book_writers`, `website_book_publishers`, `website_book_shelves`, `website_books`, `website_book_teacher_issues`, `website_book_teacher_returns`, `website_book_student_issues`, `website_book_student_returns` |
| **Clubs & Events** | 10 | `website_clubs_category`, `website_clubs`, `website_club_notices`, `website_club_news`, `website_club_chats`, `website_club_chat_messages`, `website_student_club_members`, `website_events`, `website_events_applicants`, `website_events_interested` |
| **Finance, Fees & Gateways** | 27 | `website_currencies`, `website_payment_gateways`, `website_payment_gateway_accounts`, `website_funds`, `website_fund_source_assignments`, `website_fund_transactions`, `website_payment_purpose_assignments`, `website_payment_transactions`, `website_transaction_fee`, `website_merchant_payout_ledger`, `website_balance_withdraws`, `website_fee_trigger_configs`, `website_fee_heads`, `website_fee_structures`, `website_fee_waivers`, `website_student_invoices`, `website_student_invoice_items`, `website_student_ledgers`, `website_student_wallets`, `website_refund_requests`, `website_other_fees`, `website_other_fee_payments`, `website_education_fee_types`, `website_education_fees`, `website_education_fee_payments`, `website_academic_expenses`, `website_educational_expenses` |
| **Comms, Meta, Zoom & Notices** | 16 | `website_email_verifications`, `website_monthly_usages`, `website_sent_sms`, `website_sent_mails`, `website_communication_theme_settings`, `website_mailer_accounts`, `website_sms_accounts`, `website_communication_purpose_assignments`, `website_meta`, `website_meta_conversations`, `website_meta_messages`, `website_zoom_credentials`, `website_zoom_settings`, `website_contacts`, `website_contact_replies`, `website_notices` |
| **Institution Profile & News** | 16 | `website_abouts`, `website_missions`, `website_visions`, `website_milestons`, `website_insfrastructure`, `website_board_members`, `website_institution_heads`, `website_institution_board`, `website_histories`, `website_campus_data`, `website_facilities`, `website_awards`, `website_award_images`, `website_news`, `website_news_images`, `website_announcements` |
| **Themes & Visual Builder** | 12 | `website_themes`, `themes_pages`, `website_theme_images`, `custom_themes`, `custom_pages`, `theme_files`, `custom_theme_files`, `website_theme_styles`, `website_theme_navbars`, `website_theme_sidebars`, `website_theme_footers`, `website_theme_announcement_cards` |
| **Templates, IDs & Issued Docs** | 29 | `10 system_*_templates`, `10 website_*_templates`, `website_class_student_id_templates`, `website_issued_documents`, `website_student_ids`, `website_teacher_ids`, `website_officer_ids`, `website_club_member_ids`, `website_student_tcs`, `website_student_certificates`, `website_student_testimonials` |
| **Transport, Inventory & Ops** | 14 | `website_transport_routes`, `website_transport_vehicles`, `website_transport_allocations`, `website_inventory_items`, `website_inventory_suppliers`, `website_inventory_stocks`, `website_purchase_expenses`, `website_storage_usages`, `website_feature_flags`, `website_media_files`, `website_audit_logs`, `website_api_keys`, `website_webhook_events`, `website_background_jobs` |

*(Total = **235** tables. Note: `website_classes`, `website_departments`, `website_subjects`, `website_teachers`, `website_students`, `website_admins`, `website_currencies`, `website_payment_gateway_accounts`, `website_funds`, `website_student_certificate_templates`, and `website_zoom_*` are **shared** with the Course LMS ecosystem — see §6.)*

---

## 6. Coupling Points With the Course LMS Ecosystem (For Future Separation)

If you ever split the Institution ERP and Course LMS into separate apps or databases, these are the **exact boundary dependencies**:

1. **Shared Identity Tables:** `website_admins`, `website_teachers` (course instructors & topic mentors), `website_students` (optional `student_id` FK on `website_course_learners`, `website_course_enrollments`, `website_course_certificates`, `website_course_payments`, `website_course_assignment_submissions`, `website_live_class_attendance`).
2. **Shared Academic Tags:** Optional nullable FKs from `website_courses` to `website_subjects`, `website_academic_subject`, `website_departments`, `website_sessions`, `website_classes`, `website_semesters`.
3. **Shared Finance & Gateways:** `website_currencies`, `website_payment_gateway_accounts`, `website_funds`, and `website_payment_purpose_assignments` (`purpose = 'course_fees'`).
4. **Shared Infra:** `website_zoom_credentials` / `website_zoom_settings`, `website_communication_purpose_assignments` (`purpose = 'new_course_launch'`), `website_student_certificate_templates`, and `websites` / `subscriptions` (`is_course_allowed`, `max_courses`, `is_available_learner_panel`).
5. **Shared UI Shells:** Admin, Officer, Teacher, and Student sidebars/layouts mount Course pages right alongside ERP pages under the same `/:domain/*` router and `src/component/website/courses/*`.
