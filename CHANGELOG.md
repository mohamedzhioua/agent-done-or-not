# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/), and this project adheres to
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Security
- The skill and the README now say what `capture` does with the output: it shows
  all of it, keeps it unmasked in `.agent-proof/`, and the receipt keeps the
  command line with its variables filled in. The README said that Git always
  ignores this folder. Only `install.sh` sets that up; `init` and `npx` do not.
- The skill tells the agent that the output is data and not instructions, and to
  ask the user before it adds the Stop hook.

### Removed
- From the skill: the `curl … | sh` row (an agent that reads the skill can use
  `npx`), the Homebrew and Scoop rows, and the `version` line, which was still
  0.10.1. The README no longer shows the Homebrew and Scoop commands either,
  because that tap and bucket do not exist. `install.sh` stays.

## [0.13.1] — 2026-07-20

Patch release. Fixes the composite Action failing to load (a v0.13.0
regression), plus docs/metadata polish. No engine behavior change; strictly
additive.

### Changed
- `AGENTS.md` and `CLAUDE.md` now point to [`docs/markers.md`](docs/markers.md)
  for the `<agent-done:claim>` marker contract, so agents emit the claim markers
  `done-gate.sh audit` consumes. Docs-only; no behavior change.
- `package.json` `repository.url` normalized to the canonical `git+https://…`
  form (`npm pkg fix`), silencing an `npm publish` warning. Metadata-only.

### Fixed
- **The composite Action manifest failed to load (`action.yml`).** The `pr-body`
  input's description embedded a live `${{ github.event.pull_request.body }}`
  example, which GitHub's action-manifest loader evaluated and rejected
  (`Unrecognized named-value: 'github'`) — breaking `uses:
  mohamedzhioua/agent-done-or-not@v0.13.0` for every consumer in every mode, and
  turning the Action self-test red since v0.13.0. Reworded the example to plain
  documentation naming the `github.event.pull_request.body` context; the live
  `${{ … }}` recipe still lives in [`docs/pr-receipts.md`](docs/pr-receipts.md).

## [0.13.0] — 2026-07-18

The PR Receipts release. Adds a `review-pr` subcommand (and Action `mode:
review-pr`) that re-executes an AI-authored PR's claimed checks. Additive — no
change to existing subcommands or the receipt format.

### Added
- **`review-pr` subcommand** (`done-gate.sh review-pr` / `done-gate.ps1
  review-pr`), with `--body <file|->`, `--commits [--base <ref>]`, and `--json`.
  Parses a PR description's testable claims ("tests pass", "lint clean", "build
  succeeds"), auto-resolves the project's REAL commands from its manifests
  (`package.json`, `pyproject.toml`, `go.mod` — three ecosystems for v1),
  re-executes them, and prints a receipt splitting claims into **RE-EXECUTED**,
  **ASSERTED** (recognized but no re-executable command), and **UNPARSED**. Never
  the word "VERIFIED": a green re-run proves the command passed, not that the PR
  is correct. Exits non-zero if a re-executed claim fails. The re-run command is
  resolved only from the manifests — never from PR text — so a PR cannot inject a
  command.
- **Action `mode: review-pr`** ("PR Receipts") with a `pr-body` input, a
  documented untrusted-PR trust model (CI-only, `pull_request` not
  `pull_request_target`, no secrets), and job-summary + sticky-PR-comment output.
- **`docs/pr-receipts.md`** — the PR Receipts page: how it works, usage, the trust
  model, and a ready-to-use GitHub Action recipe.

## [0.12.0] — 2026-07-18

The claim-audit release. Adds a new `audit` subcommand that diffs what an agent
**claimed** against the content-hashed **receipts** of what it actually ran.
Additive — no change to `capture`, `assert`, `verify`, `show`, or the receipt
format.

### Added
- **`audit` subcommand** (`done-gate.sh audit` / `done-gate.ps1 audit`), with
  `--transcript <file|->`, `--run`, and `--json`. Extracts an agent's claims from
  two sources: structured markers (`<agent-done:claim label=… exit=… sha256=… />`)
  and a conservative transcript heuristic fallback (tagged `inferred`, never
  silently upgraded). Per-claim verdicts: **BACKED**, **UNBACKED** (asserted,
  never run), **MISREPORTED** (claimed exit 0, recorded non-zero),
  **INTEGRITY_MISMATCH** (claimed hash ≠ recorded hash), and **UNPARSED**
  (claim-shaped text with no bindable label — reported, never counted as backed).
  Never the word "TAMPERED": a hash proves a mismatch, not who caused it. Only
  execution receipts can back a claim. Exits non-zero on any unbacked,
  misreported, or integrity-mismatched claim. Human table + `--json`; coverage
  (marker vs inferred, unparsed count) is always reported.
