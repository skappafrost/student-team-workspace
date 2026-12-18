# Student Team Workspace — Project Status

> **Ngày cập nhật:** 17/12/2026 (GMT+7)
> **Trạng thái:** 🚀 **`v1.0.0` (local-first) đã release 11/12/2026 và đang chạy thật trên máy này** (bản production build, xem §0.1). Gate của `RELEASE-CHECKLIST.md` §5 đã chạy và ghi lại ở §6 với số đo thật. Audit 16/10: **46/46 finding đã đóng**. Đóng băng 20/09/2026 đã được thay bằng ba wave: `integration/resume-2` (25/11), `integration/resume-3` (10/12) và các nhánh `fix/*` + `harden/*` của 11/12 (`1045814`, `0a410ef`, `efcd513`, `939f2da`).
> **Repo:** `skappafrost/student-team-workspace`, public, GitHub Flow (`feat/*` + `harden/*` branches → draft PR → Skappa squash-merge)
> **Verified on:** `cd backend && .venv/Scripts/python -m pytest -q` → **1017 passed / 70 file** (SQLite, 17/12/2026; `test_manage.py::test_seed_demo_fresh_recreates_sqlite_file` vẫn là flake Windows tmp-file-lock, xanh trên CI Linux) · `alembic heads` = 1 (`r3_authorship_fks`) · `alembic upgrade head` trên file SQLite trắng → 21 bảng, version đúng head · `cd app && bun test tests-unit` → **62 passed / 13 file** · `bunx oxlint --deny-warnings src` → 0 · `bun run typecheck` → sạch · `bun run build` → exit 0 · CI `frontend-e2e` trên `main` @ `34b4e93` (run 50271153836, 18/12/2026) → **69 test / 30 spec file** (run đo 64 passed + 3 flaky ở retry #1 = 67; +2 ca `orbit` thêm vào `presence-dot.spec.ts` cùng ngày) · CI **6/6 job** trên `34b4e93` (`ruff`, `backend`, `backend-pg`, `frontend`, `frontend-e2e`, `demo-pack`; `workers=1` vì 4 worker làm dev server crash — số đo 4/2/1 ghi trong `app/playwright.config.ts`). Chạy lại lệnh trước khi quote.

---

## 0.1 Phiên 12/12/2026 — hosting thật, và hai kết luận về Dependabot major

**Đang chạy trên máy này (production build, không phải dev server):**

| Thành phần | Giá trị |
|---|---|
| Frontend | `bun run build` + `bun run start` → <http://localhost:3000> |
| Backend | `uvicorn app:app --host 127.0.0.1 --port 8000` (một worker, không `--reload`) |
| Database | `backend/stw_hosted.db` (gitignored) — `alembic upgrade head` trên file trắng rồi `manage.py seed-demo`: 2 user / 1 workspace / 2 project / 9 task |
| Tài khoản | `demo-owner@example.com` (owner), `demo-member@example.com` (member), mật khẩu `demo-password-123` |
| Kiểm chứng | `node e2e-auth-flow.mjs` → **13/13**; `node scripts/hosted-demo-check.mjs` → **3/3** (login demo, thấy project seed, shell render); `GET /readyz` → 200 với `schema_current: true` |

Database dev cũ (`backend/stw.db`, 290 user do e2e sinh ra) **không bị đụng tới** — bản hosting dùng file riêng để người test nhìn thấy dữ liệu sạch.

**#193 (TypeScript 7) — không land được, và không phải lỗi app.** Nhánh `chore/deps/typescript-7` (PR #255, đã đóng) chạy sạch `tsc --noEmit` sau khi xoá `baseUrl` (TS7 bỏ option này; `paths` resolve tương đối với tsconfig), `next build` exit 0, oxlint 0, unit 62, Playwright 64/65. Cái chết là gate typegen mà CI chạy trong `frontend-e2e`:

```
TypeError: Cannot read properties of undefined (reading 'createKeywordTypeNode')
[gen:api] FAILED: openapi-typescript failed
```

`openapi-typescript` dựng AST qua TypeScript compiler API (`ts.factory`), package TS 7 (native) không expose API đó như 5.x. Repro được ở máy này bằng đúng lệnh đó. Vậy #193 chỉ mở lại được khi `openapi-typescript` (hoặc tool thay thế) hỗ trợ TS 7, hoặc khi chủ động đổi generator — đó là đổi tool, không phải bump version.

**#194 (react-table 9) — là refactor, không phải bump.** Package v9 có ship sẵn `skills/migrate-v8-to-v9/SKILL.md`; đọc nó thì đường migrate thật là: `useReactTable(options)` → `useTable({ ...options, features })`, mọi row model thành slot trong `tableFeatures()` (`filteredRowModel: createFilteredRowModel()`…), `getCoreRowModel` bị bỏ, state đọc qua `table.state`/atoms thay vì `getState()`, và **mọi generic công khai nhận thêm `TFeatures` ở đầu** (`ColumnDef<TFeatures, TData, TValue>`, `Table<TFeatures, TData>`, `Row<TFeatures, TData>`), kèm `createColumnHelper<typeof features, Person>()` và việc thay module augmentation (`ColumnMeta`, `FilterFns`) bằng slot đăng ký. Bridge `@tanstack/react-table/legacy` (`useLegacyTable`) tồn tại nhưng chính guide ghi rõ nó deprecated và "intended only to keep an existing migration moving temporarily".

Bề mặt bị ảnh hưởng trong repo: `app/src/hooks/use-data-table.ts` (nơi duy nhất dựng bảng, 284 dòng, đang khai báo 7 row model + `manual*` + 6 slice state), `app/src/types/data-table.ts` (khai báo module augmentation + `Row<TData>`), và 7 file `components/ui/table/data-table*.tsx`. Đây là việc phải làm trọn gói kèm audit sorting/filtering/pagination/visibility/pinning, không phải vá nửa vời ngay trên đầu một bản release — nên chưa làm trong phiên này; `@tanstack/react-table` vẫn ở 8.x (đang được maintain).

**Flake `presence-dot` đã sửa gốc, không phải retry.** Ma trận 11 theme × 2 mode từng đỏ 3/4 lần chạy full suite, luôn đúng 120s bên trong `page.goto` và đổi theme mỗi lần; chạy lẻ thì 24/24. Nghĩa là trần thời gian đang đo dev server (compile route theo yêu cầu), không đo màu. Đã nâng lên 240s — assertion giữ nguyên, route chết thật vẫn fail — PR #256.

**Phase 4 (17/12/2026) — hai Dependabot major đã quyết định xong.** #193 (TypeScript 7.0.2) và #194 (`@tanstack/react-table` 9.2.4) đã đóng kèm comment; `ignore` major cho đúng hai package đã vào `.github/dependabot.yml` (nhánh `chore/deps/major-decisions`). Quay lại khi đủ điều kiện: **issue #262** (TypeScript 7 — `openapi-typescript@7.13.0`, latest, vẫn `peerDependencies: typescript ^5.x`, đo lại 17/12/2026) và **issue #263** (react-table 9 — scope migration: `use-data-table.ts`, `types/data-table.ts`, 7 file `data-table*.tsx`). **E2E sau khi Phase 1 land (18/12/2026):** CI `frontend-e2e` trên `main` @ `34b4e93` (run 50271153836) chạy đủ suite Playwright: **64 passed + 3 flaky (pass lại ở retry #1) = 67 test / 30 spec file**, 9.7 phút, 6/6 job xanh. (Chạy local trong phiên 17/12 không cho số đáng tin: `dev:webpack` trên Windows chết giữa chừng `exited with code 9`; với production build 64/67 — 3 test realtime cần dev server.) **Đã merge 17–18/12:** #258, #259, #260, #261, #264 → `main` @ `34b4e93`.

**Orbit redesign (18/12/2026) — theme mặc định mới `orbit`, redesign toàn bộ UI.** Sáu PR đã merge: **#270** nền tảng (theme `orbit` OKLCH: `--background oklch(0.145 0.028 265)`, `--primary` cyan `oklch(0.84 0.14 200)`, `--accent` violet `oklch(0.67 0.21 295)`; font hiển thị Space Grotesk qua `next/font` (`--font-display`); utility `.glass` `.glow-border` `.text-glow` `.tilt-card`; deps three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9, gsap 3.15.1, @types/three 0.187.0; `DEFAULT_THEME = 'orbit'`, `teamspace.css` giữ nguyên), **#272** landing (hero R3F "Orbital Core" lazy `next/dynamic {ssr:false}`, kinetic type, GSAP ScrollTrigger story, glass navbar), **#273** shell (floating glass header, glass sidebar rail, PageContainer display type; Overview: `TiltCard`, CountUp, Recharts animation, AnimatePresence), **#274** chat / kanban / calendar, **#275** wiki / files / deadlines / projects (`AnimatePresence` + `layoutId` filter tabs), **#276** notifications / settings / audit-log / AI chat / auth + entry pages. `usages.json` 12 → 46 dòng (mọi URL đã kiểm bằng curl), `presence-dot.spec.ts` thêm `orbit` vào danh sách theme (12 theme × 2 mode → +2 ca e2e). Ghi chú: `app/AGENTS.md` vẫn ghi "11 themes / DEFAULT_THEME teamspace" — file bị harness chặn ghi, cần sửa tay.

---

## 0. Đóng băng 20/09/2026 → mở lại (lịch sử, không phải trạng thái hiện tại)

Đóng băng kéo dài từ 20/09 tới 17/10/2026, khi wave remediation đầu tiên bắt đầu. Phần này giữ lại vì các bẫy harness bên dưới vẫn đúng và vẫn đã cứu thời gian; trạng thái repo thì đọc §3 và §5.

**Ảnh chụp lúc đóng băng:** `9105cdc` = #220, item cuối của kế hoạch realtime 9 PR (#212–#220). Sau đó `main` đi tiếp tới `15b17bb` (#221, commit đóng băng), rồi tới `ea366a4` (merge `integration/resume-2`, 25/11) và `1555383` (merge `integration/resume-3`, 10/12, cộng 2 commit typegen = `b000f41`).

**23 PR đã land đã được close ngày 10/12/2026** (không merge lại). Kiểm bằng `git rev-list --count main..origin/<branch>` → 0 cho từng nhánh: #222, #224–#237 (land qua `integration/resume-2`), #238–#245 (land qua `integration/resume-3`); #247 là PR draft chỉ để chạy CI và đã tự chuyển `closed/merged`. GitHub còn **17 PR mở**: Dependabot (#85, #190–#194), hai PR cũ chưa quyết (#121, #137) và vòng rehash #176–#184. Danh sách đầy đủ ở §5.

Đóng băng trước đây dùng `gh pr lock`; 17 PR đó đã được mở khoá khi nối lại, nên đừng chạy `gh pr unlock` lần nữa.

Hệ quả phụ phải biết: PR bị lock thì author không push thêm được, nên Dependabot không update nổi #85/#190–#194; nếu nó tự đóng PR vì bị lock, branch vẫn còn trên remote và chạy lại workflow là lấy lại được. #176–#184 là vòng rehash của những hành vi đã landing từ #1–#175 — đối chiếu danh sách merged ở §3 trước khi quyết định, đừng merge.

Đã kiểm chứng từng cái, không tin ở lệnh lock: `gh api repos/skappafrost/student-team-workspace/issues/<n> --jq '"\(.locked)/\(.state)"'` → `true/open` trên cả 17. Lý do phải kiểm tra: `gh pr lock` **fail im lặng** khi bị pipe (`gh pr lock … | tail -1 && echo ok` báo ok vì `$?` là của `tail`; lần chạy đầu chỉ 1/17 lock thật). Lệnh đúng là chạy từng số, lấy exit code trực tiếp.

**Việc dở dang** (mô tả đầy đủ ở §6; cột cuối là lý do dừng, để người mở lại không phải đoán lại từ đầu). Ô "Việc" là **tên việc, không phải số PR/số issue** — đây là các đầu việc của phiên làm việc 19–20/09, không có đối tượng nào trên GitHub mang số đó.

| Việc | Dừng ở đâu |
|---|---|
| **S6 UI còn nợ**: roster sắp theo presence, dot trong dialog New DM, chữ "N online" ở overview | Chưa làm vì *luật*, không vì kỹ thuật: 2/3 bề mặt chưa có record trong `app/design-references/catalogs/usages.json`, mà `AGENTS.md` bắt tìm nguồn + chép catalog trước khi thi công. Bẫy riêng: `onlineCount` đã bị bỏ khỏi presence context trong #219, nên hoặc tính từ `byUser`, hoặc đưa field về kèm test chứng minh có consumer |
| **`alembic` và app trỏ hai DB khác nhau** (`alembic.ini` = placeholder `driver://user:pass@localhost/dbname`, app default = `sqlite:///./stw.db`) | **ĐÃ LÀM — PR #238** (`chore/db/bootstrap-migrates-first`): `get_database_url()` trong `backend/alembic/env.py` đọc `DATABASE_URL` trước, không có thì fallback về **một `Settings()` dựng mới** (chính nó đọc `.env` qua `env_file=".env"`); `alembic.ini`'s `sqlalchemy.url` không còn được tham chiếu. **Đừng "đơn giản" fallback thành singleton `settings` đã cache ở `backend/config.py:72-77`** — `manage.py` gọi `command.stamp()` trong cùng tiến trình *sau khi* đã ghi `os.environ["DATABASE_URL"]`, nên đọc cache sẽ migrate/stamp một database khác cái lệnh đó báo cáo; đó đúng là bug mà `backend/test_manage.py::test_stamp_targets_db_url_not_the_ambient_database_url` tồn tại để chặn. Đi kèm: mọi đường bootstrap đều `alembic upgrade head` trước khi phục vụ (`Makefile` `dev:` ở `Makefile:26`, `backend/README.md:75`, `backend/Dockerfile:19` `CMD`, `webServer.command` của `app/playwright.config.ts` với `env.DATABASE_URL` trỏ `ci_e2e.db`, `backend/smoke_server.py`), `/readyz` là probe chặn schema, và recipe sửa database chưa stamp (`manage.py db-status`/`stamp`) nằm ở `backend/README.md` §Repair recipe + `RELEASE-CHECKLIST.md`. Phần `create_all` cuối cùng cũng đã đóng trong cùng đợt: **PR #242** (`fix/lifespan/drop-create-all`) bỏ hẳn `Base.metadata.create_all` khỏi `backend/app.py` — server không tự dựng bảng nữa; `lifespan` chỉ ghi một warning khi `alembic_version` rỗng và `/readyz` trả 503 cho trạng thái đó (đọc `backend/app.py:106-123`). |
| **Đưa WS fan-out khỏi request path của POST, giữ thứ tự** | Hai hình thái đã bị loại kèm số đo: `asyncio.gather` (park receiver — xem docstring `ws._ws_broadcast`) và `create_task` cho từng message (frame sau vượt frame trước, còn `chat-page.tsx` append theo thứ tự nhận). Hình đúng là hàng đợi theo room với một task drain mỗi room; phần khó nhất là **loop affinity**, vì mỗi TestClient portal có event loop riêng |
| **Hai hình thái của một socket bị từ chối** (403 rỗng vs 403 + `{"detail":…}`) | Không phải bug với client (không mã close nào sống sót cả) nên mới chỉ được ghi vào docs. Đường thống nhất nếu cần: bắt `HTTPException` ở `channels.py:channel_websocket` giống `presence.py` đã làm |
| **Trần connection pool**: `QueuePool(5 + 10)` → 20 request đồng thời thì 5 cái 500 sau **151.5 s**, kèm `Cannot operate on a closed database` khi rollback | Phát hiện tình cờ khi đo cho #220. Chưa sửa vì cần quyết định cấu hình (nâng pool, hay đừng giữ connection suốt request, hay `pool_timeout`, và Postgres trong `docker-compose.yml` cho phép bao nhiêu). Repro: `cd backend && .venv/Scripts/python bench/loop_blocking_probe.py 20` |

**Số đo hiệu năng trong doc này là máy Windows cục bộ.** bcrypt 264–352 ms, loop gap 4904 ms… là của một laptop cụ thể; CI không chạy probe nên không có lần đo thứ hai. Cái đáng tin là **tỉ lệ trước/sau** và lệnh chạy lại, không phải con số tuyệt đối.

**Flake đã biết — đừng đi săn lại:**
- `test_manage.py::test_seed_demo_fresh_recreates_sqlite_file` → `PermissionError` khoá file tmp trên Windows; xanh khi chạy lẻ và xanh trên CI Linux.
- `test_presence_service.py::test_heartbeat_keeps_an_idle_tab_online` → đỏ **một lần** trong full suite chạy song song với e2e trên máy này (`1002 passed, 1 failed`); chạy lẻ 1.66s xanh, cả module 29/29 xanh, và lần chạy lại full suite (không có e2e cùng lúc) `1003 passed`. Test dựa trên đồng hồ (idle/decay), nên nó là flake tải máy, không phải logic.
- `reconnect.spec.ts` (mục gap recovery) → đỏ một lần trong full suite 13.7 phút (lượt đó `chat-time-label.spec.ts` cũng đỏ vì lỗi ICU U+202F trong chính spec, không phải sản phẩm); chạy lẻ 30.1s xanh, và full suite kế tiếp 53/53 xanh. Cùng nhóm flake dev-server/loopback Windows như mục dưới.
- `realtime-delivery.spec.ts` (mục edit/delete) fail **một lần** trong khoảng sáu lần chạy đầy đủ, kèm dev overlay `Runtime SyntaxError: Unexpected end of JSON input` và dòng `ConnectionResetError: [WinError 10054]` trong log webServer. Chạy lẻ 1 spec: pass 9.2 s; chạy lại cả suite: 37/37. Triệu chứng thuộc dev server + backend trên loopback Windows, không phải sản phẩm.

**Bẫy harness đã tốn thời gian, ghi lại để không phải trả lần nữa:**
1. `TestClient` chạy **mỗi** websocket session trên **một portal event loop riêng**. Bất kỳ thứ gì làm trì hoãn send sang socket khác (`gather`, thread hop trước `_publish`, `create_task`) đều có thể park receiver vĩnh viễn — test sẽ **treo**, không fail.
2. `receive_json()` không có timeout. Đọc socket trong test thì dùng `conftest.drain_until_reply(session)` (gửi `ping`, trả về các frame trước `pong`): bao giờ cũng fail thay vì treo.
3. Playwright `workers=1`: 4 worker làm Next dev server crash (`RangeError: Array buffer allocation failed`) và 11 fail dây chuyền trông như hỏng thật.
4. `-p no:logging` làm `caplog` biến mất (9 test "error" oan). `alembic` gọi `fileConfig()` và thay root handler → mọi assertion `caplog` sau đó hỏng, nên `test_models.py::_alembic()` snapshot/restore handler.
5. Chạy e2e ghi đè PNG trong `app/qa-evidence/`; nhớ `git checkout -- app/qa-evidence/` trước khi commit.

**Artifact chỉ có trên máy này, git không mang theo** (đã gitignore): `backend/stw.stale-20260920.db` — DB dev cũ được xoay sang tên này vì thiếu cột `notifications.link` (chính là #32); `backend/stw.db` hiện tại; `backend/probe_ta32.db`; 27 file `backend/test_stw*.db` (mỗi test module tự đặt `DATABASE_URL` riêng, và một số để lại file sau khi chạy); `app/.next/`, `app/playwright-report/`, `app/test-results/`. Muốn lấy lại DB dev cũ: dừng app, `mv backend/stw.db backend/stw.broken.db && mv backend/stw.stale-20260920.db backend/stw.db`, rồi `alembic upgrade head` — nếu bảng đã có sẵn mà chưa được stamp thì `python manage.py stamp` trước (server không tự tạo bảng nữa).

**Nối lại:** đọc §6 theo thứ tự bảng ở trên → `git pull --ff-only origin main` → `gh pr list --state open` (danh sách có thể đã đổi) → chạy `cd backend && .venv/Scripts/python -m pytest -q` và `cd app && bunx playwright test --workers=1` để lấy số hiện tại → mở khoá các PR.

---

## 1. Dự án này là gì?

**Student Team Workspace (STW)** — không gian làm việc số thống nhất cho nhóm học sinh, gộp tinh túy của Notion (wiki), Discord (chat), Trello (kanban), Drive (files) và một lớp AI hiểu ngữ cảnh.

**Nguyên tắc cốt lõi:** mọi thứ nối với nhau qua context chung — task liên kết chat, tài liệu, deadline; AI đọc được toàn bộ workspace.

**Tài liệu gốc (nằm ngoài repo, ở `Team-workspace/`):**
- `IDEA.md` — ý tưởng 1 đoạn
- `student_workspace_ecosystem.md` — spec đầy đủ (kiến trúc, data model, roadmap 5 phase)
- `design-references/catalogs/DECISIONS.md` — 8 quyết định design đã khóa (sống ngoài repo, trong `Team-workspace/`). Ledger adaptation thì **không**: `app/design-references/catalogs/usages.json` đã được copy vào repo cùng wave này để reviewer đọc được trong cùng diff với code nó audit.
- `SESSION-CONTEXT.md` — handoff cũ (stale paths, chỉ tham khảo lịch sử)

---

## 2. Design direction đã khóa

Từ notes của anh trên gallery (`design-reference-my-notes.json`, 51 favorites / 29 notes):

| # | Quyết định | Nguồn cảm hứng |
|---|---|---|
| D1 | Linear-dark aesthetic — nền tối phân tầng, viền 1px sắc | Linear ("ABSOLUTELY CINEMA"), Reflect |
| D2 | Scaffold gốc: `next-shadcn-dashboard-starter` (Kiranism) | "THIS ONE IS SO GOODDD!!!!" |
| D3 | Compact density — dashboard dạng cockpit | Focalboard, ngx-admin cluster |
| D4 | Dark mặc định + light đầy đủ | Notes nhắc dark mode 3 lần |
| D5 | Component base: shadcn/ui + Origin UI + Tremor | Origin UI "SOO GOOOD!!!" |
| D6 | Motion ngắn 150–250ms, mượt không lòe loẹt | AFFiNE, Tokyo dashboard |
| D7 | Bản đồ cảm hứng theo từng màn hình (kanban, wiki, chat...) | Toàn bộ favorites |
| D8 | Cổng verify: Checklist Design + pool Godly/Dribbble trước khi ship | Chính notes của anh |

**Luật sắt:** zero native design — mọi UI phải truy vết được về một reference. Không tự chế bất cứ thứ gì.

---

## 3. Những gì đã xong

| Wave | Nội dung | Trạng thái |
|---|---|---|
| W0 | Design decisions + tooling | ✅ Done |
| W1 | App shell & theme (dark default, sidebar Linear 7 mục, motion D6) | ✅ Done |
| W2 | FastAPI + Postgres schema, JWT auth, workspace/members, route guard | ✅ Done |
| W3 | Projects + Kanban (dnd-kit, task detail), script QA `e2e-w3-projects-kanban.mjs` 12/12 | ✅ Done — ⚠️ đó là **transcript chạy tay**, không phải gate: script này không có exit code cho tới #208 |
| W4 | Calendar API + UI, dialog hydration fix, kanban proxy fix | ✅ Done |
| W5 | Chat channels/messages API + UI, WebSocket broadcast, QA gate | ✅ Done |
| W6 | Wiki (page tree, editor/viewer, search) | ✅ Done |
| W7 | Files (upload/list) + notifications/activity | ✅ Done |
| W8 | AI layer (summarize, search) | ✅ Done |
| W9 | Chat polish (author display name, create-channel UI) | ✅ Done |
| W10 | QA fixes + local run docs + release checklist | ✅ Done |
| Redesign | UI reskin: teamspace theme, real overview dashboard, kanban loop fix (+F01–F03, R01, D01) — PR #28 | ✅ Merged 14/09/2026 |
| T-wave | Security audit fixes T001–T050 (RBAC role matrix, FK enforcement, bcrypt policy, private channels, orphan sweeper, rate limiting, Postgres CI…) | ✅ Đã merge hết (squash #1 → #175) |
| TA-wave | Backend contract hardening: auth refresh lifecycle, upload ingress/egress, storage quota, pagination contract, notification fan-out, WS auth, N+1 + indexes, dialect parity, ops maintenance, observability, load baseline, coverage floor, security regression pack | ✅ Done (Task A, #123–#175) |
| Recovery | Sửa các wiring mà squash-merge làm rơi ở #123/#126/#130/#148/#159/#161/#163 + bỏ `except Exception: pass` trong `conftest.py` từng che hỏng hóc | ✅ #185, #188 |
| S-wave | Realtime presence: S3 single-head, S4 `PresenceState` model, S5 service + HTTP set/list + WS fan-out, **S6 presence UI (frontend)**, S6-RT1…RT9 sửa defect realtime | ✅ S3–S5 (#188, #189) · S6 UI (#210, #211) · vòng realtime (#212–#220) — còn lại là phần nợ ghi ở §6 |

**Merged trên `main` (mới nhất trước):** #220 bcrypt rời khỏi event loop — `run_in_threadpool` ở register/login/delete-account, đo 12 register đồng thời: loop bị bỏ rơi 4904ms → 110–211ms (S6-RT5) · #219 chat cache + lifecycle hygiene (`reaction_update` có `channel_id`, dọn typing state khi đổi channel, optimistic row settle theo id của chính nó) · #218 sự thật về một handshake bị từ chối (docs + test ở tầng ASGI) · #217 tab chat reconnect thì refetch và tự báo "đang kết nối lại" · #216 frame `message_updated` / `message_deleted` lan vào room (kèm cả subtree bị CASCADE) · #215 fan-out có bound `WS_SEND_TIMEOUT_SECONDS` — một peer treo không còn giữ cả room · #214 presence frame contract: heartbeat chỉ reset `last_seen`, status sai trả `presence_error` · #213 `notification_created` thực sự tới socket (trước đó luôn là 0 frame) · #212 sửa dụng cụ đo socket rồi mới đo · #211 presence dots + self-status picker + tương phản đo bằng code · #210 presence data layer + guest rule + hết spam status trong feed · #209 docs: mọi claim frontend hoặc bị xoá hoặc có chứng minh · #208 CI gate frontend thật (`oxlint --deny-warnings src` + `typecheck` + `build`, job mới `frontend-e2e` chạy Playwright với backend sống) · #207 clone mới reproduce được realtime (`.gitattributes`, `env.example.txt`, `make realtime`) · #206 chat delivery idempotent + spec browser đầu tiên pass thật · #205 **root cause của "realtime chết": server đặt tên subprotocol mà client không offer** · #203 kbar render loop · #201 WS transport fix · #200 status docs refresh · #199 presence docs + `test_docs_contract.py` gate · #198 worktree ignore + e2e evidence path · #197 API.md contract repairs · #196 presence socket refcount · #195 ruff debt 170→0 + CI `ruff` job · #189 presence service + WS (S5) · #188 Alembic single-head + `PresenceState` (S3/S4) · #185 restore baseline · #175 security regression pack (TA7-1) · #174 coverage floor + RBAC edge tests (TA6-3) · #164 load/perf baseline (TA6-2) · #163 ops maintenance (TA5-3) · #162 SQLite/PG dialect parity (TA5-2) · #161 WS auth + semantics (TA4-2) · #160 docs rewrite (TA3-3) · #159 pagination contract (TA3-1) · #149 observability + `/readyz` (TA6-1) · #148 N+1 + indexes (TA5-1) · #138 notification fan-out (TA4-1) · #134 LIKE escape + channel type enum (TA3-2) · #132 storage quota (TA2-3) · #130 authenticated `/uploads` read (TA2-2) · #128 upload ingress (TA2-1) · #126 jti request-scoped session (TA1-3) · #124 JWT secret governance (TA1-2) · #123 `/auth/refresh` (TA1-1) · #102 kanban guard · #101/#100/#99 rate-limit fallback + app README + demo-pack CI · #88 Postgres CI · #87 manage.py tests · #80 lifespan · #79 request log + healthz · #78 rate limiting · #28 UI redesign · Dependabot #81–#86.

> ⚠️ **Caveat khi verify bằng `git log`:** repo merge theo kiểu squash, nên **commit hash ≠ merge commit của PR**. Muốn biết PR nào đã landing, dùng `gh pr view <N> --json number,state,mergeCommit` — đừng kết luận từ `git log --oneline`. Chính hiểu nhầm này làm tài liệu cũ ghi sai trạng thái #123–#159 là "đang mở" cả tuần sau khi chúng đã merge.

**Test baseline hiện tại (17/12/2026):** `cd backend && .venv/Scripts/python -m pytest -q` → **1017 tests / 70 file** (SQLite), `cd app && bun test tests-unit` → **62 tests / 13 file**, và `cd app && bunx playwright test --workers=1` → **69 tests / 30 spec file** (run 50271153836 đo 67 trên `34b4e93`; +2 ca `orbit` thêm 18/12/2026). Cả ba con số đổi theo từng PR — chạy lại lệnh trước khi quote, đừng tin dòng này.

---

## 4. Hiện trạng kỹ thuật

```
stw/                           ← monorepo (git, branch main — lấy sha bằng `git log -1 --format=%h`)
├── app/                       ← Next.js 16 frontend
│   ├── src/app/dashboard/     ← overview, kanban, chat, calendar, wiki, files, settings
│   ├── src/app/api/          ← BFF route handlers (proxy session cookie → backend)
│   ├── src/features/         ← chat (WS hook), calendar, projects, kanban…
│   ├── tests/                ← 30 Playwright spec + helpers, 69 test (CI `frontend-e2e`)
│   └── design-references/    ← usages.json: ledger adaptation theo Zero Native Design Rule
├── backend/                   ← FastAPI + Alembic + Docker Compose
│   ├── routers/              ← 15 domain routers (thêm presence), 51 HTTP paths + 2 WS routes
│   ├── alembic/versions/     ← head r3_authorship_fks (1 head duy nhất)
│   └── test_*.py             ← 1017 tests / 70 files, full suite xanh (SQLite + Postgres);
│                                test_ws_handshake_subprotocol.py chặn hồi quy RFC 6455 §4.1
├── docs/API.md               ← endpoint map + realtime + BFF map + changelog
├── docs/OPS.md               ← backup / retention / verification
├── docs/PERF-BASELINE.md     ← benchmark + load evidence
├── CONTRIBUTING.md           ← branch/PR flow, checks, conventions
├── README.md / RELEASE-CHECKLIST.md / PROJECT-STATUS.md (file này)
├── Makefile                  ← make dev / test / realtime / verify
├── scripts/demo-packs/       ← busy-workspace.json + load/make pack scripts
└── .github/workflows/ci.yml  ← CI 6 jobs: ruff, backend, backend-pg, frontend, frontend-e2e, demo-pack
```

- **Stack frontend:** Next.js 16.3.5 + React 19.2.4 + TS 5.7.2 strict + Tailwind v4 (CSS-first, không có `tailwind.config.*`) + shadcn/ui **trên Base UI (không phải Radix)** — dùng `render={<Button/>}` thay vì `asChild` — + dnd-kit + TanStack Query 5 + next-themes (dark default)
- **Stack backend:** FastAPI + SQLAlchemy 2.0 + Alembic + JWT (`jose`, access 1 tuần / refresh 7 ngày, httpOnly cookie) + bcrypt
- **DB:** SQLite local default (`sqlite:///./stw.db`); PostgreSQL 16 qua Docker Compose (`postgres` + `backend` services, bắt buộc `backend/.env`)
- **Auth:** register / login / me / logout / logout-all / **refresh** qua cookie + session revocation theo `jti`. `/auth/refresh` đã merge (#123, commit `6031e41`): refresh token single-use, mỗi lần rotate mint row kế tiếp trong cùng `family_id`; replay token đã rotate = thu hồi **cả family** + `401`. Startup từ chối default secret ngoài dev/test (#124).
- **Realtime:** 2 socket — `/ws/channels/{id}` (rooms `chan:` + `user:`) và `/ws/workspaces/{id}/presence` (rooms `workspace:` + `user:`), chung một handshake resolver và bảng close code 4401/4403/4404. `chan:` và `workspace:` rời nhau (`presence_update` không sang chat socket), nhưng `user:` thì *cố ý* nằm ở cả hai: dashboard tab chỉ giữ presence socket vẫn phải nhận `notification_created`, nên trang chat nhận frame đó hai lần — coi nó là "có gì mới, refetch", không phải delta để merge. **Rooms + presence refcount đều là in-memory → chỉ đúng với 1 uvicorn worker**; scale ngang cần shared store. Mỗi lần gửi cho 1 peer bị bound bởi `ws.WS_SEND_TIMEOUT_SECONDS` (2s): peer treo hoặc chết thì bị log + prune ngay trong broadcast, nên 1 socket half-open không còn quyết định thời gian chờ của cả room nữa (đo trước: 1 peer stall 5s → broadcast 5.00s và 3 tin sau 15.03s; đo sau: 2.00s rồi 0.00s). Gửi vẫn tuần tự và vẫn nằm trên request path của POST — `asyncio.gather` bị loại vì TestClient mỗi socket một event loop riêng. Blocking work đã rời khỏi loop (S6-RT5): một lần bcrypt 264–352ms ở `POST /auth/register`, `POST /auth/login`, `DELETE /users/me` nay chạy trên worker thread qua `run_in_threadpool` (`dependencies.verify_password_async` / `get_password_hash_async`); `bench/loop_blocking_probe.py` đo 12 register đồng thời thì khoảng trống dài nhất mà loop bị bỏ rơi giảm **4904ms → 110–211ms** (một ticker 10ms không tick nổi trong suốt khoảng đó). Hai write của presence socket (`_set_and_publish`, `_touch`) **đã thử offload và revert**: p50 8–11ms/20s mỗi tab, và thread hop làm fan-out của nó thành resumed step → send sang socket của portal khác bị park, `test_ws_connect_broadcasts_online` treo thay vì fail (ghi trong docstring của chính hàm). Phần blocking còn lại là ~11ms SQLAlchemy *trên mỗi request* — chưa đi, xem §6. Presence: `online` ghi ở socket *đầu tiên*, `offline` chỉ ở socket *cuối cùng*; read-time decay `online`→`away` (300s) và →`offline` (1800s), không có scheduler hay TTL column. Frame inbound: chỉ `{"type":"presence","status":…}` mới đổi status — mọi frame khác là heartbeat, nó chỉ reset `last_seen` (giữ nguyên status + message, không broadcast) và trả `pong`; status sai/thiếu trả `presence_error` chứ không `pong` dối; `{"type":"bye"}` thì server chủ động close. Client gửi heartbeat mỗi 20s (`use-presence.tsx`), nếu không thì tab idle tự xám đi sau 5 phút.
- **Rate limiting:** login/register/upload/ai có bucket riêng, các write route khác có fallback cap; trả `429` + `Retry-After`
- **Dev trên PC này:** `bun run dev:webpack` bắt buộc (Turbopack gãy); LAN qua `--host 0.0.0.0` (backend) — xem README § LAN development

---

## 5. PRs đang mở (10/12/2026)

Từ `GET /repos/skappafrost/student-team-workspace/pulls?state=open` — **17 PR** mở ngày 10/12/2026, sau khi 23 PR đã-land được close (mỗi cái có comment nêu wave đã mang nó vào `main`).

**Cập nhật 17/12/2026:** open còn #193/#194 (Dependabot major — xem §0.1) và ba PR mở ngày 17/12, ready for review, CI 6/6: **#258** (`fix/wiki-create-page-calendar-grid` — wiki "New page" + calendar grid + 2 spec), **#259** (`fix/manage-empty-db-schema` — `manage.py` trên DB trống), **#260** (`chore/oxfmt-format-gate` — oxfmt toàn app + gate `format:check`). Bảng dưới giữ nguyên snapshot 10/12.

| PR | Loại | Nội dung | Hành động |
|---|---|---|---|
| #222, #224–#237 | 15 PR đã land | Wave remediation thứ nhất (nav, files, chat, notifications, CI gate, compose, CORS, SMTP/upload off loop, stamp CLI) — **merge vào `main` qua `integration/resume-2`** | Đã close 10/12/2026 (mỗi nhánh 0 commit ahead) |
| #238–#245 | 8 PR đã land | Wave thứ hai (bootstrap migrate, bỏ `create_all`, invite binding, recurrence bounds, bun unit runner, xoá fixture bịa, my-tasks SQL, current-workspace) — **merge qua `integration/resume-3`** | Đã close như trên |
| #247 | PR draft để validate | Chỉ chứa `1555383` + 2 commit typegen, dùng để CI chạy trên đúng cây merge trước khi `main` được fast-forward | Tự chuyển `closed/merged` khi `main` nhận commit |
| #176–#184 | 9 PR rehash cũ | Hành vi đã landing từ #1–#11 và TA-wave | Close, đối chiếu §3 trước |
| #121 | T020 pages search | Đã có TA3-2 (LIKE escape) + `fix/pages/search-limit-and-parent-cycles` | Review xem còn phần nào thiếu rồi close |
| #137 | `feat/notifications-v2` | Bell + store từ mock; phần thật đã làm ở #243 | Gần như đã bị thay thế — close hoặc rebase lên #243 |
| #85, #190–#192 | Dependabot minor | `@shadcn/react`, fastapi, httpx, uvicorn | Chạy full suite rồi merge |
| #193, #194 | Dependabot **major** | typescript 7.0.2, `@tanstack/react-table` 9 | Mỗi cái một PR riêng, cần typecheck + build |

---

## 6. Việc tiếp theo

**Đã đóng sau audit 16/10** (chi tiết theo mã F/C/P/FE nằm trong `.audit-20261016/REPORT.md`): F1–F9, C1–C7, P-1, P-2, P-3, P-4, P-5, FE-1–FE-4, FE-6, FE-9, FE-10, **FE-11**, FE-12, FE-13, **FE-14**, **FE-15**, **FE-17**, FE-20, FE-21, FE-23 — qua `integration/resume-2`, `integration/resume-3`, nhánh `fix/phase2-audit-remainder` (kanban position, reply-pending, lỗi bị nuốt, redirect loop, reconnect vô hạn, Dockerfile `patches/`, wiki tree, invite token), nhánh `fix/calendar/naive-utc-timestamps` và nhánh `fix/wave-a/assignee-audit-presence`.

**FE-17 — timestamp naive-UTC, sửa cả lớp chứ không một chỗ.** Ba mắt xích, mỗi cái một test:
1. **Hiển thị**: `calendar-view.tsx` đọc `parseISO(event.start_at)` → JS hiểu timestamp không `Z` là **giờ local**, nên một event 09:00 UTC hiện 09:00 thay vì 16:00 ở VN. Nay đi qua `app/src/lib/naive-utc.ts:parseNaiveUtc`.
2. **Ghi**: `datetime-local` trả giờ tường của người dùng, `create-event-dialog` gửi nguyên xi → server lưu 16:00 **như thể là UTC** và hiển thị lại thành 23:00. Nay `localInputToNaiveUtc` đổi sang UTC trước khi gửi.
3. **Backend**: `list_workspace_events` parse `?start=`/`?end=` bằng `datetime.fromisoformat(...).replace(tzinfo=None)` — **bỏ offset thay vì đổi**, nên client gửi `00:00+07:00` (17:00 UTC hôm trước) bị lọc thành 00:00 và mất các event của buổi tối hôm trước. Nay dùng `_naive_utc` (convert, không strip); `create_event`/`update_event` cũng normalize input có offset thay vì lưu kèm offset.

Cùng gốc rễ, đã sửa luôn 6 chỗ khác đọc timestamp API bằng `new Date(...)`: chat `timeLabel` (mỗi bubble!), `notification-card` + `notification-list` (relative "Xh ago"), `file-list`, `audit-log-page`, `deadlines-page` (bucket overdue/today/week lệch 7h), `use-search-actions` (kbar relative). Test pin: `app/tests-unit/naive-utc.test.ts` (7 ca, viết theo **instant** nên đúng ở mọi TZ), `app/tests/calendar-timezone.spec.ts` (2 ca: event naive-UTC rơi đúng ngày/giờ local; dialog ghi ra UTC), `app/tests/chat-time-label.spec.ts` (bubble hiện giờ local), và 3 ca backend trong `test_calendar_api.py`. **Mutation check**: bỏ phần sửa backend → 3 ca backend đỏ; bỏ phần sửa frontend → 2 ca Playwright đỏ.

**FE-11, FE-15, FE-14 — Wave A (11/12/2026).** Ba lỗi người dùng chạm được, mỗi cái một test pin hành vi và đều đã mutation-check:

- **FE-11 — Assignee rỗng với non-admin.** Gốc rễ là **sai bề mặt**, không phải thiếu dữ liệu: picker đọc `GET /workspaces/{id}/members`, route đó cần `workspace.manage_members`, nên member thường nhận `403` — và lỗi bị nuốt hai lần (hook, rồi component destructure `members` bỏ `error`). Thêm `GET /workspaces/{id}/directory` (`member+`, trả đúng `{user_id, display_name}`, **cố ý không có email/role** vì mọi member đọc được; guest `403`, workspace lạ `404` chứ không phải roster rỗng), BFF `/api/workspace/directory`, hook `useWorkspaceDirectory()`, và picker giờ nói "People couldn't be loaded…" thay vì im lặng. Test: 6 ca `test_workspace_directory_api.py` + `kanban-assignee.spec.ts` (member thường chọn được owner và **PATCH lưu thật** — đọc lại qua `GET /projects/{id}/tasks`, vì `GET /tasks/{id}` không tồn tại, trả 405).
- **FE-15 — audit-log search bắn mỗi keystroke.** Effect chạy trên mọi thay đổi `q`, và handler `Enter` gọi thêm `load()` → 6 ký tự = 7 request. Nay `useDebounce(q, 250)` và bỏ handler Enter. Test: `audit-log-search.spec.ts` đếm request ở **BFF** (chỗ browser thật sự gọi): 6 ký tự → ≤1 request, Enter không thêm request nào.
- **FE-14 — đổi presence status fail im lặng.** Menu đóng ngay khi bấm nên `403`/`500` trông y như thành công mà dot không đổi. `useSetPresence` có `onError` → toast + `invalidateQueries(presence)` để dot quay về sự thật của server. Test: `presence-status-error.spec.ts` chặn `POST /api/presence/me` → thấy toast.

**FE-18, FE-19, FE-22, FE-24 — Wave B (11/12/2026).** Bốn mục còn lại của audit frontend; cả 23/23 finding FE giờ đã đóng.

- **FE-18 — kết quả search vứt id, AI Search bấm không có gì xảy ra.** Ba phần: (a) `kbar` task → `/dashboard/kanban?project=<id>&task=<id>` thay vì trang landing, page → `/dashboard/wiki?page=<id>`; (b) trang Kanban nhận `?task=` và mở sẵn sheet chi tiết (trước đó chỉ nhận `?project=`), trang Wiki nhận `?page=`; (c) `AISearch` đổi `onSelect={() => {}}` thành điều hướng theo `kind`, và backend `/ai/search` trả thêm `project_id` cho kết quả task — không có nó thì client chỉ có thể link tới landing và bỏ id nó vừa được cho. Test: `wiki-deep-link.spec.ts` (link tới **Zulu notes** — trang không phải mặc định theo bất kỳ thứ tự nào), `kanban-deep-link.spec.ts` (2 ca: URL mở đúng task, và bấm một kết quả AI Search mở đúng task), 1 ca pytest `test_task_results_carry_their_project_id`.
- **FE-19 — lịch sử page giữ preview cũ.** `PageHistorySheet` giữ state `selected` qua lần đổi page, nên preview của page A (và số version mà nút Restore gửi) đi theo sang page B. Sửa: `key={page.id}` ở chỗ render. **Trung thực về test**: `wiki-deep-link.spec.ts` ca 2 pin hành vi đúng (mở history của B phải ở trạng thái "Select a version to preview it."), nhưng nó **không phân biệt** được — bỏ `key` thì spec vẫn xanh, vì trong luồng này viewer unmount sheet khi đổi page. Đây là hardening theo identity của React, không phải bug tái hiện được bằng spec hiện có.
- **FE-22 — `useMemo` auto-select phụ thuộc `.length`.** Logic chuyển thành hàm thuần `resolveSelectedPageId({clickedId, urlId, pages})` (`wiki/lib/selection.ts`) và component gọi thẳng, không memo — bug dependency không còn chỗ để quay lại. Test: 5 ca `tests-unit/wiki-selection.test.ts`, gồm ca "cùng độ dài, khác phần tử đầu".
- **FE-24 — bypass auth dev bịa ra `dev_1`.** Trước đây chỉ cần `NODE_ENV=development` là dashboard tự dựng user `dev_1` — id không tồn tại trong DB nào, nên tin nhắn do bạn gửi bị gán cho nó và không presence row nào khớp. Nay là **opt-in** `STW_DEV_FAKE_USER=1`; mặc định dev đi đúng đường sign-in như user thật. Test: `dev-fake-user.spec.ts` — cookie bị backend từ chối phải kết thúc ở `/auth/sign-in?expired=1`, và không có chữ "Dev User" nào.

**Wave C + D — bảo mật và nợ S6 (11/12/2026).** Quyết định theo hướng "security first":

- **P-6 đóng.** `connect-src` giờ **suy ra** từ `NEXT_PUBLIC_API_URL` chứ không liệt kê tay: `'self'` + đúng origin socket (`ws://localhost:8000` khi dev). Bỏ hẳn `ws: wss:` (cho phép socket tới **bất kỳ** host) và bỏ hai origin `http://…:8000` (không đường nào trong browser dùng — REST qua BFF, `getCurrentUser()` ở server). LAN không cần sửa config vì origin đi theo env. Test: `csp-headers.spec.ts` đọc header thật và khẳng định **không** có `ws:`/`wss:`/http-origin nào. Bỏ bản sửa → spec đỏ.
- **Pin `requirements.txt`.** Toàn bộ 17 entry còn `>=` đã đổi sang `==` (lấy từ một lần resolve sạch hôm nay trong venv riêng, không phải venv dev). Lý do không phải thẩm mỹ: job `frontend-e2e` regenerate `api.d.ts` từ chính file này rồi `git diff --exit-code`, nên một bản fastapi/pydantic mới làm main đỏ mà không ai sửa code. `test_requirements_pinned.py` giữ luật (`==` bắt buộc, và file phải còn liệt kê các dep runtime chính). Bỏ pin → 2 ca đỏ.
- **Trần pool.** `database.py` trước đây gọi `create_engine(url)` trần → mặc định 5+10, tức 15 request đồng thời rồi chờ 30s và 500. Nay 10 + 20 overflow, `pool_timeout=30`, `pool_pre_ping=True` (pre-ping quan trọng hơn size: không có nó, connection bị server cắt được phát cho request kế tiếp và fail ngẫu nhiên). `test_db_pool.py` khẳng định size/overflow/pre_ping trên URL Postgres (không cần server). Bỏ cấu hình → ca đỏ.
- **Wave D — nợ S6 presence UI.** (1) **New DM** giờ lấy roster từ `GET /workspaces/{id}/directory` thay vì endpoint admin-only (cùng lỗi bề mặt như FE-11, và thông báo lỗi "needs admin rights" đã sai sự thật), mỗi dòng là `Avatar` + `PresenceDot` (composition đã có trong catalog), sắp **online-first** bằng hàm thuần `orderByPresence` (nguồn Zulip buddy list, 4 ca unit). (2) **"N online"** trên header chat, đếm đúng `status === 'online'`. Guest: **không dot, không badge** — presence bị server từ chối, nên dot xám hay "0 online" là bịa. Catalog thêm 2 entry (dot trong list row; badge đếm) với source + adaptation + evidence. Test: `new-dm-presence.spec.ts` (2 người có socket → badge "2 online", row của peer có `data-status="online"`). Bỏ dialog/header → spec đỏ.

**Đã release `v1.0.0` (local-first) ngày 11/12/2026** — chi tiết gate và số đo ở `RELEASE-CHECKLIST.md` §6. Sau release, việc còn lại:
- **Dependabot major — đã đóng 17/12/2026.** #193 (TypeScript 7) blocked upstream: `openapi-typescript@7.13.0` (latest, 11/02/2026) vẫn khai báo `peerDependencies: typescript ^5.x` — chỗ quay lại là **issue #262**; #194 (`@tanstack/react-table` 9) là refactor vỡ API — **issue #263** (kèm scope đọc từ migration guide). Major của hai package đã `ignore` trong `.github/dependabot.yml` (nhánh `chore/deps/major-decisions`).
- **Housekeeping PR — xong 11/12/2026.** 15 PR đã đóng, mỗi cái kèm comment nêu bằng chứng: #121, #176–#184 (T-wave đã land — kiểm bằng file/symbol có trong `main`: `test_role_matrix.py`, `channel_access.py`, `maintenance.py`, migration `adfcaabfb828_…`, gate `X-Test-User`, check 72-byte trong `auth.py`); #137 (umbrella "Task B", đã bị các PR #224–#245 thay thế, phần chưa ship nằm trong chính file này); #190–#192 (Dependabot `>=` — **superseded** bởi pin Wave C: `httpx==0.29.0`, `fastapi==0.167.0`, `uvicorn==0.56.0` đều mới hơn target của PR). #85 (`@shadcn/react` 0.3.1) làm lại bằng tay ở PR #253 để lockfile do bun của repo sinh, merge thành `90a7ada`, rồi đóng #85 trỏ sang đó.

**Product**
- [x] **S6 hết nợ UI (11/12/2026)** — cả ba bề mặt đã nối presence: (1) roster sắp theo presence (hàm thuần `orderByPresence`), (2) dot trong dialog New DM, (3) chữ "N online" ở header chat. Hai bề mặt cuối trước đây chưa có record đã được chép vào `usages.json` (nguồn mattermost cho dot-trong-list, shadcn Badge cho counter) **trước khi** thi công, đúng §Design-Reference. `onlineCount` vẫn không được đưa lại vào context: component tự đếm từ `byUser`, nên không có field chết.
- [x] **S6 presence UI (frontend)** — đã merge (#210 data layer + guest rule, #211 dots + self-status picker). 4 token trạng thái + `PresenceDot` (dùng lại `AvatarBadge` của shadcn/ui, không tự chế geometry), dot trên DM list và member table, picker trong user menu, 7 key tiếng Việt đầu tiên gọi `t()` ngoài sidebar. Tương phản **đo bằng code**: `app/tests/presence-dot.spec.ts` chạy 4 trạng thái × 12 theme × 2 mode (thêm `orbit`, 18/12/2026) với sàn WCAG 1.4.11 = 3:1, không phải nhìn screenshot.
- [x] Quyết định: `POST /presence/me` **ngừng** ghi `Activity` row (`verb=set_presence`). Lý do: path socket (`presence.py:_set_and_publish`) vốn không ghi dòng nào → feed là coin flip theo transport mà client chọn; `services.log_activity` không dedup/cooldown; overview feed chỉ giữ 8 item và render raw verb. `PresenceState` mới là bảng của lịch sử status. Thi công ở PR presence-data-layer kèm test "POST presence không tạo Activity row".

**Kỹ thuật còn nợ**
- [x] 🔴 → ✅ **Mọi WebSocket của browser đều chết ở bắt tay** (#205 + #206) — đây là root cause thật của mục "chat realtime không delivers" mà doc này từng mô tả sai hai lần. Chuỗi lỗi, mỗi mắt xích đọc trực tiếp trong code:
  1. `app/src/lib/realtime/use-websocket.ts:95` → `new WebSocket(url)` **không truyền `protocols`**, nên client không offer subprotocol nào.
  2. `backend/dependencies.py` path cookie trả `accepted_subprotocol = None`.
  3. `channels.py` / `presence.py` gọi `accept(subprotocol=subproto or WS_SUBPROTOCOL)` → 101 nêu `stw-ws`.
  4. Starlette 1.6 `accept()` nhét thẳng giá trị vào ASGI message, **không đối chiếu offer**.
  5. uvicorn 0.52 `websockets_impl.process_subprotocol` được override để "return whatever subprotocol is sent in the accept message"; bản sansio append header `Sec-WebSocket-Protocol`.
  6. RFC 6455 §4.1 step 6: client **MUST fail** khi server nêu protocol mình không offer → Chrome abort sau 101, hook reconnect (backoff 1→5s) nên một page mở 4 socket.
  - Vì sao 770 test xanh: `starlette/testclient.py:124` chỉ *ghi* `accepted_subprotocol` chứ không validate, và không call site `websocket_connect(` nào truyền `subprotocols=`. Vì sao người (kể cả agent) kết luận sai: dòng `[accepted]` trong log uvicorn chỉ chứng minh **application** accept, không chứng minh browser hoàn tất handshake.
  - Defect thứ hai cùng dòng: path ticket trả bare `stw-ws` trong khi client offer `stw-ws.<ticket>` (`ws.py:_ws_ticket_subprotocol`) → cũng là giá trị không được offer.
  - Bằng chứng ngược có sẵn trong repo trước khi sửa: `app/qa-evidence/ws-transport-realtime-report.json` ghi `message-reaches-peer-context: FAIL, rendered=false inDom=false sameSocketUrl=true` — 1 socket/page, cùng URL, 0 frame.
  - Regression guard: `backend/test_ws_handshake_subprotocol.py` assert ở tầng ASGI (`picked is None or picked in offered`) — chạy trong cả 2 backend job, không cần port hay browser. RED trước khi sửa: 3 fail + 1 ImportError.
  - Hệ quả lộ ra sau khi handshake sống: author nhận **2 bản** message (broadcast không `exclude` + refetch lúc settle) → sửa bằng dedupe theo `id` phía client (#206). Server-side `exclude` không biểu đạt được: HTTP handler không giữ object WebSocket nào, còn exclude theo user sẽ giết luôn tab khác của chính người gửi.
  - Đo sau fix: `app/tests/realtime-delivery.spec.ts` pass; mutation check (đặt lại bug) làm spec fail; probe tạm ở `messages.py` ghi `delivered=2` cho cả 7 broadcast.
- [x] 🔶 → ✅ **`src/components/kbar/use-search-actions.ts:40` lặp vô hạn** — đã sửa (#203). Root cause: effect dep `[searchQuery, routerPush]` trong khi caller truyền inline arrow (`kbar/index.tsx:66`), cộng với `setResults({…})` luôn cấp object mới → chu trình render. Hệ quả phụ: debounce 250ms bị reset mỗi render nên kbar data search gần như không bao giờ chạy. Đo bằng chứng thật: **6007 → 0** cảnh báo `Maximum update depth` trên cùng một kịch bản load trang.
- [x] `manage.py create-user`/`reset-password` **chạy được trên DB trống** — **PR #259** (nhánh `fix/manage-empty-db-schema`, `1625463`, CI 6/6, ready for review): cả hai gọi `_ensure_schema` trước khi query; DB **trống** thì `migrate_to_head` dựng schema từ alembic chain và stamp ở head — **không** dùng `create_all` vì DB `create_all` không có `alembic_version` sẽ bị `/readyz` từ chối (`schema_current: false`) và `alembic upgrade head` sau đó chết với "table already exists". DB đã có bảng thì để nguyên (DB `create_all` cũ vẫn chạy; `manage.py stamp` vẫn là cách sửa). Test (gọi thẳng command, **không** dùng helper `_ensure_schema`): `test_create_user_on_empty_db_migrates_and_stamps`, `test_reset_password_on_empty_db_fails_cleanly`, `test_create_user_still_works_on_an_existing_create_all_database`; `cd backend && .venv/Scripts/python -m pytest -q` → **1017 passed** (17/12/2026).
- [x] `POST /api/notifications` action `mark-all-read` đang proxy tới `POST /notifications/mark-all-read` — **route backend không tồn tại**, handler trả 405. Hoặc thêm route, hoặc bỏ handler.
  - **Đã chọn phương án "thêm route", xong trong PR `harden/notification-mark-all-read` (chưa merge):** route mới scoped theo caller, idempotent, có 3 test (đủ bao gồm 401 khi thiếu cookie và không đụng row của user khác). Gate `test_docs_contract.py` ép sửa luôn: bỏ exemption `STALE_ROWS_OK`, đếm route header 51 → 52.
- [x] `app/src/features/workspace/components/workspace-settings-page.tsx:31` liệt kê roles `owner|admin|member|**viewer**` trong khi backend chỉ có `owner|admin|member|**guest**` (`authorization.py:17`). Dropdown cho phép chọn "viewer" — role không tồn tại ở server.
  - **Sai: đã được sửa từ trước, doc này ghi n outdated.** Code hiện tại là `const ROLES: WorkspaceRole[] = ['owner', 'admin', 'member', 'guest'];` (`workspace-settings-page.tsx:34`, không phải `:31`). Mục này thuộc loại "đã xong nhưng vẫn ghi là đang mở" — kiểm lại trước khi động vào.
- [x] Chuông notification nay đọc `GET /api/notifications` thật (`notifications/utils/store.ts` không còn `mockNotifications`; #243).
- [x] CI gate `ruff check` (#195): 170 lỗi về 0. `ruff format` vẫn **không** gate.
- [x] `app/.env.local` từng để `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000` trong khi CONTRIBUTING bắt dùng `localhost`: `session_token` là `SameSite=Lax` nên khác hostname = cookie không gửi lên WS upgrade → **mọi handshake chat + presence bị từ chối trước `accept()`** (app gửi 4401, browser chỉ nhận HTTP 403), và console thì im lặng. Nay `env.example.txt` đã chứa biến này (#207) nên không còn bước "thêm tay", và `lib/realtime/use-websocket.ts` log rõ tên lỗi + hostname rồi **không** retry (#201).
- [x] Frontend CI (#208): job `frontend` chạy `oxlint --deny-warnings src` + `typecheck` + `bun run test:unit` (runner tích hợp trong bun, test hàm thuần trong `app/tests-unit/`) + `build`; job `frontend-e2e` chạy 37 Playwright test với backend sống (tự khởi động qua `playwright.config.ts`, `workers=1`). Lần chạy đầu của job này đỏ vì config tìm `backend/.venv` mà CI không tạo → đã sửa trong cùng PR; hiện 6/6 job xanh.
- [x] BFF member/invite/page không còn trả dữ liệu bịa: `features/workspace/fixture.ts` đã xoá, route trả lỗi thật (#243).
- [x] 🔶 → ✅ **Quan sát "socket đóng dưới tải" là lỗi của dụng cụ đo, không phải của sản phẩm.** Trước lần đo này, `watchSockets` gắn listener *sau* khi `openPage` đã điều hướng (Playwright chỉ báo socket mở **sau khi** listener được gắn) và bộ lọc `:8000` gộp chung hai namespace — mà từ #211 một trang chat giữ **hai** socket backend (channel + presence). Con số "2→3 socket" vì thế không đo cái nó tưởng là đo. Đo lại với dụng cụ đã sửa (tách theo đường dẫn URL, gắn trước điều hướng):
  - toàn bộ suite song song, 32/32 pass, mỗi page **chính xác 1 channel socket**;
  - không có close nào mang mã keepalive: 4 channel + 25 presence đều là `1001` (client chủ động đóng). Chỉ **1** lần `1005` trong 30 handshake, và nó không tái hiện ở lần chạy sau đó;
  - watchdog trôi event-loop: **0 lần** vượt ngưỡng 2s — và bản thân watchdog có positive control (`test_app_loop_watchdog.py`: bắt được `time.sleep(3.5)`, không báo oan khi loop khỏe);
  - giả thuyết keepalive bị **bác** bằng phản chứng: chạy với `--ws-ping-interval 5 --ws-ping-timeout 2` vẫn chỉ ra `1001`, không có `1005`.
  Hệ quả: PR "offload blocking calls" không còn là bản vá cho socket chết. Nó vẫn đáng làm, và **đã làm ở S6-RT5** — vì lý do khác và có số. Một lần bcrypt 12-round đo **264–352ms** (số tuyệt đối trôi theo xung CPU, hãy đọc tỉ lệ), và nó chạy trên đúng event loop đang giữ mọi socket. Sau khi offload bcrypt (`dependencies.verify_password_async` / `get_password_hash_async`), `bench/loop_blocking_probe.py` đo 12 lần register đồng thời:

  | | 12 request đồng thời | khoảng trống loop dài nhất |
  |---|---|---|
  | trước | 4945 ms (= 14.7 lần hash) | **4904 ms** |
  | sau | 1106–1288 ms (= 4.1–4.7 lần hash) | **110–211 ms** |

  Cột thứ hai mới là con số realtime: đó là khoảng thời gian mọi socket trong process không được phục vụ (ticker 10 ms trên cùng loop không tick nổi). Phần còn lại tỉ lệ với *số request* (4 → 54ms, 8 → 92ms, 12 → ~130ms) chứ không tỉ lệ với số lần hash — tức nó là ~11 ms SQLAlchemy sync trên mỗi request path vẫn nằm lại trên loop, không phải bcrypt.
- [x] **Trần connection pool: 15 request đồng thời.** `QueuePool(size 5 + overflow 10)` — chạy `python bench/loop_blocking_probe.py 20` thì đúng 5 request trả 500, mỗi cái sau **151.5 giây** (xa hơn nhiều `pool_timeout` 30s của chính pool; vì sao xa đến thế vẫn là một phần của defect), và teardown khi rollback ném `sqlite3.ProgrammingError: Cannot operate on a closed database` — nghĩa là hết pool không chỉ trả 500 muộn mà còn trả một connection đã hỏng về lại pool. Defect có sẵn từ trước, S6-RT5 không làm nặng hơn (request ngắn hơn thì giữ connection ít thời gian hơn). Hướng xử lý cần quyết định: nâng `pool_size`/`max_overflow`, hay đừng giữ connection suốt request (`get_db`), hay `pool_timeout`, và Postgres trong `docker-compose.yml` thực tế cho phép bao nhiêu. **Đã xử lý ở Wave C (`939f2da`):** `backend/database.py:34` truyền tường minh `pool_size=10, max_overflow=20, pool_timeout=30, pool_pre_ping=True`; `test_db_pool.py` giữ cấu hình đó trên URL Postgres (không cần server).
  - **Ghi chú 02/10/2026:** repo **không** truyền `pool_size`/`max_overflow`/`pool_timeout` cho engine (`backend/database.py:22` chỉ truyền `connect_args` khi SQLite) — nên "5 + 10" là **mặc định của SQLAlchemy**, không phải con số ai cấu hình. Muốn siết trần thì phải truyền tường minh, và nên cân nhắc `pool_pre_ping` vì lỗi "closed database" nghe như connection chết trong pool hơn là chỉ hết chỗ.
- [ ] `bun run format:check` **chưa** là gate trên `main` — **PR #260** (nhánh `chore/oxfmt-format-gate`, `062773e`, ready for review) format toàn bộ `app/` bằng oxfmt và thêm bước `Format` vào job `frontend`. Con số "329/330 file chưa format" từng ghi trong doc là **artifact CRLF** (`core.autocrlf=true`, không có `.gitattributes`, blob trong commit là LF sạch); `.gitattributes` (#207) sửa gốc — khi viết lại bằng oxfmt, trong 293 file `format:check` báo thì chỉ **52 file** có nội dung đổi thật, phần còn lại là CRLF. `gen:api` cũng chạy oxfmt trên `src/types/api.d.ts` sau khi sinh (openapi-typescript in 4-space) để gate regenerate-and-diff không đỏ. Xong khi #260 merge → đổi ô này thành [x].

**Release**
- [x] #85 đã đóng (PR #253 → `90a7ada`); #193/#194 đã triage ở §0.1 — #193 chờ `openapi-typescript` hỗ trợ TS 7, #194 là refactor `@tanstack/react-table` 9.
- [x] Release local-first **`v1.0.0`** — 11/12/2026; gate và số đo ở `RELEASE-CHECKLIST.md` §6.
- [ ] Cloud deploy (Vercel + Neon/Supabase + Render/Fly) — để sau; lưu ý realtime là in-memory nên **1 worker duy nhất** cho tới khi có shared room store.

---

*Soạn bởi Vex — số liệu verify trực tiếp trên repo ngày 19/09/2026: `pytest -q` / `--collect-only`, `alembic heads`, `coverage report`, `gh pr list --state open`, route walk từ `app.routes`, và `git log`/`gh pr view` cho trạng thái merge.*
