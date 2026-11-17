---
name: proof-it-works
description: Prove a change actually works before claiming done; drive the real surface, capture reproducible evidence, and fail closed when proof is missing. Use when you are about to say done, fixed, passing, shipped, 完成, or 已实现; when a design, UI layout, interaction, architecture, or API contract must be shown implemented rather than merely proposed; when a feature or bug fix must be shown working; or when the user asks to prove, verify, accept (验收), screenshot, or show logs. Also use on explicit /proof-it-works. Do NOT use for writing unit tests alone, code review, proofreading text, or a proof-of-concept sketch — none of those establish that implemented work actually runs; nor for pure docs, comments, formatting, config-only changes, or data migrations that do not change a runtime code path, unless the user explicitly asks for verification.
---

# Proof It Works

This skill owns one decision: whether work may be called done. It is a hard gate, not advice.

## 1. Core law: Done = Proven

- A claim is not evidence. Only a reproducible artifact a second agent can inspect counts.
- You may not say done, fixed, passing, or shipped while any required gate item in section 6 is missing.
- "Should work", "looks right", "theoretically fine", and "compiles" are not completion states.
- If proof is impossible, declare UNAVAILABLE/BLOCKED (section 7) — never PASS. A written user waiver may close a FAIL as FAIL-WAIVED (section 7). A machine-untestable dimension may stay PENDING USER and close as PASS-BY-USER on user approval (section 7). These three — `FAIL-WAIVED`, `PENDING USER`, `PASS-BY-USER` — are the only non-machine-evidence exits; none of them is PASS.
- Evidence must come from the working tree and the change commit named in the report (section 3, `Change ref`); stale artifacts are invalid.
- This skill gates only work with a runtime surface or a design deliverable. For that work its minimum evidence set (one positive + one reverse) replaces, not stacks on, any lighter check. Work with no runtime surface is out of scope and this skill yields entirely. It does not override a delivery the user has already approved as minimal.

## 2. Evidence levels

