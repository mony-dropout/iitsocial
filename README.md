# IITSocial

IITSocial is a Next.js + Prisma + SQLite social app for IIT Delhi. Student profiles are imported from `full.csv`, anonymous site users can sign up with auto-assigned `userN` handles, and the app supports profile discussions, replies, relations, notifications, search, trending, all-posts views, and local image uploads with compression.

## Stack

- Next.js 16 App Router + TypeScript
- Tailwind CSS
- Prisma
- SQLite
- bcrypt password hashing
- zod validation
- sharp image compression/resizing
- csv-parse for student import
- local disk uploads

## Routes

- `/`
- `/about`
- `/search`
- `/trending`
- `/all-posts`
- `/student/[entryNumber]`
- `/u/[username]`
- `/notifications`
- `/contact`

## Local setup

Use Node 20 or Node 22 LTS for Prisma and SQLite tooling. The current repository already contains the initial Prisma migration in `prisma/migrations/20260320090000_init`.

1. Install dependencies:

```bash
npm install
```

2. Apply Prisma migrations:

```bash
npx prisma migrate dev
```

If Prisma’s migrate engine errors in your local environment, the repository also includes the initial SQL migration at `prisma/migrations/20260320090000_init/migration.sql`. You can bootstrap SQLite manually with:

```bash
sqlite3 prisma/dev.db < prisma/migrations/20260320090000_init/migration.sql
```

3. Import students from `full.csv`:

```bash
npm run seed
```

4. Start development:

```bash
npm run dev
```

The default database URL and optional email settings are stored in `.env` and `.env.example`:

```env
DATABASE_URL="file:./dev.db"
APP_BASE_URL="https://iitsocial.com"
RESEND_API_KEY=""
EMAIL_FROM="IITSocial <notify@notify.iitsocial.com>"
EMAIL_FLUSH_SECRET=""
```

Because the schema lives in `prisma/schema.prisma`, SQLite will be created at:

- `prisma/dev.db`

## Production build

```bash
npm run build
npm run start
```

`next.config.ts` uses `output: "standalone"` so the app is easy to run on a simple VM or VPS.

## VM deployment notes

Recommended baseline:

- Ubuntu or Debian VM
- Node 20 or 22 LTS
- npm
- a process manager such as `systemd` or `pm2`
- nginx or Caddy as the reverse proxy

Suggested flow:

1. Clone the repo on the server.
2. Copy `.env.example` to `.env` if needed.
3. Run `npm install`.
4. Apply the Prisma migrations. If Prisma migrate is flaky in your environment, the SQL migrations in `prisma/migrations/*/migration.sql` can be applied directly with SQLite.
5. Run `npm run seed` the first time you import `full.csv`.
6. Run `npm run build`.
7. Run `npm run start`.

If you use `systemd`, run the app from the project root so Prisma and the uploads directory resolve correctly.

## Email notifications

Transactional profile email notifications are implemented with a SQLite-backed outbox:

- interactions create the DB rows first
- email jobs are queued in the same successful transaction
- sending happens best-effort after the request completes
- failures are logged and retried with backoff

For production, set:

```env
APP_BASE_URL="https://iitsocial.com"
RESEND_API_KEY="re_xxxxx"
EMAIL_FROM="IITSocial <notify@notify.iitsocial.com>"
EMAIL_FLUSH_SECRET="replace-with-a-long-random-string"
```

The app will try to flush queued emails immediately after comments, relation adds, and profile image uploads. For extra reliability on a VM, also run a cron job every 5 minutes:

```bash
curl -fsS -X POST http://127.0.0.1:3000/api/internal/email/flush \
  -H "Authorization: Bearer YOUR_EMAIL_FLUSH_SECRET"
```

## Upload storage

Uploads are stored on local disk at:

- `uploads/comments/*`
- `uploads/profile/*`

Comment images are also mirrored into the profile gallery in the database so the right-side student gallery contains:

- direct profile uploads
- images attached in comments on that profile

## Backups

Back up both of these together:

- `prisma/dev.db`
- `uploads/`

If you only back up the database, uploaded images will be missing. If you only back up uploads, database records will be missing.

Example backup:

```bash
tar -czf iitsocial-backup.tar.gz prisma/dev.db uploads
```

## Data import behavior

The seed script:

- parses `full.csv`
- upserts by `entryNumber`
- title-cases names and hostels
- stores normalized search fields
- handles malformed or short rows safely
- skips unusable rows instead of crashing

## Product notes

- Student profiles are imported from CSV and are not login accounts.
- Site accounts are anonymous and auto-generated as `user1`, `user2`, `user3`, and so on.
- Password inputs are intentionally plaintext in the UI because that was a hard product requirement, but passwords are still hashed with bcrypt before storage.
- Sessions use secure httpOnly cookies and a Prisma-backed `Session` table.
- Notifications are created whenever someone interacts on a profile where a user has commented before.
- Email notifications are sent best-effort to IITD kerberos inboxes for profile interactions and relation tags.

## Useful commands

```bash
npm run lint
npx prisma validate
npx prisma generate
```
