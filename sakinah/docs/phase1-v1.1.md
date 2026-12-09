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
---

## 4. Proposed system architecture

### 4.1 Shape

A client-server application: a React single-page app talking to a stateless Express REST API over HTTPS, with PostgreSQL behind Prisma. Content that never changes at runtime (Quran text, recitation manifests) is generated once into static files and served through the CDN, so the API is never on the critical path for reading.

```
   Desktop / phone browser (Arabic RTL or English LTR)
                    |
                    v
   +--------------------------------------+
   |  React SPA (Vite)                    |
   |  React Router, TanStack Query,       |
   |  Context (session, theme, locale,    |
   |  player, reader), Tailwind tokens    |
   +------------------+-------------------+
                      |  HTTPS, JSON, /api/v1
                      v
   +--------------------------------------+
   |  Express API (Node.js)               |
   |  route -> controller -> service ->   |
   |  repository -> Prisma                |
   |  JWT + RBAC, Zod validation, helmet, |
   |  rate limit, audit log, pino         |
   +---------+------------------+---------+
             |                  |
     Prisma  |                  |  presigned uploads (later)
             v                  v
   +------------------+   +---------------------+
   |  PostgreSQL 16   |   |  Object storage     |
   |  content, users, |   |  images, future     |
   |  competitions    |   |  audio              |
   +------------------+   +---------------------+

   Static delivery (CDN): Quran JSON, recitation URL manifests, bundled fonts, image files
```

### 4.2 Frontend

- **React, the current stable major at implementation time, with Vite.** <span class="tag tag-c">CHANGED</span> Version 1.0 named a version number; pinning one in a document is a promise nobody can keep. The build pins whatever is current and supported when the project starts, and the version is recorded in the README at that moment. JavaScript, Tailwind CSS, React Router.
- **Feature-based structure.** Each domain (quran, audio, hadith, gallery, competitions, admin) owns its components, hooks and API calls. Shared visual primitives are the only way to render a button, card, chip or modal.
- **Design tokens as the single source of colour and type.** Semantic names (`bg-surface`, `text-ink-2`, `border-line`, `text-gold`) map to CSS variables that flip with the theme. No component hard-codes a hex value.
- **Typography.** A Quranic face for scripture with the leading tashkeel needs, a clean Arabic UI face, and a Latin display face for English headings. Self-hosted and subset, never loaded from a third-party CDN at runtime.
- **RTL by construction.** `dir` on the document, logical CSS properties (`margin-inline`, `inset-inline`) everywhere, no `left` or `right` except for deliberate physical effects.
- **Data layer behind interfaces.** Components never fetch a URL; they call a repository module. The bundled JSON source of the MVP is replaced by the API implementation without touching a component.
- **Player as one engine.** A single audio element owned by a provider, so playback survives navigation, and the player bar, the reader and the repeat feature all read the same state.
- **Reader as one engine.** <span class="tag tag-n">NEW</span> Text size, line height, tashkeel visibility, last position, session timer and highlight selection live in one reader provider, so the reader page, the continue-reading card and the session recorder cannot disagree.

### 4.3 Backend

- **Layered Express:** routes declare paths and middleware; controllers parse input and shape responses; services hold business rules and transactions; repositories own Prisma queries. "A rejected submission never counts" lives in one service, not five controllers.
- **Validation at the edge** with Zod schemas shared by the request validator and the generated API documentation, so docs cannot drift from behaviour.
- **Authentication:** Argon2id hashing, short-lived access JWT, refresh token in an httpOnly cookie with rotation and reuse detection, explicit logout that revokes the token.
- **Authorisation:** permission strings checked by middleware (`competition:review`, `content:publish`, `user:manage`), resolved from the role at request time so a permission change takes effect immediately.
- **Audit log:** every admin mutation writes an append-only record with actor, action, target, before and after, IP and request ID.
- **Error handling:** one error middleware, a stable error envelope, no stack traces in production, every unexpected error logged with its request ID.

### 4.4 Behaviour worth stating

**Guest merge.** <span class="tag tag-n">NEW</span> Local data carries a `client_origin` id and a timestamp. On login the client posts its local records once; the server upserts by natural key (`user_id + ayah_id + name` for bookmarks, `user_id + ayah_id + start + end + colour` for highlights, `user_id + target` for favourites), keeps the earliest `created_at`, returns counts of added and skipped items, and the client clears local storage only after a successful response. If the request fails, local data stays and the merge retries on the next load. The user sees a one-line receipt, never a silent merge.

**Reading sessions.** <span class="tag tag-n">NEW</span> The client batches session heartbeats (every 30 seconds while the reader is visible) and posts a session on close, on visibility change, or after 10 minutes, whichever comes first. Sessions shorter than 15 seconds are discarded. The server computes pages from the verse range using the canonical page map, so a client cannot inflate a page count by claiming one.

**Highlights.** A highlight stores a verse id, a start and end character offset in the canonical Uthmani string, a colour token and an optional note. The server validates offsets against the stored verse length, so a highlight can never point outside the verse or alter it.

### 4.5 API conventions

- Base path `/api/v1`, JSON only, `snake_case` in payloads, `camelCase` in the frontend after mapping.
- Collections paginate with `?page=&limit=` and return `{ data, meta: { page, limit, total } }`.
- Errors return `{ error: { code, message, details } }` with a machine-readable code such as `AUTH_INVALID_CREDENTIALS`.
- Public content endpoints send `ETag` and `Cache-Control` so the CDN absorbs repeat reads.
- Every endpoint in Appendix A is documented in a Postman collection generated from the route definitions.

### 4.6 Security

| Threat | Mitigation |
| --- | --- |
| Credential theft | Argon2id, rate-limited login, generic error messages, optional 2FA later |
| Token theft through XSS | Access token in memory only, refresh token httpOnly and SameSite, strict CSP |
| CSRF on cookie endpoints | SameSite=Strict plus a double-submit token on the refresh endpoint |
| Privilege escalation | Permission checks on the server for every mutation, never trusted from the client |
| IDOR on submissions, sessions and profiles | Ownership checks in the service layer, not only route guards |
| Abuse and scraping | Per-IP and per-user rate limits, Cloudflare in front in production |
| Malicious uploads | Type and size validation, re-encoding images, no executable content served from the app domain |
| Content tampering | Quran text immutable, seeded from a checksummed source, database role without update rights on that table |
| Inflated reading stats | Server-side page computation from the canonical page map, implausible-rate flags, supervisor review |

