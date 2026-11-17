# Proof Report Template / 证明报告模板

Copy this file into `.proof/<task-name>/report.md` and fill every field. Do not leave placeholders in a submitted report; an unfilled field is a FAIL item. Replace any command placeholder with the exact command you ran on this machine — a report still containing `<启动命令>` / `<截图工具>`-style placeholders = FAIL.

---

## Template / 模板

```markdown
# Proof Report: <task-name> / 证明报告：<任务名>

- Gate / 门禁: <PASS | FAIL | UNAVAILABLE | BLOCKED | PENDING USER | FAIL-WAIVED>  (Result / 结论 below uses this same enum and must be identical)
- Profile(s) / 证明类型: <DESIGN | FEATURE | DATAFLOW | combinations>
- Expected registered (UTC) / 预期登记时间: <time>  (self-declared preregistration time; no hash/on-disk ritual)
- Change ref: <commit hash containing this change | sha256 of changed files + file list>  (the change commit, NOT the report commit and NOT necessarily HEAD; without git use the sha256 form. After this report is committed HEAD advances — normal; verifiers judge by Change ref.)
  - no-git fill example: `sha256: 9f2a...c7d1 (sha256sum of the concatenated changed files) | files: src/theme.css, src/Button.tsx` — paste the real `shasum -a 256` / `sha256sum` output and the exact file list, not a placeholder.
- Working tree: <free text, e.g. `tracked clean; .proof/ untracked`>
- Task: <one-line description of the change>
- Acceptance target (user verbatim) / 验收目标（用户原话）: "<the exact sentence from the user's request that defines the acceptance target; an instruction counts>"
- Changed behaviors / 改动行为: <one per added/modified branch in the diff -> assertion id>; baseline method: <git stash | pre-change commit worktree/checkout | saved copy of original file>; same command saved in 00-pre-change.log
- Touched paths / 本次改动: <files / functions / routes / components changed in this diff>
- Evidence directory / 证据目录: .proof/<task-name>/
- Assertion total / 断言总数 N: <N> (state N; list a status for each of the N assertions under Gate judgment; see section 6)

## Acceptance assertions / 验收断言

| id | assertion | expected | pass criterion (checkable) | changed path (file:function/route) | level required | evidence file | depends on |
|----|-----------|----------|---------------------------|------------------------------------|----------------|---------------|------------|
| A1 | <what must hold> | <predicted result, e.g. 401 + BAD_CREDENTIALS; n/a for DESIGN> | <condition with concrete values> | <file/function/route exercised, or n/a for DESIGN> | <Artifact or Artifact+reverse> | <file in .proof/> | <prerequisite id(s), comma-separated, or empty> |
| A2 | ... | ... | ... | ... | ... | ... | ... |
<!-- NOT RUN example: | A3 | <downstream check> | <predicted> | <condition> | <file/function/route> | <level> | n/a (not collected) | A2 | --- if A2 is not PASS/PASS-BY-USER, write in A3's status exactly: NOT RUN — prerequisite A2 not PASS; not attempted; no evidence file. No evidence is collected; never record UNAVAILABLE here; USER-JUDGMENT rows are leaves and cannot be prerequisites. -->

(add 3-7 assertions; `expected` is filled BEFORE collecting evidence — FEATURE/DATAFLOW every row, DESIGN may use `n/a` — and `expected` and `pass criterion` are two expressions of one condition: fix any conflict BEFORE collection, decide status solely by `pass criterion` against `observed`, and if observed passes but deviates from `expected`, fix the implementation or mark FAIL — never rewrite `expected`. No subjective criteria; at least one assertion executes a changed code path and names the file/function/route; FEATURE/DATAFLOW: at least one non-n/a changed path. Collect in `depends on` topological order: a prerequisite is satisfied only by `PASS`/`PASS-BY-USER`, otherwise the downstream row is `NOT RUN` with no evidence; the graph must be acyclic (cycle = FAIL) and `USER-JUDGMENT` rows are leaves. Any NOT RUN = FAIL.)

## Evidence index / 证据清单

(One row per numbered `NN` file, in increasing number order; omit items that do not apply. Number by actual execution order; gaps are allowed (FEATURE has no 01). Redaction and sha256 are separate columns: put `redacted: <field> (N occurrence(s))` or `n/a` in `redaction`, and the file's sha256 (or `n/a`) in `sha256`.)

| file | level | what it captures | captured at (exact command/action + time) | redaction | sha256 |
|------|-------|------------------|-------------------------------------------|-----------|--------|
| 00-pre-change.log | Artifact | pre-change baseline for the reverse case | <same command on original + time> | <n/a, or redacted: <field> (N occurrence(s))> | <hash> |
| 02-run.log | Artifact | real positive run raw I/O | <exact command + time> | <n/a, or redacted: <field> (N)> | <hash> |
| 03-negative-case.log | Artifact + reverse | reverse case raw output | <exact command + time> | <n/a, or redacted: <field> (N)> | <hash> |

Paste the raw text of each key artifact below (verbatim — not paraphrased, excerpted, or reordered). Desensitization is a one-time transform at capture time: replace tokens/passwords/keys with `***` and record `redacted: <field> (N occurrence(s))` plus the file's sha256 (also in the evidence index). Never desensitize status codes, error codes, or values an assertion depends on. For screenshots, state the file path, viewport, and route, and describe what is visible (human-eye review only, not a numeric source).

### Raw output: <NN-file>
```
<paste exact stdout/stderr/response here; one block per cited NN file>
```

## Re-run evidence / 回修证据

Final status takes the latest round's verdict per row; superseded results live only here and in Failure rounds as `A2: FAIL -> PASS`, never in the final status table. N = number of assertion ids in the final table, not the count of result events.
| file | round | new assertion result |
|------|-------|----------------------|
| <NN-...> | <N> | <assertion id: FAIL -> PASS> |

## Profile-specific section / 分项证明

DESIGN: state the baseline's external source and paste its fixed meta block (`source_type`, `source_quote_or_path`, `captured_at_utc`, `sha256`, `baseline_method`). Embed the baseline-to-render comparison table (dimension | baseline value | observed value | source files | match?), with observed values from computed style JSON / `getBoundingClientRect` / DOM `textContent` / CDP output files, the MEASURED viewport (innerWidth/innerHeight), and tolerance <=2px per side, <=8 per channel. For every incomplete spec, declare the disposition explicitly: `Interpretation` (written in baseline before implementation, adds position/mapping only, never contradicts a given value), `Excluded` (no baseline value exists), or `UNAVAILABLE` (baseline value exists but unmeasurable here). Scope = every element named in the design deliverable. Keep Excluded and UNAVAILABLE as the two separate blocks below.

Excluded (spec not given / 规格未给) — "no baseline value exists":
| element | dimension | declaration |
|---------|-----------|-------------|
| <name> | <dim> | no baseline value exists |

UNAVAILABLE (cannot measure here / 本机测不了) — baseline value DOES exist:
| element | dimension | baseline value | reason (tried + raw failure) |
|---------|-----------|----------------|------------------------------|
| <name> | <dim> | <value> | <...> |

DESIGN reverse item (dedicated fields):
- method / 方法: <real-render absence probe | altered fixture>
- target / 目标: <baseline value or absent value under test>
- boundary value / 边界值: <e.g. 243px for a 240px spec at +/-2>
- raw evidence file / 原始证据文件: <NN-file>
- result / 结果: <mismatch detected: baseline X vs observed Y>

FEATURE: state the positive path command and one reverse case per changed behavior; quote the `00-pre-change.log` baseline plus both outputs; name the changed file/function/route exercised (also in the assertion table's `changed path` cell) and the baseline method used; confirm no mock/stub was used.

DATAFLOW: write the expected transformation line (input shape -> output shape) here; embed the hop table (hop | correlation id | snapshot file | value) for entry, intermediate, persistence, exit; for persistence paste the real read query and its raw return (not a re-print of the written value); include the reverse case showing a rejected value did not reach exit and the `00-pre-change.log` baseline showing it reached exit before the change.

## Gate judgment / 门禁判定

- [ ] All gate items for each selected profile are present (see the skill's proof-profiles.md)
- [ ] Binding: acceptance target quoted verbatim, touched paths declared, >=1 evidence item per profile on this diff
- [ ] Change ref names the change commit (not the report commit); working tree is free text; `changed path` filled for FEATURE/DATAFLOW
- [ ] Every assertion has a checkable criterion, a `changed path`, and an evidence file; >=1 assertion executes a changed path and names the file/function/route
- [ ] At least one real driven I/O transcript at the change commit (Change ref)
- [ ] One reverse case per changed behavior on the decidable boundary (FEATURE/DATAFLOW, backed by `00-pre-change.log`) or a detectable mismatch (DESIGN)
- [ ] No anti-cheat red line triggered (SKILL.md section 8)
- [ ] No `Claim`-level item is the sole basis for PASS
- [ ] Assertion total N stated; each of N assertions has a status ∈ PASS | FAIL | NOT RUN | UNAVAILABLE | BLOCKED | USER-JUDGMENT | PASS-BY-USER; no empty/outside value; listed count = N (section 6). PASS = all non-USER-JUDGMENT rows PASS/PASS-BY-USER, no FAIL/NOT RUN/UNAVAILABLE/BLOCKED, >=1 machine-judged row (all-UJ = FAIL), acyclic `depends on` with USER-JUDGMENT rows as leaves.
- [ ] `expected` preregistered (`Expected registered (UTC)` in header, DESIGN n/a allowed), never rewritten to observed; `expected`/`pass criterion` conflict fixed before collection, status by criterion vs observed; NOT RUN not relabeled UNAVAILABLE; collected in `depends on` topological order

Assertion status / 断言状态 (one entry per assertion, N total; enum: PASS | FAIL | NOT RUN | UNAVAILABLE | BLOCKED | USER-JUDGMENT | PASS-BY-USER; empty/outside = FAIL):
A1: <status> | A2: <status> | ... (one entry per assertion)

Status summary / 状态汇总 (count by status; sum = N):
| status | count |
|--------|-------|
| PASS | <n> |
| FAIL | <n> |
| NOT RUN | <n> |
| UNAVAILABLE | <n> |
| BLOCKED | <n> |
| USER-JUDGMENT | <n> |
| PASS-BY-USER | <n> |

Result: <PASS | FAIL | UNAVAILABLE | BLOCKED | PENDING USER | FAIL-WAIVED>  (identical to Gate above)
If FAIL: list failing assertion ids (including every NOT RUN id) and the exact missing/invalid item. Any FAIL row or any NOT RUN row -> Result FAIL.
If UNAVAILABLE/BLOCKED: allowed only when there is no NOT RUN row and every undecided row is UNAVAILABLE/BLOCKED; otherwise Result is FAIL.
If PENDING USER: list the USER-JUDGMENT ids and add a separate line `machine part: PASS` (write the machine verdict; never a compound literal such as "PASS（机器部分）/ PENDING USER"). Not FAIL, no deadline.
PENDING USER and FAIL-WAIVED are mutually exclusive: undecided USER-JUDGMENT -> PENDING USER; only after resolution (rejection -> closure -> written waiver) may Result become FAIL-WAIVED.

If FAIL-WAIVED (written user acceptance required; only after 3 unresolved rounds on a rejected user-judgment row):
waived by: <user verbatim + date>
waived items: <assertion ids> — that row is a rejected user-judgment item (risk acceptance, never PASS-BY-USER)
standing risk: <one sentence>

## Failure rounds / 回修轮次

Final status takes the latest round per row; superseded results appear here only as `A2: FAIL -> PASS`. Do not add/remove rows across rounds; record any criterion change verbatim in `old criterion (verbatim)`; a task expansion logs `added <id>` and updates N.
| round | what changed | new evidence file | old criterion (verbatim) | re-gate result |
|-------|--------------|-------------------|--------------------------|----------------|
| 1 | <...> | <...> | <original criterion, or n/a if unchanged> | <FAIL/PASS> |

## UNAVAILABLE / BLOCKED declarations / 无法验证声明

(One block per UNAVAILABLE/BLOCKED item. Never label these PASS. NOT RUN gets no four-line declaration — it is recorded only in the assertion table as `NOT RUN — prerequisite <id> not PASS; not attempted; no evidence file`; never write UNAVAILABLE for it.)

- Item / 条目: <assertion id or gate item>
- Status / 状态: <UNAVAILABLE | BLOCKED>
- Reason / 原因: <one concrete sentence>
- Tried / 已尝试: <tools/commands and their raw failure output>
- Excluded scope / 已排除范围: <what could not be verified>
- Remaining risk / 剩余风险: <what could still be broken>

## USER-JUDGMENT / PASS-BY-USER / 用户判断项

(Machine-untestable dimensions: intent fit, visual appeal, interaction feel, copy tone. Only legal where no decidable machine criterion exists: machine-judgeable rows are PASS/FAIL, machine-measurable parts are separate machine rows, the diff-binding assertion is never USER-JUDGMENT, and >=1 row must be machine-judged (all-UJ = FAIL). USER-JUDGMENT rows are leaves — no `depends on` may point to them. These rows never enter the machine gate; not FAIL, no nudge or timeout.)
- id / 断言: <id> | status / 状态: <USER-JUDGMENT | PASS-BY-USER>
- Ask the user (one sentence) / 请用户判断: <...> | machine already measured / 机器已测部分: <...> | why machine cannot judge / 机器判不了的原因: <...>
- User verbatim + date / 用户原话 + 日期: <required only for PASS-BY-USER>
- If not approved / 用户不认可: row -> FAIL, follow section 9 closure; not FAIL-WAIVED yet. If still unresolved after 3 rounds, only a written waiver may set `Result: FAIL-WAIVED` with `waived items` noting the rejected user-judgment row — risk acceptance, never PASS-BY-USER; PENDING USER and FAIL-WAIVED are mutually exclusive.

## Gitignore notice / 忽略提示

The raw evidence directory may be gitignored; `report.md` should be committed so the proof is reviewable. Add `.proof/` to `.gitignore` only if the user wants the raw artifacts excluded. (Do not edit `.gitignore` on the user's behalf.)
```