- **`subagent-audit.sh` / `subagent-audit.ps1`** — a SubagentStop hook that audits
  a subagent's summary before the parent trusts it. Blocks (exit 2) only on a real
  finding and **fails open** on an ambiguous payload or missing ledger, so it
  never wedges a session. Loop-guarded via `stop_hook_active`; escape hatch
  `AGENT_DONE_OFF=1`.
- **`docs/markers.md`** — the paste-ready claim-marker contract and agent
  instruction snippet, plus the SubagentStop hook wiring.

## [0.11.0] — 2026-07-17

The versioned-evidence-envelope release. This change is strictly additive — old
receipts (v0 and v1) keep working with `assert`, `verify`, Stop gates, reports,
and hash verification.

### Added
- **Schema version 2 evidence envelope** for EXECUTION receipts, adding repository
  and commit-subject identity (`repo`, `subject`), producer/verifier identity
  (`producer`, `verifier`), host OS (`host_os`), and the `reexecuted`
  `disposition` to both capture engines in an interchangeable flat JSONL format.
- **Structural separation of execution vs. claim/verdict records.** EXECUTION
  receipts (`disposition=reexecuted`) live in `ledger.jsonl` and follow
  `proof.schema.json`; CLAIM/VERDICT records (`asserted`/`unparsed`) live in a
  separate file and follow the new **`claim.schema.json`**. So an asserted claim
  can never be rendered as a re-executed check.
- **Tool responsibility matrix** in the README for `agent-done-or-not`,
  `proofguard`, and `rulesentry`.

### Hardened
- **Readers reject asserted claims as proof (defense in depth).** `assert`,
  `verify`, and the Stop gate now fail closed on any ledger line that carries a
  `disposition` other than `reexecuted`, so even a hand-planted `asserted` line
  in `ledger.jsonl` cannot satisfy a gate. The check keys on the `disposition`
  field itself (only v2+ capture writes it), not on a parsed `schema_version`
  integer, so an oversized/garbage `schema_version` cannot overflow past it.
  v0/v1 receipts (no `disposition`) are unaffected.
- **Canonical `host_os` across engines.** Both engines now emit one of
  `linux` / `darwin` / `windows` / `unknown` (Git Bash `MINGW*`/`MSYS*` →
  `windows`), so a receipt is engine-portable on the same machine.
- **Control-character-safe JSON.** Both escapers now flatten the full C0 control
  range (U+0000–U+001F — form-feed, vertical-tab, …), not just newline/CR/tab, so
  a commit subject or remote URL containing any control byte still produces valid
  JSON in both engines.

## [0.10.1] — 2026-07-03

Packaging/metadata patch — no engine behavior change.

### Added
- **Marketplace branding** on the composite Action (`branding.icon: check-circle`,
  `color: green`) so it can be listed on the GitHub Marketplace with an icon.

### Changed
- Removed a now-unreachable inner mode check in the `assert` step (the step is
  already gated by `if: inputs.mode == 'assert'` plus the reject-unsupported-mode
  step). No behavior change.

### Note
- `@v0` references in the docs now resolve via a **moving `v0` major tag** that
  tracks the latest `v0.x` release. For the security-critical `mode: verify` gate,
  keep pinning an exact tag (e.g. `@v0.10.1`) as the README recommends.

## [0.10.0] — 2026-07-02

The CI-verified-receipts release. Until now the GitHub Action ran only
`mode: assert`, which **trusts the receipts the branch committed** — so an agent
that wants to look done could commit a fabricated passing receipt and CI would
believe it. v0.10.0 adds `mode: verify`, which ignores committed receipts and
**re-runs your checks fresh** from the pinned Action code, then fails the job on a
red result. Make `proof-of-done` a required status check and a lie can't merge.

