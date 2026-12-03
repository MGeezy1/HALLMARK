# Saint Nick Rebrand + Offline Ollama — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebrand the `christmas/` pentest console from ARTEX/HALLMARK to **Saint Nick** (Christmas theme, deep identifier rename) and run it on a local **offline Ollama** container for inference.

**Architecture:** Three Docker containers — the Go app (serves the embedded Saint Nick UI, web port on `0.0.0.0`), an offline `ollama` container on an `internal: true` network, and `postgres`. A big-bang rename of the `ARTEX_` env prefix and `artex` identifiers lands behind a per-step backward-compat env alias so the build/test suite stays green throughout. Frontend branding (name, Christmas theme, sleigh vocabulary) is independent of the rename.

**Tech Stack:** Go (backend), Next.js static export (frontend, embedded via `-tags embedui`), PostgreSQL, Docker Compose, Ollama (`ollama/ollama` image), model `llama3.1:8b`.

**Spec:** `docs/superpowers/specs/2026-12-02-saint-nick-rebrand-ollama-design.md`

## Global Constraints

- Build/test authority is the parent `saint_nick/AGENTS.md` (there is none inside `christmas/`). **It is written for a different brand ("Pojun") and its `POJUN_PG_DSN` is NOT read by this repo** — this code reads `ARTEX_PG_DSN` → `SANTA_PG_DSN` after the rename. Backend: `go build ./...` from repo root. Full tests: `go test -p 1 ./...` against a **real, fresh** Postgres (`-p 1` mandatory — cross-package deadlock otherwise), with the DSN in `SANTA_PG_DSN` (export `ARTEX_PG_DSN` to the same value too during the transition, before Task 1b renames the reads). Frontend: run **in `web/`** → `npx tsc --noEmit` and `NEXT_EXPORT=1 npx next build` (never `npm run build:static`).
- **Scope (operator decisions, 2026-12-02):** rename **every user-visible ARTEX string** to Saint Nick (D1), rename the fixed login username ARTEX → **SaintNick** atomically (D2), and rebrand the legal/Terms/AGPL/fork-credit text (D3, subject to the AGPL copyright-notice preservation ruling in the ledger). The dominant visible brand token is ARTEX, not HALLMARK.
- **Running stack is FOUR containers:** postgres + saintnick (app) + saintnick-runner (required; app `depends_on` it and `SANTA_SANDBOX=required`) + ollama. The runner mounts the Docker socket and builds worker/egress-proxy images.
- Embedded UI build requires `cp -r web/out server/webui/dist` then build with `-tags embedui` (a plain `go build ./cmd/...` produces a stub).
- No short-sleep timing tests (`AGENTS.md`); use bounded polling.
- **`ARTEX_DATA`** (`agent/data_envelope.go`, `dataMarkerStem`) is a **security protocol token**, not branding. **Default: do not rename.** If renamed, it is one atomic constant + every marker + every asserting test, together.
- Env prefix: `ARTEX_` → `SANTA_`. Product/image/user: `artex` → `saintnick` (images/compose/service) and `santa` (DB defaults, `santa-exec`/`santa-exec-wrap`). UI name: `HALLMARK` → `Saint Nick`.
- Default LLM: `SANTA_LLM_PROVIDER=ollama`, `SANTA_LLM_BASE_URL=http://ollama:11434`, `SANTA_LLM_MODEL=llama3.1:8b`, `SANTA_LLM_PRIVATE_ENDPOINTS=ollama:11434`.
- Web bind default: `SANTA_BIND_ADDR=0.0.0.0` (operator-confirmed 2026-12-02).
- External-convention env names (the AWS-style targets behind `*_S3_*`) keep their external names; only the `ARTEX_`-prefixed wrapper renames.
- No behavior/feature changes. Non-English locales are not re-translated.

## Review Focus

Inputs/conditions the spec implies but no happy-path task exercises — each gets a test in the owning task:

- **Stale `.env` with only old `ARTEX_*` names** → operator-facing vars must still resolve via the alias (else silent misconfig). → Task 1a test.
- **A renamed env read whose new name is unset and has no old value** → must behave exactly as "unset" did before (empty, not a literal fallback string). → Task 1a test.
- **Cookie/header rename desync** (frontend sets new cookie name, backend still reads old) → auth/CSRF breaks. Both sides must change together and a test must assert the backend reads the new name. → Task 1c test.
- **Ollama container with any outbound route** → "offline" violated. → Task 2 verification (network is `internal: true`, asserted via `docker compose config`).
- **Christmas preset absent from `THEME_PRESET_VALUES` but set as default** → `getSafeValue` silently falls back, so the Christmas theme never shows. → Task 3 test asserts `"christmas"` is a valid preset value AND the default.

