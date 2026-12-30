# SAT Management System — notes for Claude

Student portal for Mohamed Zayed's online SAT Math tutoring (Egyptian high-school students, Grades 10–12).
Live on Vercel from this repo's `main` branch. Back end: Supabase project `esgebnchiaqwmdbpdrdj` (free plan).

## How the owner works (follow these)
- **Show visual previews first** (desktop + phone, dark + light) and ask clear questions before any big or visual change. Small bug fixes can go straight ahead.
- **Never rebuild from scratch.** Always edit the live code in `index.html`.
- **Work on a branch, open a pull request, never push to `main`.** Then give him the PR link and the exact merge steps: *Merge pull request → Confirm merge → wait ~2 min → Ctrl + Shift + R*.
- **Speed and reliability matter most**, on phones especially. No heavy libraries; lazy-load anything big (html2pdf, SheetJS, the Arabic font).
- **Stay inside the Supabase free plan** (500 MB database). About 60 MB was used in Nov 2026, mostly the `app_data` table plus an 11 MB old payment-screenshot backup he chose to keep. Don't delete data without his explicit approval.
- He does **not** want to be forced to change passwords.
- Explain simply, step by step, with direct links. Spell out acronyms. If a question has a yes/no answer, start with "Yes" or "No".
- **Students must never see** other students' data, group sizes or the rate card.
- The repo is **public**: never commit secrets, passwords, student names or Zoom passcodes.

## Architecture
- **One file:** `index.html` (HTML + CSS + vanilla JavaScript, about 325 KB). Also `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`.
- supabase-js pinned at **2.119.2** (from jsdelivr).
- **Every table has row-level security on and no policies.** All reads and writes go through `SECURITY DEFINER` functions (RPCs) that take a login token `p_token`.
- **Custom auth:** `accounts` (bcrypt via pgcrypto), `auth_tokens` (14 days), `login_fails` (8 wrong tries → 15-minute lock). A trigger strips `pw`/`pass` from saved JSON.
- **Data store:** `app_data(key, value jsonb)`. Main keys: `students`, `teachers`, `classes` (groups), `sessions`, `lessonData`, `classProgress`, `sessRecords`, `payments`, `quizzes`, `quizData`, `extras`, `settings` (with `brand`: name, sub, tagline, accent, theme, wa).
- **Realtime:** the `_signal` trigger writes to the small `app_changes` table; clients re-fetch through RPCs (debounced, skipping their own echo). Falls back to 60 s polling.
- **Main RPCs:** `login`, `me`, `logout`, `change_password`, `app_load` / `app_load_v2` (filters everything per student), `app_save`, `pr_*` (payment requests), `bb_*` (Bluebook practice results), `report_data`, `report_for`, `report_link`, `report_public`, `login_activity`, `public_brand`, `parent_login`, `parent_view`, `parent_logout`. Helpers: `_my_rate`, `_group_rate`, `_paid`, `_lesson_allowed`, `_note_login`, `_profile`, `_sess`, `_staff`.
- **Payments:** `pay_requests` + `pay_request_images` (screenshots as compressed base64 JPEG). Students must pick a lesson from a list (`payLessonOpts`); only the teacher can use "General" (opens all lessons).

## Features (current)
- **Groups** (trial / temporary, max 8, own colour), rate card (2–3 students 550 EGP, 4–8 450 EGP; there's an overlapping "2–2" tier he may want fixed), per-student custom price.
- **Lessons unlock per group:** a lesson opens when the teacher marks it, or automatically once that group's session for it has started (Cairo time), and only if the student paid (`_paid`).
- **Attendance page:** Present / Late / Absent plus homework mark, autosave, menu badge and dashboard reminder. Homework import from a Google Sheets link (gviz CSV, saved per lesson), Excel/CSV file, or paste. Late counts as attended.
  - **Automatic attendance** (`autoAttend` in `js/classes.js`): once a session has started, a payment for that exact lesson marks the student Present (`auto:1` in `sessRecords`). Hand marks always win (`x:1` = cleared by hand); "General" payments and payments over 30 days before the session don't count; sessions before 5 Dec 2026 are untouched. Runs only on the teacher's login.
- **Money lock** (`money_lock` RPC, card in `js/settings.js`): with a code set, `app_load_v2` / `pr_*` send no payments, income, prices, fees or payment notifications until the code is typed on that device (`auth_tokens.money_ok`). `app_save` puts the hidden fields back, so a locked device can't erase them. New money fields must be added to both lists in SQL, and money UI needs class `m-only`. When he asks Claude to unlock it: run `select _money_lock_clear();` (removes the code).
- **Past students:** `students[].past` (date) marks a student who finished. They keep their group, payments, attendance and login, but are left out of enrolled counts, seats, attendance reminders and pick lists. Use `enrolled()` for "students now", `students` for lookups and history. Their old group's rate-card price still counts them (same as `_group_rate`).
- **Site search** (`js/search.js`, staff only): a round button beside every teacher page title and in the phone menu that stretches open into a search bar, also Ctrl/⌘ + K or `/`. Searches data already loaded (students by name, ID, own or parent phone; lessons, sessions, groups, quizzes, pages). Student results have a report download.
- **Homework deadline** = start of that group's next session.
- **Zoom automation:** the Supabase Edge Function `zoom-webhook` receives `recording.completed` and calls `zoom_recording()`. That matches the session by meeting ID + start time and saves `rec`, `recPass` and `recDur` on the session. The webhook secret is stored in table `private_settings` (key `zoom_webhook_secret`), never in code. The March group uses one recurring "no fixed time" Zoom meeting with automatic cloud recording.
- **Score predictor** (FlashSAT-like): College Board Practice Test 7 table + approved Bluebook results. The adaptive Module 2 part is an approximation, not official.
- **Parent report** PDF (EN/AR) via html2pdf + WhatsApp link + public link (`?report=TOKEN`).
- **Parent portal:** Parent tab on login uses the child's ID + password and creates a `parent_tokens` session that can only call `parent_view`. Shows a live report, siblings ("Add another child"), and the teacher's note (`students[].parentNote`).
- **Branding:** Σ-turned-M + Z-angles mark (glyphs from Noto Serif Display), animated loader, "Loading…" pill for slow RPCs, editorial-split login, light/dark switch, ambient-light borders.
- **Language:** EN / Arabic switch. **Stage 1 done** (login + parent page, right-to-left). **Stage 2 to do:** all student pages. **Stage 3 to do:** teacher pages. Strings live in `I18N` (`tr(key)`); `applyLang()` sets `dir`.

## Testing
- `node -e` syntax check of the inline script, then headless Chrome (playwright-core) against a copy of `index.html` with the supabase script swapped for a mock client.
- Real-database checks: run inside a `DO` block that ends with `raise exception 'RESULT ...'` so nothing is saved.

## Open items / ideas he hasn't decided on
- Arabic stages 2 and 3.
- Show "parent last viewed" (`accounts.parent_last_login_at`) on the Students page.
- Fix the rate-card overlap; delete the empty duplicate "March Group".
