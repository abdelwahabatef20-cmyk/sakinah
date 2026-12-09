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
---

## 3. Missing and ambiguous requirements

The SRS is unusually complete for a student project, but it leaves a set of decisions open that change the architecture or carry legal weight. They are grouped below: first what we will decide ourselves unless you object, then the nine questions that need you.

### 3.1 Decisions we propose

| # | Topic | Proposal | Why |
| --- | --- | --- | --- |
| P1 | Quran text edition | Uthmanic Hafs script from Tanzil / King Fahd Complex, imported once, checksummed, stored read-only, served from static files with long cache headers | Matches FR-02's special requirement that the text cannot be modified arbitrarily |
| P2 | Guest behaviour | Guests get local favourites and a local reading position; on sign-up those merge into the account once | Keeps the reader useful before login without a forced account wall |
| P3 | State management | TanStack Query for server state, small React Contexts for session, theme, locale and player | The SRS says "appropriate state management"; Redux adds ceremony with no benefit for this shape of app |
| P4 | Search engine | PostgreSQL full-text search with the Arabic configuration plus trigram similarity for partial words; a search index table maintained by triggers | Avoids running a second service in v1 while still supporting FR-12 |
| P5 | Audio in v1 | Stream from the recitation CDNs with attribution; keep the URL building behind a single module so self-hosting later is a one-file change | Self-hosting every surah for several reciters is tens of gigabytes; not needed to launch |
| P6 | Content workflow | Content states: draft, in review, published, archived. Only published content is public. Quran text has no draft state because it is never edited | Satisfies FR-11-11 and the brief's "require review before publishing religious content" |
| P7 | Session storage | Access token in memory, refresh token in an httpOnly, SameSite=Strict cookie with rotation | Protects against token theft through XSS, which localStorage tokens allow |
| P8 | Language of content | Interface fully bilingual. Content is bilingual where a licensed source exists (Quran translation, some hadith and tafsir); otherwise the Arabic is shown with a note | Honest about what is translated instead of machine-translating scripture |

### 3.2 Nine questions

Each has a default, so an unanswered question does not block the build. Answer in a line each, for example "Q1: Pickthall, Ibn Kathir and Muyassar".

**Q1. English translation and tafsir sources (legal).**
Sahih International, which the SRS-era plan implies, is a copyrighted work owned by its publisher. So is the Muyassar tafsir's digital edition. For a public platform we should publish text we are allowed to publish.
*Options:* (a) Pickthall or Yusuf Ali translation, both public domain, plus Ibn Kathir tafsir, public domain in Arabic; (b) keep Sahih International and Muyassar and obtain written permission, which we cannot do for you; (c) Arabic-only tafsir in v1 and add translation later.
*Default: (a), with the source and licence recorded per entry and shown in the UI.*

**Q2. Audio: hosting and reciters.**
How many reciters at launch, and are we allowed to stream from the public archives? Streaming means the audio is served by a third party and could disappear; self-hosting means storage and bandwidth cost.
*Default: four reciters at launch (Alafasy, Abdul Basit, Al-Husary, Al-Minshawi), streamed with attribution, self-hosted later if a reciter's permission requires it.*

**Q3. Who reviews religious content before it goes public?**
The SRS names a Content Reviewer role but not a person. This decides whether a content manager can publish alone or needs a second approval, and who signs off on hadith selections.
*Default: content managers draft, the super admin (you) approves, every approval is written to the audit log. If you have a reviewer, name them and they get a dedicated role.*

**Q4. Competition verification and ranking.**
The SRS says rejected submissions never count and that ranking depends on competition type, but does not define the formulas or how a submission is proven.
*Default formulas:* reading competition ranks by approved pages, ties broken by the earlier approval timestamp; memorisation ranks by approved juz, same tie-break; completion challenge ranks by the order in which full completion was approved; quiz ranks by score, ties by shortest time. Submissions carry an optional evidence link or note and are approved manually by a supervisor. No automatic verification of recitation in v1, which the SRS also excludes.

**Q5. Release order.**
The SRS puts accounts, dashboard, competitions and admin in the MVP, and hadith, azkar, tafsir and images in version 2.0. Your priority is the opposite for hadith and images. I propose the re-sequenced roadmap in section 6: reader, audio, hadith and images first, accounts and competitions next.
*Default: follow the roadmap in section 6 as written.*