### 4.7 Performance

- Route-level code splitting; reader, audio, hadith, gallery and admin bundles load separately.
- Quran content split per surah, cached in the browser after first read, immutable cache headers.
- Images as WebP with `srcset` and lazy loading below the fold.
- Fonts subset and preloaded, `font-display: swap`, no third-party font request.
- Budgets: under 200 KB of JavaScript on first load for the home page, under 2.5 s LCP on a mid-range Android phone over 4G.

### 4.8 Accessibility

WCAG 2.1 AA: contrast checked in both themes, full keyboard operation including the player and the reader, visible focus rings, labelled icon buttons, `aria-live` for playback and form errors, and a reading experience that respects the user's text size choice.

### 4.9 Internationalisation

A dictionary per language with identical key sets, so a missing translation fails at build time rather than showing an empty label. Numbers and dates formatted per locale. Language and theme persist per user, and for guests in local storage. Content language is a property of the record, not of the interface.

### 4.10 Observability and operations

Structured JSON logs with a request ID, a `/health` endpoint for uptime checks, nightly database backups with a documented restore procedure, and error monitoring. Every environment has its own `.env`, and `.env.example` documents each variable.

### 4.11 Environments

Local (Docker Compose with PostgreSQL, seeded), staging (same code, separate database, used before each phase closes), production. Migrations run as a release step, never on server start.

---

## 5. Proposed folder structure

A monorepo with npm workspaces: one repository, two applications, shared configuration.

```
sakinah/
├── apps/
│   ├── web/                        # React + Vite frontend
│   │   ├── public/
│   │   │   ├── fonts/              # self-hosted Arabic and Latin faces
│   │   │   ├── data/quran/         # generated Quran JSON, one file per surah
│   │   │   ├── data/hadith/        # generated hadith JSON per collection
│   │   │   └── data/images/        # generated image manifest
│   │   └── src/
│   │       ├── app/                # App.jsx, router.jsx, providers
│   │       ├── components/
│   │       │   ├── ui/             # Button, Card, Chip, Modal, StarNumber
│   │       │   ├── layout/         # Header, Footer, PlayerBar, Shell
│   │       │   └── icons/
│   │       ├── features/           # one folder per domain
│   │       │   ├── quran/          # SurahRail, AyahBlock, SurahHeader, HighlightLayer
│   │       │   ├── reader/         # session recorder, text settings, repeat control
│   │       │   ├── audio/          # ReciterCard, SurahPicker, player engine
│   │       │   ├── hadith/
│   │       │   ├── gallery/
│   │       │   ├── competitions/
│   │       │   └── admin/
│   │       ├── pages/              # one file per route, composition only
│   │       ├── services/           # API clients, one per module
│   │       ├── data/               # repository interfaces + implementations
│   │       ├── providers/          # session, theme, locale, preferences, player, reader
│   │       ├── hooks/              # useAsync, useCopy, usePagination, useReadingSession
│   │       ├── i18n/               # dictionary.ar.js, dictionary.en.js, provider
│   │       ├── styles/             # tokens.css, fonts.css, index.css
│   │       └── lib/                # format, storage, arabic normalisation, merge, cn
│   │
│   └── api/                        # Express backend
│       ├── prisma/
│       │   ├── schema.prisma
│       │   ├── migrations/
│       │   └── seed/               # users, roles, quran import, sample data
│       └── src/
│           ├── config/             # env schema, constants, logger
│           ├── modules/            # one folder per domain
│           │   ├── auth/           # routes, controller, service, schema
│           │   ├── users/
│           │   ├── quran/
│           │   ├── reading/        # progress, sessions, bookmarks, highlights
│           │   ├── audio/
│           │   ├── hadith/
│           │   ├── azkar/
│           │   ├── gallery/
│           │   ├── competitions/
│           │   ├── notifications/
│           │   ├── search/
│           │   └── admin/
│           ├── middleware/         # auth, rbac, validate, rateLimit, audit, error
│           ├── db/                 # prisma client, transactions
│           ├── utils/              # pagination, response, errors, hashing, pages
│           ├── app.js              # express app wiring
│           └── server.js           # http listener, graceful shutdown
│
├── packages/
│   └── shared/                     # enums, permission names, validation schemas
│
├── scripts/                        # one-off data importers (quran, hadith, images)
├── docs/                           # SRS, architecture, API, ERD, runbook, mockups
├── .env.example
├── docker-compose.yml              # local PostgreSQL
└── package.json                    # workspaces, root scripts
```

### 5.1 Where a new feature goes

Pages compose, features own behaviour, `services` talk to the network, `data` talks to the source, `ui` knows nothing about domains.

| I want to add... | Touch these |
| --- | --- |
| A new page at `/tafsir` | `pages/TafsirPage.jsx`, a route in `app/router.jsx`, a nav entry in `components/layout/Header.jsx`, strings in both dictionaries |
| A new domain (for example azkar) | `features/azkar/`, `services/azkarApi.js`, `data/azkar/`, backend `modules/azkar/` |
| A new reusable visual element | `components/ui/`, styled only from tokens, no domain imports |
| A new colour or type size | `styles/tokens.css` only, then it is available everywhere |
| A new API endpoint | backend `modules/<domain>/routes.js`, `controller.js`, `service.js`, `schema.js`, plus the Postman entry |
| A new database field | `prisma/schema.prisma`, a migration, the module's service, and the matching JSDoc type in `data/types.js` |
| A new string in the interface | `i18n/dictionary.ar.js` and `i18n/dictionary.en.js`, same key, or the build fails |
| A new permission | `packages/shared/permissions.js`, a role seed, a check in the route middleware |

---

## 6. Development roadmap <span class="tag tag-c">CHANGED</span>

