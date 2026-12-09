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
