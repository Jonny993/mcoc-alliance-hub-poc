# 0009. Hosting on Vercel Hobby

- Status: Accepted
- Date: 2026-12-17

## Context

The POC is personal and non-commercial and must be free to run. Vercel's Hobby plan is free and limited to personal, non-commercial use.

## Decision

Host `apps/web` on **Vercel Hobby**, deploying only `main` (production) and `develop` (test).

## Consequences

- Turning the project into a paid product requires moving to Vercel Pro or another host.
- Feature branches are not deployed (Ignored Build Step).
