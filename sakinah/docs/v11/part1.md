<div class="cover">
<div class="cover-mark"><svg width="60" height="60" viewBox="0 0 44 44" aria-hidden="true"><g fill="none" stroke="#c6a34a" stroke-width="1.1"><rect x="11.5" y="11.5" width="21" height="21" rx="1.5"/><rect x="11.5" y="11.5" width="21" height="21" rx="1.5" transform="rotate(45 22 22)"/></g><circle cx="22" cy="22" r="3" fill="#c6a34a"/></svg></div>
<p class="cover-kicker">Technical proposal &middot; revision 1.1</p>
<h1 class="cover-title">SAKINAH</h1>
<p class="cover-sub">Phase 1 &middot; Requirements Analysis and Technical Plan</p>
<div class="cover-rule"></div>
<table class="cover-meta">
<tr><th>Project</th><td>SAKINAH, a comprehensive Quranic and Islamic web platform</td></tr>
<tr><th>Document</th><td>SAK-ANL-001, version 1.1 (revision of 1.0)</td></tr>
<tr><th>Date</th><td>9 December 2026</td></tr>
<tr><th>Prepared for</th><td>Abdelwahab Atef</td></tr>
<tr><th>Status</th><td>For review and approval. No implementation starts before your sign-off.</td></tr>
<tr><th>Inputs</th><td>SAK-SRS-001 v1.0, the engineering brief of 9 December 2026, and your review of this document's version 1.0</td></tr>
<tr><th>What is new</th><td>Section 0 lists every change from 1.0, with the section it landed in. Section 9 contains the rendered UI mockups.</td></tr>
</table>
<p class="cover-foot">Nothing here is built work. The document commits to no code until you approve it.</p>
</div>


## 0. What changed from version 1.0

You reviewed version 1.0 and returned ten points. All ten are addressed below. Section 0.1 is the map: each point, what I changed, and where to find it. Changed passages carry a <span class="tag tag-c">CHANGED</span> marker in the body; new sections and new tables carry <span class="tag tag-n">NEW</span>.

### 0.1 The ten points

| # | Your point | What changed | Section |
| --- | --- | --- | --- |
| 1 | Licensing needed a gate, not a table | A mandatory pre-publication licensing gate with a per-item register, a blocked-by-default rule and a signed checklist. No content of unproven provenance can reach the public site. | 8.2, 8.3 |
| 2 | Competition verification was asserted, not designed | A verification matrix per competition type: what counts as proof, what the platform records itself, who reviews, what is checked automatically, and the abuse guard for each type. | 2.4, 7.6 |
| 3 | Favorites and Submissions were wrong in the ERD | Favorites are now four tables with real foreign keys instead of a polymorphic `target_id` string. `Submission` now has an explicit submitter relation, so the ERD and the Prisma sketch agree. | 7.4, 7.5, 7.8 |
| 4 | No reading history, so no real reading competitions | A `ReadingSession` table records each reading session: surah, verse range, duration, pages, device. Progress is the current position; history is the audit trail behind it. | 7.4, 2.4 |
| 5 | Favorites must work across all four content types, and guest favorites must merge | Four typed favorite tables, one service layer over them, and a documented guest merge algorithm with conflict rules and a receipt shown to the user. | 7.4, 3.1, 4.4 |
| 6 | Admin workflow had no states | A seven-state content lifecycle with a transition table: who may move content from each state to the next, and what the system refuses. | 2.3 |
| 7 | Mockups were sketches, not real screens | Twelve rendered screens built from the real bundled Quran and hadith data: home, reader and hadith library, in Arabic RTL and English LTR, light and dark, desktop and phone. They are in section 9 and attached as separate images. | 9 |
| 8 | The schedule was not honest | The roadmap is split into MVP and later, given in calendar weeks with stated assumptions, dependencies and what would move the dates. Each phase now closes on measurable acceptance criteria, not adjectives. | 6 |
| 9 | The Quran module was thinner than it should be | Added: multiple named bookmarks, continue reading across devices, verse repetition, verse sharing (link, text, image card), and synced highlighting with notes. Each has schema and API behind it. | 2.2, 7.4, 7.7, App. A |
| 10 | "Eight items" and "nine questions" contradicted each other | Section 1.1 now states the count once and the two are kept separate: eight items in your brief, nine questions I raised. Six of the nine are closed (four by your review, two by this revision) and three remain open. | 0.2, 1.1, 3.2 |

