# Sakinah — سَكِينَة

A Quranic platform: reading, recitation, hadith, tafsir, azkar, images, search
and competitions. Two halves in one repository:

```
.                 the web app: React 19 + Vite + Tailwind v4
public/data/      the bundled content the app reads: Quran, hadith, images index
server/           the API: Node + Express + Prisma + PostgreSQL
server/prisma/    schema and migrations, including the publishing gate
server/scripts/   importer, local Postgres, data fetchers
docs/             the phase documents, the design set PDF, screenshots
```

## Requirements

- Node 20.19 or newer (or 22.12+), npm. Measured on Node 22.23.5 with npm 10.9.9.
- PostgreSQL is optional. The web app runs reading, listening, hadith and the
  gallery from `public/data/` with no database at all. Accounts, favourites that
  follow you between devices, competitions and the admin area need the API and
  its database.
- No root. The database script downloads PostgreSQL and runs it as your own user.
- Disk: 67 MB for the unzipped archive, about 440 MB more once both halves have
  their `node_modules`, and about 210 MB for the database after the import.

## Quick start, browser only (no database)

```sh
npm install
npm run dev            # http://localhost:5173
```

Favourites, bookmarks and reading position stay in the browser. To serve the
built bundle instead:

```sh
npm run build          # dist/
npm run preview        # http://localhost:4173
```

## Quick start, with accounts and the admin area

Three shells: the database, the API, the app.

```sh
# 1. a database, no root and no apt install. The first run downloads about
#    18 MB of PostgreSQL packages from mirrors.edge.kernel.org, which can take
#    a few minutes on a slow link. If that mirror will not serve you, point
#    PG_MIRROR at another one that carries postgresql-14:
#      PG_MIRROR=https://archive.ubuntu.com/ubuntu server/scripts/local-postgres.sh start
server/scripts/local-postgres.sh start      # prints the DATABASE_URL to use

# 2. the API
cd server
npm install
cp .env.example .env                        # put the DATABASE_URL line in it
npx prisma migrate deploy                   # schema, publishing gate, search index
npm run db:seed                             # roles, permissions, Al-Fatiha
npm run db:import                           # 114 surahs, 3.5k hadith rows, 30 images
npm test                                    # 87 tests, no database needed
npm run dev                                 # http://localhost:4000

# 3. the app, from the repository root. Use the same host in VITE_API_URL as
#    the one you open in the browser: a page on localhost cannot send a session
#    cookie that belongs to 127.0.0.1, and signing in then fails silently.
VITE_API_URL=http://localhost:4000 npm run build
npm run preview                             # http://localhost:4173
```

The API, the seed and the importer all read `server/.env`, so `DATABASE_URL` is
set once. `APP_ORIGIN` has to match the origin that serves the app or the browser
will not send the session cookie: it defaults to `http://localhost:5173` (the dev
server), so set it to `http://localhost:4173` when you preview the built bundle.

The host has to match too, and this is the one step that fails without an error.
A session cookie belongs to the host that set it, and a browser will not send it
from a page on a different host. So `VITE_API_URL=http://127.0.0.1:4000` served
from `http://localhost:4173` registers and confirms an account fine, then leaves
you signed out on the next page, with nothing in the console to say why. Use
`localhost` in both places, or `127.0.0.1` in both places. If signing in appears
to work and you are still signed out, check this first.

Timings measured on this machine, cold database, warm npm cache: `npm install`
2 s for the app and 8 s for the server, migrations 1.5 s, seed under a second, the
content import 47 s, the build under a second.

## Make an admin account

Roles are seeded; no account has one. Register through the API, confirm the
email (on the echo transport, outside production, the code also comes back in
the response), then:

```sql
insert into user_roles (user_id, role_id)
select u.id, r.id from users u, roles r
where u.email = 'you@example.com' and r.name = 'admin'
on conflict do nothing;
```

`reviewer` grants review and licence permissions only.

## Email delivery

Activation codes and password-reset links go out through one interface; the
transport is chosen by environment variable, not by code.

| Variable | Meaning |
| --- | --- |
| `MAIL_PROVIDER` | `resend` or `echo`. If left out, a key means Resend and no key means echo. |
| `MAIL_API_KEY` | The Resend API key (`re_...`). |
| `MAIL_FROM` | The sender, for example `SAKINAH <no-reply@yourdomain>`. The domain has to be verified in Resend. |
| `APP_URL` | Base URL used to build the reset link, for example `https://app.yourdomain`. Defaults to `APP_ORIGIN`. |
| `MAIL_ECHO_BODY` | Set to `false` to stop the echo transport printing message bodies. |

With `echo` nothing leaves the machine: the message is kept in memory, printed
to the terminal, and outside production the six-digit code also comes back in
the register response, so the whole flow can be walked without a mailbox. With
`resend`, the code exists only in the email; if the send fails the account is
still created, the response says `emailSent: false`, and the verify screen
offers to send a new code.

```sh
# a real sender
MAIL_PROVIDER=resend MAIL_API_KEY=re_xxx MAIL_FROM="SAKINAH <no-reply@yourdomain>" APP_URL=https://app.yourdomain npm start
```