---

## Filled example / 填写示例

```markdown
# Proof Report: login-401 / 证明报告：登录-401

- Gate / 门禁: PASS
- Profile(s) / 证明类型: FEATURE
- Result: PASS  (identical to Gate)
- Expected registered (UTC) / 预期登记时间: 2026-11-16T10:10Z
- Change ref: 4f1c9a2 (commit containing this change; report commit is separate)
- Working tree: tracked clean; .proof/ untracked
- Task: Fix wrong-password login to return 401 instead of 200.
- Acceptance target (user verbatim) / 验收目标（用户原话）: "change wrong-password login to return 401 and prove it to me"
- Changed behaviors / 改动行为: login handler new BAD_CREDENTIALS guard -> A2; baseline method: git stash; same command saved in 00-pre-change.log
- Touched paths / 本次改动: src/routes/login.ts (login handler)
- Evidence directory / 证据目录: .proof/login-401/
- Assertion total / 断言总数 N: 2

## Acceptance assertions / 验收断言

| id | assertion | expected | pass criterion (checkable) | changed path (file:function/route) | level required | evidence file | depends on |
|----|-----------|----------|---------------------------|------------------------------------|----------------|---------------|------------|
| A1 | valid credentials log in | 200 + user="a" | POST /login valid returns HTTP 200 and body.user = "a" | src/routes/login.ts (login handler) | Artifact | 02-run.log | |
| A2 | wrong password rejected | 401 + BAD_CREDENTIALS | POST /login wrong password returns HTTP 401 and body.code = "BAD_CREDENTIALS" | src/routes/login.ts (login handler) | Artifact + reverse | 00-pre-change.log, 03-negative-case.log | |

## Evidence index / 证据清单

| file | level | what it captures | captured at (exact command/action + time) | redaction | sha256 |
|------|-------|------------------|-------------------------------------------|-----------|--------|
| 00-pre-change.log | Artifact | pre-change baseline: wrong password returned HTTP 200 | `curl -i -X POST http://localhost:3000/login -H 'Content-Type: application/json' -d '{"user":"a","pass":"wrong"}'` on git-stashed original at 2026-11-16T10:11Z | n/a | 1b3c... |
| 02-run.log | Artifact | real positive login on changed handler | `npm run dev`, then `curl -i -X POST http://localhost:3000/login -H 'Content-Type: application/json' -d '{"user":"a","pass":"correct"}'` at 2026-11-16T10:12Z | redacted: token (1 occurrence) | 9f2a... |
| 03-negative-case.log | Artifact + reverse | reverse wrong-password case on the changed handler | `curl -i -X POST http://localhost:3000/login -H 'Content-Type: application/json' -d '{"user":"a","pass":"wrong"}'` at 2026-11-16T10:13Z | n/a | c7d1... |

