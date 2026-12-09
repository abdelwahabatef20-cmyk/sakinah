# Sakinah on Windows

Everything you need to run the platform on your own laptop. Follow it top to
bottom; each step says what you should see before you move on.

Time: about 40 minutes, most of it downloads (Node.js is small, PostgreSQL is
about 350 MB). Nothing here needs a Linux machine, WSL, Docker or a paid
service.

You will end up with two windows open: one running the database API, one serving
the site at <http://localhost:4173>.

---

## 1. Install Node.js

Download the **LTS** installer (Node 22, `.msi`, 64-bit) from
<https://nodejs.org/en/download> and run it with all the defaults.

Check it in a new terminal (press `Win`, type `cmd`, press Enter):

```bat
node -v
npm -v
```

You should see `v22.x.x` and `10.x.x`. Anything older than Node 20.19 will not
run this project.

## 2. Install PostgreSQL

Download the installer from
<https://www.postgresql.org/download/windows/> (the EDB one) and run it.

Three things matter on the way through:

- **Port:** leave it at **5432**.
- **Password:** it asks you to choose a password for the `postgres` user. Choose
  one and **write it down**; you need it in step 5.
- **Stack Builder:** untick it at the end. Nothing here uses it.

Everything else can stay at its default.

## 3. Create the database

From the Start menu open **SQL Shell (psql)**. Press Enter four times to accept
its defaults (server `localhost`, database `postgres`, port `5432`, user
`postgres`), then type the password you chose. You will see:

```
postgres=#
```

Type this and press Enter:

```sql
CREATE DATABASE sakinah;
```

It answers `CREATE DATABASE`. Type `\q` and press Enter to leave.

(If you prefer a window: pgAdmin was installed too. Right-click **Databases**,
**Create**, name it `sakinah`, save.)

## 4. Unzip the project and install it

Unzip the archive to a short path, for example `C:\sakinah`, so that
`C:\sakinah\package.json` exists. Open a terminal in that folder and run:

```bat
npm install
cd server
npm install
```

Each takes a few seconds. Warnings about packages being out of date are normal; errors are not.

## 5. Point the project at your database

Still in `C:\sakinah\server`:

```bat
copy .env.example .env
notepad .env
```

In Notepad, change the `DATABASE_URL` line to your own password, and set
`APP_ORIGIN`:

```
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/sakinah?schema=public"
APP_ORIGIN="http://localhost:4173"
```

Save and close.

**If your password contains `@ : / ? #`** it has to be written in its encoded
form inside the URL, or the line will not parse:

| character | write it as |
| --- | --- |
| `@` | `%40` |
| `:` | `%3A` |
| `/` | `%2F` |
| `?` | `%3F` |
| `#` | `%23` |

This is the step that goes wrong most often. If a later step says it cannot
reach the database, come back here first.

## 6. Build the database

Still in `C:\sakinah\server`:

```bat
npx prisma migrate deploy
npm run db:seed
npm run db:import
```

- `migrate deploy` prints eight migrations and `All migrations have been
  successfully applied.`
- `db:seed` prints a small summary ending with `licenses: 7`.
- `db:import` runs for about a minute, reads the bundled data (no internet
  needed), and ends with `import complete`. It prints how many surahs, verses,
  hadith rows, tafsir entries and adhkar it wrote.

## 7. Start the API

Still in `C:\sakinah\server`:

```bat
npm start
```

It prints `sakinah-api listening on http://localhost:4000` and one line about the mail transport. **Leave this window open.** This is
the half that serves accounts, favourites, competitions, the admin area and
search.

## 8. Build and serve the site

Open a **second** terminal at `C:\sakinah` (Start, `cmd`, then
`cd C:\sakinah`):

```bat
set VITE_API_URL=http://localhost:4000
npm run build
npm run preview
```

In PowerShell the first line is `$env:VITE_API_URL="http://localhost:4000"`
instead.

The build prints what it withheld (the hadith, tafsir and azkar collections are
withheld until their licences are cleared, and it says so) and ends with
`built in ...`. The preview prints `Local: http://localhost:4173/`.

## 9. Open it

Go to <http://localhost:4173>. You should see the Arabic home page with the
Quran section working, and Hadith, Tafsir and Azkar each saying they are not
published yet, which is correct: their licences are not cleared.

To stop everything, press `Ctrl+C` in each window.

---

## Making yourself an admin

Register through the site, confirm the code (it is shown on screen and printed in
the API window, because the mail transport is the offline one), then in SQL Shell
(step 3) run:

```sql
\c sakinah
insert into user_roles (user_id, role_id)
select u.id, r.id from users u, roles r
where u.email = 'your@email' and r.name = 'admin'
on conflict do nothing;
```

Sign in again and `/admin` appears in the header.

---

## If something goes wrong

| What you see | What it means | What to do |
| --- | --- | --- |
| `Can't reach database server at localhost:5432` | PostgreSQL is not running, or the port or password is wrong | Check the password in `server\.env` (step 5), and that the service "postgresql-x64-16" (or 17) is running in Services |
| `Authentication failed for user "postgres"` | Wrong password in the URL | Fix `DATABASE_URL`; encode `@ : / ? #` as in the table |
| `database "sakinah" does not exist` | Step 3 was skipped | Run `CREATE DATABASE sakinah;` in SQL Shell |
| `EADDRINUSE: port 4000` | Something else is on 4000, or the API is already running | Close the other window, or change `PORT` in `server\.env` and `VITE_API_URL` to match |
| The site loads but signing in does nothing | The API is not running, or the build was made without `VITE_API_URL` | Do steps 7 and 8 again, in that order |
| Signing in seems to work, then you are signed out | The page and the API are on different host names | Use `localhost` in `VITE_API_URL`, in `APP_ORIGIN` and in the address bar |
| `npm install` fails with a permissions error | The folder is somewhere protected | Move the project to `C:\sakinah` and try again |

---

## What is not here

- This is a local development setup, not a public site. It listens on your own
  machine only.
- Audio recitations are metadata only: no audio files are bundled.
- The English translation, hadith, tafsir and azkar are in the database but
  withheld until their licences are cleared. That is deliberate, and the admin
  area at `/admin` is where a licence is cleared and the content published.
