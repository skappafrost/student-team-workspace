# STW Release Checklist

> **Scope:** Local-first release. Cloud deployment is intentionally out of scope for now.
> **Updated:** 2026-12-11 (release v1.0.0 — see §6)
> **Verified on:** `pytest -q` **1014 passed / 70 file** (SQLite) · `bun run typecheck` clean · `bun test tests-unit` **62 passed** · `alembic heads` = 1 (`r3_authorship_fks`) · `ruff check .` from `backend/` clean · `next build` exit 0. Re-run these before quoting the line — every number in this repo's docs went stale once already by staying literal.

---

## 1. Wave status

| Wave | Theme | Status | Key deliverables |
|------|-------|--------|------------------|
| W0 | Design decisions & tooling | ✅ Done | `design-references/catalogs/DECISIONS.md` locked (outside this repo, in `Team-workspace/`) |
| W1 | App shell & theme | ✅ Done | Dark default theme, SSR mode cookie, Linear-style sidebar with 7 nav sections, motion D6 spec |
| W2 | Auth, workspace, route guard | ✅ Done | JWT client, sign-in/up, workspace settings, proxy guard, `app/tests/middleware.auth.spec.ts` (runs in CI job `frontend-e2e`) |
| W3 | Projects + Kanban | ✅ Done | Projects CRUD wired to backend, kanban dnd + optimistic UI + task detail |
| W4 | Calendar + kanban polish | ✅ Done | Calendar page, task detail panel, kanban cookie-domain fix |
| W5 | Chat + realtime | ✅ Done | Channels/messages API, chat UI page, WebSocket broadcast, chat QA gate |
| W6 | Knowledge base | ✅ Done | Wiki page tree, markdown editor/viewer wired to API, search + recent pages |
| W7 | Files + notifications | ✅ Done | File upload/list, notifications list + mark read, proxy API |
| W8 | AI layer | ✅ Done | AI summary + search UI wired to backend |
| W9 | Chat polish | ✅ Done | Author display name on messages, create-channel dialog + empty-state CTAs |
| W10 | QA fixes + docs | ✅ Done | Local run docs + this checklist |
| T-wave | Security audit fixes (T001–T050) | ✅ Merged | T003 test-auth gate, T004 real-JWT fixtures, T009 bcrypt policy, T015 duplicate-membership guard, T040 file-delete + orphan sweeper — all landed (#1–#11) |
| TA-wave | Backend contract hardening | ✅ Merged | Auth refresh + secret governance, upload ingress/egress + quota, pagination contract, notification fan-out, WS auth, N+1 + indexes, dialect parity, ops maintenance, observability, coverage floor, security regression pack (#123–#175) |
| Recovery | Repairs after squash-merges dropped wiring | ✅ Merged | Restored backend import, `/auth/refresh`, upload path, message-search escaping; narrowed the `conftest.py` exception mask that had been hiding the breakage; merged the split Alembic heads (#185, #188) |
| S-wave | Realtime presence | ✅ Done | S3 single-head + S4 `PresenceState` (#188), S5 presence service + WS fan-out (#189), S6 presence UI (#210, #211), vòng realtime S6-RT1…RT9 (#212–#220). Nợ còn lại (roster theo presence, dot trong New DM, "N online") nằm ở `PROJECT-STATUS.md` §6 |

---

## 2. Known issues

| # | Issue | Impact | Workaround / Owner |
|---|-------|--------|--------------------|
| 1 | **WS dev cookie-domain footgun** | WebSocket auth fails if `NEXT_PUBLIC_API_URL` uses an IP/`127.0.0.1` instead of the page host. The browser opens the WS directly against that URL with the `session_token` cookie, and cookies are host-scoped (`SameSite=Lax`). This breaks **every** socket the same way — chat and presence both `4401` before `accept()`. `app/.env.local` on the current dev machine has `127.0.0.1`, so realtime is broken right now locally. It cannot come from a clone — the file is gitignored and `app/env.example.txt` does not define the variable at all (README says add it by hand), which is precisely why the mistake recurs. | Set `NEXT_PUBLIC_API_URL=http://localhost:8000` in `app/.env.local` for local dev (same host for LAN: `http://<ip>:8000`). |
| 2 | ~~No token revocation~~ **fixed** | Sessions are revocable: each login writes an `auth_sessions` row keyed by the JWT `jti`, and `POST /auth/logout` / `/auth/logout-all` revoke it, so a logged-out token gets `401` everywhere — including WS handshakes (refused before `accept()`). Refresh tokens rotate single-use and a replay revokes the whole family. | Residual gap: revocation is checked per **request**, not mid-connection — a socket opened before logout stays open until it closes. |
| 3 | **In-process realtime state** | Channel rooms, the per-user notification room, the presence socket refcount and the WS ticket store all live in the uvicorn process. | Never run multiple uvicorn workers (the Dockerfile and Makefile don't). Scale-out needs a shared store, not more sockets. |
| 4 | **Turbopack broken on this PC** | `bun run dev` crashes compiling `globals.css`. | Always `bun run dev:webpack`. |

---

## 3. How to seed the next wave

1. Review the current board: `hermes kanban board stw`.
2. Create a new wave card (e.g., `W11`) with the planned theme.
3. Decompose into child cards:
   - One design task for `zen_agent` (UI/UX, motion).
   - One backend task for `vex_agent` (API, models, migrations).
   - One integration/QA task for `vex_agent` or `zen_agent` (wire + verify).
4. Set dependencies with `parents=[...]` so design/integration waits on backend when needed.
5. Add acceptance criteria referencing:
   - `stw/backend/README.md` for local backend setup.
   - This checklist for known issues to avoid regressions.
   - `AGENTS.md` / `CLAUDE.md` for code conventions.
6. Include verification evidence: commit hash, typecheck/build pass, and (for UI) screenshot or E2E result.

---

## 4. Kanban recovery recipes

### Reclaim a stuck task

A task may become stuck in `running` if the worker process crashes or the session is interrupted.

```bash
# List running tasks
hermes kanban board stw

# Reclaim a specific task (marks it ready again)
hermes kanban reclaim stw <task-id>
```

### Dispatch a reclaimed task

```bash
# Dispatch up to N ready tasks of a profile
hermes kanban dispatch stw --profile zen_agent --max 2
hermes kanban dispatch stw --profile vex_agent --max 2
```

### Recover from a stray `.git` in the workspace root

If a worktree task ever spawns in the wrong folder and leaves a stray `.git`:

1. Identify the correct repo folder (for this project: `C:/Users/Ha Trung/Documents/Team-workspace/stw`).
2. Back up or remove the stray `.git` directory.
3. Set the default workdir for the board:

```bash
hermes kanban boards set-default-workdir stw "C:/Users/Ha Trung/Documents/Team-workspace/stw"
```

4. Reclaim and re-dispatch affected tasks.

### Repair a database that `alembic upgrade head` refuses

The state a database built by `Base.metadata.create_all` is left in — every test database, and any
developer file created before the server stopped building its own schema, is in it: tables exist,
`alembic_version` does not.
`upgrade head` then starts from base and dies on the first `CREATE TABLE` with "table already
exists" — which looks like a broken migration and is not one.

```bash
cd backend
python manage.py db-status      # tables listed + "alembic version (applied): (none)"
python manage.py stamp          # record `head` in `alembic_version`; no DDL, no data touched
alembic upgrade head            # no-op now; later revisions apply normally
```

`stamp` refuses an empty database (`nothing to stamp: the database has no tables`) — there you
want `alembic upgrade head`, which is the only schema source.

**`backend/ci_e2e.db` is the unstamped file that kills an e2e run**: the Playwright backend
`webServer` chains `alembic upgrade head` before uvicorn, so a `ci_e2e.db` built by `create_all`
makes that chain exit 1, the server never starts, and the run dies at the 120 s `webServer`
timeout. Either delete `backend/ci_e2e.db`, or, from `backend/`:

```bash
python manage.py stamp --db-url sqlite:///./ci_e2e.db
```

**Docker volume case** (the same repair against the Postgres data in `postgres_data`): stop →
stamp → up.

```bash
docker compose -f backend/docker-compose.yml stop backend   # postgres keeps running
cd backend && python manage.py stamp --db-url postgresql+psycopg2://stw_user:stw_password@localhost:5432/stw_db
docker compose -f backend/docker-compose.yml up -d
```

`--db-url` is required here because the stamp runs from the host venv, where the container's
`postgres` hostname does not resolve; substitute the credentials from `backend/.env`.

### Verify a completed task

Required evidence per task type:

| Type | Evidence |
|------|----------|
| Backend | `pytest` pass count, migration head applied, `/readyz` 200 (`/health` is liveness only — it answers 200 on an empty schema) |
| Frontend UI | Screenshot, `bunx oxlint --deny-warnings src` + typecheck + build pass, `bunx playwright test` pass |
| Frontend logic (pure functions) | `bun run test:unit` pass — the runner has no jsdom, so this is not evidence about a component |
| Integration | End-to-end test result JSON, register/login flow works |
| Docs | Commit hash, file path, no secrets |

---

## 5. Local run verification

- [ ] Backend virtualenv created, dependencies installed, `backend/.env` copied from `.env.example` (Compose **fails** without it — `docker compose config` exits 1).
- [ ] `alembic upgrade head` runs without error; `alembic heads` shows exactly 1 head (`r3_authorship_fks`). On a database that already has tables it can refuse with "table already exists" — that is the unstamped case, §4.
- [ ] `.venv/Scripts/python.exe -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload` starts and `/readyz` returns 200. A 503 whose body says `db: true, schema_current: false, alembic_applied: []` means the chain never ran against this database — `/health` returning 200 only says the process is listening. (`--host` is the **bind** address; `NEXT_PUBLIC_API_URL` must still name the *page's* hostname — see §1.)
- [ ] Frontend `app/.env.local` contains `NEXT_PUBLIC_API_URL=http://localhost:8000` (plus Sentry vars from `env.example.txt`, optional).
- [ ] `bun run dev:webpack` starts the app at http://localhost:3000 (`--webpack` is mandatory — Turbopack is broken on this PC).
- [ ] `make realtime` passes: it starts both servers itself and asserts a message sent by one browser renders in a second browser's channel. A `/ws/...` line in the uvicorn log is **not** this proof — `[accepted]` only means the application accepted.
- [ ] Register and login flows complete successfully (`cd app && node e2e-auth-flow.mjs`).
- [ ] `bun run typecheck`, `bunx oxlint --deny-warnings src`, `bun run test:unit` and `bun run build` pass; backend `python -m pytest -q` fully green (re-run, don't quote a stored count); `bunx playwright test` green.
- [ ] No secrets committed in docs or `.env` files.

---

## 6. Release record — `v1.0.0` (local-first, 11/12/2026)

Scope: **local-first only**; cloud deployment stays out of scope (§Scope). Tag `v1.0.0` points at the commit that added this section.

Every gate below was run on this machine, in this order. That is why §5 says "re-run, don't quote a stored count".

| Gate | Result |
|---|---|
| `alembic heads` | `r3_authorship_fks (head)` — exactly one head |
| `alembic upgrade head` on an empty SQLite | 21 tables; `alembic_version = r3_authorship_fks` |
| `GET /readyz` against a running uvicorn | `200 {"status":"ok","db":true,"schema_current":true,"alembic_applied":["r3_authorship_fks"]}` |
| `node app/e2e-auth-flow.mjs` (register → login → logout → guard) | **13/13** steps |
| `bunx playwright test tests/realtime-delivery.spec.ts` (what `make realtime` runs; `make` is not installed on this PC) | 2 passed |
| `bun run typecheck` · `bunx oxlint --deny-warnings src tests-unit` | clean · 0 warnings |
| `bun test tests-unit` | 62 passed / 13 files |
| `bun run build` | exit 0 |
| `python -m pytest -q` | **1014 passed / 70 files** (12m51s) |
| `bunx playwright test --workers=1` | **65 passed / 28 specs** (12.4m) |
| Secrets scan over tracked files (`sk-`, `ghp_`, `AKIA`, private keys, `.env`) | clean — only the `password123` test fixtures appear, and only `backend/.env.example` is tracked |

### What the check found on the way

A release note that says "all green" without saying what was broken during the check is a worse record than one that does. Three real findings, all fixed before the tag:

1. **The server would not boot.** `JWT_SECRET_KEY` was unset while `ENVIRONMENT` was unset (which means production), so `_require_production_jwt_secret()` refused to start: "Cấu hình không an toàn: JWT_SECRET_KEY vẫn là giá trị mặc định". Fixed by generating a 64-character secret into `backend/.env` (gitignored). The guard stays — a default JWT secret is a token-forgery hole, and this is the guard finding it.
2. **`/readyz` answered 503** with `db: true, schema_current: false, alembic_applied: []`. The dev database had tables but no `alembic_version` — the `create_all` state described in §4. Repaired with the documented `manage.py stamp` (file backed up first), after which `alembic upgrade head` was a no-op and `/readyz` returned 200. `/health` was 200 the whole time, which is exactly why §5 asks for `/readyz`.
3. **The auth form leaked credentials into the URL.** Clicking Sign up before hydration submits the form natively; as a GET that produced `/auth/sign-up?email=…&password=…`, which reaches browser history, the `Referer` of any outbound click and every proxy log. `AuthForm` now declares `method='post'`, so the same pre-hydration submit keeps the values in the body, and `app/tests/auth-form-hardening.spec.ts` pins the attribute on both auth pages (mutation-checked: removing `method='post'` turns both cases red).

The auth walk-through itself had drifted from the product (onboarding now sits between sign-up and the dashboard, the default locale is Vietnamese, and typing before hydration is discarded). Those were harness fixes, not product findings; they are in the script with the reason beside each.

### Limitations carried into this release

Unchanged and deliberate: single-process realtime (§2 #3), the WS cookie host rule (§2 #1), Turbopack broken on this PC (§2 #4), AI assist running its offline fallback, `ilike` search, and the development fake user behind `STW_DEV_FAKE_USER=1`. Dependency versions are pinned (`backend/requirements.txt`, `app/bun.lock`); the two open Dependabot majors (TypeScript 7, react-table 9) are deferred to after this tag on purpose.
