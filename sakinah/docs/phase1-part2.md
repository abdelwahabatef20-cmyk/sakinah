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