Two smaller corrections you did not list, made for consistency: the stack now says "the current stable React at implementation time" instead of a pinned major version, and reading is stated as available without an account everywhere it is described, not only in the roles table.

### 0.2 Decisions you made in your review

These are now treated as settled and are not asked again.

| Decision | Your answer | Where it is applied |
| --- | --- | --- |
| Release order | Lead with the Quran, then audio, then hadith, then images; accounts and competitions after | Module release column (2.1), roadmap (6) |
| Language | JavaScript, with organised code and documented data shapes | 4.2, 5, 3.2 (Q9 closed) |
| Email | Needed for activation and password reset | 3.2 (Q6 closed), 8 |
| Sign-in | Email and password first, Google later | 3.2 (Q7 closed) |
| Hosting | Low-cost | 3.2 (Q8 partly closed), 8 |
| Look | The final look matters most, so design comes before features | Roadmap (6), mockups (9) |

### 0.3 Still open

Three things I cannot decide for you. None of them blocks the design work; all three block going public.

1. **Who reviews religious content** (Q3). A named person, or you as super admin.
2. **The licensing outcomes** (Q1). Which translation, tafsir and recitation editions are actually cleared. The gate in 8.2 is the mechanism; the verdicts are per item and come from the rights holder, not from us.
3. **Domain and hosting provider** (Q8). Needed before launch, not before Phase 1.

---

## Executive summary

SAKINAH is a bilingual, production-grade platform around the Quran: reading, recitation, tafsir, hadith, azkar, an Islamic image library, competitions with a leaderboard, accounts with a dashboard, and an admin area. Arabic is primary and the layout is RTL by default; English is a first-class second language, not a translation afterthought.

Your brief set the priorities, and the plan follows them: the ayat presented with clear surah and ayah structure, per-surah audio recitation, the hadith library and the image library, all inside a design system built before any feature screen. You said the final look matters most, so the look is now shown rather than described: section 9 has twelve rendered screens.

Four things are worth your attention first:

1. **The look is decidable now.** Section 9 is not a description of a design system. It is the design, rendered, in both languages, both themes, on desktop and on a phone. If the direction is right, Phase 1 is mostly build; if it is wrong, this is the cheapest moment to say so.
2. **Licensing is a gate, not a promise.** Section 8.2 defines a register and a checklist that must be signed before any content becomes public. Nothing unclear gets published, and the site can launch Arabic-only with public-domain material if a permission does not arrive.
3. **Reading is now recorded, not claimed.** Reading sessions are stored by the platform, which is what makes a reading competition verifiable instead of a screenshot contest (2.4).
4. **The schedule is split.** MVP is the reader, audio, hadith, images, accounts and the shell around them. Competitions, admin, tafsir, azkar and unified search come after, with a second schedule. The MVP is about seven calendar weeks at four focused hours a day, and section 6.4 says what would push it.

---

## 1. Understanding of the project

### 1.1 What SAKINAH is

A public website, in Arabic and English, that brings the core Quranic and Islamic services into one place:

- The complete Quran in the Uthmanic script with full tashkeel, readable on a phone as comfortably as on a desktop, with a remembered reading position, named bookmarks, highlights and reading sessions.
- Audio recitation, surah by surah and verse by verse, from a set of well-known reciters, with a player that behaves like a real media player.
- Supporting libraries: tafsir linked to verses, hadith arranged by collection and book with source and grade, azkar with counters, and a curated image library.
- A community layer: accounts, favourites, reading progress, competitions, submissions, review, ranking, a leaderboard and notifications.
- An admin area with role-based permissions, a content review workflow, and an audit log of administrative actions.