### Raw output: 00-pre-change.log
```
$ curl -i -X POST http://localhost:3000/login -H 'Content-Type: application/json' -d '{"user":"a","pass":"wrong"}'
HTTP/1.1 200 OK
{"token":"***","user":"a"}
```
(baseline on git-stashed original: wrong password returned 200; no redaction; sha256: 1b3c...)

### Raw output: 02-run.log
```
$ npm run dev
> app@1.0.0 dev
> node server.js
listening on http://localhost:3000
$ curl -i -X POST http://localhost:3000/login -H 'Content-Type: application/json' -d '{"user":"a","pass":"correct"}'
HTTP/1.1 200 OK
{"token":"***","user":"a"}
```
(redacted: token (1 occurrence); sha256: 9f2a...; status code and asserted user value left intact)

### Raw output: 03-negative-case.log
```
$ curl -i -X POST http://localhost:3000/login -H 'Content-Type: application/json' -d '{"user":"a","pass":"wrong"}'
HTTP/1.1 401 Unauthorized
{"code":"BAD_CREDENTIALS"}
```
(no redaction; sha256: c7d1...)

## Profile-specific section / 分项证明

FEATURE: positive path `curl -i -X POST http://localhost:3000/login ...` exercised src/routes/login.ts (changed path in A1/A2) on the real service started with `npm run dev` at change ref 4f1c9a2; baseline obtained via git stash (00-pre-change.log shows wrong password returned 200 before the change); reverse case same handler with wrong password now returns 401. All outputs quoted above. No mock/stub used — listening-port log shown in 02-run.log.

## Gate judgment / 门禁判定

- [x] All FEATURE gate items present (see the skill's proof-profiles.md)
- [x] Binding: acceptance target quoted verbatim, touched paths declared, evidence on this diff
- [x] Change ref names the change commit (4f1c9a2); working tree is free text; changed path filled for A1/A2
- [x] Every assertion has a checkable criterion, a changed path, and evidence file; A1/A2 exercise the changed handler
- [x] Real driven I/O transcript at the change commit (Change ref)
- [x] Reverse case per changed behavior on the decidable boundary, backed by 00-pre-change.log
- [x] No anti-cheat red line triggered
- [x] No `Claim`-level item is the sole basis for PASS
- [x] Assertion total N = 2; statuses: A1 PASS | A2 PASS; summary: PASS 2, FAIL 0, NOT RUN 0, UNAVAILABLE 0, BLOCKED 0, USER-JUDGMENT 0, PASS-BY-USER 0; `expected` preregistered, never rewritten

Result: PASS

## Re-run evidence / 回修证据

(none — first-round PASS)

## Failure rounds / 回修轮次

| round | what changed | new evidence file | old criterion (verbatim) | re-gate result |
|-------|--------------|-------------------|--------------------------|----------------|
(none — first-round PASS)
```
