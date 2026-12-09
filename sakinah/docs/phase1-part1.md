<div class="cover">
<div class="cover-mark"><svg width="60" height="60" viewBox="0 0 44 44" aria-hidden="true"><g fill="none" stroke="#c6a34a" stroke-width="1.1"><rect x="11.5" y="11.5" width="21" height="21" rx="1.5"/><rect x="11.5" y="11.5" width="21" height="21" rx="1.5" transform="rotate(45 22 22)"/></g><circle cx="22" cy="22" r="3" fill="#c6a34a"/></svg></div>
<p class="cover-kicker">Technical proposal</p>
<h1 class="cover-title">SAKINAH</h1>
<p class="cover-sub">Phase 1 &middot; Requirements Analysis and Technical Plan</p>
<div class="cover-rule"></div>
<table class="cover-meta">
<tr><th>Project</th><td>SAKINAH, a comprehensive Quranic and Islamic web platform</td></tr>
<tr><th>Document</th><td>SAK-ANL-001, version 1.0</td></tr>
<tr><th>Date</th><td>9 December 2026</td></tr>
<tr><th>Prepared for</th><td>Abdelwahab Atef</td></tr>
<tr><th>Status</th><td>For review and approval. No implementation starts before your sign-off.</td></tr>
<tr><th>Inputs</th><td>SAK-SRS-001 v1.0 (12 sections, FR-01 to FR-13, NFR-01 to NFR-07) and the engineering brief of 9 December 2026</td></tr>
</table>
<p class="cover-foot">Answer the nine questions in section 3.2 and Phase 1 begins.</p>
</div>


## Executive summary

SAKINAH is a bilingual, production-grade platform around the Quran: reading, recitation, tafsir, hadith, azkar, an Islamic image library, competitions with a leaderboard, user accounts with a dashboard, and a full admin area. Arabic is the primary language and the layout is RTL by default; English is a first-class second language, not a translation afterthought.

This document answers the eight items in your brief. Three things are worth reading first:

1. **The plan puts your priorities first.** The first release is ordered around the parts you said matter most: the ayat presented with a clear surah and ayah structure, the per-surah audio recitation, the hadith library and the image library, all inside a design system built before any feature screen. Competitions and the admin area come after, because they depend on accounts.
2. **The SRS puts hadith, azkar, tafsir and images in version 2.0, and competitions plus accounts in the MVP.** Your latest priority order is the opposite for hadith and images. I propose a re-sequenced roadmap (section 6) that follows your priority, and I need you to confirm the change (Q5 in section 3).
3. **Nine decisions need your answer.** Each one has a recommended default, so you can approve them in one line and we start. They are all in section 3.2. The most important is Q1: which English translation and which tafsir books we are allowed to publish, because both are copyrighted works and the choice has legal weight for a public platform.

---

## 1. Understanding of the project

### 1.1 What SAKINAH is

A public website, in Arabic and English, that brings the core Quranic and Islamic services into one place:

- The complete Quran in the Uthmanic script with full tashkeel, readable on a phone as comfortably as on a desktop, with a remembered reading position.
- Audio recitation, surah by surah, from a set of well-known reciters, with a player that behaves like a real media player.
- Supporting libraries: tafsir linked to verses, hadith arranged by collection and book with source and grade, azkar with counters, and a curated image library.
- A community layer: accounts, saved favourites, reading progress, competitions, submissions, review, ranking, a leaderboard and notifications.
- An admin area with role-based permissions, content review before publishing, and an audit log of administrative actions.

### 1.2 What "production-ready" means here

The brief rules out the usual shortcuts, and I agree with all of them. In practice this means:

- **No dead buttons.** Every control on screen either works or is not shown. Where a module is not built yet, it is labelled as not yet available rather than rendered as decoration.
- **No invented content.** Quranic text and hadith come from documented, licensed sources with a recorded origin, never from a model or a placeholder.
- **No fake data presented as real.** Sample content is confined to development seeds and is clearly labelled.
- **No claim of completion without evidence.** Each phase closes with what was built, what was verified, how to run it, and what remains open.
- **Security, accessibility, performance and responsiveness are requirements, not polish.**

### 1.3 What "done" looks like

The success criteria in the SRS are the acceptance bar, and I would add four measurable ones:

| Dimension | Target for v1.0 |
| --- | --- |
| Content accuracy | Quran text byte-identical to the source, checksummed on import, immutable at runtime, admin edits impossible by design |
| Performance | Largest Contentful Paint under 2.5 s on a mid-range phone over 4G; surah page interactive in under 3 s |
| Accessibility | WCAG 2.1 AA: contrast, keyboard operation, focus visibility, screen-reader labels on the player and the reader |
| Reliability | Backups with a tested restore path, structured logs with request IDs, a health endpoint, and error monitoring |