Three levels in strict order: `Claim` (verbal or reasoning, zero evidence) < `Artifact` (a real raw artifact file from this task's surface) < `Artifact + reverse case`. The gate accepts only the last two; which one an item needs is set by the selected profile's gate items, not by a global rule. A `Claim` never supports PASS, and no item may be labeled above what it actually is.

## 3. Binding / 任务绑定

- At the top of `report.md`, quote verbatim the sentence from the user's request that defines the acceptance target — an instruction such as "change X to Y and prove it" counts; it need not state that the work is done. Label it `Acceptance target (user verbatim)`. Only if the request defines no acceptance target at all (it never says what "done" must look like), say so in one line, ask the user to state one, and stop — there is nothing to gate. The evidence level `Claim` in section 2 is a separate concept and keeps its name.
- `Change ref` (report header) = the commit that contains the change under test — not the commit that adds this report, and not necessarily HEAD. Without git, use `sha256 of changed files + file list` instead of a hash. After the report is committed HEAD moves forward; that is normal, and the verifier judges by `Change ref`, not by HEAD.
- `Working tree` (report header) is free text, not a two-value enum, e.g. `tracked clean; .proof/ untracked`.
- Declare the files / functions / routes / components this change touched, taken from the current diff.
- Every selected profile must have at least one evidence item that lands on this diff (executes or inspects a touched path). Evidence that touches nothing in the diff = FAIL, even if all artifacts exist.
- A DESIGN baseline must have an external source (section 6, proof-profiles.md); an untraceable baseline is a `Claim` and fails its gate item.

## 4. Select proof profile(s)

Pick the profile whose one-line test best fits the user's acceptance-target sentence; a task can be DESIGN and FEATURE at once and must then satisfy both. If no profile matches, say so in one line and stop — do not force a profile onto a change with no runtime surface.

| Profile | One-line test | Detail |
|---------|---------------|--------|
| DESIGN | You produced a spec, layout, interaction, architecture, or contract that must be shown implemented, not just proposed. | references/proof-profiles.md |
| FEATURE | You changed runtime behavior and must show it works and that bad input is rejected. | references/proof-profiles.md |
| DATAFLOW | A value crosses multiple stages (entry, transform, persistence, exit) and each hop must be shown. | references/proof-profiles.md |

- "Did my design get implemented" -> DESIGN. "Does this work" -> FEATURE. "Where did the data go / is it persisted" -> DATAFLOW.

## 5. Execution flow

Run in order. Do not skip or reorder.

1. Create `.proof/<task-name>/` in the repo (short kebab-case name). An artifact is not proof until it is a file here.
2. Write 3-7 acceptance assertions in `report.md` BEFORE collecting evidence. Use the 8 columns `id | assertion | expected | pass criterion (checkable) | changed path (file:function/route) | level required | evidence file | depends on`. Ban "looks correct", "seems fine", "works as expected"; use checkable conditions like "HTTP 200 with body.field X = Y", "rect width = 120px", "invalid token returns 401".
   - `expected` is the predicted result filled BEFORE any evidence (e.g. `401 + BAD_CREDENTIALS`, `rect width 240px`); FEATURE/DATAFLOW must fill it on every row, DESIGN may write `n/a`. Record the registration time in the report header as `Expected registered (UTC): <time>` — preregistration is self-declared; no hash or on-disk ritual.
   - `expected` and `pass criterion` are two expressions of one condition (prediction vs decidable check). They must not conflict; a conflicting row must be corrected BEFORE collection. Status is decided solely by the `pass criterion` against `observed`. If `observed` meets the criterion but deviates from `expected`, fix the implementation to align with `expected` or mark the assertion FAIL — never rewrite `expected` to the observed value (section 8).
   - Fill `changed path` with the file/function/route the assertion exercises; write `n/a` only for DESIGN rows that execute no code path. At least one assertion must execute a code path changed in this diff and name it; an assertion on an untouched path does not bind. FEATURE/DATAFLOW must have at least one non-`n/a` `changed path` cell; DESIGN may use `n/a`.
   - `depends on` = comma-separated prerequisite ids (empty if none), collected in topological order. A prerequisite counts as satisfied only when its status is `PASS` or `PASS-BY-USER`; if it is anything else, the downstream row is `NOT RUN` (section 7) and any `NOT RUN` makes the gate FAIL. The `depends on` graph must be acyclic — a cycle is FAIL. A `USER-JUDGMENT` row is a leaf: no row may list a `USER-JUDGMENT` id in `depends on`.
3. Drive the real surface with commands actually available on this machine (e.g. `npm run dev` to start, `curl -i -X POST http://localhost:3000/login -d '{"user":"a","pass":"wrong"}'` for API, a real browser + DevTools for UI, `tail -f` for logs). Save raw stdout/stderr/response/screenshot to numbered files (section 11). `raw` = the complete output as captured, not summarized, excerpted, or reordered; desensitization is a one-time transform applied at capture time, so it does not break "raw". Replace tokens / passwords / keys with `***` in the saved file, and record in the evidence index and beside each pasted raw block `redacted: <field name> (N occurrence(s))` plus the file's sha256, so a reviewer can confirm no post-capture edit. Never desensitize status codes, error codes, or any value an assertion depends on. Any `<启动命令>` / `<截图工具>`-style placeholder left in the report = FAIL; replace it with the exact command you ran.
4. Reverse case FIRST. Define "one changed behavior" as each added or modified branch in the diff (an if/else, guard, validation, or new route); list every one in the report and give each a row in the assertion table. A boundary case is decidable: the same input is accepted (or behaves differently) on the pre-change implementation and rejected (or behaves correctly) after the change. Capture the pre-change baseline by reconstructing the original — `git stash`, a worktree/checkout of the pre-change commit, or a saved copy of the original file — state which in the report, run the exact same command on it, and save the result as `00-pre-change.log` (section 11). This "show it would fail before the change" stage is the reverse-case baseline, never a terminal-FAIL assertion row (section 9). Then, for each changed behavior, run one reverse case (wrong input, missing permission, boundary value, removed precondition) and record that it fails the expected way. A bad case that also failed before the change does not count. If the case is accepted after the change, the test is not on the real path; fix and re-collect.
5. Dataflow: before collecting, write one line of expected transformation in `report.md` (input shape -> output shape) and reference it at every hop. Then capture one real sample per hop — entry -> intermediate -> persistence -> exit — with the same correlating id. For persistence, paste the real read query and its raw return; re-printing the value you wrote is not a snapshot. Also capture the pre-change baseline for the reverse case per step 4 (`00-pre-change.log`): it must show the rejected value reaching exit before the change.
6. DESIGN observed values must come from mechanically captured sources (computed style JSON, `getBoundingClientRect`, DOM `textContent`, CDP output) saved as files; do not read numbers off a screenshot by eye. The baseline must give a numeric tolerance (per side <=2px, per channel <=8); exceeding it = FAIL. A screenshot is human-eye review only, never the numeric source.
7. Write the report from references/report-template.md; copy it, do not invent a format. Keep only the sections relevant to the selected profile(s) and delete inapplicable sections in full — deleting them does not violate "copy it, do not invent a format".
8. Gate judgment (section 6): PASS only if every required item exists at the required level, every non-`USER-JUDGMENT` assertion is `PASS`/`PASS-BY-USER`, at least one assertion carries a machine verdict, and there is no `depends on` cycle; otherwise FAIL, UNAVAILABLE/BLOCKED, or PENDING USER (section 7). `Gate` and `Result` use the same enum and must be identical.

## 6. Hard gate (missing any one item = FAIL)

"Done" requires every box ticked. A missing file, missing reverse case, mock on the real path, or evidence off the diff is FAIL regardless of narrative.

- Completeness (no unknown items): the report states the assertion total N and lists a status for each of the N assertions. The only legal statuses are `PASS | FAIL | NOT RUN | UNAVAILABLE | BLOCKED | USER-JUDGMENT | PASS-BY-USER`. An empty status, a status outside this set, or a listed count that differs from N is FAIL. PASS requires every non-`USER-JUDGMENT` row to be `PASS`/`PASS-BY-USER` and no `FAIL`/`NOT RUN`/`UNAVAILABLE`/`BLOCKED`.
- `USER-JUDGMENT` is legal only for a dimension with NO decidable machine criterion. If a machine can judge the row, or has judged it and the condition does not hold, its status is that machine verdict (`PASS`/`FAIL`) — never `USER-JUDGMENT`. Anything a machine can measure must be its own row with a machine verdict. The assertion bound to this diff (section 3) may never be `USER-JUDGMENT`. A report whose every assertion is `USER-JUDGMENT` has a vacuously true PASS condition and is FAIL: at least one row must carry a machine verdict. Machine-tested and not meeting the criterion = FAIL, not `USER-JUDGMENT`.
- `depends on` is a DAG: a cycle is FAIL. A prerequisite is satisfied only by `PASS` or `PASS-BY-USER`; no row may depend on a `USER-JUDGMENT` row, so such rows are leaves.
- Global: binding holds (section 3), at least one assertion binds to the diff (section 5 step 2); a `USER-JUDGMENT` row never counts as PASS and never blocks another item's PASS.

| Profile | Minimum evidence set — all required |
|---------|-------------------------------------|
| DESIGN | (a) baseline artifact with an external source: pre-existing design file + creating commit, or the user's verbatim message containing/approving it, or a spec table landed as a baseline file before any implementation file existed, with the fixed meta block (source_type, source_quote_or_path, captured_at_utc, sha256, baseline_method) filled at the moment of landing; reverse-engineering values from the implementation into the baseline is banned; (b) real render screenshot at the change commit; (c) comparison of size, color, spacing, text, state for every in-scope element (scope = every element named in the design deliverable; list excluded elements and why), each row citing baseline value and a mechanically-sourced observed value, with numeric tolerance (<=2px per side, <=8 per channel) stated in the baseline; (d) one reverse item with a value ON the tolerance boundary (e.g. 243px for a 240px spec at +/-2), shown absent/mismatching via raw output; (e) spec gaps declared explicitly: Interpretation (baseline reading written before implementation, adds position/mapping only, never contradicts a user value), Excluded (no baseline value exists, written verbatim), UNAVAILABLE (value exists but unmeasurable here) — Excluded and UNAVAILABLE in separate report sections, no silent omission; (f) >=1 evidence item on the diff. |
| FEATURE | (a) one real driven I/O transcript that executes a changed code path at the change commit; (b) one reverse case per changed behavior, its invalid input on the decidable boundary (accepted/different before the change, rejected/correct after), backed by a pre-change baseline `00-pre-change.log` and raw output showing correct rejection — cases that also failed before the change do not count; (c) exact command/action and change ref recorded; (d) every assertion mapped to a file with a filled `changed path`, and >=1 assertion executes the changed path and names the changed file/function/route; (e) no mock/stub substituting for the chain; (f) >=1 evidence item on the diff. |
| DATAFLOW | (0) expected transformation line (input shape -> output shape) written before collection and referenced at each hop; (a) one snapshot per hop (entry, intermediate, persistence, exit) with the same correlation id; (b) persistence snapshot pastes the real read query + raw return from the store, not a re-print of the written value (independent item); (c) values consistent across hops; (d) reverse case showing a rejected value does not reach exit, backed by a pre-change baseline `00-pre-change.log` where the value reached exit before the change; (e) hop-to-file map; (f) >=1 evidence item on the diff. |

## 7. When verification is impossible / waiver

- UNAVAILABLE: the means to verify do not exist here (no browser, credentials, or target service).
- BLOCKED: verification exists but a concrete obstacle prevents it (service down, permission denied, missing dependency).
- NOT RUN: the assertion was not executed because its `depends on` prerequisite was not `PASS`/`PASS-BY-USER`. In the assertion table write exactly `NOT RUN — prerequisite <id> not PASS; not attempted; no evidence file`. Collect in dependency topological order. This is different from UNAVAILABLE (means do not exist) — never record UNAVAILABLE in place of NOT RUN. Any NOT RUN makes the whole gate FAIL.
- Four-line declaration (`Reason: <one concrete sentence>`, `Tried: <tools/commands + raw failure output>`, `Excluded scope: <assertions/profiles not verified>`, `Remaining risk: <what could still be broken>`) applies ONLY to UNAVAILABLE and BLOCKED. NOT RUN gets no four-line declaration. None of these is PASS and none satisfies a gate item.
- USER-JUDGMENT: a dimension with NO decidable machine criterion (intent fit, visual appeal, interaction feel, copy tone). Hard constraints (section 6): machine-judgeable rows are `PASS`/`FAIL`, never `USER-JUDGMENT`; machine-measurable parts are separate machine-judged rows; the diff-binding assertion is never `USER-JUDGMENT`; at least one row must be machine-judged. The row states what to ask the user (one sentence), which parts the machine already measured, and why the machine cannot judge it. It never enters the machine gate: it neither blocks another item's PASS nor counts as PASS. Machine-tested but not meeting the criterion is FAIL, not `USER-JUDGMENT`.
- PASS-BY-USER: after the user reviews and approves, change the row to `PASS-BY-USER` and attach the user's verbatim words + date. If the user rejects, the row turns FAIL and follows section 9 (failure closure) — never FAIL-WAIVED at that point. PASS-BY-USER is not FAIL-WAIVED: the latter accepts a known risk, the former confirms a machine-untestable part; they are not interchangeable.
- User rejection closure: rejection -> row FAIL -> section 9. If after 3 rounds still unresolved, the only exit is a written waiver: `Result: FAIL-WAIVED` with `waived items: <assertion ids> — that row is a rejected user-judgment item`. This is risk acceptance and may never be recorded as PASS-BY-USER.
- Result (identical to `Gate`) takes one of `PASS | FAIL | UNAVAILABLE | BLOCKED | PENDING USER | FAIL-WAIVED`:
  - `FAIL` covers any FAIL row or any NOT RUN row; list the ids of NOT RUN rows.
  - `UNAVAILABLE`/`BLOCKED` is allowed only when there is no NOT RUN row and every undecided row is UNAVAILABLE/BLOCKED. If any NOT RUN row exists, Result is `FAIL`.
  - With `USER-JUDGMENT` rows outstanding the Result is `PENDING USER` plus a separate line `machine part: PASS` (write the machine verdict; never a compound literal such as "PASS（机器部分）/ PENDING USER"). No nudge or deadline applies.
  - `PENDING USER` and `FAIL-WAIVED` are mutually exclusive: while a USER-JUDGMENT row is undecided the Result stays PENDING USER; only after that row is resolved (rejected -> failure closure -> written waiver) may it become FAIL-WAIVED.
- FAIL-WAIVED: only after the user accepts the risk in writing. Set `Result: FAIL-WAIVED` and add three lines: `waived by: <user verbatim + date>`, `waived items: <assertion ids>`, `standing risk: <one sentence>`. Without a written waiver the report stays FAIL; this exit exists so the gate cannot deadlock acceptance.

## 8. Anti-cheat red lines

Presence of any one = FAIL. Each detection signal is decidable by a second agent.

| Banned act | Detection signal |
|-----------|------------------|
| "Verified" with no raw output | Report claims pass but the cited file is missing, empty, or prose instead of command/screenshot output. |
| Changed tests to make them green | The round log's `old criterion (verbatim)` column is missing, or a pass criterion was changed without its original text recorded there. |
| `expected` rewritten after seeing results | `expected` contradicts its own `pass criterion`, or some assertion was once FAIL (round log) while the final table shows `expected` == `observed` on every row with no round-log explanation. |
| Mock stands in for the real chain | The transcript shows no sign of a real service or renderer: no listening-port log, no real SQL, no real render process. |
| Screenshot from old commit or other branch | The recorded change ref does not point to the commit containing this change, or the working-tree diff does not match the evidence path. |
| Pasted code instead of run results | Evidence block contains source code, not stdout/stderr/response/screenshot. |
| "Should work / theoretically fine / looks right" | Pass criterion is subjective, has no checkable condition, or has no evidence file. |
| Cherry-picked lucky run | Only success cases exist; no reverse case for a changed behavior. |

## 9. Failure closure

- On FAIL, repair implementation or evidence collection, then re-run from step 3. Maximum 3 rounds.
- Each round must ADD new evidence (a new raw file with a fresh number, listed under the report's `## Re-run evidence` section, and a new assertion result). Relabeling old files or rewriting prose is not a round.
- Round log: `round N | what changed | new evidence file | old criterion (verbatim) | re-gate result`. If no pass criterion changed, write `n/a` in that column. A first-round PASS leaves this table empty.
- The final assertion status table takes the verdict of the LATEST round for each row. Superseded results appear only in `Failure rounds` / `Re-run evidence` as `A2: FAIL -> PASS`, never in the final status table.
- `N` is the number of assertion ids in the final table, not the number of result events across rounds. Do not add or remove assertion rows across rounds; changing a criterion must record its original text verbatim in the round log's `old criterion (verbatim)` column. Exception: a task expansion may add assertions — record `added <id>` in the round log and update N.
- The "prove it would fail now" stage is the reverse-case baseline (`00-pre-change.log`, section 5 step 4), never a terminal-FAIL assertion row.
- After 3 rounds still FAIL: stop and report a blocker with the failing assertion id, last raw output, and what remains unverified. Only a written waiver (section 7, `Result: FAIL-WAIVED`) may close it otherwise.

## 10. Report and minimal example

Full template: references/report-template.md. Copy it; do not invent a format.

Minimal PASS example (`report.md` body; abridged — a submission must be filled in full per report-template.md):

```
Gate: PASS | Profile: FEATURE | Change ref: 4f1c9a2 (commit containing this change; report commit is separate)
Result: PASS
Acceptance target (user verbatim): "change wrong-password login to return 401 and prove it to me"
Expected registered (UTC): 2026-11-16T10:10Z
Assertion total N: 2
Working tree: tracked clean; .proof/ untracked
Touched: src/routes/login.ts (login handler)
Changed behaviors: src/routes/login.ts login handler — new BAD_CREDENTIALS guard returns 401 (before: 200) | baseline method: git stash

| id | assertion | expected | pass criterion (checkable) | changed path | level required | evidence file | depends on |
|----|-----------|----------|---------------------------|--------------|----------------|---------------|------------|
| A1 | valid creds -> 200 + token | 200 + user="a" | valid POST /login returns 200 and user="a" | src/routes/login.ts (login handler) | Artifact | 02-run.log | |
| A2 | wrong password rejected | 401 + BAD_CREDENTIALS | wrong POST /login returns 401 and code="BAD_CREDENTIALS" | src/routes/login.ts (login handler) | Artifact + reverse | 00-pre-change.log, 03-negative-case.log | |

Assertion status: A1: PASS | A2: PASS
$ npm run dev
$ curl -i -X POST http://localhost:3000/login -d '{"user":"a","pass":"wrong"}'
HTTP/1.1 401 Unauthorized
{"code":"BAD_CREDENTIALS"}
Evidence: .proof/login-401/00-pre-change.log, .proof/login-401/02-run.log, .proof/login-401/03-negative-case.log
```

## 11. `.proof/` directory spec

Location: repo root `.proof/<task-name>/`, kebab-case. Never place proof outside it. Standard names (omit any that do not apply):

- `00-pre-change.log` — pre-change baseline for the reverse case (FEATURE/DATAFLOW): the same command run on the original implementation.
- `01-design-baseline.<ext>` — DESIGN only.
- `02-run.log` — real positive run raw I/O.
- `03-negative-case.log` — reverse case raw output.
- `04-flow-<stage>.log` — one per DATAFLOW hop.
- `NN-screenshot.<ext>` — screenshots.
- `report.md` — the report.

Numbers follow actual execution order and may skip (FEATURE has no 01, so its first file is 00). A re-run after repair gets a fresh, higher number and a row under the report's `## Re-run evidence` section; never reuse a cited number. Do not rename or overwrite any file already cited in the report — that breaks a second agent's references. Raw artifacts are immutable once cited; desensitize secrets at capture time per step 3. The raw evidence directory may be gitignored; `report.md` should be committed so the proof is reviewable. Tell the user; do not edit their `.gitignore` yourself.