Version 1.0 gave eleven phases and a single total of "about 80 focused working days". That number was not honest, because it hid the difference between what you need to launch and what can wait, and it assumed nothing goes wrong. This version splits the work, gives calendar time, and states what each phase must prove before it closes.

### 6.1 How the estimate is built

- One working day means **four focused hours**. Not eight, not ten. That is the pace the plan assumes, and it is the pace at which the numbers below are true.
- Six working days a week, which is realistic for a student project and leaves Sunday free.
- Estimates include writing the code, the tests named in the acceptance criteria, and the review document at the end of the phase. They exclude waiting on a licence verdict or on a reviewer.
- Anything you add mid-phase moves the phases after it, not the current one.

### 6.2 MVP: what launches

The MVP is the product you described: read the Quran beautifully, listen to it surah by surah, browse hadith, browse images, and save your place. It is complete on its own. Accounts exist in it because saving needs them.

| Phase | What it delivers | Acceptance criteria (all must pass) | Days |
| --- | --- | --- | --- |
| A | Design system and shell | Tokens, both themes, both directions, component library, header, footer, home page | Every component renders in both themes and both directions with no console error; contrast passes AA in both themes (measured, not eyeballed); home page LCP under 2.5 s on a throttled 4G profile; keyboard reaches every control; you approve the rendered screens | 6 |
| B | Quran reader | Import, surah index, ayah view, navigation, surah header, bookmarks, highlights, continue reading, repeat, sharing, sessions | All 114 surahs render with no missing verse; text hash matches the source for every surah; a bookmark, a highlight and a position survive a reload and appear on a second device after login; a shared link opens the right verse in the right language; session rows appear with sane durations; Arabic and English both pass a manual RTL/LTR pass on phone and desktop | 11 |
| C | Audio recitation | Reciters, per-surah playback, per-ayah playback, repeat, speed, mini player | Every surah plays end to end for every launch reciter; no control is dead; playback continues across route changes; a missing file shows a clear error, not a stuck spinner; the player is operable by keyboard and announced by a screen reader | 7 |
| D | Hadith library | Collections, books, hadith cards, search, favourite, share | Browse from collection to a single hadith in three taps; every hadith shows source, book, number and grade; search returns in under a second on the bundled set; no hadith is displayed without its reference | 5 |
| E | Image library | Categories, grid, lightbox, licence and credit, download where permitted, favourite | At least 30 licensed images across five categories, each with credit, licence and source URL visible in the lightbox; grid holds 60 fps scrolling on a mid-range phone | 4 |
| F | Accounts and saved data | Register, verify, log in, reset, profile, bookmarks, highlights, favourites, history, guest merge | A guest's bookmarks, highlights and favourites appear in the account after sign-up with a receipt of what was added; a failed merge loses nothing; sessions expire correctly; protected routes redirect cleanly; password reset works end to end with a real email | 9 |
| G | MVP hardening and launch | Tests, accessibility pass, performance pass, security review, deployment, backups, runbook | Service-layer tests cover the merge, session, bookmark and highlight rules; no high-severity finding open; accessibility and performance budgets met; live URL on your domain with HTTPS; one restore performed from a backup | 6 |

**MVP total: 48 days, about 8 weeks at six days a week.** Plus whatever the licensing gate costs in waiting time, which is not in anyone's hands.

### 6.3 Later: after the MVP is live

| Phase | What it delivers | Acceptance criteria | Days |
| --- | --- | --- | --- |
| H | Competitions, leaderboard, notifications | Creation, registration, submissions, review, ranking per type, leaderboard, automatic close, notifications | A full competition runs from creation to published results with a rejected submission excluded from the ranking; a reading result matches the stored sessions; duplicate registration is impossible from any client | 13 |
| I | Admin dashboard and content workflow | Users, roles, content lifecycle, competitions, reciters, hadith, azkar, media, audit log, review queue | Every admin action is permission-checked on the server and appears in the audit log with before and after values; the lifecycle in 2.3 refuses every illegal transition in tests | 11 |
| J | Tafsir, azkar, unified search | Tafsir books and per-verse commentary, azkar with counters, one search across all content | Search finds an Arabic verse typed without diacritics; tafsir opens from a verse; azkar counters persist across sessions | 8 |
| K | Hardening round two and handover | Second test and accessibility pass, load test, documentation, admin guide | Documented test report, no high-severity finding open, admin guide complete, you can run a content review without me | 5 |

**Later total: 37 days, about 6 weeks.** Whole project: about 14 weeks of work at this pace.

### 6.4 What would move the dates

| Event | Effect |
| --- | --- |
| A translation or tafsir licence does not arrive | No effect on the schedule; the site launches Arabic-only and the English reader shows Arabic with a note until a cleared edition exists |
| You name a reviewer and they are slow | Content phases pause at the gate; the build does not |
| Image sourcing turns out to need more curation | Phase E grows by up to 3 days; the library can launch with 30 images instead of 60 |
| You ask for user uploads, comments or social features | These are not in the SRS and not in this plan. They add a moderation surface and their own phase |
| You want the admin area before accounts | Not possible: the admin area manages accounts. Order within the MVP is fixed by dependency, not preference |
| Hosting free tiers hit a limit at launch | A paid tier is a monthly cost, not a schedule change |

### 6.5 Why this order

The design system comes first because you said the look matters most, and because building feature screens twice is the most expensive mistake available. Then the ayat, then audio, then hadith, then images: your order, and also the order of decreasing dependency on the design system. Accounts come last in the MVP because everything before them works without an account, which means each earlier phase is shippable and reviewable on its own.
---

## 7. Database ERD proposal <span class="tag tag-c">CHANGED</span>

The entities are grouped as before. What changed: favourites are typed tables with real foreign keys, reading sessions and highlights exist, the submitter relation on submissions is explicit, and content records carry lifecycle fields.

### 7.1 Identity and access

