# Backup and restore

## What happens on a release

Before migrations and the champion import run on `main`, the CI copies the Neon `production` branch into a new branch named `backup/pre-release-<UTC time>-<commit>-r<run>`. If the copy fails, the job stops and the database is not touched. The Vercel deployment does not wait for it, so the new code can be live on the old schema: fix the cause and re-run the failed jobs.

- The copy stays inside Neon. It has no compute, so it uses no compute hours. Never export production data to the repository, an artifact or a log: it holds people's names and accounts.
- The newest **3** backups are kept. The job deletes only branches with its own name pattern, and never one that is protected or has child branches.
- Re-running the same workflow run reuses its backup, so a half-applied migration never replaces the good copy. A new run takes a new backup.
- Neon Free allows 10 branches per project. If the limit is reached the backup fails: delete a branch you no longer need.
- The weekly champion refresh does not take a backup: it is not a release and never deletes rows.

Code: [`neon-backup.ts`](../../packages/db/src/backup/neon-backup.ts).

## Setup (maintainer, once)

1. Neon console → your organization → **Settings → API keys → Create new → Project-scoped**, project `mcoc-alliance-hub-poc`. The key is shown once. It can change and delete branches of this project only.
2. GitHub → repository **Settings → Environments → production → Add environment secret**, name `NEON_API_KEY`.

Without the secret every release stops before the migrations.

## Restore

A restore replaces **all** data and schema of `production`: everything written after the restore point disappears from it (Neon keeps it in a separate branch).

1. Vercel → **Deployments** → roll production back to the previous deployment, because the new code may need the new schema.
2. Do not re-run CI on `main` until the cause is fixed: it would apply the same migration again.
3. Restore the database with one of the options below.
4. Open `/api/health` and check the data in the app.

### Within 6 hours of the release

Neon console → branch `production` → **Backup & Restore → Restore from history**, pick a time just before the release. The Free plan keeps 6 hours of history.

### Later, from the backup branch

The console can only restore from root branches, so use the API. Create a temporary API key, take the backup branch ID (`br-...`) from the **Branches** page, then in Git Bash:

```bash
read -rsp "Neon API key: " NEON_API_KEY; echo
read -rp "Backup branch ID: " BACKUP_ID
curl --fail-with-body -X POST \
  "https://console.neon.tech/api/v2/projects/broad-glade-50526994/branches/br-weathered-star-bhxleqq4/restore" \
  -H "Authorization: Bearer $NEON_API_KEY" -H "Content-Type: application/json" \
  -d "{\"source_branch_id\":\"$BACKUP_ID\",\"preserve_under_name\":\"production-before-restore\"}"
unset NEON_API_KEY BACKUP_ID
```

`production` keeps its ID and connection string. It becomes a child of the backup branch, so keep that branch. The state before the restore is in `production-before-restore`. Revoke the temporary key afterwards.
