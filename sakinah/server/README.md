# SAKINAH API

Express + PostgreSQL + Prisma. JavaScript (ESM), matching the app.

The data model mirrors the ERD approved in `docs/phase1-v1.1.md` §7: identity and
access, Quran and recitation content, hadith/azkar/media, user activity,
competitions, licensing and operations. Every model uses `@map` so the SQL column
names are the ERD's column names.

## The publishing gate

A content row is public only when it has a `ContentLicense` row in `cleared`
status. That rule is enforced in three places, on purpose:

1. **Reads** filter on `clearedOnly()` (`src/lib/license.js`), so an unlicensed
   row cannot be returned even if a caller forgets a check.
2. **Writes** go through `assertPublishable()`, which refuses with
   `LICENCE_NOT_CLEARED`.
3. **The database** refuses the publish transition itself: migration
   `0002_publish_guard` adds a trigger on `ayahs`, `hadiths`, `tafsir_entries`,
   `media`, `recitation_audio` and `zikrs` that raises
   `publish blocked: <table> <id> has no cleared licence` when `published_at` is
   set without one.

`ContentLicense` carries one nullable foreign key per content type plus a check
constraint that exactly one is set and matches `content_type`. A
`(content_type, content_id)` pair cannot hold a real foreign key; this can.

Licence statuses: `unverified`, `cleared`, `rejected`. Allowed transitions are in
`ALLOWED_TRANSITIONS`; clearing requires the terms to be recorded
(`licenseUrl` or `permissionRef`).

## Run it

```bash
cd server
cp .env.example .env          # then edit DATABASE_URL and SESSION_SECRET
npm install
npx prisma generate
npx prisma migrate deploy     # applies 0001_init and 0002_publish_guard
npm run db:seed               # roles, permissions, Al-Fatiha with real licences
npm run dev                   # http://localhost:4000
```

Without a database you can still check the schema and the SQL:

```bash
npx prisma validate
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script
```

## A real database, no root

This machine ships the PostgreSQL client tools only. `scripts/local-postgres.sh`
downloads the Ubuntu 14 server package from a public mirror, unpacks it with
`dpkg-deb` into a prefix, initialises a cluster as the current user and starts
it on port 5433:

```sh
server/scripts/local-postgres.sh start
export DATABASE_URL="postgresql://sakinah@127.0.0.1:5433/sakinah?schema=public"
npm run db:migrate && npm run db:seed && npm run db:import
npm test
```

Verified from an empty cluster on 2026-12-09: the three migrations applied, the
seed wrote 8 verses with 7 published, the importer wrote 114 surahs and 6,235
published verses, 3,494 hadith rows (7 skipped for having no Arabic text), 30
images and 4 reciters, and the publish guard refused both an ayah and a hadith
with no cleared licence. `server/scripts/local-postgres.sh stop` shuts it down;
data lives under `/tmp/sakinah-pg` unless `PG_PREFIX` says otherwise.

The English translation is withheld from every response until a cleared licence
exists for it: `TRANSLATION_PUBLISHED=true` turns it back on.

## Making an admin

Roles are seeded but no account has one. Register through the API, confirm the
email, then grant the role in the database:

```sql
insert into user_roles (user_id, role_id)
select u.id, r.id from users u, roles r
where u.email = 'admin@example.com' and r.name = 'admin'
on conflict do nothing;
```

`reviewer` grants review and licence permissions without the rest.

## Test

```bash
npm test        # 14 tests: gate, transitions, passwords, sessions, HTTP flow
```

`test/gate.test.mjs` needs no database. `test/http.test.mjs` boots the real app
and drives it over HTTP, with an in-memory database double, because this
environment has no PostgreSQL server installed (client tools only, no `initdb`).
Routing, validation, cookies, the auth requirement and the gate in the content
read are covered. **Database behaviour is not covered by that file**: run the
same suite against a real database to cover it, or exercise it with `curl`.

