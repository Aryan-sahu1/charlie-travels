# Charlie database and publishing

The live local schema is `charlie` with exactly two InnoDB tables: `blog` and
`seo_management`. There is no category column. `schema.sql` is the repeatable
schema source; it does not drop existing data.

## Local setup

1. Start MySQL/MariaDB in XAMPP.
2. Apply `schema.sql` using a database administrator account.
3. Run `node scripts/setup-local.cjs` once with Node 24. This local-only setup
   expects XAMPP's local root account. It configures `charlie_app@localhost` with
   only SELECT, INSERT, UPDATE and DELETE on `charlie.*`, and saves connection
   details in ignored `.env.local`.
4. The setup generates a strong admin password, stores only its scrypt hash in
   `.env.local`, and writes the initial login to ignored
   `.local-backups/admin-access.txt`. Keep that file private. No demo password
   or fallback database root connection is enabled in the app.
5. Run `node scripts/seed-content.cjs` once to migrate the six existing website
   articles. It preserves matching database articles and does not overwrite edits.
   Do not run this as an automatic startup task: intentionally deleted seed
   articles would be recreated.
6. Run `npm run dev`, then open `/login`.

The local Aria privilege-table corruption was backed up to ignored
`.local-backups/mysql-db-*` before a targeted `REPAIR TABLE mysql.db`.
The repaired table passed CHECK TABLE. The repair recovered no readable rows
from the corrupt privilege data (the server reported a change from three to zero).
The snapshot is retained; unrelated schema-level grants, if needed, must be
restored from a known valid backup. The Charlie application account's required
permissions were granted and its connection was verified after repair.

## Publishing and SEO

- `/dashboard` and every admin endpoint require a verified, signed, expiring
  HttpOnly session cookie. State-changing endpoints also check request origin.
- Login is checked on the server against the scrypt hash; login attempts are
  limited per server process. For a multi-instance deployment, move this limit
  to a shared store or gateway.
- Blog and blog SEO writes commit in one SQL transaction using parameterized
  queries. Unique slugs, valid publication status, one SEO target per record,
  and foreign keys are enforced. Blog deletion cascades to its SEO record.
- Drafts never appear in public article queries or the sitemap. Save draft on
  a live article removes it from the public site; publishing again restores it.
- Published HTML is sanitized on save and read using a formatting allowlist.
  H1-H6, text styles, lists, links, images, tables and code blocks are supported.
- Public pages use tagged Next.js caching; successful writes immediately expire
  that cache and revalidate affected routes. Other open browser tabs update
  when refreshed or navigated to; there is no live push.
- SEO supports each blog plus the existing website pages, including canonical,
  social sharing and robots settings. Noindex pages are omitted from the sitemap.
- Connections are pooled and use a UTC session timezone; display dates use India
  time. Listing/status, slug and SEO-target indexes are present.

## Images and deployment

Uploads require admin access, have a 5 MB input limit and a pixel limit, and are
validated and re-encoded by Sharp as WebP. Source filenames are discarded;
random names are served through `/media/[filename]` with a strict filename
allowlist and `nosniff`. Images are stored in ignored `.local-uploads`.

Deploy this application with a Node.js server, HTTPS, the environment variables
from `.env.example`, an accessible MySQL/MariaDB database, and a persistent disk
for `.local-uploads`. Ephemeral/serverless hosting needs object storage in place
of this local upload adapter. Back up the database and uploaded media together.
Do not expose the XAMPP root account remotely. Set `NEXT_PUBLIC_SITE_URL` to the
actual public origin. Build-time page generation currently needs database access.
The app is connected locally; it has not been deployed to external hosting.

## Verification

`npm run check` validates formatting, lint and TypeScript. `npm run build` checks
production route generation. With the app running, `npm run test:publishing`
checks authentication, CSRF rejection, HTML sanitization, draft privacy,
publishing, edits, SEO, sitemap changes, images, deletion and SQL persistence.
Set `TEST_URL` to test another local port. It uses its own temporary article and
restores page SEO. Run it only against this local test setup, not production.

## TiDB Cloud connection

The connection module supports TiDB Cloud over verified TLS 1.2 or newer. Set
`DB_HOST`, `DB_PORT=4000`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` and `DB_SSL=true`
once each in your environment. A placeholder password is rejected before any
connection is attempted. TiDB hostnames automatically enable TLS; opting out is
rejected. Certificate-chain and hostname verification remain enabled.

For a local Windows connection, `DB_SSL_CA` may point to the downloaded PEM
certificate. Quote paths containing spaces. A Downloads path on your PC does
not exist on a Linux hosting server: leave `DB_SSL_CA` empty to use Node's trusted
roots, provide an actual path on that server, or set `DB_SSL_CA_PEM` to the public
CA certificate contents. Escaped newline sequences are accepted in the PEM value;
that variable takes precedence over a file path.

Restart Next.js after changing deployment environment variables. Local hot reload
also detects changed connection settings and replaces the cached pool, so it
cannot silently continue using an old local database after switching to TiDB.
`npm run db:check` performs a read-only connection and table-presence check without
printing credentials. `npm run test:db-config` tests configuration and TLS policy
without contacting a database.

The current TiDB settings still contain a password placeholder. A live cloud
connection and schema presence have not been verified. Configure the real
password privately before running the connection check. No local content has
been migrated to the cloud database. Do not run the local root-account setup or
local integration-test scripts against the cloud production database.
