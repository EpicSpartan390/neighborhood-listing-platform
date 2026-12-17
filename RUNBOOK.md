# Production Operations Runbook

**Platform:** Neighborhood Listing Platform (Next.js 16 + Supabase + Vercel)
**Repository:** https://github.com/EpicSpartan390/neighborhood-listing-platform

## 1. Live Service Endpoints
- **Frontend Web App (Staging / Production):** `https://neighborhood-listing-platform-lac.vercel.app/`
- **Local Production Build:** `http://localhost:3000` (`npm run build && npm run start`)
- **Listings API Route:** `GET /api/properties`

## 2. Standard Deployment & Updates
Deployments are managed automatically via Vercel when changes merge into `main`:
- `git checkout main && git pull origin main`
- `npm ci`
- `npm run typecheck && npm run lint && npm test && npm run build`

## 3. Triggering a Manual Listing Data Sync / Refresh
This repository uses Next.js Route Handlers backed by Supabase rather than a separate Express + BullMQ `syncWorker.ts` queue. Verify live listing ingestion with:
- `curl -i https://neighborhood-listing-platform-lac.vercel.app/api/properties`

For schema or seed updates, apply migrations directly through the Supabase Dashboard SQL Editor or Supabase CLI (`supabase db push`).

## 4. Database Backup & Disaster Recovery
- **Backup:** `pg_dump "$DATABASE_URL" > "backup_$(date +%F).sql"` (or download scheduled snapshots from **Supabase Dashboard → Database → Backups**).
- **Restore:** `psql "$DATABASE_URL" < backup_YYYY-MM-DD.sql`

## 5. Emergency Rollback Procedure
- **Vercel Instant Rollback:** Open **Vercel Dashboard → Deployments**, select the last known healthy production deployment, and choose **Promote to Production** / **Instant Rollback**.
- **Git Revert Rollback:** Run `git log -n 5 --oneline`, then `git revert <BAD_COMMIT_HASH>` and `git push origin main`.

## 6. Final Capstone Sign-Off Checklist
| Artifact / Check | Verification Command or Location | Status |
| :--- | :--- | :--- |
| **Green CI Pipeline** | GitHub PR showing `build-and-audit` workflow passing (`.github/workflows/ci.yml`) | Added (verify on PR) |
| **Security Hardening** | `codex/security-production-hardening` (`b6eabb7`) | Submitted 12/16/2026 |
| **Chaos Drill Log** | PR #10 / `codex/chaos-resilience` (`854e681`) | Ready |
| **Live Staging URL** | `https://neighborhood-listing-platform-lac.vercel.app/` | Live |
| **Operations Runbook** | `RUNBOOK.md` committed to repo root | Added |