**Q6. Email.**
Is email needed in v1? It is used for verification and password reset, and optionally for notifications. Without it, registration cannot verify addresses and password reset has no channel.
*Default: yes, transactional email only, through a free-tier provider such as Resend, with a no-reply address on your domain. Verification is required before competing, not before reading.*

**Q7. Authentication extras.**
Do you want Google sign-in in v1, and should email verification be mandatory for every account?
*Default: email and password only in v1, verification required before entering a competition, Google sign-in considered for v1.5.*

**Q8. Deployment, domain and scale.**
Where does this live when it is public, and roughly how many users do you expect in the first months? This decides free tiers versus paid, and whether we need Redis and a CDN.
*Default: web on Vercel or Netlify, API on Render or Railway, PostgreSQL on Neon, a domain you own, sized for a few hundred users, all on free or low-cost tiers.*

**Q9. JavaScript or TypeScript.**
Your brief specifies JavaScript and the SRS lists JavaScript. TypeScript would catch a large class of errors in a codebase of this size, especially around the database and API boundaries.
*Default: follow your brief, plain JavaScript with JSDoc types on the data layer and ESLint enforced. Say the word and I will use TypeScript instead; the folder structure is identical.*

### 3.3 Assumptions we will proceed with

- One Quran script (Hafs) and one translation at launch; additional scripts and translations are a data change, not a code change.
- Arabic-Indic numerals in the Arabic interface, Latin numerals in English.
- Competitions are created by staff, not by users.
- The image library is curated by staff from licensed sources; user uploads are not part of v1.
- No payment, no advertising, no third-party analytics beyond privacy-friendly page counts.
- Hosting is a single region; the audience is primarily in Egypt and the wider Arabic-speaking world.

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
   |  player), Tailwind design tokens     |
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
     Prisma  |                  |  presigned uploads (v1.5)
             v                  v
   +------------------+   +---------------------+
   |  PostgreSQL 16   |   |  Object storage     |
   |  content, users, |   |  images, future     |
   |  competitions    |   |  audio              |
   +------------------+   +---------------------+

   Static delivery (CDN): Quran JSON, recitation URL manifests, bundled fonts, image files
