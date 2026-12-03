# Saint Nick — Christmas rebrand + offline Ollama inference

**Status:** Draft for approval
**Date:** 2026-12-02
**Repo:** `./christmas` (self-contained git repo; a full-stack copy of the ARTEX/HALLMARK platform)

---

## 1. Intent and the why

Take the `./christmas` checkout — an LLM-driven autonomous penetration-testing
console whose codebase is internally **ARTEX** and whose UI is branded
**HALLMARK** — and turn it into a self-contained, festive, fully-offline product
called **Saint Nick**.

Two things change:

1. **Identity.** Everything a user sees or configures becomes Christmas / Saint
   Nick themed: name, logo, a red/green/gold color theme, Santa's-sleigh
   language in the UI, and rewritten docs. The rebrand is **deep** — internal
   identifiers (the `ARTEX_` env prefix, `artex` image/binary/service/config
   names) are renamed too, not just the visible skin.
2. **Inference.** The system runs on a **local Ollama server in its own Docker
   container, with no internet access** ("offline"). Models are baked in / pulled
   ahead of time. The app's web port is **exposed on `0.0.0.0`** so the operator
   can reach the console — and drive it — from other containers/networks.

**Why:** the operator wants a branded, air-gapped appliance they own end to end —
no third-party LLM API, no outbound dependency for inference — that they can wire
into their own container networks.

## 2. Goals

- UI, logo, colors, and docs read as **Saint Nick**, a Christmas product. No
  user-visible "HALLMARK", "ARTEX", or purple theme remains.
- A **Christmas color theme** (red / green / gold) is the **default** preset.
- User-facing concepts carry a **Santa's-sleigh motif** (see §6 for the exact,
  bounded vocabulary — this is deliberately scoped, not every string).
- Inference is served by a **local Ollama container** using the app's native
  `ollama` provider format, default model **`llama3.1:8b`**.
- The Ollama container is **offline**: attached only to an internal Docker
  network with no gateway/egress. The app reaches it; it reaches nothing outward.
- The app's web UI port is published on **`0.0.0.0`** (operator-chosen bind addr),
  so other containers/networks can talk to it.
- **Deep internal rename:** `ARTEX_` → `SANTA_` env prefix; `artex` →
  `santa` / `saintnick` for image names, the `artex-exec-wrap` binary, the
  `artex-exec` user, service names, and config keys — done as **one big-bang
  sweep**.
- `go build ./...` passes; `go test -p 1 ./...` (real PG) passes; `cd web && npx
  tsc --noEmit` and `NEXT_EXPORT=1 npx next build` pass. (Per `AGENTS.md`.)

## 3. Non-goals

- No change to **product behavior, features, or the agent/planner/worker
  architecture**. This is a rebrand + inference-source change only.