| Entity | Key fields | Relations |
| --- | --- | --- |
| User | id, full_name, email (unique), password_hash, avatar_url, preferred_language, theme, status, email_verified_at, created_at, updated_at | 1-n RefreshToken, Bookmark, Highlight, ReadingProgress, ReadingSession, FavoriteAyah, FavoriteHadith, FavoriteZikr, FavoriteMedia, CompetitionRegistration, Submission, Notification; n-n Role |
| Role | id, name (unique), label_ar, label_en, is_system | n-n User, n-n Permission |
| Permission | id, key (unique, e.g. `competition:review`), label_ar, label_en | n-n Role |
| RefreshToken | id, user_id, token_hash, expires_at, revoked_at, user_agent, ip | n-1 User |
| PasswordResetToken | id, user_id, token_hash, expires_at, used_at | n-1 User |
| EmailVerificationToken | id, user_id, token_hash, expires_at, used_at | n-1 User |

### 7.2 Quran and recitation content (read-only at runtime)

| Entity | Key fields | Relations |
| --- | --- | --- |
| Surah | id, number (unique 1-114), name_ar, name_en, translation_en, revelation_type, ayah_count, first_juz, page_start, page_end | 1-n Ayah |
| Ayah | id, surah_id, number_in_surah, global_number (unique), text_uthmani, text_simple, translation, juz, hizb_quarter, page, sajda | n-1 Surah; 1-n TafsirEntry, Bookmark, Highlight |
| Reciter | id, slug, name_ar, name_en, origin_ar, origin_en, bio_ar, bio_en, image_url, sort_order, is_active | 1-n RecitationAudio |
| RecitationAudio | id, reciter_id, surah_id, url, duration_seconds, bitrate, source, license_note | n-1 Reciter, Surah |
| TafsirBook | id, slug, name_ar, name_en, author_ar, author_en, language, license_id, review_status | 1-n TafsirEntry |
| TafsirEntry | id, book_id, ayah_id, text, source_ref, review_status, published_at | n-1 TafsirBook, Ayah |

### 7.3 Hadith, azkar and media

| Entity | Key fields | Relations |
| --- | --- | --- |
| HadithCollection | id, slug, name_ar, name_en, author_ar, hadith_count, license_id, review_status | 1-n HadithBook |
| HadithBook | id, collection_id, number, name_ar, name_en, hadith_count | n-1 HadithCollection; 1-n Hadith |
| Hadith | id, book_id, number_in_book, text_ar, text_en, narrator, grade, grade_by, reference, review_status, published_at | n-1 HadithBook; 1-n FavoriteHadith |
| AzkarCategory | id, slug, name_ar, name_en, sort_order | 1-n Zikr |
| Zikr | id, category_id, text_ar, translation_en, repeat_count, source, virtue, review_status | n-1 AzkarCategory; 1-n FavoriteZikr |
| MediaCategory | id, slug, name_ar, name_en, sort_order | 1-n Media |
| Media | id, category_id, title_ar, title_en, url, thumb_url, width, height, credit, license, license_url, source_url, review_status | n-1 MediaCategory; 1-n FavoriteMedia |

### 7.4 User activity <span class="tag tag-n">NEW</span>

Four separate favourite tables instead of one polymorphic table. The cost is three extra tables and a small service layer; the benefit is that the database can guarantee every favourite points at something that exists, which a `target_type` string plus `target_id` integer cannot.

| Entity | Key fields | Relations and constraints |
| --- | --- | --- |
| FavoriteAyah | id, user_id, ayah_id, created_at | FK User, FK Ayah. Unique `(user_id, ayah_id)`. Cascade delete with the user |
| FavoriteHadith | id, user_id, hadith_id, created_at | FK User, FK Hadith. Unique `(user_id, hadith_id)` |
| FavoriteZikr | id, user_id, zikr_id, created_at | FK User, FK Zikr. Unique `(user_id, zikr_id)` |
| FavoriteMedia | id, user_id, media_id, created_at | FK User, FK Media. Unique `(user_id, media_id)` |
| Bookmark | id, user_id, ayah_id, name, colour, note, created_at, updated_at | FK User, FK Ayah. Unique `(user_id, ayah_id, name)` so the same verse can hold several named bookmarks. Index `(user_id, created_at)` |
| Highlight | id, user_id, ayah_id, start_offset, end_offset, colour, note, created_at, updated_at | FK User, FK Ayah. Check `end_offset > start_offset`. Offsets are characters in `text_uthmani` and validated against its length on write |
| ReadingProgress | id, user_id (unique), surah_id, ayah_id, juz, page, updated_at | FK User, Surah, Ayah. One row per user: the current position only |
| ReadingSession | id, user_id, surah_id, from_ayah, to_ayah, pages, seconds, device, started_at, ended_at | FK User, Surah. Index `(user_id, started_at)`. The history behind progress, streaks and reading competitions |
| Achievement | id, slug, name_ar, name_en, description_ar, description_en, icon | 1-n UserAchievement |
| UserAchievement | id, user_id, achievement_id, awarded_at. Unique `(user_id, achievement_id)` | FK User, Achievement |
| Notification | id, user_id, type, title_ar, title_en, body_ar, body_en, link, read_at, created_at | FK User |

Guest favourites merge into these four tables through one service, `favourites.merge(userId, items[])`, which maps each local item to its typed table and reports what was added and what already existed.

### 7.5 Competitions and operations <span class="tag tag-c">CHANGED</span>

| Entity | Key fields | Relations |
| --- | --- | --- |
| Competition | id, slug, title_ar, title_en, description_ar, description_en, type (reading, memorisation, completion, quiz), rules_ar, rules_en, starts_at, ends_at, status (draft, published, running, closed, results), created_by | 1-n Registration, Submission; n-1 User (creator) |
| CompetitionRegistration | id, competition_id, user_id, registered_at, status. Unique `(competition_id, user_id)` | n-1 Competition, User |
| Submission | id, registration_id, submitted_by_id, amount, unit (pages, juz, score), evidence_url, note, submitted_at, status (pending, approved, rejected), reviewed_at, review_reason | n-1 CompetitionRegistration, User (submitter, explicit FK); 1-n SubmissionReview |
| SubmissionReview | id, submission_id, reviewer_id, decision, reason, reviewed_at | n-1 Submission, User |
| CompetitionResult | id, competition_id, user_id, rank, score, approved_units, finalised_at. Unique `(competition_id, user_id)` | n-1 Competition, User |
| ContentLicense | id, content_type, content_id, source_name, source_url, license_name, license_url, rights_holder, permission_ref, retrieved_at, verified_by, verified_at, status (unverified, cleared, rejected) | Polymorphic by design, because a licence belongs to a record of any content type. Enforced by a check constraint per type |
| AuditLog | id, actor_id, action, entity, entity_id, before (jsonb), after (jsonb), ip, request_id, created_at. Append only | n-1 User |
| Setting | key (unique), value (jsonb), updated_at | none |