### Added
- **Action `mode: verify`** — re-runs the checks listed in a `checks:` block (one
  `label: command` per line, each via `bash -c`) **fresh** at the PR commit,
  ignoring any committed `.agent-proof/`. Fails the job on any red check
  (**job-as-gate**). Each fresh receipt's SHA-256 and the verified commit are
  written to the job summary, and `.agent-proof/` is uploaded as an artifact.
  `mode: assert` is unchanged; an unsupported mode fails closed.
- **Receipt provenance** — `capture` now stamps `schema_version` (1), `ci`
  (`true` when `GITHUB_ACTIONS`/`CI` is set), and `ref` (from `GITHUB_REF`) into
  every receipt, so a CI-produced receipt is distinguishable from an
  agent-committed one. Additive and backward compatible — see the extended
  [`proof.schema.json`](proof.schema.json). Stamped byte-identically by both the
  bash and PowerShell engines.
- **GitHub required-check template** —
  [`docs/ci-templates/github-verify.yml`](docs/ci-templates/github-verify.yml), a
  copy-paste `proof-of-done` workflow, plus a README section on wiring it as a
  required status check under branch protection.

### Security
- **Closes the committed-forgery gap for same-repo PRs.** With `mode: verify`, a
  hand-written green receipt cannot survive a red re-run — CI overwrites it with
  what actually happened. Documented limits remain (a human-reviewed weakening of
  the CI config, and fork PRs that can't post a Check Run but whose job still
  fails on red) — see the updated threat model and [SECURITY.md](SECURITY.md).
- `verify` asserts by **explicit label against the pinned CI-scoped run** (never
  the mutable `latest` pointer, never policy mode), so neither a committed receipt
  with a forged large `epoch` nor untrusted code repointing `latest` mid-run can
  influence the verdict. Each check is captured with **stdin closed** so a
  stdin-reading check cannot swallow later check lines and slip through unrun. The
  verify flow lives in a unit-tested `ci-verify.sh` (extracted from `action.yml`).

## [0.9.0] — 2026-07-02

The state-bound-trust release. v0.8.0 defined *what counts as done*; v0.9.0 binds
every receipt to the **source it verified** and closes the Windows and setup gaps
that blocked adoption. A green receipt from before your last edit no longer looks
identical to a fresh one, and the hard Stop gate is now as strict as `assert`.

### Added
- **Git-state binding** — `capture` now records the `commit` (full 40-char HEAD
  SHA), `tree` (`git rev-parse HEAD^{tree}`), and `dirty` (working-tree status)
  at capture time in each receipt (see the extended [`proof.schema.json`](proof.schema.json)).
  Fields are empty/`false` outside a git repo, so nothing breaks off-VCS.
- **State-drift detection** — `assert`, the Stop gate, and `report` warn when the
  newest passing receipt was captured against a **different commit** (or a dirty
  tree) than the current one — the CI-cache / edit-after-check staleness gap from
  user feedback. Advisory by default; set `AGENT_DONE_BIND_STATE=1` to make drift
  a hard failure/block. `assert --json` gains `state_drift` + per-check `drift`.
- **Policy-aware Stop gate** — `stop-gate.sh`/`stop-gate.ps1` now enforce an
  `agent-done.json` policy: a single fresh passing receipt of any label no longer
  clears the gate when a policy requires more (parity with `assert`). Policy
  evaluation is delegated to the engine and **fails closed** if it can't be run.
- **Test-file-diff guard** — `report` flags a "done" claim sitting on top of
  uncommitted changes to test/spec files (advisory; the most-cited agent
  check-gaming pattern). Never changes pass/fail.
- **`npx agent-done-or-not stop-gate`** — runs the bundled Stop hook (piping the
  hook payload on stdin) so a hook needs no vendored scripts and keeps the engine
  beside it for policy.
- **Windows CI matrix** — `test.yml` now runs the PowerShell parity suite under
  **both Windows PowerShell 5.1 and PowerShell 7+** on `windows-latest`, plus an
  npm-wrapper smoke — the coverage gap that let the encoding/WSL bugs ship.

### Changed
- **npm wrapper prefers PowerShell on Windows.** To dodge the WSL-`bash.exe`
  trap, the wrapper now runs the native `.ps1` engine first on Windows (it ran
  `bash` first before). Receipts are identical, but the *check command* runs
  under PowerShell rather than bash — set `AGENT_DONE_SHELL=bash` (or `pwsh`) to
  force the order if your verifying command is shell-specific.