```

### 4.2 Frontend

- **React 18 with Vite**, JavaScript, Tailwind CSS, React Router, Axios.
- **Feature-based structure.** Each domain (quran, audio, hadith, gallery, competitions, admin) owns its components, hooks and API calls. Shared visual primitives live in one place and are the only way to render a button, card, chip or modal.
- **Design tokens as the single source of colour and type.** Semantic names (`bg-surface`, `text-ink-2`, `border-line`, `text-gold`) map to CSS variables that flip with the theme. No component hard-codes a hex value, which is what makes a second theme and a second language cheap.
- **Typography.** A Quranic face for scripture with the leading it needs for tashkeel, a clean Arabic UI face, and a Latin display face for English headings. Fonts are self-hosted and subset, not loaded from a CDN at runtime.
- **RTL by construction.** `dir` on the document, logical CSS properties (`margin-inline`, `inset-inline`) everywhere, no `left` or `right` in component CSS except for deliberate physical effects.
- **Data layer behind interfaces.** Components never fetch a URL directly; they call a repository module. The bundled JSON data source of v1 is replaced by the API implementation later without touching a component.
- **Player as a single engine.** One audio element owned by a provider, so playback continues across navigation, and the player bar and the reader both read the same state.

### 4.3 Backend

- **Layered Express:** routes declare paths and middleware only; controllers parse input and shape responses; services hold business rules and transactions; repositories own Prisma queries. A rule like "a rejected submission never counts" lives in one service, not in five controllers.
- **Validation at the edge** with Zod schemas shared by the request validator and the OpenAPI/Postman collection, so documentation cannot drift from behaviour.
- **Authentication:** Argon2id password hashing, short-lived access JWT, refresh token in an httpOnly cookie with rotation and reuse detection, explicit logout that revokes the refresh token.
- **Authorisation:** permission strings checked by middleware (`competition:review`, `content:publish`, `user:manage`), resolved from role at request time so a permission change takes effect immediately.
- **Audit log:** every admin mutation writes an append-only record with actor, action, target, before and after values, IP and request ID.
- **Error handling:** one error middleware, a stable error envelope, no stack traces in production, every unexpected error logged with its request ID.

### 4.4 API conventions

- Base path `/api/v1`, JSON only, `snake_case` in payloads to match the database and `camelCase` in the frontend after mapping.
- Collections paginate with `?page=&limit=` and return `{ data, meta: { page, limit, total } }`.
- Errors return `{ error: { code, message, details } }` with a machine-readable code such as `AUTH_INVALID_CREDENTIALS`.
- Public content endpoints send `ETag` and `Cache-Control` so the CDN absorbs repeat reads.
- Every endpoint in Appendix A is documented in a Postman collection generated from the route definitions.

### 4.5 Security

| Threat | Mitigation |
| --- | --- |
| Credential theft | Argon2id, rate-limited login, generic error messages, optional 2FA later |
| Token theft through XSS | Access token in memory only, refresh token httpOnly and SameSite, strict CSP |
| CSRF on cookie endpoints | SameSite=Strict plus a double-submit token on the refresh endpoint |
| Privilege escalation | Permission checks on the server for every mutation, never trusted from the client |
| IDOR on submissions and profiles | Ownership checks in the service layer, not just route guards |
| Abuse and scraping | Per-IP and per-user rate limits, Cloudflare in front in production |
| Malicious uploads | Type and size validation, re-encoding images, no executable content served from the app domain |
| Content tampering | Quran text immutable, seeded from a checksummed source, database role without update rights on that table |

### 4.6 Performance

- Route-level code splitting; the reader, the audio library, the hadith library and the admin bundle load separately.
- Quran content split per surah, cached in the browser after first read, served with immutable cache headers.
- Images served as WebP with `srcset` and lazy loading below the fold.
- Fonts subset and preloaded, `font-display: swap`, no third-party font request.
- Budgets: under 200 KB of JavaScript on first load for the home page, under 2.5 s LCP on a mid-range Android phone over 4G.

### 4.7 Accessibility

WCAG 2.1 AA as the target: contrast checked for both themes, full keyboard operation including the player, visible focus rings, labelled icon buttons, `aria-live` for playback and form errors, and a reading experience that respects the user's font size choice.

### 4.8 Internationalisation

A typed dictionary per language with identical key sets, so a missing translation fails at build time rather than showing an empty label. Numbers and dates formatted per locale. Language and theme are persisted per user, and for guests in local storage. Content language is a property of the record, not of the interface.

### 4.9 Observability and operations

Structured JSON logs with a request ID, a `/health` endpoint for uptime checks, nightly database backups with a documented restore procedure, and error monitoring. Every environment has its own `.env`, and `.env.example` documents each variable.

### 4.10 Environments

Local (Docker Compose with PostgreSQL, seeded), staging (same code, separate database, used for review before each phase closes), production. Migrations run as a release step, never on server start.

---

## 5. Proposed folder structure

A monorepo with npm workspaces: one repository, two applications, shared configuration. This keeps the frontend and backend in step and lets a change to a shared enum land in one commit.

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
│   │       │   ├── quran/          # SurahRail, AyahBlock, SurahHeader
│   │       │   ├── audio/          # ReciterCard, SurahPicker
│   │       │   ├── hadith/
│   │       │   ├── gallery/
│   │       │   ├── competitions/
│   │       │   └── admin/
│   │       ├── pages/              # one file per route, composition only
│   │       ├── services/           # API clients, one per module
│   │       ├── data/               # repository interfaces + implementations
│   │       ├── providers/          # session, theme, locale, preferences, player
│   │       ├── hooks/              # useAsync, useCopy, usePagination
│   │       ├── i18n/               # dictionary.ar.js, dictionary.en.js, provider
│   │       ├── styles/             # tokens.css, fonts.css, index.css
│   │       └── lib/                # format, storage, arabic normalisation, cn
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
│           ├── utils/              # pagination, response, errors, hashing
│           ├── app.js              # express app wiring
│           └── server.js           # http listener, graceful shutdown
│
├── packages/
│   └── shared/                     # enums, permission names, validation schemas
│
├── scripts/                        # one-off data importers (quran, hadith, images)
├── docs/                           # SRS, architecture, API, ERD, runbook
├── .env.example
├── docker-compose.yml              # local PostgreSQL
└── package.json                    # workspaces, root scripts
```

### 5.1 Where a new feature goes

The rule is: pages compose, features own behaviour, `services` talk to the network, `data` talks to the source, `ui` knows nothing about domains.