---

## Task 1a: Operator-facing env alias helper

**Files:**
- Create: `config/env.go`
- Test: `config/env_test.go`

**Interfaces:**
- Produces: `func Env(name string) string` — returns `os.Getenv("SANTA_"+name)`; if that is empty, returns `os.Getenv("ARTEX_"+name)`; `name` is the suffix without prefix (e.g. `"PG_HOST"`). Used only at operator-facing read sites (PG, LLM, runner token, secret key, config path, archive-S3 wrapper, bind addr).

- [ ] **Step 1: Write failing tests** in `config/env_test.go`:
  - `TestEnvPrefersNew`: set `SANTA_FOO=new`, `ARTEX_FOO=old` → `Env("FOO") == "new"`.
  - `TestEnvFallsBackToOld`: unset `SANTA_FOO`, set `ARTEX_FOO=old` → `Env("FOO") == "old"`.
  - `TestEnvUnsetIsEmpty`: both unset → `Env("FOO") == ""`.
  Use `t.Setenv`.
- [ ] **Step 2: Run** `go test ./config/ -run TestEnv -v` → FAIL (undefined `Env`).
- [ ] **Step 3: Implement** `Env(name string) string` in `config/env.go`.
- [ ] **Step 4: Run** `go test ./config/ -run TestEnv -v` → PASS.
- [ ] **Step 5: Commit** (`feat: add SANTA_/ARTEX_ env alias helper`).

## Task 1b: Rename `ARTEX_` → `SANTA_` across backend + tests + infra

Mechanical sweep. The alias (1a) is wired at operator-facing sites so this stays green even where a test still sets an old name.

**Files:** all `.go` reading `os.Getenv("ARTEX_…")` (~154), their tests, `docker-compose*.yml`, `Dockerfile*`, `*.sh`, `.env.example`, `config.example.json`, `cmd/*/*.service`, backend docs under `docs/`. **Exclude:** `ARTEX_DATA` marker (constraint); the external AWS env names behind the S3 wrapper.

- [ ] **Step 1: Route operator-facing reads through `config.Env`.** Replace `os.Getenv("ARTEX_PG_*" | "ARTEX_LLM_*" | "ARTEX_RUNNER_*" | "ARTEX_SECRET_KEY" | "ARTEX_CONFIG" | "ARTEX_BIND_ADDR" | "ARTEX_ARCHIVE_*")` with `config.Env("PG_*" | …)`. One line of judgment: import `config` where needed; these are the only sites that get the helper.
- [ ] **Step 2: Rename all remaining `ARTEX_` → `SANTA_`** in non-excluded `.go`, test, compose, Dockerfile, shell, `.env.example`, `config.example.json`, `.service`, and backend `docs/` files (literal string replace; `ARTEX_` is unambiguous). Verify the exclusion held: `grep -rn 'ARTEX_DATA' agent/` still present and consistent.
- [ ] **Step 3: Run** `go build ./...` → success.
- [ ] **Step 4: Run** full suite on a fresh PG (`AGENTS.md` recipe): `go test -p 1 ./... -count=1` → PASS (the three known-flaky tests from `AGENTS.md §2` excepted; confirm each passes single-run).
- [ ] **Step 5: Grep gate** — `grep -rn 'ARTEX_' . | grep -v '.git/' | grep -v 'ARTEX_DATA'` returns only intentional keeps (document any). 
- [ ] **Step 6: Commit** (`refactor: rename ARTEX_ env prefix to SANTA_`).

## Task 1c: Coordinated functional strings (cross-boundary)

Strings both sides must agree on. Rename frontend + backend together.