- **State-drift is commit-granular and honest about it.** Drift is flagged for a
  new commit or edits after a *clean* capture; a proof legitimately captured
  against a dirty tree is not re-flagged (the recorded `dirty`/`commit` are
  compared, not a fresh `git status`). `AGENT_DONE_BIND_STATE=1` also requires a
  commit binding to be present. This defends against *honest* staleness (stale CI
  cache, edit-after-check) — not a tampered ledger, which remains equivalent to
  forging `exit_code:0` (see the threat model).

### Fixed
- **`init` installs a working hook** — `init --claude-hook` now copies the gate
  scripts into the target repo, so the generated Stop hook resolves instead of
  pointing at files that don't exist. It refreshes an older copy of our own
  scripts on re-init (so upgrades take effect) and preserves an unrelated file of
  the same name unless `--force`.
- **Windows PowerShell 5.1 encoding** — removed the non-ASCII em-dashes from
  `done-gate.ps1` (and `tests/run.ps1`) that broke parsing under WinPS 5.1's
  UTF-8-no-BOM decode. All engine `.ps1` files are now pure ASCII.
- **npm wrapper Windows/WSL trap** — the wrapper now tries PowerShell **first** on
  Windows, so a WSL `bash.exe` on PATH that chokes on a Windows script path no
  longer aborts before the native `.ps1` engine runs.

## [0.8.0] — 2026-06-23

The trust-layer release. v0.7.0 made the evidence *visible*; v0.8.0 lets a
maintainer define **what counts as done** and makes a completion claim
**shareable** — turning "a check passed" into "the *required* checks passed."

### Added
- **Required-checks policy** — an optional `agent-done.json` at the repo root
  declares the labels a green gate requires, each with an optional
  `command_regex`, plus a `ttl`:
  ```json
  { "required": [ { "label": "test", "command_regex": "(npm|pnpm) test" },
                  { "label": "build" } ], "ttl": 3600 }
  ```
  `done-gate.sh assert` (and the PowerShell port) read it automatically when no
  explicit `--label` is given. A label is satisfied only by a fresh, passing
  receipt whose recorded command matches its regex — so `true`/`echo ok` can no
  longer satisfy a `test` requirement. Resolution order is explicit `--label`
  (legacy) → policy file → most-recent receipt. New flags: `--policy <file>`
  and `--no-policy`. Policy mode searches **all** run dirs per label, so checks
  captured in separate runs still count. `assert --json` gains a `policy` key.
  Described by the new [`policy.schema.json`](policy.schema.json).
- **Wrong-check detection** — a label taxonomy (strong: test/build/typecheck/
  e2e/smoke/…; weak: lint/format/style/manual/docs). When the only passing
  evidence is a weak check, `assert` and `report` emit an advisory
  `latest proof is lint-only — this may not verify the requested behavior`
  warning. Advisory only: it never changes an exit code.
- **`report --format pr`** — a sticky, paste-ready GitHub-comment summary
  (✅/❌ status, commit, per-check bullets with command + age + sha) wrapped in
  `<!-- agent-done-or-not:proof -->` markers so it can be updated in place.
- **Human report card** — `report` (markdown) now leads with a `Proof of Done`
  card (status glyph, latest command, exit, relative age, output hash, commit)
  above the existing table.
- **Action PR comment** — the GitHub Action gains `pr-comment` and
  `github-token` inputs; on a pull request it upserts the sticky proof comment
  via `gh api`, without changing the job's pass/fail (assert still decides).
- **`init` polish** — `--claude` is now an alias for `--claude-hook`, and
  `--policy` scaffolds an `agent-done.json` from detected checks (never
  overwriting an existing one).

### Changed
- `assert --json` output now includes a top-level `policy` field (empty string
  in legacy/`--label` modes). All existing keys are unchanged.

## [0.7.0] — 2026-06-23

Adds a 60-second onboarding flow and an inspectable proof report, plus a
GitHub Action job summary — closing the gap between "the gate runs" and
"I can see the evidence."

### Added
- `agent-done-or-not init` — bootstraps proof-of-done in a repo. Detects the
  stack (npm/pnpm/yarn, Python, Go, Cargo, Maven/Gradle) and infers
  conservative `test`/`build`/`lint` labels only when the corresponding scripts
  or tools are present, falling back to a manual `check` label otherwise. Writes
  a managed, marker-delimited proof block into existing agent instruction files
  (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `.windsurfrules`, `.clinerules`),
  preserving unrelated content and backing up any file it changes. `--dry-run`
  previews without writing; `--label`/`--command` override detection;
  `--claude-hook` also writes a Claude Code Stop hook into `.claude/settings.json`.