| I want to add... | Touch these |
| --- | --- |
| A new page at `/tafsir` | `pages/TafsirPage.jsx`, a route in `app/router.jsx`, a nav entry in `components/layout/Header.jsx`, strings in both dictionaries |
| A new domain (for example azkar) | `features/azkar/`, `services/azkarApi.js`, `data/azkar/`, backend `modules/azkar/` |
| A new reusable visual element | `components/ui/`, styled only from tokens, no domain imports |
| A new colour or type size | `styles/tokens.css` only, then it is available everywhere |
| A new API endpoint | backend `modules/<domain>/routes.js`, `controller.js`, `service.js`, `schema.js`, plus an entry in the Postman collection |
| A new database field | `prisma/schema.prisma`, a migration, the module's service, and the matching TypeScript-free JSDoc type in `data/types.js` |
| A new string in the interface | `i18n/dictionary.ar.js` and `i18n/dictionary.en.js`, same key, or the build fails |
| A new permission | `packages/shared/permissions.js`, a role seed, a check in the route middleware |
---

## 6. Development roadmap

Eleven phases. Each one closes with a review gate: what was built, the files created and changed, how to run and test it, and what is still open. Nothing moves to the next phase until you approve the current one.

The order reflects your priorities: the design system comes first so the look is settled before features exist, then the ayat, then per-surah audio, then the hadith and image libraries, then accounts and competitions.

Estimates assume roughly four focused hours a day.

| Phase | Goal | Key work | Exit criteria | Est. |
| --- | --- | --- | --- | --- |
| 0 | Analysis (this document) | SRS review, ambiguities, architecture, roadmap, ERD, sources | Your approval | done |
| 1 | Design system and app shell | Tokens (colour, type, spacing, radius, elevation), light and dark themes, bilingual typography, component library (button, card, chip, modal, input, star numeral, ornament), header and footer, language and theme switch, empty, loading and error states, responsive breakpoints, home page composition | Every component exists in both themes and both directions, reviewed on phone, tablet and desktop before feature work starts | 6 |
| 2 | Quran reader (ayat) | Quran data import with checksums, surah index with search and filters, ayah view with tashkeel and verse numbering, juz and hizb navigation, surah header with metadata, verse actions, font size control, last-read position, deep links | All 114 surahs render correctly in both languages, text verified against the source, reading position survives a reload | 10 |
| 3 | Audio recitation (per surah) | Reciter list and profiles, whole-surah playback, player bar with seek, volume, previous and next, preferred reciter, playback that survives navigation, error states for a missing file | Every surah plays end to end for every launch reciter, on phone and desktop, with no broken control | 6 |
| 4 | Hadith library | Collections, books and chapters, hadith cards with source, book, number and grade, section filtering, search, favourite and share | Browse from collection to a single hadith in three taps, search returns within a second, grades display with their authority | 6 |
| 5 | Islamic image library | Categories, responsive masonry or grid, lightbox with credit and licence, download where permitted, search, favourites | 30 or more licensed images across five categories, every image shows its credit and licence, grid stays fast on mobile | 5 |
| 6 | Accounts, dashboard, saved data | Register, log in, log out, verification, password reset, profile, favourites, reading progress, session handling, guest-to-account merge | A guest's favourites and position survive sign-up, sessions expire correctly, protected routes redirect cleanly | 9 |
| 7 | Competitions, leaderboard, notifications | Competition CRUD for staff, registration, submissions, supervisor review, approve and reject, ranking per type, leaderboard, automatic close, in-app notifications | A full competition runs from creation to published results with rejected submissions excluded from ranking | 12 |
| 8 | Admin dashboard | Users, roles and permissions, content management with review workflow, competitions and participants, reciters and audio, hadith and azkar, images and categories, reports, audit log viewer | Every admin action is permission-checked on the server and appears in the audit log with actor and before/after values | 10 |
| 9 | Tafsir, azkar, unified search | Tafsir books and per-verse commentary, azkar categories with counters, one search across Quran, hadith, azkar, reciters, tafsir and images with Arabic normalisation | Search finds an Arabic verse typed without diacritics, tafsir opens from a verse, azkar counters persist | 7 |
| 10 | Testing, security, accessibility, performance | Unit and integration tests on the service layer, API tests in Postman, permission matrix tests, keyboard and screen-reader pass, Lighthouse budget, load test on the reader | Documented test report, no high-severity finding open, accessibility and performance budgets met | 6 |
| 11 | Deployment and handover | Production environments, migrations, backups and a restore drill, domain and HTTPS, monitoring and alerts, API documentation, admin guide | Live URL, documented runbook, and a restore performed once from a backup | 3 |

