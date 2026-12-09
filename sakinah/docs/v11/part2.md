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