## Windows

The app is Node and Prisma. The one Linux-only file in the project is
`server/scripts/local-postgres.sh`, which downloads a Debian package to run a
throwaway database; on Windows you install PostgreSQL yourself and the script is
not used at all. Everything else is platform-neutral: no npm script calls bash,
`sh`, `curl` or a POSIX path, and every path inside the scripts is built with
`node:path`, so forward and back slashes both work.

One script used to be POSIX-only: `npm test` in `server/` was
`NODE_ENV=test node --test test/*.test.mjs`, which cmd.exe cannot run (no
`VAR=value command` form, and it does not expand the glob). It is now a small
Node wrapper, `server/scripts/test-run.mjs`, so the suite starts the same way in
cmd and PowerShell. Both package files now declare `"engines": { "node":
">=20.19" }`, so an old Node fails with a clear message instead of a Vite error.

Proved: every script listed in this README was read, and all of them except the
Postgres helper are plain Node or npm; the two test suites, the build with the
gate, the three data fetch scripts, migrate, seed, import, preview and the API
all run from a command line with no shell features. The Windows-specific steps
below use only npm, node and psql commands.

Not proved: none of this has been executed on a Windows machine. If something
in the steps below behaves differently there, it is most likely quoting in
PowerShell, and the fix is to use `cmd` for the `set` line or `$env:` in
PowerShell as noted.

Windows 11, from nothing:

1. Node.js 22 LTS from nodejs.org, the `.msi`, all defaults. Node 20.19 or newer
   is the minimum.
2. PostgreSQL 16 or 17 from the EDB installer at postgresql.org/download/windows.
   Keep the default port **5432**. Set a password for the `postgres` superuser
   and write it down. Untick Stack Builder at the end; nothing here needs it.
3. Open **SQL Shell (psql)** from the Start menu, press Enter through its
   prompts (server `localhost`, port `5432`, user `postgres`, the password you
   just set), and at the `postgres=#` prompt type:

   ```sql
   CREATE DATABASE sakinah;
   ```

   pgAdmin, installed alongside, does the same thing: right-click Databases,
   Create, name it `sakinah`.
4. Unzip the archive to a short path, for example `C:\sakinah`, and open a
   terminal there.
5. Install both halves and make the environment file:

   ```bat
   npm install
   cd server
   npm install
   copy .env.example .env
   ```

6. Open `server\.env` in Notepad and set two lines:

   ```
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/sakinah?schema=public"
   APP_ORIGIN="http://localhost:4173"
   ```

   A password containing `@ : / ?` has to be percent-encoded (`@` is `%40`, `:`
   is `%3A`, `/` is `%2F`, `?` is `%3F`), or the URL will not parse. This is the
   step that goes wrong most often.

7. Build the database, still in `server`:

   ```bat
   npx prisma migrate deploy
   npm run db:seed
   npm run db:import
   ```

   The import takes about a minute and reads the bundled data, so it needs no
   network.

8. Start the API in this window and leave it running:

   ```bat
   npm start
   ```

9. In a second terminal at `C:\sakinah`, build the app and serve it:

   ```bat
   set VITE_API_URL=http://localhost:4000
   npm run build
   npm run preview
   ```

   In PowerShell, the first line is `$env:VITE_API_URL="http://localhost:4000"`.

10. Open <http://localhost:4173>.

Two windows are needed because the API and the app are two processes. Both
halves have to use `localhost`, in `VITE_API_URL`, in `APP_ORIGIN` and in the
address bar, or signing in silently fails (see the note in the quick start).
`npm run build` must be run with `VITE_API_URL` set; it is baked into the bundle
at build time.

The browser scripts under `scripts/` (`shot-*.mjs`, `sweep-routes.mjs`) are
development tools and expect a Linux Chrome path; they are not needed to run the
site. `docs/windows-quick-start.md` is the same steps on their own.

## Two archives

The project ships as two files, because one of them carries content whose
licence is not cleared.

`sakinah-<date>.zip` is the whole thing: code, documents, screenshots, images,
fonts and the full `public/data` tree, including the hadith, tafsir and azkar
datasets that are imported but withheld from the published build. Those datasets
are third-party material with no licence on file, so treat this file as private:
it is for whoever runs the project, not for a public link or a file-sharing
service.

`sakinah-source-<date>.zip` is code and documents only: no `public/data`, no
images, no fonts, no screenshots. It contains no hadith, tafsir or azkar text at
all (the only Arabic in it is Quran text, which is cleared and attributed, and
the conventional chapter names), so it can be handed to anyone who needs to read
the code. It will not run as a site until the data is added: `npm run data:quran`
fetches the Quran dataset, `npm run data:fonts` the fonts, `npm run data:tafsir`
the tafsir. The hadith collections and the image files are not fetched by any
script; they exist only in the full archive.

## Content licensing

Nothing is published without a cleared licence row. The rule lives in four
places: the API filters reads on it, the admin API refuses writes, a database
trigger (`sakinah_publish_guard`) refuses the publish transition itself, and
the static build keeps uncleared content out of the bundle.