## Endpoints implemented

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/verify-email`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me` |
| Account | `GET/PATCH /users/me`, `GET/POST/PATCH/DELETE /users/me/bookmarks`, `GET/POST/DELETE /users/me/highlights`, `GET/POST /users/me/sessions`, `GET/POST/DELETE /users/me/favourites`, `POST /users/me/favourites/merge`, `GET/PUT /users/me/progress`, `GET /users/me/notifications`, `PATCH /users/me/notifications/:id/read`, `POST /users/me/notifications/read-all` |
| Content | `GET /quran/surahs`, `GET /quran/surahs/:number`, `GET /quran/ayahs/:id`, `GET /hadith/collections`, `GET /hadith/collections/:slug`, `GET /gallery/images`, `GET /audio/reciters` |
| Competitions | `GET /competitions`, `GET /competitions/:slug`, `POST /competitions/:slug/register`, `POST /competitions/:slug/submissions`, `GET /competitions/:slug/leaderboard` |
| Admin | `GET /admin/stats`, `GET /admin/content-review`, `GET /admin/licenses`, `PATCH /admin/licenses/:id`, `POST /admin/content/:type/:id/publish`, `GET /admin/audit-logs`, `GET /admin/users` |
| System | `GET /health` |

Admin routes need a permission (`licence:verify`, `content:publish`,
`user:read`, `audit:read`, `stats:read`) held through the `Role`/`Permission`
tables, not a boolean on the user.

## Not done yet

- Admin write paths (users, competitions, recitations, reports) are read-only so
  far, and the admin screens are not built yet.
- Email delivery. The verification code and reset token are generated and
  stored; outside production the API echoes the code back so the flow can be
  exercised. Nothing is sent until a mail transport is chosen and configured.
- The account screens (sign in, register, verify, forgot, reset) exist and call
  these endpoints, but sign-in has never completed end to end: that needs a
  database. Bookmarks and reading progress are still device-only; favourites is
  the only account feature wired so far.
- Favourites: the API covers all four types (ayah, hadith, zikr, media). The app
  saves ayahs today; hadith, zikr and media saving arrives with those screens.
- Admin writes for users, competitions, recitations and reports: read endpoints
  only. Content review transitions exist for licences and publishing.
- Ranking: `CompetitionResult` is read, not computed. The materialised view in
  section 7.6 of the proposal is not written yet.

## Importing the content

```bash
npm run db:import:dry                 # parse, validate, checksum, report. No database needed.
npm run db:import                     # writes to PostgreSQL
npm run db:import -- --allow-drift    # accept a source file that changed
```

Reads `../public/data`: 114 surah files (6,236 verses), 8 hadith collections
(3,501 rows in this bundle), 30 images in 5 categories, 4 reciters.

Per source the importer writes one `ContentLicense` row and only then decides
whether to publish:

| Source | Licence state | Published |
| --- | --- | --- |
| Quran text (quran-uthmani) | cleared, Tanzil terms | yes |
| English translation (en.sahih) | unverified, publisher rights | stored, withheld |
| Hadith (hadith-api) | unverified, provenance unresolved | no |
| Images (Wikimedia Commons) | cleared per file, CC BY-SA | yes, with credit |
| Recitations (mp3quran) | unverified | no |

Every source file is hashed. A file whose SHA-256 changed since the last import
is refused unless `--allow-drift` is passed (proposal section 7.6).

## Search

`GET /quran/search?q=` and `GET /hadith/search?q=` read a `tsvector` column
filled by a trigger (migration 0003) from the same normalisation the API applies:
tashkeel and tatweel stripped, alef variants, alef maqsura and ta marbuta folded,
Latin lowercased. `src/lib/arabic.js` holds the definition and
`test/arabic.test.mjs` fails if the JavaScript and the SQL pattern drift apart.
Both endpoints apply the licence gate.

## The app talks to this API when told where it is

The front end is a static bundle that works with no server: everything reads
from `public/data/` and saves to localStorage. Set `VITE_API_URL` at build time
and the favourites list starts syncing instead:

```
VITE_API_URL=http://localhost:4000 npm run build
```

On load, the client asks `GET /auth/me`. Signed in: it merges what the device
holds into the account (`POST /users/me/favourites/merge`), then shows the
account's list. Not signed in, or no `VITE_API_URL`: the device list is used and
the favourites page says so. A failed call leaves the device list untouched and
marks the page "cannot reach your account".