**Total:** about 80 focused working days, delivered phase by phase with a review after each.

Two notes on sequencing. Phase 1 is deliberately visual only: it produces the design language and a finished home page so you can judge the look before a single feature screen is built, which is exactly the thing you said matters most. And phases 2 to 5 are ordered ayat, audio, hadith, images, so the four parts you named are all live before accounts exist.

---

## 7. Database ERD proposal

Twenty-four entities in five groups. The SRS names most of them; the additions are tokens, review workflow, and the separation between a submission and a reviewed result.

### 7.1 Identity and access

| Entity | Key fields | Relations |
| --- | --- | --- |
| User | id, full_name, email (unique), password_hash, avatar_url, preferred_language, theme, status, email_verified_at, created_at, updated_at | 1-n RefreshToken, Favorite, ReadingProgress, CompetitionRegistration, Notification; n-n Role |
| Role | id, name (unique), label_ar, label_en, is_system | n-n User, n-n Permission |
| Permission | id, key (unique, e.g. `competition:review`), label_ar, label_en | n-n Role |
| RefreshToken | id, user_id, token_hash, expires_at, revoked_at, user_agent, ip | n-1 User |
| PasswordResetToken | id, user_id, token_hash, expires_at, used_at | n-1 User |
| EmailVerificationToken | id, user_id, token_hash, expires_at, used_at | n-1 User |

### 7.2 Quran and recitation content (read-only at runtime)

| Entity | Key fields | Relations |
| --- | --- | --- |
| Surah | id, number (unique 1-114), name_ar, name_en, translation_en, revelation_type, ayah_count, first_juz, page_start, page_end | 1-n Ayah |
| Ayah | id, surah_id, number_in_surah, global_number (unique), text_uthmani, text_simple, translation, juz, hizb_quarter, page, sajda | n-1 Surah; 1-n TafsirEntry, Favorite, ReadingProgress |
| Reciter | id, slug, name_ar, name_en, origin_ar, origin_en, bio_ar, bio_en, image_url, sort_order, is_active | 1-n RecitationAudio |
| RecitationAudio | id, reciter_id, surah_id, url, duration_seconds, bitrate, source, license_note | n-1 Reciter, Surah |
| TafsirBook | id, slug, name_ar, name_en, author_ar, author_en, language, license_note, is_published | 1-n TafsirEntry |
| TafsirEntry | id, book_id, ayah_id, text, source_ref, review_status | n-1 TafsirBook, Ayah |

### 7.3 Hadith, azkar and media

| Entity | Key fields | Relations |
| --- | --- | --- |
| HadithCollection | id, slug, name_ar, name_en, author_ar, hadith_count, license_note, is_published | 1-n HadithBook |
| HadithBook | id, collection_id, number, name_ar, name_en, hadith_count | n-1 HadithCollection; 1-n Hadith |
| Hadith | id, book_id, number_in_book, text_ar, text_en, narrator, grade, grade_by, reference, review_status | n-1 HadithBook; 1-n Favorite |
| AzkarCategory | id, slug, name_ar, name_en, sort_order | 1-n Zikr |
| Zikr | id, category_id, text_ar, translation_en, repeat_count, source, virtue, review_status | n-1 AzkarCategory |
| MediaCategory | id, slug, name_ar, name_en, sort_order | 1-n Media |
| Media | id, category_id, title_ar, title_en, url, thumb_url, width, height, credit, license, license_url, source_url, is_published | n-1 MediaCategory; 1-n Favorite |

### 7.4 User activity

| Entity | Key fields | Relations |
| --- | --- | --- |
| Favorite | id, user_id, target_type (ayah, hadith, zikr, media), target_id, created_at. Unique on (user_id, target_type, target_id) | n-1 User |
| ReadingProgress | id, user_id, surah_id, ayah_id, juz, updated_at. Unique on (user_id) for the current position, with a history table if per-day streaks are wanted later | n-1 User, Surah, Ayah |
| Achievement | id, slug, name_ar, name_en, description_ar, description_en, icon | 1-n UserAchievement |
| UserAchievement | id, user_id, achievement_id, awarded_at. Unique on (user_id, achievement_id) | n-1 User, Achievement |
| Notification | id, user_id, type, title_ar, title_en, body_ar, body_en, link, read_at, created_at | n-1 User |