The submission fix matters. Version 1.0 gave `User` a `submissions` relation while `Submission` had no user column, so the two did not match and the generated client would have had no `submittedBy` field. Now `Submission.submitted_by_id` is a real foreign key to `User`, denormalised from the registration on purpose: a registration can be transferred or cancelled, and the record of who submitted must survive that.

### 7.6 Rules the schema enforces

- **Quran text cannot drift.** `Ayah.text_uthmani` is written only by the import script. The API user has no update grant on the table, and every import is checksummed against the source.
- **No duplicate registration.** Unique `(competition_id, user_id)` makes FR-07-07 impossible to violate, whatever the client sends.
- **Rejected never counts.** Ranking queries read `status = 'approved'` only, and `CompetitionResult` is written once, at close, in one transaction.
- **Ranking is reproducible.** A materialised view computes standings from approved submissions with the tie-breaks in 2.4; it refreshes on approval and at close, so the leaderboard is a read.
- **Reading counts are measured.** Pages on a reading submission are recomputed from `ReadingSession` rows and the canonical page map at review time; a submitted number that disagrees with the sessions is shown to the reviewer as a discrepancy.
- **No illegal lifecycle transition.** A `CHECK` on the content tables plus a service guard rejects any transition not listed in 2.3, and an approval where author equals reviewer.
- **Nothing unlicensed goes public.** A published content row must have a `ContentLicense` row with `status = 'cleared'`. The publishing service refuses otherwise.
- **Nothing is silently deleted.** User-facing deletes are soft; audit rows are never updated or removed.
- **Every list is indexed.** `(surah_id, number_in_surah)`, `(user_id, created_at)` on notifications, sessions and bookmarks, `(competition_id, status)` on submissions, and a GIN index on the search vector.

### 7.7 Prisma sketch (core models, proposal only)

```prisma
model User {
  id             String   @id @default(cuid())
  fullName       String   @map("full_name")
  email          String   @unique
  passwordHash   String   @map("password_hash")
  language       String   @default("ar")
  theme          String   @default("light")
  status         String   @default("active")
  emailVerified  DateTime? @map("email_verified_at")
  createdAt      DateTime @default(now()) @map("created_at")
  roles          Role[]
  bookmarks      Bookmark[]
  highlights     Highlight[]
  progress       ReadingProgress?
  sessions       ReadingSession[]
  favAyahs       FavoriteAyah[]
  favHadiths     FavoriteHadith[]
  favZikrs       FavoriteZikr[]
  favMedia       FavoriteMedia[]
  registrations  CompetitionRegistration[]
  submissions    Submission[]  @relation("submitted_by")
  reviews        SubmissionReview[] @relation("reviewed_by")
  @@map("users")
}

model Bookmark {
  id        String   @id @default(cuid())
  userId    String   @map("user_id")
  ayahId    Int      @map("ayah_id")
  name      String
  colour    String   @default("gold")
  note      String?
  createdAt DateTime @default(now()) @map("created_at")
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  ayah      Ayah     @relation(fields: [ayahId], references: [id])
  @@unique([userId, ayahId, name])
  @@index([userId, createdAt])
  @@map("bookmarks")
}

model Highlight {
  id          String   @id @default(cuid())
  userId      String   @map("user_id")
  ayahId      Int      @map("ayah_id")
  startOffset Int      @map("start_offset")
  endOffset   Int      @map("end_offset")
  colour      String   @default("gold")
  note        String?
  createdAt   DateTime @default(now()) @map("created_at")
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  ayah        Ayah     @relation(fields: [ayahId], references: [id])
  @@index([userId, ayahId])
  @@map("highlights")
}

model ReadingSession {
  id        String   @id @default(cuid())
  userId    String   @map("user_id")
  surahId   Int      @map("surah_id")
  fromAyah  Int      @map("from_ayah")
  toAyah    Int      @map("to_ayah")
  pages     Int
  seconds   Int
  device    String?
  startedAt DateTime @map("started_at")
  endedAt   DateTime @map("ended_at")
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId, startedAt])
  @@map("reading_sessions")
}

model Submission {
  id             String   @id @default(cuid())
  registrationId String   @map("registration_id")
  submittedById  String   @map("submitted_by_id")
  amount         Int
  unit           String
  evidenceUrl    String?  @map("evidence_url")
  status         SubmissionStatus @default(PENDING)
  submittedAt    DateTime @default(now()) @map("submitted_at")
  registration   CompetitionRegistration @relation(fields: [registrationId], references: [id])
  submittedBy    User     @relation("submitted_by", fields: [submittedById], references: [id])
  reviews        SubmissionReview[]
  @@index([registrationId, status])
  @@map("submissions")
}
```

### 7.8 What changed in the schema, in one list <span class="tag tag-n">NEW</span>

1. `Favorite` (polymorphic) removed; `FavoriteAyah`, `FavoriteHadith`, `FavoriteZikr`, `FavoriteMedia` added, each with two real foreign keys and a uniqueness constraint.
2. `Bookmark` added: named, coloured, several per verse.
3. `Highlight` added: character range inside a verse, validated on write.
4. `ReadingSession` added; `ReadingProgress` stays as the single current-position row.
5. `Submission.submitted_by_id` added with an explicit relation, closing the ERD and Prisma mismatch.
6. `Submission.unit` added, so pages, juz and scores are not the same number.
7. `ContentLicense` added, and publishing requires a cleared row.
8. Content tables carry `review_status` and `published_at` instead of a free string, matching the lifecycle in 2.3.