### 1.4 Guiding constraints

1. Arabic first. Every layout decision is made in RTL and then mirrored for LTR, not the other way round.
2. Religious content is verified content. It is separated from user-generated content at the database level, reviewed before publishing, and never edited in place.
3. User-submitted progress is a claim, not a fact. A competition result exists only after review; until then it has no effect on any ranking.
4. The look is a first-class deliverable. A design system (tokens, type scale, components, motion) is built and reviewed before feature screens are built on it.

---

## 2. Modules and features

Fifteen modules cover the whole SRS. The "Release" column follows your priority order, not the SRS version numbering; Q5 asks you to confirm that.

| # | Module | Main features | SRS refs | Release |
| --- | --- | --- | --- | --- |
| M01 | Platform shell and design system | Layout, header and footer, navigation, language switch, theme switch, error and empty states, loading states, toasts, modal system | FR-13 | R1 |
| M02 | Home page | Hero, verse of the day, continue-reading card, module entry points, reciter strip | 1.2, FR-08 | R1 |
| M03 | Quran reader | Surah index with search and filters, ayah view with tashkeel, juz and hizb navigation, verse numbering, surah info, verse actions (play, favourite, copy link), font size control, last-read position, deep links to a verse | FR-02 | R1 |
| M04 | Audio recitation | Reciter list and profiles, per-surah playback end to end, play and pause, seek, volume, previous and next surah, duration display, preferred reciter, mini player that survives navigation | FR-03 | R1 |
| M05 | Hadith library | Collections, books and chapters, hadith text with source, book, number and grade, search, favourite, share | FR-05 | R1 |
| M06 | Islamic image library | Categories, grid browsing, search, lightbox, licence and credit per image, download where permitted, favourite | FR-09 | R1 |
| M07 | Accounts and authentication | Register, log in, log out, email verification, password reset, profile edit, password change, account deletion, session management | FR-01 | R2 |
| M08 | User dashboard | Profile, reading progress, favourites, competitions, achievements, notifications, activity log | FR-08 | R2 |
| M09 | Competitions | Competition creation, types, rules, dates, registration, duplicate-registration prevention, progress and achievement submission, supervisor review, approve or reject, completion percentage, ranking, leaderboard, automatic close on end date, final results | FR-07 | R3 |
| M10 | Notifications | In-app notifications for registration, review outcome, competition ending, results published; read and unread state; optional email | FR-10 | R3 |
| M11 | Admin dashboard | Users, roles and permissions, content management, competitions, participants and results, reciters and audio, hadith and azkar, images and categories, translations, audit log, content review queue | FR-11 | R4 |
| M12 | Tafsir | Tafsir books, per-verse commentary, author and source, search inside tafsir, jump from verse to tafsir | FR-04 | R4 |
| M13 | Azkar and duas | Categories (morning, evening, prayer, sleep, general duas), source, repeat counter, favourites, completion tracking | FR-06 | R4 |
| M14 | Search | Unified search across Quran, hadith, azkar, reciters, tafsir and images, with Arabic normalisation and English matching | FR-12 | R4 |
| M15 | Platform services (cross-cutting) | RBAC, audit logging, validation, rate limiting, structured logging, error handling, i18n, theming, backups, monitoring | NFR-01 to NFR-07 | All |

### 2.1 Roles and permissions

Four roles are defined by the SRS. Permissions are modelled as granular strings attached to roles, so a fifth role can be added later without a code change.

| Role | Can do | Cannot do |
| --- | --- | --- |
| Guest | Browse and read everything public, listen to audio, browse hadith and images, see competitions | Save progress, register in competitions, keep favourites across devices |
| Registered user | Everything a guest can do, plus profile, favourites, reading progress, competition registration and submissions, notifications, preferences | Create or review content, see other users' data, see admin area |
| Competition supervisor | Create and manage competitions within granted permissions, review submissions, approve or reject, view participant progress, publish results | Manage users, change Quran or hadith content, change system settings |
| Content manager | Create and edit azkar, hadith, images, reciter and audio metadata; submit content for review; publish within granted scope | Manage users, manage competitions, change system settings |
| Super admin | Everything: users, roles, permissions, content, competitions, settings, reports, audit log | Nothing within the system, but every action is logged |

Two rules I recommend adding, because the SRS leaves them open: no role can delete an audit log entry, and content published by a content manager still needs a second pair of eyes before it reaches the public site (Q3).