### 7.5 Competitions and operations

| Entity | Key fields | Relations |
| --- | --- | --- |
| Competition | id, slug, title_ar, title_en, description_ar, description_en, type (reading, memorisation, completion, quiz), rules_ar, rules_en, starts_at, ends_at, status (draft, published, running, closed, results), created_by | 1-n CompetitionRegistration, Submission; n-1 User |
| CompetitionRegistration | id, competition_id, user_id, registered_at, status. Unique on (competition_id, user_id) to block duplicates | n-1 Competition, User |
| Submission | id, registration_id, amount (pages, juz, score), evidence_url, note, submitted_at, status (pending, approved, rejected) | n-1 CompetitionRegistration; 1-n SubmissionReview |
| SubmissionReview | id, submission_id, reviewer_id, decision, reason, reviewed_at | n-1 Submission, User |
| CompetitionResult | id, competition_id, user_id, rank, score, approved_units, finalised_at. Unique on (competition_id, user_id) | n-1 Competition, User |
| AuditLog | id, actor_id, action, entity, entity_id, before (jsonb), after (jsonb), ip, request_id, created_at. Append only | n-1 User |
| Setting | key (unique), value (jsonb), updated_at | none |

### 7.6 Rules the schema enforces

- **Quran text cannot drift.** `Ayah.text_uthmani` is written only by the import script. The API user has no update grant on the table, and every import is checksummed against the source.
- **No duplicate registration.** A unique constraint on `(competition_id, user_id)` makes FR-07-07 impossible to violate, whatever the client sends.
- **Rejected never counts.** Ranking queries join on `status = 'approved'` only, and `CompetitionResult` is written once, at close, by a single service function inside a transaction.
- **Ranking is reproducible.** A materialised view computes standings from approved submissions with the tie-break rules; it is refreshed when a review is approved and once at close, so the leaderboard is a read, not a calculation per request.
- **Nothing is silently deleted.** User-facing deletes are soft deletes; audit rows are never updated or removed.
- **Every list is indexed.** `(surah_id, number_in_surah)`, `(user_id, created_at)` on notifications, `(competition_id, status)` on submissions, and a GIN index on the search vector.

### 7.7 Prisma sketch (core models, proposal only)

```prisma
model User {
  id            String   @id @default(cuid())
  fullName      String   @map("full_name")
  email         String   @unique
  passwordHash  String   @map("password_hash")
  language      String   @default("ar")
  theme         String   @default("light")
  status        String   @default("active")
  emailVerified DateTime? @map("email_verified_at")
  createdAt     DateTime @default(now()) @map("created_at")
  roles         Role[]
  favourites    Favorite[]
  progress      ReadingProgress?
  registrations CompetitionRegistration[]
  submissions   Submission[] @relation("submitted_by")
  reviews       SubmissionReview[] @relation("reviewed_by")
  @@map("users")
}

model Competition {
  id          String   @id @default(cuid())
  slug        String   @unique
  titleAr     String   @map("title_ar")
  titleEn     String   @map("title_en")
  type        CompetitionType
  startsAt    DateTime @map("starts_at")
  endsAt      DateTime @map("ends_at")
  status      CompetitionStatus @default(DRAFT)
  registrations CompetitionRegistration[]
  results     CompetitionResult[]
  @@index([status, endsAt])
  @@map("competitions")
}

model Submission {
  id             String   @id @default(cuid())
  registrationId String   @map("registration_id")
  amount         Int
  evidenceUrl    String?  @map("evidence_url")
  status         SubmissionStatus @default(PENDING)
  submittedAt    DateTime @default(now()) @map("submitted_at")
  registration   CompetitionRegistration @relation(fields: [registrationId], references: [id])
  reviews        SubmissionReview[]
  @@index([registrationId, status])
  @@map("submissions")
}

model Ayah {
  id            Int    @id @default(autoincrement())
  surahId       Int    @map("surah_id")
  numberInSurah Int    @map("number_in_surah")
  globalNumber  Int    @unique @map("global_number")
  textUthmani   String @map("text_uthmani")
  translation   String
  juz           Int
  page          Int
  surah         Surah  @relation(fields: [surahId], references: [id])
  @@unique([surahId, numberInSurah])
  @@map("ayahs")
}
```