Your brief contained **eight items** and this document raised **nine questions**. The two counts are unrelated and are kept apart from here on: the eight items are answered in the sections they belong to, and the nine questions are tracked in section 3.2, where six are closed and three remain open.

<span class="tag tag-c">CHANGED</span> Reading and listening require no account. A guest gets the full reader, the full audio library, the hadith library and the image library. An account adds saving: bookmarks, highlights, favourites, reading history, competition entry. The only walls are the ones that need a person behind them.

### 1.2 What "production-ready" means here

The brief rules out the usual shortcuts, and I agree with all of them. In practice:

- **No dead buttons.** Every control on screen either works or is not shown. Where a module is not built yet, it is labelled as not yet available rather than rendered as decoration.
- **No invented content.** Quranic text and hadith come from documented, licensed sources with a recorded origin, never from a model or a placeholder.
- **No fake data presented as real.** Sample content is confined to development seeds and is clearly labelled.
- **No claim of completion without evidence.** Each phase closes with what was built, what was verified, how to run it, and what remains open.
- **Security, accessibility, performance and responsiveness are requirements, not polish.**

### 1.3 What "done" looks like

The SRS success criteria are the acceptance bar. Four measurable additions:

| Dimension | Target |
| --- | --- |
| Content accuracy | Quran text byte-identical to the source, checksummed on import, immutable at runtime, admin edits impossible by design |
| Performance | Largest Contentful Paint under 2.5 s on a mid-range phone over 4G; a surah page interactive in under 3 s |
| Accessibility | WCAG 2.1 AA: contrast, keyboard operation, focus visibility, screen-reader labels on the player and the reader |
| Reliability | Backups with a tested restore path, structured logs with request IDs, a health endpoint, error monitoring |

### 1.4 Guiding constraints

1. Arabic first. Every layout decision is made in RTL and mirrored for LTR, not the other way round.
2. Religious content is verified content. It is separated from user-generated content at the database level, reviewed before publishing, and never edited in place.
3. User-submitted progress is a claim until the platform or a reviewer confirms it. A competition result exists only after review.
4. The look is a first-class deliverable. The design system is reviewed on rendered screens before feature screens are built on it.

---

## 2. Modules and features

Fifteen modules cover the whole SRS. The release column follows your order, not the SRS version numbering.

| # | Module | Main features | SRS refs | Release |
| --- | --- | --- | --- | --- |
| M01 | Platform shell and design system | Layout, header and footer, navigation, language switch, theme switch, error and empty states, loading states, toasts, modal system | FR-13 | MVP |
| M02 | Home page | Hero, verse of the day, continue-reading card, module entry points, reciter strip | 1.2, FR-08 | MVP |
| M03 | Quran reader | Surah index with search and filters, ayah view with tashkeel, juz, hizb and page navigation, verse numbering, surah header, named bookmarks, highlights with notes, continue reading, verse repetition, verse sharing, font size control, reading sessions, deep links | FR-02 | MVP |
| M04 | Audio recitation | Reciter list and profiles, per-surah playback end to end, per-ayah playback with repeat, play and pause, seek, volume, speed, previous and next surah, preferred reciter, mini player that survives navigation | FR-03 | MVP |
| M05 | Hadith library | Collections, books and chapters, hadith text with source, book, number and grade, search, favourite, share | FR-05 | MVP |
| M06 | Islamic image library | Categories, grid browsing, search, lightbox, licence and credit per image, download where permitted, favourite | FR-09 | MVP |
| M07 | Accounts and authentication | Register, log in, log out, email verification, password reset, profile edit, password change, account deletion, session management, guest data merge | FR-01 | MVP |
| M08 | User dashboard | Profile, reading history and streaks, bookmarks and highlights, favourites, competitions, achievements, notifications, activity | FR-08 | MVP (part), Later (rest) |
| M09 | Competitions | Creation, types, rules, dates, registration, duplicate prevention, submissions, supervisor review, approve or reject, ranking per type, leaderboard, automatic close, final results | FR-07 | Later |
| M10 | Notifications | In-app notifications for registration, review outcome, competition ending, results published; read state; optional email | FR-10 | Later |
| M11 | Admin dashboard | Users, roles, permissions, content management with the review workflow, competitions, participants and results, reciters and audio, hadith and azkar, images and categories, translations, audit log, review queue | FR-11 | Later |
| M12 | Tafsir | Books, per-verse commentary, author and source, search inside tafsir, jump from verse to tafsir | FR-04 | Later |
| M13 | Azkar and duas | Categories, source, repeat counter, favourites, completion tracking | FR-06 | Later |
| M14 | Search | Unified search across Quran, hadith, azkar, reciters, tafsir and images, with Arabic normalisation | FR-12 | Later |
| M15 | Platform services | RBAC, audit logging, validation, rate limiting, structured logging, error handling, i18n, theming, backups, monitoring | NFR-01 to NFR-07 | All |