**Files:**
- Cookie `artex_token` → `santa_token`: `web/src/proxy.ts:11`, backend `server/auth.go`, `server/csrf_test.go`.
- Headers `X-ARTEX-*` / `X-Artex-Hook` → `X-SAINTNICK-*` / `X-SaintNick-Hook`: `server/traffic_har*.go`, `server/traffic_hooks.go`, `web/src/lib/tamper-hooks.ts`, `server/traffic_har_test.go`.
- Event `artex:navigation` → `saintnick:navigation`: `web/src/lib/navigation.ts` + listeners.
- localStorage keys `artex_*` → `saintnick_*`: `web/src/app/(main)/function/findings/page.tsx`, `.../findings-tab.tsx`.
- Response headers `X-ARTEX-HAR-*` → `X-SAINTNICK-HAR-*`: set server-side (`server/traffic_har*.go`), read in `web/src/lib/api.ts:1018-1021`. Atomic both sides.
- **Login identity `ARTEX` → `SaintNick` (functional, D2, atomic):** backend check `server/auth.go:654` (`username != "ARTEX"`), JWT `Subject` `server/auth.go:196`, frontend `web/src/app/(auth)/login/page.tsx:72,126`, `web/src/lib/auth.ts:44`, `reset-password.sh` ("username is fixed as ARTEX"), target-gate actor string, and the ~6 server tests that POST `{"username":"ARTEX"}` (`server/login_limit_test.go`, `auth_epoch_test.go`, `csrf_test.go`, `target_gate_*_test.go`). All change together or login breaks.

- [ ] **Step 1: Write/adjust failing tests** — in `server/csrf_test.go` (or nearest auth test), assert the backend reads the cookie named `santa_token`; and add/adjust an auth test asserting a login with username `"SaintNick"` succeeds and `"ARTEX"` is rejected. Run → FAIL.
- [ ] **Step 2: Rename each pair above on both sides** (grep each old literal to confirm zero stragglers remain).
- [ ] **Step 3: Run** `go test ./server/ -run 'Csrf|Auth|Login|Har' -count=1` → PASS, then `cd web && npx tsc --noEmit` → clean.
- [ ] **Step 4: Grep gate** — no `artex_token`, `X-ARTEX`, `X-Artex`, `artex:navigation`, `artex_` localStorage keys remain.
- [ ] **Step 5: Commit** (`refactor: rename cross-boundary artex identifiers`).

## Task 1d: Rename `artex` product identifiers (images, binary, user, display)

**Files:** `docker-compose*.yml` (services/images `artex`→`saintnick`, `artex-runner`→`saintnick-runner`, etc.), `Dockerfile*` (`artex-exec-wrap`→`santa-exec-wrap`, user `artex-exec`→`santa-exec`, ldflags `-o` target), `cmd/artex-exec-wrap/`→`cmd/santa-exec-wrap/`, build.sh/install.sh/update.sh image+binary refs, DB defaults `artex`→`santa` in compose + `.env.example` + `config.example.json`, backend display strings (`"Read it in ARTEX"`→`"Read it in Saint Nick"`, log-sample `ARTEX v…` in `web/src/app/(main)/system/logs/page.tsx`), README/docs prose and the `OBLIVION-EDGE-VR-LLC/christmas` badges.

- [ ] **Step 1: Rename the `cmd/artex-exec-wrap` directory** to `cmd/santa-exec-wrap` and update every importer/COPY/ldflags path.
- [ ] **Step 2: Rename image/service/user/DB-default/display strings** per the file list. Document in README that an existing `pgdata` volume keeps the old DB user/name unless re-initialized (spec §9).
- [ ] **Step 3: Run** `go build ./...` → success; `docker compose config >/dev/null` → valid.
- [ ] **Step 4: Run** `go test -p 1 ./... -count=1` on fresh PG → PASS.
- [ ] **Step 5: Grep gate** — `grep -rin 'artex' . | grep -v .git/` returns only intentional keeps (`ARTEX_DATA`, external-convention names); list them in the commit body.
- [ ] **Step 6: Commit** (`refactor: rename artex product identifiers to saintnick/santa`).

## Task 2: Offline Ollama container + compose wiring + bind address

**Files:**
- Create: `Dockerfile.ollama`
- Modify: `docker-compose.yml`, `.env.example`

**Interfaces:**
- Produces: service `ollama` reachable at `http://ollama:11434` on network `ollama-net` (`internal: true`); app service gets `SANTA_LLM_*` defaults (Global Constraints) and `ollama-net` membership; web port published `${SANTA_BIND_ADDR:-0.0.0.0}:8787`.

