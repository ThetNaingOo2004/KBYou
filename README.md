# KBYOU — Keep Bonding With You

> **Tagline:** *More Than Classmates*

KBYOU is a university community platform built for **Kasem Bundit University (KBU)** students, teachers, and staff to discover campus activities, register safely with atomic capacity management, and voluntarily find compatible activity buddies without exposing private comfort preferences or partner identities prior to mutual acceptance.

---

## 1. Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router v7, Lucide React
- **Backend & Auth:** Supabase Auth (email/password + verification + recovery), PostgreSQL 17, Supabase Storage (`kbyou-media`), PostgreSQL RLS, `SECURITY DEFINER` RPCs
- **Testing:** Vitest (unit tests), Node live Supabase E2E & security script, headless browser visual QA

---

## 2. Exact Commands to Run

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (already wired in .env for the connected project)
cp .env.example .env

# 3. Run Vite development server (http://localhost:5173/)
npm run dev

# 4. Run TypeScript typechecking & production build
npm run typecheck
npm run build

# 5. Run unit tests
npm run test
```

---

## 3. Supabase Connection & Database Setup

Environment variables in `.env` (never expose `service_role` keys in frontend code):

```env
VITE_SUPABASE_URL=https://zmgidlkifwamrtwkdqic.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable_anon_key>
```

Migrations in `supabase/migrations/` (already applied to the connected Supabase project `zmgidlkifwamrtwkdqic`):
1. `001_kbyou_schema.sql` — Tables, constraints, indexes, `handle_new_user()` trigger, and `kbyou-media` storage bucket
2. `002_kbyou_rls.sql` — Role helpers, privilege column protection trigger, and least-privilege RLS policies on all 12 tables + `storage.objects`
3. `003_kbyou_rpcs.sql` — All transactional business-logic RPCs
4. `004_kbyou_security_hardening.sql` — Trigger-synced `activities.joined_count` column and explicit `REVOKE EXECUTE` from `anon`
5. `005_fix_profile_trigger_security.sql` — Runs `protect_profile_privileged_columns` as `SECURITY INVOKER` so direct client tampering is rejected
6. `006_kbyou_chat_and_i18n.sql` — Adds `activities.title_th` for Thai titles and `activity_messages` group chat table + RLS + `send_activity_message` RPC
7. `007_remove_demo_real_photos_strict_chat.sql` — Removes demo wording across seeded rows, sets real photography URLs for all activity covers & profile avatars, and strictly enforces registered-only (`participations`) access in `can_access_activity_chat` and `activity_messages` RLS
8. `008_revoke_anon_chat_helper.sql` — Revokes `anon` execute privilege on `can_access_activity_chat`

Seed data: `supabase/seed.sql` (7 pre-confirmed community accounts with real portraits, 5 KBU clubs, 12 sample activities across all 8 categories with real cover photos).

Generated TypeScript database types: `src/types/database.types.ts` (via Supabase `generate_typescript_types`).

---

## 4. Quick Community Accounts (Password: `KbyouDemo!2026`)

Also accessible via **1-Click Demo Sign-In** on `/auth`:

| Label | Role / Member Type | Email |
| --- | --- | --- |
| Student 1 (Narin) | Student · Science & Tech | `demo.student1@kbyou.demo` |
| Student 2 (Maya) | Student · BBA Intl (EN/ZH) | `demo.student2@kbyou.demo` |
| Student 3 (Kenji) | Student · Engineering (EN/JA) | `demo.student3@kbyou.demo` |
| Student 4 (Pimchanok) | Student · Liberal Arts (TH/EN/KO) | `demo.student4@kbyou.demo` |
| Teacher (Aj. Somchai) | Teacher / Faculty Advisor | `demo.teacher@kbyou.demo` |
| Verified Organizer (Ploy) | Staff · `verified_organizer` | `demo.organizer@kbyou.demo` |
| Moderator / Admin (Tawan) | Staff · `moderator` + `admin` | `demo.admin@kbyou.demo` |

---

## 5. Database Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : triggers
    PROFILES ||--o{ USER_ROLES : has
    PROFILES ||--|| COMFORT_PREFS : owns_privately
    PROFILES ||--o| ORGANIZERS : applies_for
    CLUBS ||--o{ ORGANIZERS : affiliates
    PROFILES ||--o{ ACTIVITIES : hosts
    CLUBS ||--o{ ACTIVITIES : sponsors
    ACTIVITIES ||--o{ PARTICIPATIONS : tracks
    PROFILES ||--o{ PARTICIPATIONS : joins
    ACTIVITIES ||--o{ BUDDY_REQUESTS : queues
    PROFILES ||--o{ BUDDY_REQUESTS : requests
    ACTIVITIES ||--o{ BUDDY_MATCHES : pairs_within
    PROFILES ||--o{ BUDDY_MATCHES : paired_as_a_or_b
    PROFILES ||--o{ NOTIFICATIONS : receives
    PROFILES ||--o{ REPORTS : submits
    PROFILES ||--o{ BLOCKS : blocks
```

---

## 6. RPC Contract Reference