### 2.1 Roles and permissions

Four roles, with permissions as granular strings attached to roles, so a fifth role can be added without a code change.

| Role | Can do | Cannot do |
| --- | --- | --- |
| Guest | Read the Quran, listen, browse hadith and images, see competitions | Save anything across devices, enter a competition |
| Registered user | Everything a guest can do, plus bookmarks, highlights, favourites, reading history, competition entry and submissions, notifications, preferences | Create or review content, see other users' data, reach the admin area |
| Competition supervisor | Create and manage competitions within granted permissions, review submissions, approve or reject, view participant progress, publish results | Manage users, change religious content, change system settings |
| Content manager | Create and edit azkar, hadith, images, reciter and audio metadata; submit content for review; publish within granted scope | Manage users, manage competitions, change system settings, approve their own content |
| Super admin | Everything, with every action logged | Nothing within the system |

Two rules the SRS leaves open and I recommend: no role can delete an audit log entry, and content published by a content manager needs a second pair of eyes before it reaches the public site (Q3).

### 2.2 The Quran reader in detail <span class="tag tag-n">NEW</span>

You asked for the ayat to be the strongest part of the product. The reader therefore carries more than a page of text.

| Feature | Behaviour | Stored as |
| --- | --- | --- |
| Surah index | Search by name or number in Arabic or English, filter by revelation type, jump to a juz | Surah table, static |
| Reading view | Uthmanic text with tashkeel, verse numbers in an eight-point star, surah header with revelation type, ayah count and juz, adjustable text size and line height | Ayah table, static |
| Multiple bookmarks | Any number of named bookmarks, each with a colour and an optional note, per surah or per verse, listed in one place and reachable in one tap | `Bookmark` |
| Continue reading | A card on the home page and in the reader resumes the last position, to the verse, across devices once signed in | `ReadingProgress` |
| Highlights | Select a word range inside a verse, choose a colour, add a note. Private by default, synced to the account, filterable | `Highlight`, `HighlightRange` |
| Reading sessions | The reader opens and closes a session automatically, recording surah, verse range, duration and pages read. This is the evidence base for streaks and reading competitions | `ReadingSession` |
| Verse repetition | Repeat one verse or a range, 1 to 20 times, with a countdown between repetitions, for memorisation | client state, last settings stored per user |
| Verse sharing | Copy the verse with its reference, copy a link that opens the reader at that verse, or export a rendered image card with the verse, its translation and the SAKINAH mark | generated client-side, no server storage |
| Verse actions | Play, repeat, bookmark, highlight, share, open tafsir (later) | mixed |
| Deep links | `/{lang}/quran/{surah}?ayah={n}` opens the reader at that verse with the verse marked | route |

Two constraints on this list. Highlighting stores character offsets against the canonical Uthmani text and never modifies it, so a highlight can never corrupt the scripture. And sharing an image card renders text from the verified local dataset, not from a screenshot of whatever the browser happened to draw.