| Content | State in this repository |
| --- | --- |
| Quran text (Tanzil, Uthmani) | cleared, published, attributed |
| English translation | unverified: stored, withheld from every API response until a licence is cleared (`TRANSLATION_PUBLISHED=true` turns it back on) |
| Hadith (hadith-api mirror) | unverified: imported, not published, provenance unresolved |
| Tafsir (Arabic Al-Mukhtasar, Tafsir Center for Quranic Studies) | unverified: 6,236 entries imported from a mirror of QUL resource 251; that page states no licence or redistribution terms, so nothing is published |
| Azkar (Adhkar-json) | unverified: imported from a mirror whose repository carries no licence file, so nothing is published |
| Images (Wikimedia Commons) | cleared per file, published with credit |
| Recitations (mp3quran) | unverified: reciter metadata only, no audio imported |

The admin screens at `/admin` are where those decisions are made: clear or
reject a licence with evidence, then publish the item.

### What the build ships

The app also ships content as plain JSON under `public/data`, and a static host
serves those files to anyone who asks. So the build applies the same gate:
nothing whose licence is not cleared is copied into `dist/`. `npm run build`
prints what it withheld. The switches live in `.env` (see `.env.example`) and
are off unless set to `true`:

| Flag | Off (default) | On |
| --- | --- | --- |
| `HADITH_PUBLISHED` | `dist/data/hadith` is removed | the hadith collections ship |
| `TRANSLATION_PUBLISHED` | the English translation is stripped from every surah file and from the verse of the day | it ships |
| `TAFSIR_PUBLISHED` | `dist/data/tafsir` is removed | tafsir ships |
| `AZKAR_PUBLISHED` | `dist/data/azkar` is removed | azkar ship |

With a collection withheld, its page says so in both languages instead of
showing an error, and the translation toggle only appears when the loaded surah
actually carries a translation. `npm run dev` applies the same gate, so what
you see locally is what a visitor gets. `npm run gate:verify` exits non-zero if
a build still carries anything gated.

The tafsir dataset is fetched with `npm run data:tafsir` and the hadith
collections are already in `public/data/hadith`.

## Search

`/search` runs one query across the Quran, hadith, tafsir and azkar, reachable
from the search icon in the header. It answers only from rows that are published
and whose licence is cleared, so it can never show text the readers themselves
withhold. Each section reports its own state, and a section with nothing
published says so rather than looking like an empty result.

Two sources, one shape, like every other repository:

- **With the API configured** (`VITE_API_URL`) the server answers in one
  statement over the published rows.
- **Without it**, which is how the static build runs, the browser searches an
  index the build writes from the same files. `npm run build` runs
  `scripts/build-search-index.mjs` after the publication gate, so the index is
  made from what is about to be served: a collection the gate withheld is not in
  it, and the section says "not published yet" instead of "no match".
  `npm run dev` serves the same index from `public/data`.

The index is one file per section under `dist/data/search` (`manifest.json`
lists the sections that made it), with one row per ayah, hadith, commentary or
zikr and the link that opens it. It is about 9 MB on disk and about 1 MB over
the wire once the host compresses it. The sections load side by side and each
one appears as it arrives, so the Quran is readable before the hadith corpus
has finished downloading.

The query matches every word the reader types together, so a two-word query that
finds nothing is not broken; the screen says this under the box. The Quran text
is the Uthmani spelling, so `src/lib/search.js` normalises both sides: tashkeel
and waqf marks are dropped, the alef/yeh/ta-marbuta variants are unified, and a
superscript alef over a waw is turned back into the alef the modern spelling
writes out, so الصلاة finds ٱلصَّلَوٰة. Digits read the same in both numeral
systems, so سورة ١٨ and سورة 18 are one query.

## Scheduled notices

One notification is not written by a request: FR-10-03, the notice a reader
gets when their competition is nearly over. It is a sweep that looks for
competitions that are open now and end within 24 hours, and writes one notice
per registered reader.

Run it by hand:

```
npm --prefix server run notify:closing
```

It is safe to run as often as you like: each notice carries a dedupe key of
competition plus reader, so a second run inside the same window writes nothing
for anyone who already has theirs, and a competition that closes, is cancelled,
or is moved further out stops being considered.

On a server, one line in the crontab is enough (hourly, on the hour):

```
0 * * * * cd /srv/sakinah && npm --prefix server run notify:closing >> /var/log/sakinah-notices.log 2>&1
```

The command prints how many competitions were inside the window and how many
notices it wrote, and exits non-zero if it throws, so a failed sweep is visible
in the log rather than silent.

## Tests

```sh
npm test                  # in server/: unit + HTTP tests with an in-memory data layer
npm test                  # in the root: the publication gate and the counting helper
npm run gate:verify       # after a build: fails if anything gated is still in dist/
```

## What is not here

`node_modules/`, `dist/` and `server/.env` are not in the archive: `npm install`
recreates the first, the build the second, and the third holds your database URL
and session secret.