---

## 8. External APIs and data sources

Everything below was chosen for three properties: it is documented, it is licensed for public use, and it can be replaced behind one module if the terms change.

| Need | Source | What we get | Licence and terms | Action required | Risk |
| --- | --- | --- | --- | --- | --- |
| Quran text (Uthmanic, Hafs) | Tanzil Quran text, mirrored by Al Quran Cloud | Verse text with full tashkeel, surah metadata, juz, page, hizb | Tanzil terms: verbatim use, no modification, attribution | Store source and retrieval date, checksum on import, attribution in the footer | Low |
| English translation | Pickthall or Yusuf Ali (public domain); Sahih International is copyrighted | Verse-level English | Public domain for Pickthall and Yusuf Ali; Sahih International needs permission | Confirm the choice (Q1) and record the licence per edition | Medium until Q1 is answered |
| Tafsir | Ibn Kathir (Arabic, public domain); Muyassar (copyrighted edition) | Commentary per verse | Original works are public domain; modern translations and digital editions are not | Confirm books (Q1), record licence per book, publish only cleared books | Medium |
| Audio, whole surah | mp3quran.net and its CDN | One file per surah per reciter | Free API; recordings distributed for listening; attribution expected | Confirm reciters (Q2), credit reciters and the archive | Medium |
| Audio, single ayah | everyayah.com | One file per verse | Free for non-commercial use, attribution | Ask before any commercial use; keep behind the same audio module | Low |
| Hadith | hadith-api (fawazahmed0), a public mirror | Arabic text, English translation, book structure, grades | Repository is permissively licensed; the underlying collection data originates from sunnah.com, whose terms restrict bulk reuse | Confirm the mirror is acceptable for a public launch; prefer a licensed or self-reviewed dataset for production | Medium |
| Azkar and duas | Hisn al-Muslim collections published as open JSON | Categories, texts, repeat counts, sources | Varies per edition; the compiled text is widely redistributed | Verify the specific edition before publishing | Medium |
| Islamic images | Wikimedia Commons, with per-file licence metadata; Unsplash for textures | Photos of mosques, calligraphy, ornament, manuscripts | Per file: CC0, public domain, CC BY or CC BY-SA; attribution required for the last two | Store credit, licence and source URL per image and display them in the lightbox | Low |
| Fonts | Amiri, IBM Plex Sans Arabic, Noto Naskh (SIL OFL); KFGQPC Uthmanic Hafs (King Fahd Complex) | Quranic and UI typefaces | OFL permits embedding and self-hosting; KFGQPC terms permit free distribution of the mushaf font | Bundle the files, keep the OFL notice, verify the KFGQPC redistribution terms | Low |
| Transactional email | Resend or equivalent | Verification, password reset, notifications | Free tier covers early volume; requires a domain with SPF and DKIM | Buy the domain, verify it with the provider | Low |
| Hosting | Vercel or Netlify (web), Render or Railway (API), Neon (PostgreSQL) | Deployment, TLS, backups | Free or low-cost tiers | Confirm the target (Q8) | Low |
| Object storage (v1.5) | Cloudflare R2 or S3-compatible | Uploaded images, self-hosted audio | Pay per use, generous free tier on R2 | Only if we self-host media | Low |
| Error monitoring | Sentry free tier | Runtime errors with stack traces and request IDs | Free for small projects | Optional, recommended before launch | Low |

### 8.1 Licensing rules we will follow

1. Every imported content row stores its source, retrieval date and licence note. The admin area shows that note next to the record.
2. The public site has a credits page listing each source, its licence and a link, and the footer links to it.
3. Images show credit and licence in the lightbox, which is what CC BY and CC BY-SA require.
4. No scraping of sites whose terms forbid it. Where a dataset's provenance is unclear, it is replaced before launch, not after.
5. Quran text is imported once and never edited. A change means a new import with a new checksum, reviewed by a human.
6. Anything requiring permission that we do not have is either removed or replaced with a public-domain alternative before the site is public.

---

## Appendix A. Proposed API surface

