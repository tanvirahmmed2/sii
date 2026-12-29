# Cricen Ltd — Course Management System (LMS) Ecosystem Guide

> **Purpose:** Standalone architectural and operational guide to the **Course Management System (LMS)** living inside `src/app/[domain]/**` and `src/app/api/[domain]/**`. For the **Institution Management System (Campus ERP)** that currently shares the same tenant database and infrastructure, see [INSTITUTION_ECOSYSTEM_GUIDE.md](file:///d:/im/sii/INSTITUTION_ECOSYSTEM_GUIDE.md).
> **Verified Against:** `psql/website_tables.psql` (**31** LMS tables out of **266** total, including all 7 newly added tables), `src/lib/courses/*`, `src/lib/middleware/course_auth.ts`, `src/lib/middleware/learners.ts`, `src/component/website/courses/*`, and all course API routes across `home`, `admin-panel`, `teacher`, `officer`, `student`, and `learner`.

---

## 1. Scope & Identity

The **Course Ecosystem (LMS)** is an online course selling, delivery, live Zoom mentorship, assessment, and certification platform hosted inside every tenant `[domain]` portal. It supports **both**:
- **Internal Institutional Students** (`website_students`, logging in via Student Portal)
- **External / Public Course Buyers** (`website_course_learners`, auto-provisioned at checkout with unique `enrollment_uid` and credentials email, logging in via Learner Portal)

### Ecosystem Scale
| Layer | Course LMS Footprint |
| --- | --- |
| **Database Tables** | **31** dedicated tables in `psql/website_tables.psql` (24 core + 7 extension tables added 2026-12-29) |
| **UI Pages** | **28** pages across `(admins)` (8), `(officer)` (3), `(teacher)` (4), `(student)` (4), `(learner)` (6), `(auth)/auth/learner/*` (3), plus public storefront catalog/checkout |
| **API Routes** | **13** route files spanning all **6** tenant namespaces (`home`, `admin-panel`, `teacher`, `officer`, `student`, `learner`) |
| **Shared Libraries** | [contentManager.ts](file:///d:/im/sii/src/lib/courses/contentManager.ts), [settlement.ts](file:///d:/im/sii/src/lib/courses/settlement.ts), [topicsAndPeriods.ts](file:///d:/im/sii/src/lib/courses/topicsAndPeriods.ts), [lmsExtensions.ts](file:///d:/im/sii/src/lib/courses/lmsExtensions.ts), [course_auth.ts](file:///d:/im/sii/src/lib/middleware/course_auth.ts), [learners.ts](file:///d:/im/sii/src/lib/middleware/learners.ts) |
| **Package Gates** | `is_course_allowed`, `max_courses`, `is_available_learner_panel` (enforced inside `websiteResolver.ts`, `course_auth.ts`, and `home/courses*`) |
| **Redis Namespace** | `fetchCoursesCache()` / `invalidateCoursesCache()` (public catalog & detail only — **never** enrollments, payments, or learner-specific state) |

---

## 2. Canonical Tracks (Duplicate Resolution)

Two historical parallel tracks existed in the schema. The system now enforces **one canonical source of truth** for each (keeping legacy tables intact for zero data loss):

| Concern | Canonical Track (Active) | Legacy Track (Preserved Only) |
| --- | --- | --- |
| **Curriculum & Progress** | `website_course_contents` → `website_course_content_progress` → recomputes `website_course_enrollments.progress_percent` | `website_course_modules` / `website_course_lessons` / `website_lesson_progress` *(nullable `learner_id` added for safe linkage)* |
| **Live Zoom Classes** | `website_course_periods` (linked to `website_course_topics` + `course_topic_mentor`) | `website_live_classes` *(still queried for backward compatibility & non-topic sessions, unified in player response)* |

---

## 3. Complete End-to-End LMS Lifecycle

```mermaid
flowchart TD
    Cat["1. Setup Categories & Course<br/>website_course_categories<br/>website_courses (price, audience, seat_limit)"] --> Assign["2. Assign Faculty & Discounts<br/>website_course_instructors<br/>website_course_discounts"]
    Assign --> Build["3. Build Curriculum (CourseContentStudio)<br/>Contents, Playlists, Videos (private/preview),<br/>Files, Topics, Mentors & Zoom Periods"]
    Build --> Catalog["4. Public Catalog (home/courses)<br/>Redis-cached · category/free/search filter<br/>Avg rating + is_preview text ONLY"]
    Catalog --> Enroll["5. Enroll & Checkout (home/courses/enroll)<br/>BEGIN -> FOR UPDATE website_courses<br/>Check seat_limit -> Server discount calc"]
    Enroll --> Acc["6. Resolve Account<br/>Existing Student / Existing Learner /<br/>Auto-create website_course_learners"]
    Acc --> Pay{"Free or Paid?"}
    Pay -- "Paid" --> Gw["Gateway / Cash Counter<br/>website_course_payments<br/>-> website_course_payment_transactions"]
    Gw --> Settle["finalizeCourseEnrollmentSettlement()<br/>Activate enrollment + email creds +<br/>credit website_funds"]
    Pay -- "Free / Waived" --> Settle
    Settle --> Player["7. CoursePlayerView (Student & Learner)<br/>Videos, Files, Progress %, Assignments,<br/>Zoom Join + Attendance Ping, Chat, Reviews"]
    Player --> Cert["8. Certificate & Verification<br/>Admin issues website_course_certificates<br/>SHA-256 hash · Public read-only verify API"]
```

---

## 4. Detailed Process Breakdown

### 4.1 Course Creation, Pricing & Publishing (Admin)
- Admin creates categories (`website_course_categories`, unique `slug` per `website_id`) and courses (`website_courses`) via `admin-panel/courses` + `admin-panel/courses/extensions`.
- Configures:
  - **Audience:** `'public'`, `'students'`, or `'both'` (enforced server-side on catalog & enroll).
  - **Pricing & Currency:** `currency_id`, `currency_code`, `price`, `is_free`, optional `seat_limit`, optional dedicated `payment_gateway_account_id`.
  - **Optional Academic Links:** nullable `category_id`, `subject_id`, `academic_subject_id`, `department_id`, `session_id`, `class_id`, `semester_id`.
  - **Package Limit Check:** Enforces `limits.maxCourses` on creation (`403` when cap reached).
  - **Instructors & Discounts:** `website_course_instructors` (primary/co-instructors) and `website_course_discounts` (`percentage` or `fixed`, optional `max_discount_amount`, `valid_from`/`valid_until`, `max_uses`, audience scope `'all' | 'public' | 'students'`).
- Every create/update/delete affecting catalog, categories, or reviews calls `invalidateCoursesCache(websiteId)`.

### 4.2 Content Authoring & Zoom Live Schedule (Admin & Teacher)
Both Admin (`admin-panel/courses`) and assigned Teachers (`teacher/courses`, strictly scoped to `instructor_id`, `website_course_instructors`, or `course_topic_mentor`) share [CourseContentStudio.tsx](file:///d:/im/sii/src/component/website/courses/CourseContentStudio.tsx):
- **Lessons (`website_course_contents`):** Ordered rich lessons with `content_type` (`lesson | video | file | mixed`), `is_preview` flag (only preview text body is exposed publicly), and `is_published`.
- **Playlists & Secure Videos (`website_course_playlists`, `website_course_videos`):**
  - Supports `youtube`, `youtube_playlist`, `vimeo`, `cloudinary`, `hls`, `url`.
  - `buildSecureVideoForViewer()` strips raw private URLs (`is_private = TRUE`) for non-host viewers and serves `youtube-nocookie.com` / `player.vimeo.com?dnt=1` embeds or direct stream URLs.
- **Files (`website_course_files`):** Uploaded attachments (Cloudinary) linked to course/lesson.
- **Topics, Mentors & Zoom Periods (`website_course_topics`, `course_topic_mentor`, `website_course_periods`):**
  - Admin creates topics and assigns topic mentors (`course_topic_mentor`).
  - Admin or assigned mentor creates Zoom live periods via `createCoursePeriodWithZoom()` (calling `src/lib/zoom/service.ts` with tenant Zoom credentials). Host `zoom_start_url` and `zoom_password` are **strictly stripped** (`includeHostUrls: false`) for students/learners.
- **5 New Studio Tabs ([CourseExtensionsStudioPanel.tsx](file:///d:/im/sii/src/component/website/courses/CourseExtensionsStudioPanel.tsx)):**
  1. **Assignments & Grading** (`website_course_assignments` + `website_course_assignment_submissions`)
  2. **Announcements** (`website_course_announcements` with `is_pinned`)
  3. **Reviews** (`website_course_reviews` — Admin can approve/hide/delete; Teachers read-only)
  4. **Live Attendance** (`website_live_class_attendance` — joined/left/duration minutes)
  5. **Certificates** (`website_course_certificates` — Admin issues/revokes/copies verify URL; Teachers read-only)

### 4.3 Public Catalog & Redis Caching (`GET /api/[domain]/home/courses`)
- Filters by `category_id`, `category_slug`, `free` (`true`/`false`), `search`, `sort`, `limit`/`offset`, and viewer `audience` (`public` vs verified `student`).
- Returns `categories`, `seats_remaining`, `lessons_count`, `enrolled_count`, `avg_rating`, `review_count`, approved `reviews` (display name only), and syllabus outline with `is_preview = TRUE` text bodies only (**zero** paid video/file URLs leaked).
- Cached in Aiven Redis via `fetchCoursesCache(websiteId, key, fn, ttl)` (`90s` detail, `120s` catalog). Viewer-specific `existingEnrollment` / `myEnrollments` are always fetched live outside the cache.

### 4.4 Transactional Enrollment, Seat Locking & Settlement (`POST /api/[domain]/home/courses/enroll`)
1. Opens a PostgreSQL transaction (`BEGIN`).
2. **Row-level Lock:** `SELECT * FROM website_courses WHERE id = $1 AND website_id = $2 AND is_published = TRUE FOR UPDATE` — prevents overselling seats under concurrent checkouts.
3. **Audience & Capacity Guard:** Rejects non-students on `'students'`-only courses (`403`); counts active/completed enrollments and rejects if `>= seat_limit` (`409`).
4. **Dual Account Linking:**
   - Verified student → links/creates a `website_course_learners` row with `student_id`.
   - Logged-in learner → uses existing `website_course_learners` row.
   - Guest buyer → checks email; rejects if linked to an existing institutional student account (must log into Student Portal); otherwise reuses guest learner or creates a new one with a random password (`crypto.randomBytes`).
5. **Server-Computed Pricing:** Re-validates `promo_code` via `validateCourseDiscountCode()` and computes `gross_amount`, `discount_amount`, `net_amount` strictly server-side (`calculateDiscountAmount()`). Client-supplied amounts are **ignored**.
6. **Settlement (`finalizeCourseEnrollmentSettlement()`):**
   - Records `website_course_payments` + `website_course_payment_transactions`.
   - Activates `website_course_enrollments` (`status = 'active'`).
   - Credits tenant fund account (`website_funds` via `creditWebsiteFundTx`) when applicable.
   - Emails login credentials to newly created external learners and dispatches admin notifications (`notifyAdminAllowed`).
   - Invalidates public `courses` Redis cache.

### 4.5 Course Player, Assessment, Reviews & Live Attendance
Both Student (`student/courses`) and Learner (`learner/courses`) render [CoursePlayerView.tsx](file:///d:/im/sii/src/component/website/courses/CoursePlayerView.tsx):
- **Strict Enrollment Gate:** Every GET/POST requires `status IN ('active', 'completed')` matching `learner_id` or `student_id` within `website_id`. Pending-payment enrollments receive `{ locked: true }`.
- **Progress Tracking:** Checking off a lesson writes `website_course_content_progress` and atomically runs `recomputeCourseEnrollmentProgress()` to update `website_course_enrollments.progress_percent` and auto-transition `status` to `'completed'` at `100%`.
- **Assignments ([CourseExtensionsPlayerPanel.tsx](file:///d:/im/sii/src/component/website/courses/CourseExtensionsPlayerPanel.tsx)):** Submit/update `submission_text` or safe `file_url`; auto-marks `'late'` past `due_date`; displays marks and teacher feedback once graded.
- **Announcements, Reviews & Chat:** Read pinned announcements; submit/update 1–5 star reviews (invalidates public Redis catalog cache); participate in course discussion chat (`website_course_discussions` via `resolveCourseChatActor()`).
- **Live Zoom Attendance:** Clicking **Join Live** on a scheduled/live period opens the sanitized `zoom_join_url` and fires `ping_attendance` into `website_live_class_attendance`.

### 4.6 Certificates, Learner Cards & Public Verification
- **Course Certificates (`website_course_certificates`):** Admin issues a unique `certificate_no` (`CCERT-YYYY-XXXXXX`) + SHA-256 `verification_hash` tied to an active/completed enrollment. Can be revoked/restored without deletion.
- **Public Verification (`GET /api/[domain]/home/courses/certificates/verify`):** Read-only lookup by `certificate_no` or `verification_hash` returning **only** `certificate_no`, `verification_hash`, `recipient_name`, `course_title`, `course_slug`, `course_level`, `issue_date`, `status`, `institution_name`, and `institution_logo` (zero email/phone/PII).
- **Learner ID Cards (`website_learner_card_templates`, `website_learner_cards`):** Admin issues physical/digital CR80 cards for external learners; learners view their card at `/:domain/learner/card`.

---

## 5. Complete LMS Database Inventory (31 Tables)

| Group | Count | Tables |
| --- | :---: | --- |
| **Core Catalog & Categories** | 2 | `website_courses`, `website_course_categories` *(new)* |
| **Faculty & Discounts** | 2 | `website_course_instructors`, `website_course_discounts` |
| **Learners & Sessions** | 2 | `website_course_learners`, `website_course_learner_sessions` |
| **Enrollments & Payments** | 3 | `website_course_enrollments`, `website_course_payments`, `website_course_payment_transactions` |
| **Canonical Content & Progress** | 5 | `website_course_contents`, `website_course_playlists`, `website_course_videos`, `website_course_files`, `website_course_content_progress` |
| **Canonical Live Zoom & Attendance** | 4 | `website_course_topics`, `course_topic_mentor`, `website_course_periods`, `website_live_class_attendance` *(new)* |
| **Assignments, Reviews & Comms** | 5 | `website_course_assignments` *(new)*, `website_course_assignment_submissions` *(new)*, `website_course_reviews` *(new)*, `website_course_announcements` *(new)*, `website_course_discussions` |
| **Certificates & Learner Cards** | 3 | `website_course_certificates` *(new)*, `website_learner_card_templates`, `website_learner_cards` |
| **Legacy Compatibility Track** | 5 | `website_course_modules`, `website_course_lessons`, `website_video_assets`, `website_live_classes`, `website_lesson_progress` *(+ nullable `learner_id`)* |

*(Total = **31** tables — every table carries `website_id BIGINT NOT NULL REFERENCES websites(id) ON DELETE CASCADE`.)*

---

## 6. Course API Route Matrix

| Namespace | Routes | Guard / Scope |
| --- | --- | --- |
| **Public (`home`)** | `home/courses`, `home/courses/enroll`, `home/courses/chat`, `home/courses/certificates/verify` | Tenant-resolved; Redis-cached catalog/detail; `FOR UPDATE` transactional enroll; read-only non-PII cert verify |
| **Admin (`admin-panel`)** | `admin-panel/courses`, `admin-panel/courses/extensions`, `admin-panel/lms-courses`, `admin-panel/learner-cards` | `verifyCourseAdminAccess` (`lms`/`courses`/`fees-courses` RBAC + `is_course_allowed`) |
| **Teacher (`teacher`)** | `teacher/courses`, `teacher/courses/extensions`, `teacher/courses/chat`, `teacher/live-classes` | `getTeacherSession` + `instructor_id` / `website_course_instructors` / `course_topic_mentor` |
| **Officer (`officer`)** | `officer/courses` | `getOfficerSession` + officer/accounts permission |
| **Student (`student`)** | `student/courses`, `student/courses/extensions`, `student/courses/chat`, `student/live-classes` | `getStudentSession` (`isActive`, `isVerified`) + active enrollment check |
| **Learner (`learner`)** | `learner/login`, `learner/logout`, `learner/me`, `learner/recovery`, `learner/courses`, `learner/courses/extensions`, `learner/courses/chat`, `learner/card` | `getLearnerSession` (`${domain}-learner` cookie) + active enrollment check |

---

## 7. Security & Separation Boundary Checklist

### Enforced Security Invariants
- Every query is parameterized (`$1, $2`) and scoped by `website_id`.
- Paid video URLs, files, discussions, assignments, and Zoom join URLs require active/completed enrollment; host `zoom_start_url` / `zoom_password` are never returned to students/learners.
- Prices, discounts, and seat availability are computed strictly inside a locked PostgreSQL transaction — client-sent totals are never trusted.
- Certificate verification exposes zero private learner email/phone/ID numbers.
- Redis caches only public catalog/detail responses and is invalidated on every admin/teacher/review mutation.

### Exact Coupling Points to Decouple If Extracting LMS Into Its Own Product
1. **Identity:** Replace optional FKs to `website_students`, `website_teachers`, and `website_admins` with standalone LMS users/roles (or an SSO/OAuth bridge).
2. **Academic Tags:** Remove optional FKs on `website_courses` (`subject_id`, `academic_subject_id`, `department_id`, `session_id`, `class_id`, `semester_id`) in favor of `website_course_categories` only.
3. **Billing:** Extract `website_currencies`, gateway accounts (`website_payment_gateway_accounts`), and fund routing (`website_funds`) behind a shared billing service or LMS-owned tables.
4. **Zoom & Email/SMS:** Consume platform Zoom/mailer/SMS services via an internal API instead of reading `website_zoom_*` / `website_mailer_accounts` directly.
5. **UI Shell:** Split `src/component/website/courses/*` and `(learner)` out of `src/app/[domain]/` into a dedicated LMS app/subdomain route group.