---

## 8. External APIs and data sources

Everything below was chosen for three properties: it is documented, its terms allow what we are doing with it, and it can be replaced behind one module if the terms change.

| Need | Source | What we get | Terms | Risk |
| --- | --- | --- | --- | --- |
| Quran text (Uthmanic, Hafs) | Tanzil Quran text, mirrored by Al Quran Cloud | Verse text with tashkeel, surah metadata, juz, page, hizb | Verbatim use, no modification, attribution | Low |
| English translation | Pickthall or Yusuf Ali (public domain); Sahih International is copyrighted | Verse-level English | Public domain for the first two; permission needed for the third | Medium until the gate clears one |
| Tafsir | Ibn Kathir (Arabic, public domain); Muyassar (copyrighted edition) | Commentary per verse | Original works public domain; modern translations and digital editions are not | Medium |
| Audio, whole surah | mp3quran.net and its CDN | One file per surah per reciter | Free API; recordings distributed for listening; attribution expected | Medium |
| Audio, single ayah | everyayah.com | One file per verse | Free for non-commercial use, attribution | Low |
| Hadith | hadith-api (fawazahmed0) mirror of the canonical collections | Arabic text, English translation, book structure, grades | Repository is permissively licensed; the underlying data originates from sunnah.com, whose terms restrict bulk reuse | Medium |
| Azkar and duas | Hisn al-Muslim collections published as open JSON | Categories, texts, repeat counts, sources | Varies per edition | Medium |
| Islamic images | Wikimedia Commons with per-file licence metadata | Photos of mosques, calligraphy, ornament, manuscripts | Per file: CC0, public domain, CC BY or CC BY-SA; attribution for the last two | Low |
| Fonts | Amiri, IBM Plex Sans Arabic (SIL OFL); KFGQPC Uthmanic Hafs (King Fahd Complex) | Quranic and UI typefaces | OFL permits embedding and self-hosting; KFGQPC terms permit free distribution of the mushaf font | Low |
| Transactional email | Resend or equivalent | Verification, password reset, notifications | Free tier covers early volume; needs a domain with SPF and DKIM | Low |
| Hosting | Vercel or Netlify (web), Render or Railway (API), Neon (PostgreSQL) | Deployment, TLS, backups | Free or low-cost tiers | Low |
| Object storage (later) | Cloudflare R2 or S3-compatible | Uploaded images, self-hosted audio | Pay per use | Low |
| Error monitoring | Sentry free tier | Runtime errors with request IDs | Free for small projects | Low |

### 8.1 The rule you gave me, stated plainly

A free API or a publicly reachable file is not a redistribution licence. That sentence now governs the whole content pipeline, and it changes what the project does at the point of import, not at the point of complaint.

### 8.2 The licensing gate <span class="tag tag-n">NEW</span>

No content becomes public without a `ContentLicense` row in `cleared` status. The gate has five steps and every content type goes through all five.

| Step | What happens | Who | Recorded as |
| --- | --- | --- | --- |
| 1. Identify | Name the rights holder of the exact edition, not of the work. A public-domain Arabic tafsir and a modern English translation of it are two different rights questions | Whoever imports | `ContentLicense` row, `status = unverified` |
| 2. Read the terms | Read the terms of the source we actually take the bytes from, and quote the clause that permits redistribution | Whoever imports | `license_name`, `license_url`, quoted clause in the note |
| 3. Ask if unclear | If the terms are silent or ambiguous, ask the rights holder in writing and keep the reply | You or me | `permission_ref` with the date and the reply |
| 4. Verify | A second person confirms the licence covers our use: public website, free access, worldwide, indefinite | Reviewer (Q3) | `verified_by`, `verified_at`, `status = cleared` |
| 5. Publish | The publishing service refuses any record whose licence is not cleared | System | `published_at` |

The register is a page in the admin area listing every content type with its licence status, so at any moment the question "what are we allowed to publish today?" has an answer that is a database query, not a memory.

Pre-publication checklist, run once before the site goes public and again whenever content is added from a new source:

1. Every published row has a `cleared` licence row.
2. The credits page lists each source, its licence and a link.
3. Images show credit and licence in the lightbox.
4. No content was scraped from a site whose terms forbid it.
5. Quran text matches the imported checksum.
6. Every reciter's recordings are covered by the terms of the archive we stream from, or replaced.
7. The font licences are on file and the OFL notice ships with the build.
8. Nothing requiring permission we do not hold is live.

The fallback matters as much as the gate: if a verdict does not arrive, the site launches with what is unquestionably clear, which is the Arabic Quran text, public-domain tafsir, and images under CC0 or public domain. English translation, hadith translations and recitation are added as each verdict lands. The product degrades in content, never in legality.

### 8.3 What is currently verified, and what is not <span class="tag tag-n">NEW</span>

| Item | Current state | What closes it |
| --- | --- | --- |
| Quran text (Tanzil) | Terms read: verbatim, no modification, attribution. Compliant as designed | Nothing, other than the attribution in the footer |
| Amiri, IBM Plex Sans Arabic | SIL OFL, embedding permitted | Ship the notice |
| KFGQPC Uthmanic Hafs font | Not yet sourced. The mockups use Amiri Quran, which is OFL and correct for display but not the mushaf face you may want | Download, read the terms, decide |
| Pickthall or Yusuf Ali translation | Believed public domain in most jurisdictions; a jurisdiction check is prudent | A written note in the register |
| Ibn Kathir tafsir (Arabic) | Public domain as an original work; the digital edition's provenance needs checking | Confirm the edition we import from |
| Recitations (mp3quran, everyayah) | Terms read at a summary level only. Attribution expected, commercial use not established | Read the full terms, ask if needed |
| Hadith dataset | Permissive repository licence, but the data originates from a site whose terms restrict bulk reuse | Ask the mirror's maintainer for provenance, or use a reviewed dataset |
| Azkar | Edition not yet chosen | Choose the edition, read its terms |
| Images | Wikimedia Commons per-file metadata is authoritative and machine-readable | Automated check at import: no cleared licence, no publish |