| Module | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/verify-email`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me` |
| Users | `GET /users/me`, `PATCH /users/me`, `PATCH /users/me/password`, `DELETE /users/me`, `GET /users/me/favourites`, `POST /users/me/favourites`, `DELETE /users/me/favourites/:id`, `GET /users/me/progress`, `PUT /users/me/progress` |
| Quran | `GET /quran/surahs`, `GET /quran/surahs/:number`, `GET /quran/surahs/:number/ayahs?page=`, `GET /quran/ayahs/:id`, `GET /quran/search?q=` |
| Audio | `GET /audio/reciters`, `GET /audio/reciters/:slug`, `GET /audio/reciters/:slug/surahs/:number` |
| Tafsir | `GET /tafsir/books`, `GET /tafsir/books/:slug/ayahs/:ayahId`, `GET /tafsir/search?q=` |
| Hadith | `GET /hadith/collections`, `GET /hadith/collections/:slug`, `GET /hadith/collections/:slug/books/:bookNumber`, `GET /hadith/search?q=` |
| Azkar | `GET /azkar/categories`, `GET /azkar/categories/:slug` |
| Gallery | `GET /gallery/categories`, `GET /gallery/images?category=&page=` |
| Competitions | `GET /competitions`, `GET /competitions/:slug`, `POST /competitions/:slug/register`, `GET /competitions/:slug/leaderboard`, `POST /competitions/:slug/submissions`, `GET /competitions/:slug/my-progress` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` |
| Admin | `GET /admin/stats`, `GET/POST/PATCH /admin/users`, `GET/POST/PATCH /admin/roles`, `GET/POST/PATCH /admin/competitions`, `GET /admin/submissions?status=`, `PATCH /admin/submissions/:id/review`, `GET/POST/PATCH /admin/reciters`, `GET/POST/PATCH /admin/hadith`, `GET/POST/PATCH /admin/azkar`, `GET/POST/PATCH /admin/media`, `GET /admin/audit-logs`, `GET /admin/content-review` |
| System | `GET /health` |

---

## Appendix B. Design system seed

The visual language, stated here so you can correct it before Phase 1 builds it.

**Direction.** A manuscript feeling, not a mosque-decoration feeling: warm parchment in light mode, deep green-black in dark mode, thin gold hairlines, an eight-point star used as a numeral marker, generous white space, and typography that carries the design. No clip-art crescents, no busy backgrounds.

**Colour tokens, light theme.** Background `#F6F1E6`, surface `#FFFCF5`, inset `#F2EBDC`, hairline `#E3D8C1`, text `#14231E`, secondary text `#3C4C45`, muted `#6E7C74`, brand emerald `#0E3B31`, gold `#9A7326`, gold tint `#F0E5CB`.

**Colour tokens, dark theme.** Background `#07100E`, surface `#0D1A17`, inset `#12221E`, hairline `#1E302B`, text `#F0EADC`, secondary `#BCB9AC`, muted `#86938C`, brand `#1B5E4F`, gold `#D8B877`.

**Type.** Amiri Quran for scripture, sized by the reader and never letter-spaced; IBM Plex Sans Arabic for interface text in both languages; Cormorant Garamond for English display headings; Amiri for Arabic display headings. All self-hosted, all subset.

**Scale.** Hero 3.6 to 7.5 rem (clamp), display 2.1 to 3.25 rem, title 1.45 to 1.9 rem, body 1 rem at 1.75 line height, Quranic text 1.4 to 3.4 rem at 2.35 line height.

**Shape and depth.** Radii 4, 8, 12, 18, 26, 34 px. Two shadows only: a soft card lift and a floating bar. Borders carry most of the structure, not shadows.

**Components for Phase 1.** Button (primary, secondary, ghost, gold), icon button, card, chip, filter group, input, select, modal and sheet, star numeral, ornament divider, section heading, empty state, loading skeleton, error state, toast, player bar.

**Motion.** Short and calm: 150 to 250 ms, ease-out, no bouncing, nothing that distracts during reading. Reduced-motion respected.

---

## What happens next

1. You answer the nine questions in section 3.2, or approve the defaults.
2. You approve or correct the roadmap order in section 6 and the ERD in section 7.
3. Phase 1 starts: the design system and the app shell, delivered with screenshots in both themes and both languages for your review before any feature screen is built.

Nothing in this document is implementation. It commits to no code, no library choice and no screen until you approve it.