- [ ] **Step 1: `Dockerfile.ollama`** — `FROM ollama/ollama:<pinned-digest>`; a build step pulls `llama3.1:8b` so the image is self-contained (start server, `ollama pull llama3.1:8b`, stop). One line of judgment: if a build-time pull is impractical in the build env, instead ship the plain image and document a one-time `docker compose run --rm ollama ollama pull llama3.1:8b` before cutting egress — mark which was chosen in the compose comments.
- [ ] **Step 2: Add the `ollama` service** to `docker-compose.yml` on `ollama-net` only, named volume `ollama-models:/root/.ollama`, no `ports:` (internal), `restart: unless-stopped`.
- [ ] **Step 3: Add `ollama-net` under `networks:` with `internal: true`;** add it to the app service's `networks`; set the app's `SANTA_LLM_*` env defaults and flip the published web port to `${SANTA_BIND_ADDR:-0.0.0.0}:8787`. Add `SANTA_BIND_ADDR`/`SANTA_LLM_*` to `.env.example` with comments.
- [ ] **Step 4: Optional GPU overlay** — add a commented `docker-compose.gpu.yml` note (device reservations), off by default.
- [ ] **Step 5: Verify** `docker compose config` shows `ollama` attached only to `ollama-net`, `ollama-net.internal: true`, and the app port on `0.0.0.0`. (This is the "offline" + "reachable off-host" gate.)
- [ ] **Step 6: Commit** (`feat: offline ollama inference container + compose wiring`).

## Task 3: Christmas theme preset (default)

**Files:**
- Create: `web/src/styles/presets/christmas.css`
- Modify: `web/src/app/globals.css` (add `@import`), `web/src/lib/preferences/theme.ts` (regenerated block), `web/src/lib/preferences/preferences-config.ts:70` (`theme_preset: "christmas"`).

**Interfaces:**
- Produces: preset value `"christmas"` present in `THEME_PRESET_OPTIONS`/`THEME_PRESET_VALUES`; set as the preference default.

- [ ] **Step 1: Write failing test** `web/src/lib/preferences/theme.test.mjs`: assert `THEME_PRESET_VALUES.includes("christmas")` and `PREFERENCE_DEFAULTS.theme_preset === "christmas"`. Run with `node --test` → FAIL.
- [ ] **Step 2: Author `christmas.css`** — `:root[data-theme-preset="christmas"]` with the `label: Christmas` / `value: christmas` header comment (the generator reads it), red/green/gold tokens (`--primary` Christmas red, `--accent`/`--chart` greens, gold `--ring`/highlight), light+dark, following the structure of `neon.css`.
- [ ] **Step 3: `@import` it in `globals.css`;** run the generator `npx tsx web/src/scripts/generate-theme-presets.ts` (or equivalent per its usage) to refresh the `generated:themePresets` block in `theme.ts`; set the default in `preferences-config.ts`.
- [ ] **Step 4: Run** the test → PASS; `cd web && npx tsc --noEmit` → clean; `NEXT_EXPORT=1 npx next build` → success.
- [ ] **Step 5: Commit** (`feat: add default Christmas theme preset`).

## Task 4: Full visible-brand rename (ARTEX + HALLMARK → Saint Nick)

Per D1/D3: every user-visible brand string, not just the app name. Non-functional display text only — the functional `ARTEX` identity/cookie/headers were handled in Task 1c.

**Files:**
- App name/meta: `web/src/config/app-config.ts` (name `Saint Nick`, `© … Saint Nick.`, meta title/description).
- HALLMARK strings: `web/src/app/(auth)/login/page.tsx`, `.../(auth)/setup/page.tsx`, `.../(main)/_components/sidebar/app-sidebar.tsx`, `.../sidebar/change-password-dialog.tsx` (4 `.tsx`).
- Visible ARTEX strings: `web/src/app/(main)/system/logs/page.tsx:21`, `.../system/chat-bridge/page.tsx:143,208,311`, `.../system/settings/page.tsx:711`, `.../system/settings/noise-profile-card.tsx:105`, `.../_components/main-content.tsx:82` (update banner "ARTEX {version} is available"), `.../function/browser/page.tsx:247`, `web/src/hooks/use-current-user.ts:7` (sidebar fallback name), `web/src/lib/api.ts:205` (report template).
- Legal/Terms (D3): `web/src/app/(auth)/login/page.tsx:174,190,209` (Terms title, "ARTEX project authors and contributors", "This software (ARTEX)…") and the mirrored keys in the four locale JSONs.
- Logo: `web/public/logo.{svg,png,webp}` — **`logo.svg` contains the HALLMARK wordmark as literal text**; replace with a Christmas-themed mark (red sleigh / Santa hat), keep filenames/dimensions.
- Docs/README: `README.md` title/badges (incl. the three `#6b34db` badge URLs)/clone URLs, `docs/` prose headlines.