The two items in this table that most affect what you see on day one are the English translation and the recitations. Everything else can launch in Arabic.

---

## 9. UI mockups <span class="tag tag-n">NEW</span>

Twelve screens are rendered: home, Quran reader and hadith library, each in Arabic RTL and English LTR, each in light and dark, each at desktop width and at phone width. They are built from the real bundled Quran and hadith data, not from placeholder text, so the Arabic you see is the Arabic the product will show.

Every screen exists as an image file and is attached to this document separately, so you can open them on a phone at full size. What follows is a selection.

<div class="gal">
<figure><img src="mockups/home-ar-light-desktop.png" alt="Home page, Arabic, light, desktop"><figcaption>Home, Arabic, light, 1440 px. Verse of the day, continue reading, the four content modules, reciter strip.</figcaption></figure>
<figure><img src="mockups/home-en-dark-desktop.png" alt="Home page, English, dark, desktop"><figcaption>Home, English, dark, 1440 px. Same structure mirrored to LTR, with the type carrying the design instead of decoration.</figcaption></figure>
<figure><img src="mockups/reader-ar-light-desktop.png" alt="Quran reader, Arabic, light, desktop"><figcaption>Reader, Arabic, light, 1440 px. Surah rail on the right, surah header, ayah blocks with eight-point star numerals, player bar pinned to the bottom.</figcaption></figure>
<figure><img src="mockups/reader-en-light-desktop.png" alt="Quran reader, English, light, desktop"><figcaption>Reader, English, light. The same components mirrored: rail on the left, Latin display face, translation under each verse.</figcaption></figure>
<figure><img src="mockups/hadith-ar-light-desktop.png" alt="Hadith library, Arabic, light, desktop"><figcaption>Hadith library, Arabic, light. Collections, books inside the collection, and hadith cards with source, book and number.</figcaption></figure>
<figure><img src="mockups/hadith-en-dark-desktop.png" alt="Hadith library, English, dark, desktop"><figcaption>Hadith library, English, dark. Grades, references and the search field.</figcaption></figure>
</div>

<div class="gal">
<figure class="phone"><img src="mockups/reader-ar-dark-mobile.png" alt="Quran reader, Arabic, dark, phone"><figcaption>Reader, Arabic, dark, phone at 390 px. Text size controls, surah header, verse actions, compact player.</figcaption></figure>
<figure class="phone"><img src="mockups/reader-en-light-mobile.png" alt="Quran reader, English, light, phone"><figcaption>Reader, English, light, phone. Verse number, translation, and the same actions in LTR.</figcaption></figure>
<figure class="phone"><img src="mockups/hadith-ar-light-mobile.png" alt="Hadith library, Arabic, light, phone"><figcaption>Hadith library, Arabic, phone. Two-up collection cards, then hadith cards.</figcaption></figure>
<figure class="phone"><img src="mockups/home-ar-dark-mobile.png" alt="Home, Arabic, dark, phone"><figcaption>Home, Arabic, dark, phone. The hero, verse of the day and continue-reading card, stacked.</figcaption></figure>
</div>

### 9.1 What the mockups decided, that a description could not

- **The palette is warm parchment and deep green-black, with gold used as a hairline and a numeral, never as a fill.** It reads as a manuscript, not as decoration, and it survives the switch to dark without a second design.
- **Scripture is set large and generously leaded.** The Arabic text at 34 px on desktop and 27 px on a phone, with 2.35 line height, is what makes the reader feel calm. Smaller type saved space and lost the point.
- **Eight-point star numerals instead of circles.** They carry the geometric motif into the one place the reader looks a hundred times a page.
- **The player is a floating bar, not a panel.** It stays out of the reading column on desktop and compresses to a single row on a phone, hiding the reciter selector and the surah chip below 700 px.
- **The surah header is a card with an arch hairline, revelation type, ayah count and juz.** It answers the three questions a reader has before starting.
- **Two faces carry the identity:** Amiri Quran for scripture, IBM Plex Sans Arabic for the interface, Cormorant Garamond for English display. Three faces, self-hosted, subset.

### 9.2 What the mockups exposed

Building from real data found three problems that a description would have hidden, and they are now on the work list rather than in a footnote.

1. **The hadith dataset has no Arabic book names.** Its Arabic edition still labels the books in English ("Revelation", "Belief"), so an Arabic interface shows an English word in the middle of an Arabic sentence. The mockups use a small Arabic name map for the books shown; production needs a complete, reviewed Arabic name map per collection, which is content work with a reviewer's name on it.
2. **The Uthmanic mushaf font is not sourced yet.** The mockups use Amiri Quran, which is OFL and renders correctly. Whether to ship the KFGQPC face is a licensing and a design decision, and it is listed in 8.3.
3. **The English translation data carries trailing separators.** Some verses in the mirrored Sahih translation end with a stray " -". Display trims it, but the import should normalise it, and the licence question for that translation is still open, which is why the English mockup is not evidence that we may publish it.

None of the three changes the design. All three would have been invisible in a written description.

---

## 10. Risks

| Risk | Likelihood | Effect | What we do about it |
| --- | --- | --- | --- |
| A licence verdict is slow or negative | Medium | English translation, tafsir or recitation delayed | Launch Arabic with clear content; add editions as verdicts land (8.2) |
| The design needs a second direction after review | Medium | Phase A grows by up to 4 days | Review the mockups before Phase A starts; this document exists so that decision is cheap |
| Reading sessions are gamed | Low | A leaderboard loses meaning | Server-computed pages, implausible-rate flags, supervisor review (2.4) |
| Scope grows during the MVP | Medium | The MVP slips week for week | Each phase has acceptance criteria; anything added is scheduled into a later phase, not absorbed |
| Free hosting tiers hit a limit at launch | Low | A monthly cost appears | Sized for a few hundred users; the tier is a bill, not a blocker |
| The reviewer is unavailable when content is ready | Medium | Content waits at the gate | The gate is per item, so the site can publish what is approved and hold the rest |
| Hadith provenance turns out to be unacceptable | Medium | The hadith library needs a different dataset | The import is one script behind one repository interface; swapping the dataset does not touch a component |