### 2.3 Content lifecycle and the admin workflow <span class="tag tag-n">NEW</span>

Version 1.0 said content needs review before publishing but never said what states exist or who may move between them. This is the state machine, and the database enforces it, not only the interface.

| State | Meaning | Who can move it out | Moves to |
| --- | --- | --- | --- |
| `draft` | Author is still working. Invisible to everyone else | Author, content manager | `submitted`, `archived` |
| `submitted` | Waiting to be picked up | Reviewer, super admin | `in_review`, `draft` |
| `in_review` | A named reviewer is reading it | Reviewer | `changes_requested`, `approved`, `archived` |
| `changes_requested` | Returned with a written reason | Author | `submitted`, `archived` |
| `approved` | Accepted, not yet public | Reviewer, super admin | `published`, `archived` |
| `published` | Live on the public site | Reviewer, super admin | `archived` (unpublish), or a new revision |
| `archived` | Withdrawn. Kept for the audit trail, never deleted | Super admin | `draft` (as a new revision) |

Rules the system enforces, each with a test:

1. A content manager cannot approve their own submission. The database rejects an approval where author and reviewer are the same user.
2. Every transition writes an audit row with actor, from-state, to-state, reason and timestamp.
3. Editing a `published` record does not change what the public sees. It opens a new revision in `draft`; publishing that revision replaces the live copy in one transaction, and the previous revision stays readable in the admin history.
4. Quran text has no lifecycle. It is imported, checksummed and immutable; there is no draft state because there is nothing to draft.
5. A record cannot skip `approved`: `submitted` to `published` is refused.

### 2.4 How a competition result is actually verified <span class="tag tag-n">NEW</span>

Version 1.0 listed ranking formulas and stopped there. Verification is the part that decides whether a leaderboard means anything, so here it is per type.

| Type | What counts | Evidence the platform records itself | What the supervisor checks | Tie-break | Abuse guard |
| --- | --- | --- | --- | --- | --- |
| Reading | Pages read inside the competition window, counted from `ReadingSession` rows | Surah, verse range, duration, device, timestamps | Sessions that look implausible (a page a second, 24 hours a day) are flagged for review before they count | Earlier approval timestamp | Sessions with impossible rates are capped at the plausible maximum and flagged; repeated identical ranges on the same day count once |
| Memorisation | Juz or pages claimed as memorised | Optional audio or video link stored with the submission | Supervisor listens or watches a sample and approves or rejects with a reason | Earlier approval timestamp | A rejected claim stays rejected; re-submission requires a new recording |
| Completion (khatma) | A full completion with a date | Reading sessions spanning the whole Quran, or the user's declaration plus a supervisor check | Completion date and consistency with the session record | Earlier approval timestamp | Two completions in one window are merged, not counted twice |
| Quiz | Score on a server-scored quiz | Answers, score, duration, submitted from the platform | Nothing, unless a pattern of impossible timings appears | Shortest duration | One attempt per user per quiz unless the competition allows repeats; answers are not shipped to the client |

Three rules apply to all four: a rejected submission never contributes to a ranking, a result is written once at close inside a transaction, and the leaderboard is a materialised view refreshed on approval, so the ranking a user sees is reproducible from stored rows rather than recalculated per request.

Reading competitions are the type that changes most from your point 4. Version 1.0 relied on a self-reported number of pages. With reading sessions stored by the platform, the number is measured, and the supervisor reviews exceptions instead of trusting every claim.

---

## 3. Missing and ambiguous requirements

### 3.1 Decisions taken or proposed