- [ ] **Step 1:** Rebrand `app-config.ts` + the 4 HALLMARK `.tsx`.
- [ ] **Step 2:** Rebrand every visible ARTEX string in the files above (display/log/settings/banner/report-template/user-fallback).
- [ ] **Step 3:** Rebrand the Terms/AGPL UI copy (D3). **Before editing `README.md`'s "fork of BaaRai/ARTEX" and the `LICENSE`, inspect them**: honor the ledger R-license ruling — rebrand product-name mentions, but preserve any AGPL-required copyright-holder notice and a truthful upstream-derivation line. Record in the ledger exactly what was preserved.
- [ ] **Step 4:** Replace the logo assets (including the `logo.svg` wordmark text) with the Christmas mark.
- [ ] **Step 5:** Rebrand `README.md` (title, badges, clone URLs) and `docs/` headlines.
- [ ] **Step 6: Grep gate** — `grep -riE 'hallmark|artex' web/src README.md docs/` returns only intentional keeps (document each; target ≈ empty). `grep -i hallmark web/public/logo.svg` → empty. Run `cd web && npx tsc --noEmit` + `NEXT_EXPORT=1 npx next build` → success.
- [ ] **Step 7: Commit** (`feat: rebrand all visible ARTEX/HALLMARK text to Saint Nick`).

## Task 5: Themed sleigh vocabulary (bounded)

**Files:** sidebar/nav labels (`web/src/app/(main)/_components/sidebar/*`), page titles/headings for the fleet/worker/planner/agent/task surfaces, login/setup copy, dashboard empty states. Scope per spec §6: nav + headline concepts only — Sleigh (fleet), Reindeer (worker), Workshop (planner), Elves (agents), Delivery (run). Leave dense technical strings, log event names, API fields, and precision-critical errors literal.

- [ ] **Step 1:** Apply the vocabulary to the nav/sidebar labels and the top-level page headings/titles for those surfaces, plus login/setup copy. Judgment at the boundary: when a string is technical/precision-critical, leave it.
- [ ] **Step 2:** Run `cd web && npx tsc --noEmit` + `NEXT_EXPORT=1 npx next build` → success.
- [ ] **Step 3: Commit** (`feat: Santa's-sleigh vocabulary in nav and headlines`).

## Task 6: Full integration — embed build + offline smoke

**Files:** none new; exercises the whole system.

- [ ] **Step 1: Frontend embed build** — `cd web && NEXT_EXPORT=1 npx next build`, then `cp -r web/out server/webui/dist`, then build the app with `-tags embedui` (and `SANTA_`-prefixed build env where `build.sh` expects it).
- [ ] **Step 2: Bring the stack up** — `docker compose up -d --build` (postgres + saintnick + ollama [+ runner]).
- [ ] **Step 3: Verify offline inference** — from the app container, the model list/connection test reaches `http://ollama:11434` and lists `llama3.1:8b`; confirm `ollama` has no default-network/egress route (`docker inspect` shows only `ollama-net`).
- [ ] **Step 4: Verify branding + reachability** — the UI served on `0.0.0.0:8787` renders "Saint Nick" with the red/green/gold default theme and is reachable from another host/container on the LAN.
- [ ] **Step 5: Full gate** — `go build ./...` ✓, `go test -p 1 ./... -count=1` on fresh PG ✓, `cd web && npx tsc --noEmit` ✓, `NEXT_EXPORT=1 npx next build` ✓, `grep -ri hallmark web/src` empty ✓.
- [ ] **Step 6: Commit** (`chore: integration smoke — offline Saint Nick stack`).
- [ ] **Step 7: Hand off for review** — leave the stack running and give the operator the browser URL (`http://localhost:8787`, or the host's LAN IP) so they can judge the look and feel before anything is finalized.

---

## Notes for the executor

- Tasks 1a–1d are the big-bang rename, ordered so the build/test suite stays green after each (the 1a alias is what permits that). They land on one branch; they are separate tasks only so a reviewer can gate each slice.
- Tasks 3, 4, 5 (frontend branding) are independent of 1 and of each other and may be done in any order relative to the rename, but after 1c if a branding file also holds a functional string.
- Honor `AGENTS.md §4` throughout: tools implemented must be registered; static export has no server `redirect()`; no directory-fsync-dependent code; no short-sleep timing tests.