---

## Appendix A. Proposed API surface

| Module | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/verify-email`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me` |
| Users | `GET /users/me`, `PATCH /users/me`, `PATCH /users/me/password`, `DELETE /users/me`, `GET /users/me/activity` |
| Favourites <span class="tag tag-c">CHANGED</span> | `GET /users/me/favourites?type=ayah\|hadith\|zikr\|media`, `POST /users/me/favourites/:type`, `DELETE /users/me/favourites/:type/:id`, `POST /users/me/favourites/merge` |
| Reading <span class="tag tag-n">NEW</span> | `GET /users/me/progress`, `PUT /users/me/progress`, `GET /users/me/sessions`, `POST /users/me/sessions`, `GET /users/me/bookmarks`, `POST /users/me/bookmarks`, `PATCH /users/me/bookmarks/:id`, `DELETE /users/me/bookmarks/:id`, `GET /users/me/highlights?ayahId=`, `POST /users/me/highlights`, `PATCH /users/me/highlights/:id`, `DELETE /users/me/highlights/:id`, `POST /users/me/reading/merge` |
| Quran | `GET /quran/surahs`, `GET /quran/surahs/:number`, `GET /quran/surahs/:number/ayahs?page=`, `GET /quran/ayahs/:id`, `GET /quran/search?q=` |
| Audio | `GET /audio/reciters`, `GET /audio/reciters/:slug`, `GET /audio/reciters/:slug/surahs/:number` |
| Tafsir | `GET /tafsir/books`, `GET /tafsir/books/:slug/ayahs/:ayahId`, `GET /tafsir/search?q=` |
| Hadith | `GET /hadith/collections`, `GET /hadith/collections/:slug`, `GET /hadith/collections/:slug/books/:bookNumber`, `GET /hadith/search?q=` |
| Azkar | `GET /azkar/categories`, `GET /azkar/categories/:slug` |
| Gallery | `GET /gallery/categories`, `GET /gallery/images?category=&page=` |
| Competitions | `GET /competitions`, `GET /competitions/:slug`, `POST /competitions/:slug/register`, `GET /competitions/:slug/leaderboard`, `POST /competitions/:slug/submissions`, `GET /competitions/:slug/my-progress` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` |
| Admin | `GET /admin/stats`, `GET/POST/PATCH /admin/users`, `GET/POST/PATCH /admin/roles`, `GET/POST/PATCH /admin/competitions`, `GET /admin/submissions?status=`, `PATCH /admin/submissions/:id/review`, `GET/POST/PATCH /admin/reciters`, `GET/POST/PATCH /admin/hadith`, `GET/POST/PATCH /admin/azkar`, `GET/POST/PATCH /admin/media`, `GET /admin/content-review`, `POST /admin/content/:type/:id/transition`, `GET /admin/licenses`, `PATCH /admin/licenses/:id`, `GET /admin/audit-logs` |
| System | `GET /health` |

---

## Appendix B. Design system seed

The values below are the ones the mockups actually use, taken from the stylesheet that rendered them, so this appendix and section 9 cannot disagree.

**Direction.** A manuscript feeling, not a mosque-decoration feeling: warm parchment in light mode, deep green-black in dark mode, thin gold hairlines, an eight-point star as a numeral marker, generous white space, and typography that carries the design. No clip-art crescents, no busy backgrounds.

**Colour, light.** Background `#f6f1e6`, soft background `#efe8d9`, surface `#fffcf5`, inset `#f2ebdc`, hairline `#e3d8c1`, hairline strong `#cdbe9f`, ink `#14231e`, ink-2 `#3c4c45`, ink-3 `#6e7c74`, brand `#0e3b31`, brand-2 `#17564a`, brand ink `#fbf7ec`, gold `#9a7326`, gold-2 `#c6a34a`, gold soft `#f0e5cb`.

**Colour, dark.** Background `#07100e`, soft `#0a1613`, surface `#0d1a17`, inset `#12221e`, hairline `#1e302b`, hairline strong `#2e4a42`, ink `#f0eadc`, ink-2 `#bcb9ac`, ink-3 `#86938c`, brand `#1b5e4f`, brand-2 `#26776a`, gold `#d8b877`, gold-2 `#e7ce97`, gold soft `#172722`.

**Type.** Amiri Quran for scripture, never letter-spaced, sized by the reader. IBM Plex Sans Arabic for interface text in both languages, with the Latin subset of the same family for English body text. Cormorant Garamond for English display headings, Amiri for Arabic display headings. All self-hosted, all subset, `font-display: block` for scripture and `swap` for interface text.

**Scale.** Hero 3.6 to 7.5 rem (clamp), display 2.1 to 3.25 rem, page title 2.5 rem on desktop and 1.75 rem on a phone, body 1 rem at 1.75 line height, Quranic text 1.4 to 3.4 rem at 2.35 line height.

**Shape and depth.** Radii 4, 8, 12, 18, 26, 34 px and a full pill for controls. Three shadows only: a soft card lift, a card inset highlight, and a floating bar. Borders carry most of the structure.

**Components for Phase A.** Button (primary, secondary, ghost, gold, small), icon button, pill switch for language and theme, card, collection card, hadith card, chip, filter group, input, select, modal and sheet, star numeral, arch hairline, section heading, empty state, loading skeleton, error state, toast, player bar, verse action row.

**Motion.** Short and calm: 150 to 250 ms, ease-out, no bouncing, nothing that distracts during reading. Reduced motion respected.

---

## What happens next

1. Look at the twelve screens in section 9, or open the attached images on your phone. If the direction is wrong, say so now; changing it costs a day at this point and weeks later.
2. Confirm the three open items in 0.3 when you have answers: the reviewer, the licence verdicts as they arrive, and the domain.
3. Approve this document. Approval is what starts Phase A, the design system and the shell, and nothing before it.
4. From then on, each phase closes with a review document, and no phase starts before you approve the one before it.

Nothing in this document is implementation. It commits to no code, no library version and no screen until you approve it.
