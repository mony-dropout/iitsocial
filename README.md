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
- `/search`
- `/trending`
- `/all-posts`
- `/student/[entryNumber]`
- `/u/[username]`
- `/notifications`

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

The default database URL is stored in `.env` and `.env.example`:

```env
DATABASE_URL="file:./dev.db"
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
4. Run `npx prisma migrate deploy` or `npx prisma migrate dev` for a single-node setup.
5. Run `npm run seed` the first time you import `full.csv`.
6. Run `npm run build`.
7. Run `npm run start`.

If you use `systemd`, run the app from the project root so Prisma and the uploads directory resolve correctly.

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

## Useful commands

```bash
npm run lint
npx prisma validate
npx prisma generate
```
