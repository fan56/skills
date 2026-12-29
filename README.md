# skills

A collection of agent skills (the `SKILL.md` mechanism) authored by the maintainer. Skills fall into two groups: `plugins/` holds skills that belong to our own dsh (DeepSeek Harness) plugins, and `public/` holds standalone skills that belong to no plugin.

## Repository layout

```
public/<skill>/                 standalone skills, not tied to any plugin
plugins/<plugin>/<skill>/       skills belonging to our own dsh plugins
```

- A skill is one directory containing a `SKILL.md` and optional `references/`. The directory name matches the skill's `name`.
- `public/` skills stand on their own: they are useful with or without any plugin installed.
- `plugins/<plugin>/` groups the skills of one plugin repository. That directory appears once at least one of the plugin's skills is present here.

## Install

Both harnesses on this setup read skills from `~/.agents/skills`, so one copy there is enough:

- `~/.agents/skills/` — read by dsh and by zcode
- `~/.zcode/skills/` — read by zcode only; a copy here is unnecessary when the skill already lives in `~/.agents/skills`

```sh
cp -R public/<skill-name> ~/.agents/skills/
cp -R plugins/<plugin>/<skill-name> ~/.agents/skills/
```

## Skills

### public

| Skill | Path | What it does |
|-------|------|--------------|
| proof-it-works | `public/proof-it-works` | A hard gate on completion claims: work counts as done only after the real surface has been driven and the evidence is on disk. |
| talk-like-human | `public/talk-like-human` | Rewrites a reply or given text into plain Chinese: drops filler, clichés, translationese and extra formatting without changing facts. |
| dsh-plugin-panel-design | `public/dsh-plugin-panel-design` | Designs, redesigns and verifies dsh plugin settings panels: inventories fields and states from plugin source, builds a single-file HTML prototype (light/dark and degraded states), then implements it as a React component in `src/client.js` against the dsh host contract. |

### plugins

No plugin skills are in this repository yet. Each skill below currently lives inside its own plugin repository, which remains its source of truth until the skill is moved here:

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

## `public/proof-it-works`

This skill is standalone: it does not require any dsh plugin.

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

## `public/talk-like-human`

This skill is standalone: it does not require any dsh plugin.

Rewrite the previous assistant reply, or the text the user names, into plain Chinese. It changes wording only: facts, conclusions, numbers, code, commands, logs, paths and raw error messages stay as they are. The user triggers it with 「说人话」 or `/talk-like-human`; without a target, the previous assistant reply is rewritten.

The 23 rules cover leading with the conclusion, cutting openers and closers, one idea per sentence, active voice, concrete wording, consistent names, no decorative emoji, and keeping risk notes, limits and open questions.

## Conventions

- `SKILL.md` frontmatter uses only `name` and `description`.
- `name` matches the directory name exactly.
- `description` states the triggering scenarios and the reverse exclusions (when not to use).
- Skills are not bound to a specific model or CLI version.

## License

Licensed under the [Apache 2.0-NC License](./LICENSE) (identifier: LicenseRef-Apache-2.0-NC; NC = No Claude, not Non-Commercial). Source-available, not OSI-approved open source. The license text comes from [try-works/apachenc](https://github.com/try-works/apachenc) with its optional automated-agent notice removed. Copyright 2026 fan56.