| # | Topic | Decision | Why |
| --- | --- | --- | --- |
| P1 | Quran text edition | Uthmanic Hafs from Tanzil, imported once, checksummed, stored read-only, served as static files with long cache headers | Matches FR-02's requirement that the text cannot be modified arbitrarily |
| P2 | Guest behaviour <span class="tag tag-c">CHANGED</span> | Guests get local bookmarks, highlights, favourites and reading position. On sign-up or first login those merge into the account in one transaction, with a receipt: "12 bookmarks, 4 highlights and 3 favourites were added to your account; 1 was already there." Conflicts keep the earliest timestamp; a local highlight that clashes with an existing one on the same range is kept as a separate highlight rather than overwritten | Keeps the reader useful before login without an account wall, and never loses a guest's work silently |
| P3 | State management | TanStack Query for server state, small React Contexts for session, theme, locale, player, reader preferences | Redux adds ceremony with no benefit for this shape of app |
| P4 | Search engine | PostgreSQL full-text search with the Arabic configuration plus trigram similarity; a search index table maintained by triggers | Avoids a second service in the MVP while supporting FR-12 |
| P5 | Audio in the MVP | Stream from the recitation CDNs with attribution; keep URL building behind one module so self-hosting later is a one-file change | Self-hosting every surah for several reciters is tens of gigabytes |
| P6 | Content workflow <span class="tag tag-c">CHANGED</span> | The seven-state lifecycle in 2.3, enforced in the database | Satisfies FR-11-11 and the brief's review requirement, with states you can inspect |
| P7 | Session storage | Access token in memory, refresh token in an httpOnly, SameSite=Strict cookie with rotation | Protects against token theft through XSS |
| P8 | Language of content | Interface fully bilingual. Content bilingual where a licensed source exists; otherwise Arabic with a note | Honest about what is translated instead of machine-translating scripture |
| P9 | Reading sessions <span class="tag tag-n">NEW</span> | Sessions are recorded for every reader, guest included (locally for guests, server-side once signed in), and are used for continue reading, streaks and reading competitions | Makes progress verifiable and gives the dashboard something true to show |
| P10 | Highlights <span class="tag tag-n">NEW</span> | Highlights are private to the user in the MVP. Sharing highlights with others is a later feature, because it needs moderation | Keeps the moderation surface small at launch |

### 3.2 The nine questions, with status <span class="tag tag-c">CHANGED</span>

Version 1.0 presented nine open questions. Your review settled four of them (Q5, Q6, Q7, Q9), this revision settles two more by decision (Q2 by default, Q4 by design), and three remain open or partly open (Q1, Q3, Q8). The numbering is unchanged so you can compare with 1.0.

| # | Question | Status | Answer or default |
| --- | --- | --- | --- |
| Q1 | Which translation and tafsir may we publish? | Open, with a gate | Arabic-only launch is always possible; each edition is cleared through 8.2 before it appears. Proposed: Pickthall or Yusuf Ali (public domain) for English, Ibn Kathir (Arabic, public domain) for tafsir |
| Q2 | Audio hosting and reciters | Answered by default | Four reciters at launch, streamed with attribution, self-hosted later if a reciter's permission requires it |
| Q3 | Who reviews religious content? | **Open** | Default: content managers draft, you approve as super admin, every approval audited. A named reviewer gets a dedicated role |
| Q4 | Competition verification and ranking | Answered | The verification matrix in 2.4 and the ranking rules in 7.6 |
| Q5 | Release order | Answered by you | Quran, audio, hadith, images, then accounts and competitions |
| Q6 | Email | Answered by you | Needed, for activation and password reset |
| Q7 | Authentication extras | Answered by you | Email and password first, Google later |
| Q8 | Deployment, domain, scale | Partly open | Low-cost hosting as you said; the provider and the domain are still to be named |
| Q9 | JavaScript or TypeScript | Answered by you | JavaScript, with organised code and documented data shapes |

### 3.3 Assumptions we will proceed with

- One Quran script (Hafs) and one translation at launch; more scripts and translations are a data change, not a code change.
- Arabic-Indic numerals in the Arabic interface, Latin numerals in English.
- Competitions are created by staff, not by users.
- The image library is curated by staff from licensed sources; user uploads are not in the MVP.
- No payment, no advertising, no third-party analytics beyond privacy-friendly page counts.
- Hosting in a single region; the audience is primarily Egypt and the wider Arabic-speaking world.