| RPC | Purpose | Auth & Guardrails | Returns |
| --- | --- | --- | --- |
| `create_activity(...)` | Publish upcoming activity | Authenticated, non-restricted, `starts_at > now()`, max 3 active (15 for verified organizer), `verified_club` requires verification | `{ ok, activity }` |
| `update_activity(...)` | Edit owned activity & notify attendees | Owner or moderator/admin; `capacity >= joined_count`; cannot edit hidden without mod | `{ ok, activity }` |
| `join_activity(p_activity_id, p_mode)` | Atomic registration | `FOR UPDATE` row lock on activity, prevents duplicates & over-capacity | `{ ok, participation, joined_count, capacity }` |
| `leave_activity(p_activity_id)` | Leave & clean up buddy state | Cancels active matches, re-queues partner, decrements `joined_count` | `{ ok, activity_id, joined_count }` |
| `request_buddy(p_activity_id)` | Enter queue & auto-pair | Requires participation, excludes blocked users & declined pairs, checks shared language | `{ ok, status }` |
| `respond_match(p_match_id, p_accept)` | Accept or decline pending match | Match participant only; mutual acceptance required before `confirmed` | `{ ok, status }` |
| `withdraw_buddy(p_activity_id)` | Withdraw request or cancel match | Re-queues partner if cancelling match and notifies partner | `{ ok, status }` |
| `get_my_buddy_status(p_activity_id?)` | Authorized buddy state readout | Returns `partner: null` & `meet_hint: null` until `status = 'confirmed'` | `BuddyStatusItem[]` |
| `report_content(p_target_type, p_target_id, p_reason)` | Report activity or user | Authenticated; prevents self-report & duplicate open reports | `{ ok, report }` |
| `block_user(p_blocked_id)` / `unblock_user(p_blocked_id)` | Block/unblock user | Cancels active matches between blocker & blocked | `{ ok, blocked_id }` |
| `moderate_activity(p_activity_id, p_action, p_reason)` | Hide/restore/feature/cancel | `is_admin_or_mod` required | `{ ok, activity }` |
| `mark_notification_read(p_notification_id?)` | Mark 1 or all read | Scoped strictly to `auth.uid()` | `{ ok, updated_count }` |
| `request_organizer_verification(...)` | Apply for club organizer badge | Creates/updates `'pending'` organizer application | `{ ok, organizer }` |
| `verify_organizer(p_organizer_id, p_decision, p_notes)` | Approve/reject/revoke organizer | `admin` role required; syncs `verified_organizer` role | `{ ok, organizer }` |
| `review_report(...)` / `set_user_restriction(...)` | Moderation governance | `is_admin_or_mod` required; prevents restricting self/admins | `{ ok, ... }` |

---

## 7. RLS Policy Summary

- **`profiles`:** Public `SELECT`; users can only `UPDATE` their own row; trigger blocks modifying `is_restricted`, `is_demo`, `kbu_email_verified`, `id`, `created_at`.
- **`user_roles`:** `SELECT` own roles or `is_admin_or_mod`; zero client `INSERT`/`UPDATE`/`DELETE` policies.
- **`comfort_prefs`:** Strictly `auth.uid() = user_id` for `SELECT`/`INSERT`/`UPDATE`. Never visible on public profiles.
- **`organizers`:** Public `SELECT` on `verified` organizers + own row + admins; clients can only `INSERT` `'pending'` requests; only `verify_organizer` RPC sets `'verified'`.
- **`activities`:** `SELECT` permitted for `published`/`cancelled`/`completed`, host, or `is_admin_or_mod`; all mutations via RPCs.
- **`participations`:** Authenticated `SELECT` filtered by `NOT is_blocked_between`; mutations only via `join_activity` / `leave_activity`.
- **`buddy_requests`:** `SELECT` strictly `auth.uid() = user_id`; mutations only via buddy RPCs.
- **`buddy_matches`:** Explicit `USING (false)` direct `SELECT` denial; all reads/writes exclusively via `get_my_buddy_status`, `request_buddy`, `respond_match`, `withdraw_buddy`.
- **`notifications`:** `SELECT`/`UPDATE` strictly `auth.uid() = user_id`; inserts only from server RPCs.
- **`reports`:** `SELECT` own reports or `is_admin_or_mod`; submissions via `report_content` RPC.
- **`blocks`:** `SELECT`/`DELETE` strictly `auth.uid() = blocker_id`; inserts via `block_user` RPC.

---

## 8. Authentication Notes & Known Limitations

- **University Email Domain:** KBU's institutional domain (`kbu.ac.th`) and student Microsoft 365 email format (`u{student_id}@ms.kbu.ac.th`) are automatically recognized with a `KBU Email Verified` badge. Non-KBU emails remain accepted so external testers and evaluators can register via Supabase Auth.
- **Email Confirmation:** Supabase project `mailer_autoconfirm` is `false`; newly registered real-email users receive a confirmation email (with a built-in Resend button on `/auth`), while the 7 synthetic demo accounts are pre-confirmed for immediate hackathon evaluation.
- **OAuth:** Google/Microsoft OAuth providers are currently disabled in the connected Supabase Auth settings, so Supabase email authentication is used cleanly without broken OAuth buttons.
- **Browser Push Notifications:** Persistent in-app notifications are fully implemented; browser Web Push / VAPID notifications were omitted in favor of reliability within the hackathon window.