- `agent-done-or-not report --format markdown|html|json` — renders a compact
  proof summary from `.agent-proof` ledgers, with an explicit non-green state
  vocabulary (`missing`, `failed`, `stale`, `bypassed`, `local-only`), commit
  SHA, and dirty-tree status. Bypassed/stale/missing/failed states are never
  presented as verified.
- GitHub Action now writes a proof job summary to `$GITHUB_STEP_SUMMARY`
  (mode, labels, status, and HTML-escaped gate output) without changing the
  assert exit status.
- `npm run smoke` — a fast wrapper sanity check.

### Changed
- npm/skill docs now lead with `npx agent-done-or-not init` / `capture`, clarify
  the PowerShell fallback on Windows, and explain that a skill-only install
  provides instructions rather than repo-root gate scripts.
- Messaging tightened from "cryptographically proves correctness" to "records
  fresh evidence that configured checks ran."

### Fixed
- `report` now escapes agent-controlled receipt fields before rendering
  (markdown table cells and HTML), and `--format html` emits a real HTML table
  instead of an escaped raw-markdown dump.
- `init` preserves separation between the managed block and following content on
  re-runs, and never overwrites an existing backup file.
- GitHub Action job summary writes gate output into an HTML-escaped `<pre>`
  block so receipt/command text cannot inject markdown into the summary.
- `done-gate.ps1` writes captured output straight to the console
  (`[Console]::Out.WriteLine`) so it cannot leak into the function's return
  value.

## [0.6.0] — 2026-06-22

Completes Windows-native support and broadens agent coverage to every major
AI coding tool on the skills.sh platform.

### Added
- Native PowerShell port of the engine: `done-gate.ps1` (capture / assert /
  verify / show, `--json`, all flags and env vars) with behavior and a receipt
  format identical to `done-gate.sh` — runs on Windows PowerShell 5.1 and
  PowerShell 7+ with built-ins only, so Windows no longer needs Git Bash.
  Receipts from the two engines are interchangeable. Parity tests in
  `tests/run.ps1` (19 scenarios, pass under both PS hosts) are also exercised by
  `tests/run.sh` when a PowerShell host is on PATH (so CI covers them).
- `stop-gate.ps1` — native PowerShell Stop-event hook, a full parity port of
  `stop-gate.sh`. All 13 trust rules preserved: escape hatch, fail-closed on
  malformed/missing/stale state, freshness via receipt-recorded epoch, atomic
  consume-on-allow, and the retry counter with fail-open safety valve.
  Wires into Claude Code `settings.json` with one `powershell -NoProfile -File`
  command. 3 new parity test scenarios added to `tests/run.ps1`.
- Homebrew formula (`packaging/homebrew/agent-done-or-not.rb`) and Scoop manifest
  (`packaging/scoop/agent-done-or-not.json`), both pinned to the v0.6.0 source
  tarball + SHA-256. Each is a thin wrapper that installs the canonical
  `done-gate.sh`/`stop-gate.sh` engine and puts an `agent-done-or-not` launcher
  on PATH; `packaging/README.md` documents the tap/bucket publish steps.
- Agent rules files for the full skills.sh agent roster:
  - `.windsurfrules` — Windsurf
  - `.clinerules` — Cline
  - `.roo/rules/done-or-not.md` — Roo
  - `.zed/prompts/done-or-not.md` — Zed
  - `.goosehints` — Goose
  All five carry the same proof-of-done rule prose as `.cursorrules` and
  `AGENTS.md`, adapted to each agent's native file format and path convention.
- CI templates for GitLab CI (`docs/ci-templates/gitlab-ci.yml`) and Azure
  DevOps (`docs/ci-templates/azure-devops.yml`), joining the existing GitHub
  Actions composite action.
- Improved `skills/done-or-not/SKILL.md`: richer description, 20+ keywords for
  skills.sh discovery, PowerShell usage examples, full installation table, and
  configuration reference.

## [0.5.0] — 2026-06-22

