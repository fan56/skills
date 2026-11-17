# skills

A collection of agent skills (the `SKILL.md` mechanism) authored by the maintainer, for the dsh (DeepSeek Harness) plugin ecosystem and general-purpose delivery. One skill is released here today; the remaining dsh plugin skills are listed below as not yet mirrored.

## Install

A skill is just a directory containing a `SKILL.md` (and optional `references/`). To install one, copy its directory into an agent skills directory. This machine uses two such directories, and the convention is to place a real copy in each rather than a symlink:

- `~/.agents/skills/`
- `~/.zcode/skills/`

Example (replace `<skill-name>` with the directory name, e.g. `proof-it-works`):

```sh
cp -R public/<skill-name> ~/.agents/skills/
cp -R public/<skill-name> ~/.zcode/skills/
```

Copying a directory into both locations keeps each agent's skill set self-contained and avoids breakage when one directory is moved or synced.

## Skills

| Skill | Path | Status |
|-------|------|--------|
| proof-it-works | `public/proof-it-works` | released |
| dsh-approval-policy-config | `dsh-approval-policy` (source repo) | not yet mirrored |
| dsh-cron-config | `dsh-cron` (source repo) | not yet mirrored |
| dsh-dcp-config | `dsh-dcp` (source repo) | not yet mirrored |
| dsh-feishu-config | `dsh-feishu` (source repo) | not yet mirrored |
| dsh-llm-proxy-config | `dsh-llm-proxy` (source repo) | not yet mirrored |
| dsh-subagent-registry-config | `dsh-subagent-registry` (source repo) | not yet mirrored |
| dsh-topics-memory-config, dsh-topics-memory-laya | `dsh-topics-memory` (source repo) | not yet mirrored |
| dsh-tui-pi-config | `dsh-tui-pi` (source repo) | not yet mirrored |
| dsh-vault-config | `dsh-vault` (source repo) | not yet mirrored |
| dsh-workflow-config | `dsh-workflow` (source repo) | not yet mirrored |

Only `public/proof-it-works` has content in this repository. Every other row is listed for completeness and is not yet present here.

## `public/proof-it-works`

### Problem it solves

An agent often claims work is done, fixed, passing, or shipped without any evidence that it actually runs. "Should work", "looks right", and "compiles" are not completion states. This skill is a hard gate on that decision: done means proven, and a claim counts for nothing until a second agent can inspect a reproducible artifact. It declares `UNAVAILABLE`/`BLOCKED` when proof is impossible rather than passing.

### Three proof profiles

Pick the profile whose one-line test best fits the acceptance target. A task can be more than one profile at once and must then satisfy all of them.

- **DESIGN** — a spec, layout, interaction, architecture, or contract was produced and must be shown implemented, not merely proposed. The one-line test: was the design actually implemented?
- **FEATURE** — runtime behavior changed and must be shown working, including that bad input is rejected. The one-line test: does it work?
- **DATAFLOW** — a value crosses multiple stages (entry, transform, persistence, exit) and each hop must be shown. The one-line test: where did the data go, and is it persisted?

### Hard gate essentials

The gate fails if any required item is missing. Key points:

- **External baseline.** A DESIGN baseline must have an external source (a pre-existing design file with its creating commit, the user's verbatim approving message, or a spec table landed as a baseline before any implementation existed). Reverse-engineering baseline values from the implementation is banned.
- **Pre-change baseline `00-pre-change.log`.** For FEATURE and DATAFLOW, the reverse case is backed by a baseline captured by reconstructing the original implementation (stash, worktree/checkout of the pre-change commit, or a saved copy) and running the exact same command on it. A bad case that also failed before the change does not count.
- **Reverse case.** One is required per changed behavior: invalid input, missing permission, a boundary value, or a removed precondition, shown to fail the expected way on the decidable boundary.
- **Pre-registered `expected`.** Each assertion's predicted result is written before any evidence is collected. `expected` and the checkable `pass criterion` are two expressions of one condition; if observed differs from `expected`, the implementation is fixed or the assertion is marked FAIL — `expected` is never rewritten to the observed value.
- **`depends on` → `NOT RUN`.** Prerequisites are satisfied only by `PASS` or `PASS-BY-USER`. If a dependency is anything else, the downstream assertion is `NOT RUN` (a cycle is FAIL). Any `NOT RUN` makes the whole gate FAIL.
- **`USER-JUDGMENT` / `PASS-BY-USER`.** `USER-JUDGMENT` is only for a dimension with no decidable machine criterion; it never counts as PASS nor blocks another item, and at least one row must carry a machine verdict. After the user reviews and approves, the row becomes `PASS-BY-USER` with the user's verbatim words and date.
- **`Result` enum.** One of `PASS | FAIL | UNAVAILABLE | BLOCKED | PENDING USER | FAIL-WAIVED`. `Gate` uses the same enum and must be identical to `Result`. `FAIL-WAIVED` requires a written waiver and is risk acceptance, not a pass.

### Evidence on disk

Raw evidence is written to `.proof/<task-name>/` at the repo root (kebab-case name) as numbered files, e.g. `00-pre-change.log`, `02-run.log`, `03-negative-case.log`, and `report.md`. An artifact is not proof until it is a file there. The raw evidence directory is meant to be gitignored; `report.md` should be committed so the proof is reviewable. This repository's `.gitignore` already ignores `.proof/`.

### Known limit

Text rules cannot stop a determined actor from forging log files. The last line of defense is the `Change ref` (the commit containing the change under test) plus a fresh re-execution against that exact diff, so a reviewer can tie every artifact back to a specific change and working tree.

## Planned / not yet mirrored

The following skills currently have their single source of truth inside their respective plugin repos (each verified to exist locally under `~/repo/<plugin>`). Before they are brought into this repository, a decision is needed on whether to mirror or migrate them, to avoid two sources drifting apart.

| plugin repo | skill |
|-------------|-------|
| dsh-approval-policy | dsh-approval-policy-config |
| dsh-cron | dsh-cron-config |
| dsh-dcp | dsh-dcp-config |
| dsh-feishu | dsh-feishu-config |
| dsh-llm-proxy | dsh-llm-proxy-config |
| dsh-subagent-registry | dsh-subagent-registry-config |
| dsh-topics-memory | dsh-topics-memory-config, dsh-topics-memory-laya |
| dsh-tui-pi | dsh-tui-pi-config |
| dsh-vault | dsh-vault-config |
| dsh-workflow | dsh-workflow-config |

## Conventions

- `SKILL.md` frontmatter uses only `name` and `description`.
- `name` matches the directory name exactly.
- `description` states the triggering scenarios and the reverse exclusions (when not to use).
- Skills are not bound to a specific model or CLI version.

## License

Apache-2.0. See [LICENSE](LICENSE).
