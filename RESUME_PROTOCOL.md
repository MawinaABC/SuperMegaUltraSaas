# Zifon SuperMegaUltraSaaS — Autonomous Resume Protocol

This repository is engineered for uninterrupted autonomous development across 5-hour rate-limit windows.

## Active Watchdog Subagent
- **Subagent Type**: `quota-resume-watchdog`
- **Timers**: Primary wakeup at `18300s` (5h 5m), Backup wakeup at `22200s` (6h 10m).
- **Concurrency Lock**: `.zifon-heartbeat` (gitignored) stores `<ISO_TIMESTAMP> | wave=<N> | status=active`.

## Resumption Checklist (When Waking After Quota Reset)
1. Read `.zifon-heartbeat`. If its last modified time is `< 10 minutes` ago, another agent is currently active — stay on standby to prevent conflicting edits.
2. Read `ROADMAP_STATE.md` and run `git status` + `git log -n 10 --oneline`.
3. Update `.zifon-heartbeat` with the current timestamp and active wave number.
4. Resume from the first unchecked wave in `ROADMAP_STATE.md`, or if Waves 1–6 are complete, execute the next **100x Upgrade Loop** (Wave 7A → 7F and beyond).
5. Verify every wave with `npm run test`, `npm run build`, and live browser visual QA before committing and pushing to `origin main`.
6. Update `ROADMAP_STATE.md` and `.zifon-heartbeat` after every push, and ensure a fresh `18300s` wakeup timer is scheduled if continuing.
