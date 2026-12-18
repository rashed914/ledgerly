# Backups and restoring

Ledgerly's data is protected in two independent, free ways.

| Protection                                                                  | What it covers                     | Kept for      |
| --------------------------------------------------------------------------- | ---------------------------------- | ------------- |
| **Turso point-in-time restore** (built into the free plan)                  | The live database, to any moment   | Last 24 hours |
| **Daily encrypted backup** (GitHub Actions, `.github/workflows/backup.yml`) | A full copy every day at 02:30 UTC | 30 days       |

The daily copies are encrypted with AES-256 using a passphrase only you know. The repository
is public, so without the passphrase a copy is useless to anyone else, including GitHub.

## One-time setup (about 5 minutes)

1. **Create a read-only database token.** Open the Turso dashboard
   (https://app.turso.tech), select the Ledgerly database, and create a token with
   **read-only** access. Copy the token and the database URL (`libsql://…`).
2. **Choose a backup passphrase** of at least 12 characters and save it in your
   password manager. If it's lost, the backups can't be opened.
3. **Store the three values as GitHub secrets** (each command asks you to paste the value;
   nothing is shown on screen):

   ```powershell
   gh secret set BACKUP_DATABASE_URL --repo rashed914/ledgerly
   gh secret set BACKUP_DATABASE_TOKEN --repo rashed914/ledgerly
   gh secret set BACKUP_PASSPHRASE --repo rashed914/ledgerly
   ```

4. **Run the first backup now** to check it works:

   ```powershell
   gh workflow run backup.yml --repo rashed914/ledgerly
   ```

   After a minute, the run appears under **Actions → Database backup** with a green tick
   and a file named `ledgerly-backup-YYYY-MM-DD.bin`.

## Restoring

### A mistake in the last 24 hours (fastest)

Use Turso's point-in-time restore: in the Turso dashboard, open the database and choose
**Restore** (or run `turso db create ledgerly-restored --from-db <name> --timestamp <time>`).
This creates a **new** database as it was at that moment. Check it, then point the app at it:
in Vercel → Project → Settings → Environment Variables, replace `TURSO_DATABASE_URL` and
`TURSO_AUTH_TOKEN` with the new database's values and redeploy.

### From a daily backup

1. **Download the backup** you want (from the run's page under Actions, or):

   ```powershell
   gh run download --repo rashed914/ledgerly --name ledgerly-backup-2026-12-18.bin
   ```

2. **Check it opens** with your passphrase (nothing is written):

   ```powershell
   $env:BACKUP_PASSPHRASE = "your passphrase"
   node scripts/restore.mjs ledgerly-backup-2026-12-18.bin --check
   ```

3. **Create a new, empty database** in the Turso dashboard (free plan allows many) and a
   token for it. The restore refuses to write into a database that already has tables, so
   the live data can never be overwritten by accident.
4. **Restore into it:**

   ```powershell
   $env:RESTORE_DATABASE_URL = "libsql://ledgerly-restored-….turso.io"
   $env:RESTORE_DATABASE_TOKEN = "token for the new database"
   node scripts/restore.mjs ledgerly-backup-2026-12-18.bin
   ```

5. **Switch the app to it** by updating `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in Vercel,
   then redeploy. Changes made after the backup was taken are not in it, so restore the most recent backup you can.

You can also restore into a local file to look at a backup without touching anything online:
set `RESTORE_DATABASE_URL=file:./data/restored.db` and open it with `npm run db:studio`.