- **Not** translating the new themed wording into the other locales
  (`pt-BR`, `tr`, `vi`, `zh-CN`). English is the source; non-English locales keep
  their existing keys and fall through where a new English string has no
  translation. (Builder's call: acceptable, documented below.)
- No new LLM features, routing changes, or multi-model orchestration beyond
  pointing the default profile at Ollama.
- Not changing the GitHub org/repo or CI publishing targets beyond string
  rebrands in docs (no actual repo migration is in scope).

## 4. Anti-goals (what makes this a failure even if it "works")

- **Breaking the untrusted-output boundary.** `agent/data_envelope.go` defines
  `dataMarkerStem = "ARTEX_DATA"` — a *security protocol token*, not branding. It
  frames tool output so the model treats it as data. It may be renamed **only**
  as a single consistent constant change (stem + every marker + every test that
  asserts the marker), or left untouched. A partial rename that desyncs the
  open/close markers silently disables the boundary. Treat as high-risk.
- **A half-renamed build** where some `ARTEX_` env var is read under the old name
  but only set under the new one (silent misconfiguration). Mitigated by
  backward-compat aliases (§6) and a full-codebase grep gate.
- **Ollama with outbound network access** — defeats "offline".
- **The console unreachable** because the bind address was left host-local.

## 5. Constraints

- `AGENTS.md` is authoritative for build/test. Notably: `go test -p 1` against a
  **real** Postgres on a fresh DB; frontend build must run **in `web/`** with
  `NEXT_EXPORT=1 npx next build`; no short-sleep timing tests; tools that are
  implemented must be registered. None of those are directly touched here, but
  the test gate is.
- The frontend is a **static export served by the Go backend** (embedded with
  `-tags embedui` after `cp -r web/out server/webui/dist`). There is **no
  standalone frontend container** — "the frontend" ships inside the app
  container. Architecture is therefore **three** containers, not two (§7).
- `go build ./...` must be run from the repo root; frontend from `web/`.
- Env reads are **hardcoded `os.Getenv("ARTEX_…")`** across ~154 Go files — there
  is no central prefix constant. The rename is mechanical but wide.
- Blast radius measured: **`ARTEX_`** in 215 files / ~1092 lines; lowercase
  **`artex`** in 642 files.

## 6. Approaches considered

Decision (operator): **Big-bang hard rename** — rename every branding identifier
in one sweep, with backward-compat env aliases and an explicit do-not-touch list.

- **Chosen — Big-bang.** One sweep, one coherent diff. Nothing is "done" until
  the whole change compiles and the full test suite is green, so the sweep is
  gated by `go build ./...` + `go test -p 1` + frontend build before it is
  considered complete. Mechanical scope is large; risk is concentrated in the
  functional tokens called out below.
- **Rejected — Staged (ship skin+Ollama first, rename later).** Lower risk per
  step, but the operator chose a single coherent end state.
- **Rejected — Prefix-indirection refactor.** Routing all env reads through a
  helper is future-proof but over-engineers a one-time rename of 154 call sites.

### Rename map (big-bang)

| From | To | Notes |
|------|----|----|
| UI name `HALLMARK` | `Saint Nick` | `web/src/config/app-config.ts` + 5 `.tsx` + README |
| Env prefix `ARTEX_` | `SANTA_` | ~154 Go files, tests, compose, scripts, `.env.example`, docs |
| Config env `ARTEX_CONFIG` | `SANTA_CONFIG` | config loader |
| Image/service `artex`, `artex-runner`, `artex-worker`, `artex-egress-proxy` | `saintnick`, `saintnick-runner`, … | compose files + Dockerfiles |
| Binary/user `artex-exec-wrap`, `artex-exec` | `santa-exec-wrap`, `santa-exec` | Dockerfile, `cmd/`, ldflags |
| DB default user/db `artex` | `santa` | compose defaults, `.env.example`, config example (existing volumes keep old names unless re-initialized — documented) |
| Display strings ("Read it in ARTEX", default test user `ARTEX`) | `Saint Nick` / `SaintNick` | server strings + tests |
| Purple theme `#6b34db` | Christmas palette | README badges + any literal |

**Do-not-rename / handle-as-unit list:**

- `ARTEX_DATA` marker stem (`agent/data_envelope.go`) — rename only as one atomic
  constant+tests change, or leave as-is. **Default: leave as-is** (it is invisible
  and security-sensitive; renaming buys nothing). Flagged for operator in §9.
- Any `ARTEX`/`artex` string that mirrors an **external convention** (e.g.
  AWS-style `*_S3_*` keys) stays if it reflects an external contract; the
  `ARTEX_ARCHIVE_S3_*` *prefix* renames to `SANTA_ARCHIVE_S3_*` but the AWS env
  names it maps to do not.

**Backward-compat aliases:** add a small env-lookup shim so `SANTA_FOO` is read,
falling back to `ARTEX_FOO` if the new one is unset, for the handful of
operator-facing vars (PG, LLM, runner, secret key). Prevents silent
misconfiguration from a stale `.env`. (Builder implements as a tiny helper; this
is the *one* allowed indirection, used only at operator-facing read sites.)

### Themed UI vocabulary (bounded)

English strings are the i18n source keys, so themed wording = editing the source
strings. To avoid an unbounded rewrite of hundreds of keys, the motif is applied
to **top-level navigation and headline concepts only**:

- The product: **Saint Nick** · the fleet of workers: **the Sleigh** · an
  individual worker: **a Reindeer** · the planner: **the Workshop** · agents:
  **Elves** · a task/run: **a Delivery**.

Applied in: sidebar/nav labels, page titles, dashboard headings, empty states,
and the login/setup copy. **Not** applied to: dense technical strings, log event
names, API fields, tooltips deep in settings, or error messages where precision
matters. Builder uses judgment at the boundary and errs toward leaving technical
strings literal. Non-English locales are not re-translated (§3).

## 7. Architecture (the decided "how")

Three containers via `docker-compose.yml`:

1. **`saintnick`** (the app; was `artex`). Serves the embedded Saint Nick UI.
   - Web UI published on **`${SANTA_BIND_ADDR:-0.0.0.0}:8787`** (default flipped to
     `0.0.0.0` so other networks can reach it; operator can re-restrict).
     **Operator-confirmed (2026-12-02):** `0.0.0.0` is the intended default — the
     console is meant to be reachable from other containers/networks. This widens
     exposure vs. the base host-local default; accepted.
   - On the default network **and** an internal `ollama-net`.
   - LLM config defaults: `SANTA_LLM_PROVIDER=ollama`,
     `SANTA_LLM_BASE_URL=http://ollama:11434`, `SANTA_LLM_MODEL=llama3.1:8b`,
     and `SANTA_LLM_PRIVATE_ENDPOINTS=ollama:11434` (so the model-list fetch may
     reach the private host).
2. **`ollama`** (inference, offline). `ollama/ollama` image.
   - Attached **only** to `ollama-net`, which is `internal: true` (no gateway →
     no outbound internet). Reachable by `saintnick`, reaches nothing outward.
   - Model baked in: an init step / entrypoint pulls `llama3.1:8b` into a named
     volume **once, at image build or first bring-up while online**, then runs
     offline. (Builder picks the cleanest of: a build-time pull in a custom
     `Dockerfile.ollama`, or a documented one-time `docker compose run ollama
     ollama pull` before cutting egress. Default: `Dockerfile.ollama` that
     `ollama pull`s at build so the shipped image is self-contained.)
   - GPU passthrough left as an optional, commented overlay (operator has a 12 GB
     GPU; `llama3.1:8b` fits). CPU works by default.
3. **`postgres`** (unchanged except renamed defaults). Required storage.
   (`saintnick-runner` for sandboxed execution stays as in the base compose,
   renamed; it is orthogonal to this change.)

Networks: `default` (app ↔ postgres, app published to host), `ollama-net`
(`internal: true`, app ↔ ollama), existing `runner-net`/`egress-net` unchanged
but renamed in defaults.

"Offline inference" is enforced structurally by `ollama-net: internal: true`, not
by application logic.

## 8. Plan of record (workstreams, for the implementation plan)

1. **Ollama container + compose wiring + port exposure** (new `Dockerfile.ollama`,
   `ollama` service, `ollama-net internal`, app LLM env defaults, bind addr →
   `0.0.0.0`). Verify app can reach Ollama and list the model.
2. **Visible skin:** `app-config.ts` name/copyright/meta; logo (`web/public`);
   add `christmas` theme preset (red/green/gold, oklch) and make it the default;
   the 5 `.tsx` HALLMARK strings; README + docs headline rebrand.
3. **Themed UI wording** per the bounded vocabulary (§6).
4. **Deep internal rename** (big-bang) per the rename map (§6), with aliases and
   the do-not-touch list.
5. **Green gates:** `go build ./...`; `go test -p 1 ./...` on a fresh PG;
   `web` `tsc --noEmit` + `NEXT_EXPORT=1 next build`; embed build with
   `-tags embedui`; one full `docker compose up` smoke test (app serves branded
   UI, talks to offline Ollama, UI reachable off-host).

Workstreams 1–3 are low/medium risk; 4 is the large, risky one and lands last so
the suite gates it.

## 9. Left to the builder / open calls

- **`ARTEX_DATA` marker:** default is **leave as-is** (invisible, security token).
  Rename it too only if the operator wants zero `ARTEX` string anywhere; if so it
  is one atomic constant+marker+tests change.
- **Logo asset:** no sleigh/Santa art exists. Builder creates a simple themed
  SVG/PNG logo (red sleigh / Santa-hat mark) as a placeholder; operator can drop
  in real art later. (Builder's call.)
- **Existing-volume names:** renaming the DB default user/db does not rename an
  already-initialized `pgdata` volume; builder documents that a *fresh* deploy
  gets the new names and an existing one keeps the old (via the alias/explicit
  env), rather than forcing a destructive re-init.
- **GPU overlay:** provided as a commented optional compose overlay, off by
  default.
- Exact set of nav/title strings that get the sleigh motif is the builder's
  judgment within the §6 boundary.

## 9b. Post-review operator decisions (2026-12-02)

A builder check against the real repo found the design understated the visible
rebrand. Operator decisions, now binding:

- **D1 — visible rename is total.** The dominant on-screen brand token is
  **ARTEX**, not HALLMARK (login, logs, settings, update banner, report
  templates, Terms). Rename **every user-visible ARTEX string** to Saint Nick;
  the verification grep checks `artex` as well as `hallmark`.
- **D2 — login identity renamed.** The fixed username `ARTEX` is the production
  auth identity (backend check + JWT subject + reset-password.sh), not a label.
  Rename it to **SaintNick** atomically across backend, frontend, script, tests.
- **D3 — legal text rebranded**, subject to one guardrail: AGPL-required
  copyright-holder notices in `LICENSE` and a truthful upstream-derivation line
  are **preserved** (stripping them would breach AGPL-3.0); product-name mentions
  in the UI Terms, README narrative, and docs are rebranded.

Corrected facts folded into the plan: build/test authority is the parent
`saint_nick/AGENTS.md` (brand "Pojun", `POJUN_PG_DSN` unused here — tests use
`SANTA_PG_DSN`); the running stack is **four** containers (the app hard-depends
on `saintnick-runner`) plus Ollama; `#6b34db` purple exists only in README
badges; `logo.svg` holds the wordmark as text; update-check stays disabled for
the offline appliance.

## 10. Verification

A change is done only when, from a clean checkout:
`go build ./...` ✓ · `go test -p 1 ./...` (fresh PG) ✓ · `cd web && npx tsc
--noEmit` ✓ · `cd web && NEXT_EXPORT=1 npx next build` ✓ · `grep -ri hallmark
web/src` is empty · the app container serves a red/green/gold "Saint Nick" UI,
reachable from off-host, driven by the offline Ollama container with no outbound
egress.