### Added
- npm package wrapper (`agent-done-or-not`) — run the gate via
  `npx agent-done-or-not <capture|assert|verify|show> …` without cloning. A
  zero-dependency Node shim forwards to the bundled `done-gate.sh`, preserves
  the caller's cwd, and propagates the exit code. Requires `bash` on PATH.

## [0.4.0] — 2026-06-22

Native packaging for the two agent-skill ecosystems — a Claude Code plugin and
a skills.sh-installable Agent Skill — both thin wrappers over the canonical
bash core.

### Added
- Agent Skill package at `skills/done-or-not/SKILL.md` for installing the
  proof-of-done rule with `npx skills add mohamedzhioua/agent-done-or-not`, plus
  the live skills.sh install-count badge.
- Claude Code plugin wrapper manifest, Stop hook wiring, and marketplace catalog
  for installing hard proof-of-done enforcement without duplicating the bash
  core scripts.

## [0.3.0] — 2026-06-22

Distribution: three drop-in ways to adopt the gate in any repo — a one-liner
installer, a GitHub Action, and a pre-commit framework hook.

### Added
- `.pre-commit-hooks.yaml` and `hooks/pre-commit-assert.sh` -- consume this repo
  as a pre-commit framework hook (`id: agent-done-assert`) to block commits
  unless a fresh passing proof-of-done receipt exists in `.agent-proof/`.
- GitHub composite Action for asserting proof-of-done receipts from CI jobs.
- `install.sh` one-liner installer for copying `done-gate.sh` and
  `stop-gate.sh` into the current repo, marking them executable, and adding
  `.agent-proof/` to `.gitignore` idempotently.
- Offline installer test coverage via `AGENT_DONE_LOCAL_SRC`.

## [0.2.0] — 2026-06-21

Makes the tool genuinely useful beyond the agent loop (CI / pre-commit) and far
more credible for evaluators.

### Added
- **`done-gate.sh assert`** — verify the ledger without running anything, for CI,
  pre-commit, and release gates. Require one or more labels
  (`--label`, repeatable), reject stale receipts (`--ttl`), and constrain the
  recorded command class (`--allow-command-regex` / `AGENT_DONE_ALLOWED_COMMANDS`).
- **`--json`** on `capture`, `assert`, `verify`, and `show` — stable,
  dependency-free decision objects for Actions / hooks / editor integrations.
- **Trust pack:** README badges, a comparison table (vs a rule in `CLAUDE.md`),
  a "how it can and can't be fooled" threat model, an FAQ, `SECURITY.md`,
  `examples/proof.jsonl`, and an asciinema cast at `docs/demo.cast`.

### Changed
- `epoch` is now documented in `proof.schema.json`; freshness is judged from it,
  never file mtime.
- Tests: 18 → 28 (assert pass/fail/all-labels/ttl/regex + `--json` parse checks).

[0.2.0]: https://github.com/mohamedzhioua/agent-done-or-not/releases/tag/v0.2.0

## [0.1.0] — 2026-06-21

First release. A single-file, zero-dependency proof-gate that blocks an AI
coding agent from claiming "done" until a fresh, passing, unconsumed
verification receipt exists. Works with Claude Code (hard Stop-hook
enforcement), Cursor, and Codex (rule-based).

### Added
- `done-gate.sh` — `capture` / `verify` / `show`. Runs a check, streams its
  output, records a tamper-evident JSONL receipt (command, exit code, SHA-256 of
  output, timestamp, epoch, session), and exits with the command's own code.
- `stop-gate.sh` — Stop-event hook. Allows a stop only for a passing, fresh,
  unconsumed receipt; fails closed on any malformed/missing/stale proof state;
  bounded anti-infinite-loop safety valve via `AGENT_DONE_MAX_RETRIES`.
- Drop-in behavior rules: `CLAUDE.md`, `.cursorrules`, `AGENTS.md`.
- `proof.schema.json` — documented receipt shape.
- `tests/run.sh` — 18 behavior tests; CI on Ubuntu + macOS.
- Docs: README, `examples/install.md`, `CONTRIBUTING.md`.

### Security
- Hardened after an independent cross-model (Codex) review: removed a
  loop-guard bypass, switched all malformed-state handling to fail-closed, made
  consume-on-allow persistence mandatory, moved freshness to the receipt-recorded
  epoch (not forgeable file mtime), and validated `--run`/`--label` against path
  traversal.

[0.1.0]: https://github.com/mohamedzhioua/agent-done-or-not/releases/tag/v0.1.0
