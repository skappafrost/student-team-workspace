<div align="center">

# Student Team Workspace

**One workspace for student teams — chat, kanban, wiki, files, calendar and deadlines, connected by a shared activity graph.**

[![CI](https://github.com/skappafrost/student-team-workspace/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/skappafrost/student-team-workspace/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](#license)

*Built by a student team, with AI agents as teammates — Hermes Agent multi-agent kanban + Claude Code pair-programming. Every visual is sourced, never native-designed (see [Zero Native Design Rule](#zero-native-design-rule)).*

</div>

---

## What it is

A local-first team workspace that keeps **context connected**: the message that mentions a task links to the task, the task links to its board, the board links to the files attached to its cards, and everything writes to one **activity graph** per workspace. Notifications and the deadlines page are *computed* from that graph, not maintained by hand.

```
                         ┌──────────────────────────────────────────────┐
                         │                   BROWSER                     │
                         │  Next.js 16 · React 19 · Tailwind v4 · shadcn │
                         │   App Router pages ──▶ BFF route handlers      │
                         └───────────────────────┬──────────────────────┘
                                                 │  httpOnly session cookie (server-side)
                                                 ▼
        ┌────────────────────────────────────────────────────────────────────┐
        │                              FASTAPI :8000                              │
        │                                                                          │
        │   auth ─┬─ workspaces ─┬─ channels ─┬─ messages ─┬─ files            │
        │   (JWT │  invites     │  DMs       │  reactions │  (quota)          │
        │  + jti │  members RBAC│  WS rooms  │  threads   │                  │
        │ revoke)│  activity    │            │  search    │                  │
        │         │  audit log  │            │            │                  │
        │   projects ─ tasks ─ pages/versions ─ events ─ notifications ─ AI  │
        │                                                                          │
        │   rate_limit · logging_mw · config · channel_access · authorization  │
        └───────────────┬──────────────────────────────────────┬───────────────┘
                        ▼                                      ▼
        ┌───────────────────────────────┐              ┌──────────────────────┐
        │   SQLite (local default)      │              │  /uploads (blobs)    │
        │   PostgreSQL 16 (CI + Compose)│              │  per-workspace quota  │
        └───────────────────────────────┘              └──────────────────────┘
```

*The browser never calls the API origin directly — every request goes through a BFF route handler, which is why auth is a single cookie and CORS stays quiet.*

## Feature matrix

```
 AUTH          register · sign-in · sign-out · sign-out-everywhere · session
               revocation (jti) · access + refresh tokens · account export
               & verified deletion (tombstone)            ✅ shipped

 WORKSPACES    create · invite (expiring tokens) · roles
               owner ▸ co-owner ▸ admin ▸ member ▸ guest
               · transfer ownership (owner only)
               · workspace switcher · per-workspace audit log ✅ shipped

 CHAT          channels (public/private) · DMs · threads (parent_id)
               · reactions · typing indicators · message search
               · edit / delete · realtime broadcast         ✅ shipped

 KANBAN        boards per project · drag & drop (dnd-kit) · bulk actions
               · deep-linkable project filter                ✅ shipped

 WIKI          nested pages · tree sidebar · [[wikilinks]] + backlinks
               · page version history & restore              ✅ shipped

 FILES         upload / list / download / delete · resource-linked uploads
               (project / task / message) · share-to-chat · image preview
               · ingress hardening + storage quota        🔶 hardening in PRs

 CALENDAR      event CRUD · month view · recurrence (daily/weekly/monthly) ✅ shipped

 NOTIFICATIONS per-user feed · mark read / mark all read · click-to-navigate
               · unread badges                              ✅ shipped

 DEADLINES     cross-workspace "my tasks" with overdue/today/week buckets  ✅ shipped

 ACTIVITY      workspace activity feed · audit log (admin)                 ✅ shipped

 AI ASSIST     search + summarize (provider-pluggable; deterministic
               offline fallback, no LLM key required)     🔶 stub-ready
```

## Tech stack

| Layer | Stack |
|---|---|
| **Frontend** | Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (Base UI) · TanStack Query/Table/Form/Virtual · dnd-kit · Recharts · kbar · nuqs · motion · sonner |
| **Backend** | FastAPI · SQLAlchemy 2.0 · Alembic · pydantic-settings · JWT (jti-revocable) · bcrypt · WebSocket rooms · in-memory sliding-window rate limiter |
| **Database** | SQLite (local default) · PostgreSQL 16 (Docker Compose + CI) — both must pass CI |
| **Quality** | pytest (backend) · Playwright on Chromium (client, in CI) · oxlint/oxfmt · ruff · GitHub Actions |
| **Design** | 11 sourced themes · token-only color policy · light/dark contrast reviewed from `app/qa-evidence/` screenshots |

## Repository layout

```
stw/
├── app/                        # Next.js client
│   ├── src/
│   │   ├── app/                # routes + api/ BFF route handlers (26 groups)
│   │   ├── features/           # 14 feature folders (chat, kanban, wiki, …)
│   │   ├── components/ui/      # shadcn primitives + Empty / NotificationCard
│   │   ├── components/themes/  # theme selector, mode toggle, font config
│   │   ├── styles/themes/      # 11 theme token sheets (OKLCH)
│   │   └── lib/                # api-client, server-workspace, i18n, query-client
│   ├── tests/                  # 27 Playwright specs + shared seeding helpers (CI `frontend-e2e`)
│   ├── scripts/                # cleanup.js, gen-api.mjs
│   ├── design-references/      # Zero Native Design Rule adaptation ledger
│   └── qa-evidence/            # UI screenshots (policy-governed)
├── backend/                    # FastAPI + Alembic
│   ├── routers/                # 15 routers — 51 HTTP paths + 2 WS routes (count is CI-checked)
│   ├── alembic/versions/       # single-head migration chain
│   ├── authorization.py        # Role hierarchy + permission checks
│   ├── channel_access.py       # private-channel predicate
│   ├── dependencies.py         # JWT sessions, current-user, resource getters
│   ├── ws.py                   # in-process room manager
│   ├── services.py             # notify() + log_activity() entry points
│   ├── rate_limit.py           # sliding-window limiter + middleware
│   └── test_*.py               # 70 test files · 1017 tests (pytest -q, 17/12/2026)
├── scripts/demo-packs/         # CI-validated demo data
├── docs/                       # API reference, contributing, release checklist
├── .github/workflows/ci.yml    # CI jobs — see § Testing
└── Makefile                    # dev · test · seed
```

## Quick start

```bash
# 1. Clone and enter
git clone https://github.com/skappafrost/student-team-workspace.git stw && cd stw

# 2. Backend — Postgres via Docker (recommended) or SQLite local
cd backend && cp .env.example .env && docker compose up -d
#    no Docker? → python -m venv .venv && .venv/Scripts/pip install -r requirements.txt
#                 .venv/Scripts/python -m alembic upgrade head
#                 .venv/Scripts/python -m uvicorn app:app --port 8000 --reload

# 3. Frontend
cd ../app && bun install --frozen-lockfile
cp env.example.txt .env.local
echo 'NEXT_PUBLIC_API_URL=http://localhost:8000' >> .env.local   # ⚠️ localhost, not 127.0.0.1
bun run dev:webpack            # → http://localhost:3000
```

> **`dev:webpack` is mandatory on this PC** — Turbopack crashes compiling `globals.css` here. It is environment noise, not a code bug; do not "fix" it by deleting CSS.

**Dev URLs:** frontend `http://localhost:3000` · backend `http://localhost:8000/docs` (Swagger)

## Environment variables

**Backend** — `backend/.env` (copy from `backend/.env.example`; `docker compose` fails without it):

| Variable | Default | Notes |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` / `POSTGRES_PORT` | `stw_user` / `stw_password` / `stw_db` / `5432` | Compose `postgres` service only |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | `postgres` / `5432` / … | Compose `backend` service connection |
| `DATABASE_URL` | unset → SQLite `sqlite:///./stw.db` | Compose builds a `postgresql://…` URL instead |
| `BACKEND_PORT` | `8000` | Host port for `stw-backend` |
| `JWT_SECRET_KEY` | `super-secret-change-me-in-production` | **Startup refuses this default outside dev/test** — set a real key |
| `COOKIE_SECURE` | `false` | Keep `false` for local HTTP |
| `CORS_ORIGINS` | local defaults | Comma-separated; empty = localhost defaults |

**Frontend** — `app/.env.local` (copy from `app/env.example.txt`):

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_API_URL` | In the example file as `http://localhost:8000`. Must name the **same host the page is served from** — `127.0.0.1` while the app is on `localhost` means the chat WebSocket never connects (cookies are host-scoped) |
| `NEXT_PUBLIC_SENTRY_*` / `SENTRY_AUTH_TOKEN` | Optional error tracking |

## Testing

```bash
# Backend — 1017 tests (pytest -q, 17/12/2026), runs identically on SQLite and PostgreSQL
cd backend && ./.venv/Scripts/python -m pytest -q

# Migrations — exactly one head expected
cd backend && ./.venv/Scripts/python -m alembic heads

# Frontend — the checks the `frontend` CI job runs, in job order. ci.yml adds a
# fifth (it greps the built CSS for `.bg-presence-*`), so `build` has to run first.
cd app && bunx oxlint --deny-warnings src   # warnings fail; scoped to src, see ci.yml
cd app && bun run typecheck                 # tsc --noEmit
cd app && bun run test:unit                 # bun's built-in runner, app/tests-unit/
cd app && bun run build                     # webpack build

# Browser specs — CI job `frontend-e2e`. Playwright starts the backend and the
# app itself, so no servers need to be running first.
cd app && bunx playwright test              # everything in app/tests/
make realtime                               # just the delivery proof, one command

# Manual-only QA scripts. These expect the app on :3000 and backend :8000, and
# every one of them exits non-zero when a step fails.
cd app && node e2e-auth-flow.mjs
cd app && node e2e-notifications.mjs
cd app && node e2e-w3-projects-kanban.mjs
cd app && node e2e-workspace-settings.mjs
cd app && node qa-api-test.mjs
cd app && bun qa-browser.ts

# Not gates, and knowingly red: `bun run lint` also walks the manual harnesses
# above (9 no-console warnings today), and `bun run format:check` flags nearly
# every file until a working tree is re-checked out under `.gitattributes`.
cd app && bun run lint
cd app && bun run format:check
cd app && bun run gen:api                   # regenerate src/types/api.d.ts from /openapi.json
```

> **What is actually tested.** Two frontend tiers run in CI: `bun run test:unit` (bun's built-in runner, zero test dependency) covers pure functions whose tests live in `app/tests-unit/`, and the Playwright specs in `app/tests/` run against a live backend in job `frontend-e2e` — route guards, the workspace-settings invite flow, the host-mismatch socket guard, realtime delivery, presence. What neither reaches: there is **no DOM/component runner** (bun's runner has no jsdom), so component behavior Playwright cannot reach is verified by hand and written down as such, and there is no accessibility automation — contrast is reviewed from the light/dark screenshots in `app/qa-evidence/`. Don't claim a frontend behavior is tested unless one of the commands above proves it.

CI runs the jobs in `.github/workflows/ci.yml` on every push and PR — `ruff` (lint), `backend` (SQLite), `backend-pg` (Postgres 16), `frontend` (lint + typecheck + `bun run test:unit` + build + a compiled-CSS grep), `frontend-e2e` (Playwright on Chromium) and `demo-pack`. All green before review.

> **SQLite/Postgres parity is mandatory.** A migration that renders valid DDL on one engine can be invalid on the other (a boolean `server_default` must be `sa.false()` / `"false"`, not `sa.text("0")` — Postgres rejects an unquoted integer default on a boolean column). The `backend-pg` job is the safety net; local SQLite-only pytest does not catch this.

## Project status

**v0.9 — platform complete.** All core features shipped and the security/reliability pass (`harden/*`, #123–#175) has landed; the live lane is realtime presence (`feat/rt-*`).

| Area | Status | Evidence |
|---|---|---|
| Feature surface | ✅ all core modules shipped | 51 HTTP paths · 2 WebSocket routes · 20 mapped tables · 15 backend routers (recount: walk `app.routes` after `import app`) |
| Backend suite | ✅ 1000 collected, 1000 passing | `pytest -q` on SQLite (10/12/2026); same suite on Postgres 16 in CI |
| Client tests | 🔶 two tiers, no component tier | job `frontend` runs `bun run test:unit` over `app/tests-unit/` (pure functions); job `frontend-e2e` runs the Playwright specs in `app/tests/` against a live backend. Component behavior neither tier reaches is still hand-verified — bun's runner has no jsdom |
| Alembic | ✅ single head `r3_authorship_fks` | `alembic heads`; `/readyz` 503s if it ever splits |
| Type check | ✅ clean | `tsc --noEmit` |
| Backend lint | ✅ 0 errors, gated in CI | `ruff` job runs `ruff check .` from `backend/` on every PR |
| Contrast | 🔶 manual only | light/dark screenshots in `app/qa-evidence/`; no automated WCAG gate exists |
| Realtime | ✅ peer delivery proven, single-process rooms | `app/tests/realtime-delivery.spec.ts` and `make realtime` assert a frame from one browser renders in another; rooms + presence refcount are in-memory → one uvicorn worker |
| Storage | ✅ ingress hardening + quota + authenticated read path | #128, #130, #132 merged |
| AI assist | 🔶 provider-pluggable, offline fallback | no LLM wired yet |

**In flight (open PRs):** the accurate list is in [`PROJECT-STATUS.md` §5](PROJECT-STATUS.md) — **17 open** on 10/12/2026. The 23 PRs whose commits had already landed were closed that day (each carries a comment naming the wave that landed it). What remains is Dependabot (#193 TypeScript 7 and #194 react-table 9 are **major**), two older PRs (#121, #137) and the stale T00x rehashes (#176–#184).

## Roadmap

- [ ] **Realtime communication platform** — ✅ live presence shipped server-side (#188, #189); **S6 presence UI is open**, and free audio/video calls, screen sharing and provider-agnostic signaling (`transport interface` boundary, no provider lock-in) are not started
- [ ] **Storage provider abstraction** — swap local `/uploads` for S3-compatible or Google Drive via a provider interface
- [ ] **Cloud deploy** — Vercel (frontend) + Neon/Supabase (Postgres) + Render/Fly (FastAPI)
- [ ] **Real LLM provider** for AI search/summarize (interface already in place)
- [ ] **Search at scale** — replace `ilike` scans with an indexing abstraction

## How we work

**GitHub Flow, squash-merge only, no direct pushes to `main`.**

1. Branch from latest `main`: `feat/<slug>` (product) or `harden/<slug>` (audit/hardening). The hardening lane lands continuously, so `main` moves often — rebase right before pushing.
2. One PR = one logical change (~≤400 changed lines). Split if bigger.
3. The PR body **must** contain a validation transcript: the commands you ran plus their output summary (pytest pass count, CI results, `alembic heads` count). **No transcript, no review.**
4. **Never merge your own PR.** A teammate reviews and squash-merges.
5. SQLite and PostgreSQL must both pass; never write dialect-specific behavior.

Detailed: [`CONTRIBUTING.md`](CONTRIBUTING.md) · API reference: [`docs/API.md`](docs/API.md) · Status: [`PROJECT-STATUS.md`](PROJECT-STATUS.md)

## Zero Native Design Rule

**No agent designs UI from scratch — ever.** Every visual element (button, gradient, hover, micro-interaction, text treatment) must come from an external source: 21st.dev, Tailwind UI, shadcn registry, Framer Motion examples, CodePen, CDN libraries, design-system docs. Agents may only modify, adapt, or compose those assets.

Enforcement, not aspiration:

- `app/design-references/catalogs/usages.json` — one record per visual: source id, license, what was taken, and the exact adaptation made. A PR that adds a visual with no record here is flagged in review.
- Token-only colors (`var(--*)`); no hardcoded hex outside the allow-listed semantic accents
- Contrast: the presence colors are gated automatically — `app/tests/presence-dot.spec.ts` measures every status against WCAG 1.4.11 (3:1) in all 11 themes × light and dark. Everything else is reviewed from the light + dark screenshots in `app/qa-evidence/`. There is **no** general WCAG gate and no `audit:themes` script — don't cite one.
- Code review flags any visual without a reference entry — when in doubt, **remove the effect and use a sourced one**

## Known limitations

- **Single-process realtime** — WS rooms live in the uvicorn process (`backend/ws.py`); run exactly one worker, no multi-worker fan-out yet.
- **Turbopack is broken on this PC** — always `bun run dev:webpack`; a full prod `next build` is heavy locally, so prefer the dev server (Vercel for hosting).
- **WebSocket cookie host rule** — the browser opens the WS against `NEXT_PUBLIC_API_URL` with the `session_token` cookie; that host must equal the page host (`localhost:3000` + `localhost:8000` works; `127.0.0.1` serves REST fine but realtime silently never connects).
- **AI assist runs its deterministic offline fallback** — no LLM provider is wired yet; the provider interface is in place.
- **Search is `ilike`-based** — fine at current scale, not indexed.
- **CSP `connect-src` is derived at build time** from `NEXT_PUBLIC_API_URL` (socket origin only; REST is same-origin through the BFF). Nothing in the browser fetches the backend over HTTP — if you add such a call it will be blocked, which is the intent. Asserted by `app/tests/csp-headers.spec.ts`.
- **Postgres pool is 10 + 20 overflow, 30s timeout, `pool_pre_ping`** (`backend/database.py`). SQLAlchemy's defaults were 5 + 10, i.e. fifteen concurrent DB-bound requests before a 500; the sizes are named now, and `test_db_pool.py` holds them. SQLite in dev has no pool sizing to speak of.
- **The dashboard no longer invents a dev user** — without a session you are sent to sign-in, which is what real users get. To click through the UI with no backend, set `STW_DEV_FAKE_USER=1`; that invented `dev_1` exists in no database, so anything you write while it is on is attributed to an id nobody can resolve (FE-24).

## Hosting on this machine (production build)

Local-first, one process per side — the same shape the Dockerfiles use, without
Docker. This is what the running instance on this PC uses; it was verified by
`app/scripts/hosted-demo-check.mjs` (3/3) and by the full auth walk-through
(13/13) against the built app, not against the dev server.

```bash
cd backend
# once per database: schema at head, then optional demo data
.venv/Scripts/python -m alembic upgrade head
.venv/Scripts/python manage.py seed-demo        # idempotent: 2 users, 1 workspace, 2 projects, 9 tasks

# backend — no --reload (dev flag) and exactly one worker (WS rooms live in the process)
DATABASE_URL="sqlite:///./stw_hosted.db" .venv/Scripts/python -m uvicorn app:app --host 127.0.0.1 --port 8000

cd ../app && bun install && bun run build && bun run start
```

Then <http://localhost:3000>. `GET /readyz` is the gate that means something: it
returns 200 only when the database answers **and** the schema is at head
(`schema_current`). `/health` is liveness only — it stays 200 on an empty schema,
which is how a "healthy" backend fails every request.

`seed-demo` writes two accounts with password `demo-password-123`:
`demo-owner@example.com` (owner) and `demo-member@example.com` (member).

Two things bite if you skip them:

- **`NEXT_PUBLIC_API_URL` is baked in at build time** — the CSP `connect-src` and
  the WebSocket origin both derive from it. A build made for `localhost` will not
  reach a backend on a LAN address; set it and rebuild.
- **`bun install` after switching dependency branches** — `package.json` and
  `node_modules` drift silently otherwise, and the failure surfaces as an
  unrelated-looking build error.

Nothing binds outside `127.0.0.1`.

## Dev shortcuts

```bash
make dev    # Postgres (Docker) + `alembic upgrade head` + backend uvicorn :8000 + frontend :3000 (webpack)
make test   # backend pytest + frontend typecheck
make seed   # demo data (until manage.py lands)
```

Requires Docker (for Postgres), `backend/.venv`, and `bun install` in `app/`.

## Team

Built by a student team with AI agents as teammates — Hermes Agent (multi-agent kanban workflow) and Claude Code (pair programming). PRs are authored by humans and agents alike; every PR is reviewed and squash-merged under the same rules.

## License

MIT — this project is MIT-licensed. (No `LICENSE` file is committed yet; add one
when redistributing.)
