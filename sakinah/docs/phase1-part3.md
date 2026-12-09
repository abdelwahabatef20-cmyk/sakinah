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
