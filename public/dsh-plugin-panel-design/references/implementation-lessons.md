# 落地经验（原型 → 真实插件）

事实来源：`底稿/07-实现与发版前置.md`、`08-实现方案-blocky.md`、`09-实现验证.md`、`10-实现评审-oldfox.md`、`11-增量复核.md`，
以及 `dsh-feishu` 落地分支 `feat/panel-redesign-0280`（检查时 HEAD `74ccc71`）的 `src/client.js`、`test/client-redesign.test.mjs`。
行号以 2026-12-18 检查时为准；换插件时把 `fsr-*` 类名、slot key、脚本名替换成目标仓库的对应物。

> 原型只验证「看起来/看起来能点」；落地会撞仓库既有测试、宿主真实样式与真实几何、React 挂载与焦点、发版流水线。
> 下面每条都是这次真实踩到或评审抓到的。

---

## 1. 基线：先对齐 origin/main，再跑仓库的 link/prepare

- **坑**：本地 `main` 落后 `origin/main` 6 个提交（本地 `6748094` / 0.27.0 vs 远端 `a8b49cc` / 0.27.3），落后的提交里包含
  `fix(client): make the Feishu page readable in dark mode (#34)` 和 0.27.3 的发布；从本地 `main` 开分支会把深色修复回退掉，
  并且「仅 origin/main 有」的那条深色 token 锁（第 27 条）必红。
- **为什么**：原型阶段不关心分支基线；仓库的 `main` 只是本地上次停留的位置。
- **正确做法**：先 `git fetch`，用 `origin/main` 开新分支（或 worktree）；不动本地落后分支。
  构建/类型检查前先跑仓库的 link/prepare 脚本——本次是 `node scripts/link-dsh-closure.mjs`（`package.json` 的
  `prepare` 与 `precheck` 都会调它），否则 `tsc` 的类型图会出现第二份 cordis；`npm test` 的 `pretest` 自动 `npm run build`
  （`tsc` + `scripts/copy-client.mjs`），而单跑 `node --test test/client.test.mjs` 不会构建、读的是 `src/client.js` 不是 `lib/client.js`。
- **证据**：`底稿/07:6-10`、`底稿/08:421`、`底稿/08:409`；`底稿/09:40-43`、`底稿/11:25-27`。

## 2. 结构与测试锁死项共存：常驻挂载 + `hidden`

- **坑**：多 tab 面板若「只挂当前 tab」，现有断言「渲染树里 `role=switch` 的节点 ≥ 3 且同时有 true/false」
  （`test/client.test.mjs` 本地 `630-658` / origin/main 对应条）会红；switch、`Lark` 选项、升级 chip 三类断言都会失败，
  而且切 tab 会卸载行组件，未保存草稿丢失。
- **为什么**：底层测试用假 React 遍历的是**渲染树**（不管可见性），不是截图；原型只看视觉切 tab。
- **正确做法**：所有 tabpanel 常驻挂载，非激活加 `hidden` 属性；用 CSS `.fsr-page [hidden]{display:none!important}`
  保证移出 tab 序与可访问树（原代码 `src/client.js:515`，面板挂载 `src/client.js:2085-2115`）。
  现有测试文件**一条不改**（`git diff origin/main...HEAD -- test/client.test.mjs` 为空）；所有新断言放新文件
  `test/client-redesign.test.mjs`。现有测试的硬锁死项先列清再动代码（inject 精确数组、恰好 3 个 `ctx.effect`、
  组件同一性、`fsr-row` 精确类名、20 键 i18n、开关文案只能是「开/关」等）。
- **证据**：`底稿/08:67`、`08:76`、`08:351`、`08:409`；`底稿/09:46`；`底稿/10:54`；`底稿/11:43`。

## 3. 主题：纯 CSS 映射宿主 token，不 inject theme

- **坑**：加 `theme` 服务会破坏 `inject` 精确数组断言；加任何 `ctx.effect`（如订阅 `theme/change`）立即破坏「恰好 3 个 effect」；
  `useTheme` 标准 prop 在测试假 React 里不存在（只提供 `useState/useRef/useCallback/useMemo/useEffect`）。
  沿用原型 `data-theme` / `prefers-color-scheme` 会在「宿主强制浅色 + 系统深色」时误切。
- **为什么**：原型自己管理主题；真实插件的注入点、effect 数、React fake 能力都被测试锁死。
- **正确做法**：
  - 语义色全部 `var(--dsw-alias-*, fallback)` 映射宿主 token；暗色覆盖只写 `body[data-ds-dark-theme] .fsr-page{…}`
    （`src/client.js:501-509`）；不 `inject` `theme`、不加 effect。
  - 只有强调色族留在本地明/暗变量对（`--fsr-accent*` / `--fsr-focus`，`src/client.js:504-509` 暗色半边）。
    （这是 0.28.0 的做法；0.28.1 用户纠正后**整套设计 light/dark token 原样落地**，只借宿主明暗开关，见 §12。）
  - 三条被锁规则逐字沿用 origin/main，保持独立规则不合并：`.fsr-ok` / `.fsr-err` 用
    `color-mix(in srgb, var(--dsw-alias-state-*-primary, …) N%, var(--dsw-alias-label-primary, …))`
    （`src/client.js:679-680`）；不得出现 `--dsw-alias-border-secondary`。
  - 对比度不足（宿主 `label-tertiary` / `border-l3` 浅色偏淡）用 `color-mix` 向主文字色拉近，并给出实测数字：
    浅色 `--fsr-ink-3` = `label-tertiary` 80% + `label-primary` 20% → `rgb(106,110,116)`、5.13:1（`src/client.js:458`）；
    `--fsr-line-strong` = `border-l4` 60% + `label-primary` 40% → `rgb(134,135,137)`、3.59:1（`src/client.js:463`）；
    暗色覆盖恢复宿主 `label-tertiary` / `border-l3` 原值（`src/client.js:502-503`）。改前基线：`label-tertiary` ≈3.7:1、
    `border-l3` ≈1.4:1（原型 `#566673` ≥5.47:1、`#7F8F9C` ≈3.1:1）。
- **证据**：`底稿/08:190-236`；`底稿/09:23-27`、`09:68`；commit `ea546e8` 提交说明。

## 4. 吸顶让位：scroll root 是容器的祖先，容器查询管不到根

- **坑**：给滚动根写 `scroll-padding-top` 时，原型阶段没考虑到滚动根高度依赖吸顶栏实际高度，而吸顶栏会随容器宽度
  折成两行。容器查询只能作用在带 `container-type` 的元素的后代，**滚动根是吸顶栏容器的祖先**，所以不能写
  `@container` 给根换 `scroll-padding-top`；只用 viewport `@media` 又与容器查询的换行点不一致（旧实现只有
  `@media (max-width:767px)`，宿主 1440 视口 + 中央列 480px 时顶栏 132.8px 而 scroll-padding 只有 116px，焦点被遮约 17px）。
- **为什么**：原型是整页滚动，看不到宿主有界列 + 中央列宽度 + darwin 顶栏让位三者叠加。
- **正确做法**：
  - `scroll-padding-top` / `scroll-margin-top` 用表达式 `calc(var(--fsr-top-clearance) + var(--fsr-topbar-h) + 8px)`
    （`src/client.js:522,524`）。
  - 顶栏高度由 React `useEffect` + `ResizeObserver` 实测 `.fsr-topbar-inner` 与 `.fsr-topbar`，写根元素
    `--fsr-topbar-h`（`src/client.js:2043-2073`；React effect **不占** `ctx.effect` 的 3 个名额），清理时
    `observer.disconnect()`；CSS 常量 `--fsr-topbar-h:60px` 与窄档 86px 只作兜底（`src/client.js:489`、`:716`）。
  - `--fsr-top-clearance` 与顶栏 `padding-top` 用**同一个平台门控**：本次是
    `html[data-platform='darwin'] .fsr-page{--fsr-top-clearance:var(--dsh-frame-top-clearance,0px)}`（`:500`），
    顶栏 `padding-top:var(--fsr-top-clearance)`（`:536`）；两处口径不一致会在 macOS 上叠加/漏让。
  - 实测数字：1440 单行顶栏 59.39px vs scroll-padding 68px；1440 视口 + 480px 列 + darwin 48px 让位 → 顶栏 132.78px、
    测得 `--fsr-topbar-h=85px`、scroll-padding 141px，余量 8.22px，首内容 top=211px 未被遮。
- **证据**：`底稿/09:17-21`；`底稿/10:19-23`；`底稿/11:35`；`底稿/08:277`；commit `ea546e8`。

## 5. 写入：行内写入必须有 `seqRef` 序号守卫

- **坑**：行内 volatile / identity 写入若没有序号守卫，用户连续输入时两个并发写会互相覆盖 phase/草稿；旧写的失败回滚
  会把用户**在途的新输入**覆盖回去。原实现 `VolatileRow` / `IdentityRow` 都没有 seq，catch 直接回滚。
- **为什么**：原型只演示单次保存；真实输入框在 saving 期间不 disabled，用户会继续打字。
- **正确做法**：
  - 每个行组件一个 `seqRef`：`const seq = ++seqRef.current`；所有结算点（成功/失败/冲突/重试）先
    `if (seqRef.current !== seq) return`（`src/client.js:970-1003`、`:1079-1104`）。
  - 失败回滚只在 `submittedDraft !== undefined && draftRef.current === submittedDraft` 时执行
    （`:1000-1003`、`:1101`），不覆盖在途新输入。
  - 本地非法/越界输入也要让在途写失效：`seqRef.current += 1`（数字 `:1044,1051`、文本 `:1169`）。
  - 覆盖 number / select / switch / text / textarea；select/switch 没有草稿回滚（`submittedDraft===undefined`）。
- **证据**：`底稿/08:410`；`底稿/10:8-12`；`底稿/11:33`；测试 `test/client-redesign.test.mjs:665-683`。

## 6. busy 与焦点：`aria-disabled` + 守卫，确认态保持到请求结束

- **坑 1**：busy 按钮用原生 `disabled`，按钮一变 disabled 聚焦的按钮就失焦、焦点丢到 body，前面做的焦点恢复白费。
  版本 chip 点击后失焦、ActionRow / VersionCard 的确认/取消按钮用 `disabled: busy`。
- **坑 2**：二次确认按钮 `onClick` 先 `setConfirming(false)` 再发请求，确认按钮在 busy 变真之前就卸载，焦点同样落到 body
  （老 fox 评审后仍留了 VersionCard 这一处，增量复核抓出，最后 `74ccc71` 才对齐 ActionRow）。
- **正确做法**：
  - 保活按钮一律 `softDisabled`：`aria-disabled="true"` + `onClick` 内 `if (busy) return`，不用原生 `disabled`
    （`Btn` `src/client.js:898-908`；VersionCard `:1627,1640`；ActionRow `:1709-1718`）。
  - 二次确认态保持到请求结束再收起：`pending` 结算（成功或失败）后才 `setConfirming(false)` 并 `focus([...])`；
    取消路径也返回焦点、不调用 rpc（`VersionCard` `src/client.js:1628-1651`；ActionRow `:1682-1718`）。
  - 焦点恢复走 `useFocusRequest`（`src/client.js:1193-1240`）：在 root 内找第一个「存在、未 disabled、
    不在 `[hidden]` 内」的候选（跳过 `[hidden]` 在 `:1215`），只有用户交互触发，挂载/切 tab 不抢焦点。
- **证据**：`底稿/08:166-168`、`08:425`；`底稿/10:25-28`；`底稿/11:15-19`、`11:36`；commit `74ccc71`；
  测试 `test/client-redesign.test.mjs:710-745`（解绑）、`:764-793`（升级确认）、`:796-812`（升级取消）。

## 7. 降级数据：status 非空 ≠ 可用；不可用时不渲染可用控件

- **坑 1**：`statusModeOf` 把非空对象判为 ready，但 `normalizeStatus` 对 null/非对象/数组返回 null；`StatusTab` 读
  `norm.connection` 直接抛错，落到整页错误。非 ready 分支还渲染占位连接卡，填入假占位值。
- **坑 2**：凭据服务 `unavailable` 时仍渲染可用的密码输入框和保存按钮，两个字段各弹一次 `credUnavailable`；
  只读时 App Secret 静默禁用、提示不一致。
- **为什么**：原型用「演示数据」开关模拟降级，假数据形状永远正确；真实 rpc 可能返回 `null` / 数组 / 缺字段。
- **正确做法**：
  - `normalizeStatus` 对非法输入返回 `null`（`src/client.js:854-873`）；`norm === null` 时归一到 `degradedMode`
    并渲染「未知」指标 + 单个状态卡，**不渲染占位明细卡**、不读 `norm.connection`（`:1419-1421`、`:1452-1478`，
    `UnknownMetrics` `:1407`）；`useUpgrade` 的 `version` 也为 `norm === null ? undefined : …`。
  - 凭据服务不可用或 `actions.describe` 缺失：只渲染 `Card + Notice(credUnavailable)`，输入框 0、保存/清除按钮 0
    （`src/client.js:1919-1921`）；只读（`loaded && !writable`）：一条共享 `Notice(credReadOnly)`，两字段一致禁用（`:1928`）。
  - status 缺 `credentials` 字段时显示「未知」而不是「未设置」（oldfox 次要项，后修 `:1540,1543`）。
- **证据**：`底稿/08:74`（D8）；`底稿/10:14-18`、`10:30-33`、`10:37`；`底稿/11:34`、`11:37`；
  测试 `test/client-redesign.test.mjs:526,691,700,747`。

## 8. 测试质量：假 DOM 必须真的拒绝不在树里的元素，新测试要做变异检查

- **坑**：
  - 假 `document.querySelector` 对任意候选都返回元素（`test/client-redesign.test.mjs` 旧版 `:333-350`），
    焦点恢复测试无法证明目标真的在渲染树里。
  - 二次确认只测了首次点击后的焦点，没测「确认 → rpc 恰好一次」「取消不调用」「busy 不丢焦点」。
  - 写坏实现后测试仍绿 = 空转测试。静态数 `test(` 与真实 `npm test` 计数会对不上（本次静态 850 vs CHANGELOG 851）。
- **正确做法**：
  - 假 `querySelector` 只在渲染树真实存在且未 `hidden` 的 `data-fsr-focus` 节点集合里查（`test/client-redesign.test.mjs:340-370`），
    并加断言：`document.querySelector('[data-fsr-focus="not-in-tree"]') === null`（`:625`）。
  - 二次确认至少测：confirm→rpc 恰好一次、取消不调用 rpc、busy 时 `aria-disabled` 且焦点留在 confirm、完成后回落到
    入口控件（`:710-745`）；升级确认与取消同样各一条（`:764-812`）。
  - 每条关键新断言做**变异检查**：在 `/tmp/<name>-verify/repo` 副本里改坏实现（如删 `seqRef` 守卫、去掉 `norm===null`
    分支），确认目标测试真的变红，再还原并 `cmp` 确认一致。
  - 测试总数、用例数、新增 key 数一律以真实 `npm test` 输出为准，别从源码静态数。
- **证据**：`底稿/10:43-50`；`底稿/09:86-95`；`底稿/11:52-61`；`底稿/11:26`。

## 9. 发版：CHANGELOG 先有节，版本由 tag 重写，身份/合并方式核对

- **坑**：`release.yml` 用 awk 从 `CHANGELOG.md` 截取 `## [x.y.z]` 节（`$0 ~ "^## \\[" v "\\]"`），缺节时
  `echo "::error::no CHANGELOG section found..." ; exit 1` 直接失败；`package.json` 版本不用手改，
  发布 job 用 tag（`TAG_VERSION="${GITHUB_REF_NAME#v}"`）执行 `npm version … --no-git-tag-version` 重写；
  只接受带 `v` 前缀的 tag（`vX.Y.Z` → dist-tag `latest`，带 `-` → `next`/`alpha`）。
- **正确做法**：
  - 先把 `## [X.Y.Z] - YYYY-MM-DD` 节写进 `CHANGELOG.md`（按仓库惯例：`### Added/Changed/Fixed/Tests`，
    `### Tests` 写真实 `NNN unit tests pass, 0 fail`），再推 tag；`package.json` 保持旧版本不手改。
  - 合并方式跟仓库/本次实际历史走：PR #36 是 **squash 合并**，`origin/main` 上是单个提交
    `e89f1da feat(client): redesign Feishu settings panel into four tabs (0.28.0) (#36)`；仓库历史是混合的
    （#31/#32 是 merge commit，#34/#35/#36 是 squash）。合并方式以仓库近几次 PR 的实际历史为准，
    动手前 `git log --merges` 看一眼（**已核验**：本地 `origin/main` 提交历史）。
  - 提交身份用 noreply 邮箱（本次全部 `fan56 <141002846+fan56@users.noreply.github.com>`），无公司邮箱；
    推前逐条 `git log --format='%an <%ae>' origin/main..HEAD` 核对。
  - 分支保护开启（`enforce_admins: true`、需 PR），不能直接 push main；`required_status_checks` 未强制，
    门禁要自己跑：link → `npm test`（`pretest` 构建）→ `npm run check`。
  - PR 正文按实现写实：如「版本 chip 点击重查」只在 `updateAvailable === true` 时是按钮，否则是静态 `span`。
- **证据**：`底稿/07:37-49`、`07:226-232`；`底稿/09:129-140`、`09:29-33`；`底稿/11:21-27`。

## 10. 验证升级：宿主真实样式 harness + 变异检查 + 独立增量复核

- **坑**：原型验证（file:// 打开 HTML、自建 token、演示脚本）不足以发现宿主真实 token 的对比度、有界列滚动、
  吸顶几何、React 真实挂载与 StrictMode 重跑；只跑单测也不足以证明组件渲染正确。
- **正确做法**：
  - 落地后用**宿主真实样式表**（`node_modules/@deepseek-ai/dsh-client-ui-theme/src/styles/design-platform.css` 与
    `base.css`）+ 宿主真实 React 模块（`@deepseek-ai/dsh-client-ui-react/lib/` 的 `client.react.js`、
    `client.react-dom.js`、`client.react-dom-client.js`、`client.rolldown-runtime.js`）+ 桩 ctx 搭 harness，
    加载构建后的 `lib/client.js`（复制为 `assets/plugin-client.js`）；同时挂载 `main`（`standalone:true`）与
    `plugins.row.config`（960px 行容器）两条路径，按宽度 × 主题截图矩阵并逐张看（本次 31 张）；
    harness 模板见 `assets/host-render-harness/`。
  - 读数留档：`scrollWidth === clientWidth`、`docScrollWidth === docClientWidth`、顶栏高度、`scroll-padding-top`、
    `--fsr-topbar-h`、`titleBlockDisplay`、计算色 `pageBg/pageColor`、tab 文案与 `hidden` 翻转。
  - 做 **diff 对照用户决定**：把「必须保留 / 可以改 / 不许自作主张」逐条对 `git diff` 核（如 4 tab、12+6+2 字段、
    明文只读不渲染、无全局保存、无演示痕迹/自建主题）；行路径标题隐藏、容器查询、无轮询、二次确认逐条列结论。
  - 新测试做变异检查（见 §8）；复核要**独立增量**：换一个没写实现的人，只读核对上一轮修复点（I-1…I-5）与回归项，
    重跑 harness 截图并实测数字（本次增量复核 3 张：1440 light、1440 dark credentials、1440 视口 480px 列 darwin）。
  - 未验证项如实写：真实 Electron 宿主 slot props 合并、`AppFrame.module.css` 原文件、smoke/e2e、英文截图、
    Windows 非 darwin 路径未测。
- **证据**：`底稿/09:99-125`、`09:144-152`；`底稿/11:63-82`；`底稿/10`（首轮评审）；`底稿/11`（增量复核）。

---

## 11. 特异度陷阱：`.fsr-page button{…}` 会压过所有单类组件

- **坑**：作用域重置 `.fsr-page button,.fsr-page input,.fsr-page select,.fsr-page textarea{font:inherit;color:inherit}`
  特异度是 `(0,1,1)`，高于所有单类组件规则 `.fsr-btn` / `.fsr-btn-primary` / `.fsr-btn-quiet` / `.fsr-tab`
  （`(0,1,0)`），且与书写顺序无关。结果：
  - 主按钮文字被抢成页面墨色：浅色 `rgb(15,17,21)` on `#0C5B66` = **2.43:1**；深色 `rgb(249,250,251)` on `#74C7D0`
    = **1.86:1**（深色更差；`--fsr-accent-ink` 的正确 9.11:1 从未生效）。
  - 未选中 tab 的 `color:var(--fsr-ink-2)`、13px、weight 550 被 `font:inherit` 重置为 14px/400（只有选中态
    `.fsr-tab.is-active` 0,2,0 保住 650），看起来「极淡」；像素核心仍是墨色 `(15,17,21)`。
  - 输入框 13px 与 textarea 12px 等宽字体同样被重置成 14px/400。
- **为什么**：原型是独立页面，没有宿主组件规则要共存；只量几何的 harness（rect/scroll/位置）对这些颜色与字体度量
  完全无感，只有计算样式和 matched styles 才能看到「胜出规则是插件自己的重置行」。宿主全局 CSS 对 `button`
  只有 `font-family:inherit`，没有颜色覆盖——bug 100% 在插件自己的样式表内部（`底稿/12:44`）。
- **正确做法**：
  - 重置规则一律写成 `.fsr-page :where(button,input,select,textarea){font:inherit;color:inherit}`（`:where()` 贡献 0，
    整条变 `(0,1,0)`，且放在所有组件规则之前；`src/client.js:505`）。修后主按钮恢复
    组件规则重新胜出（主按钮文字色按所选配色取 `--fsr-accent-ink` 或宿主 foreground，见 §12；tab 13px 550/650；
    输入框 13px / textarea 12px 等宽）。
  - 加静态断言禁止未包 `:where()` 的 `.fsr-page <元素>` 选择器声明 `color`/`font*`（`test/client-redesign.test.mjs:812`
    新增用例：逐条解析 CSS，`selector.includes(':where(')` 跳过，凡 `.fsr-page button|input|select|textarea|…`
    且规则体含 `color|font|font-size|font-weight|font-family|font-style` 即 fail）。
  - 别再写 `.fsr-page button,…` 这种后代元素选择器；需要作用域就用 `:where()` 或 `.fsr-*` 类。
- **证据**：`底稿/12:5-10`、`12:18-65`、`12:112-121`；`src/client.js:505,536,548`；commit `55a9c61`。

## 12. 面板配色跟随哪套主题——先问清

- **坑**：0.28.0 真机主按钮文字不可读（§11 特异度，诊断与 `:where()` 修复保留）之外，用户还反馈「按钮配色和主题
  不匹配」。当时把它理解成「要匹配 dsh 宿主的主题色」，于是把全部控件换成了宿主的黑白灰 token（commit `55a9c61`）。
  用户看到黑色主按钮后连续两次否掉：「为什么要用黑色呢？用个浅色不行吗」「我说的是要和 light 主题的颜色一致，
  不是我的 dsh 主题」。用户的真实意思：**面板配色要用这套设计自己的 light / dark 配色**（方案 B 原型里审核通过的
  那套），跟随宿主的明暗模式切换，但**不取宿主主题的颜色**。
- **为什么**：用户说「和主题匹配 / 一致」时，「主题」可能指**这套设计的 light / dark 主题**，也可能指**宿主主题**
  （宿主其它页面的控件配色）；两条都是合法路线，取决于产品取向，不能自行假设。原型自带完整两套 token，用户看到
  并审核通过的是这套配色，自然以它为准。本用户的 dsh 插件面板默认是 B（设计自带配色）。
- **正确做法**：先确认路线，再动 CSS。拿不准就问一句：「你说的是设计的 light/dark 主题，还是 dsh 宿主主题色？」
  - **路线 A：融入宿主** —— 控件颜色全部用宿主 `--dsw-alias-*` token，和宿主其它页面一致：主按钮
    `button-primary-fill` + `label-primary-foreground`、次按钮 `bg-layer-1` + `label-primary` + `border-l3`、
    tab 轨道 `interactive-bg-hover` / 选中块 `bg-layer-1`、未选 `label-secondary`、开关开轨 `brand-primary`、
    徽标 neutral `bg-module-platform` + `label-secondary`、焦点环 `--dsw-focus-ring-color`。
    `--dsw-alias-label-on-color` 浅深两套主题都是白色、不翻转，不能当主按钮文字色。该路线实测对照度见
    `底稿/12:29-38,87-108,126-134` 与 `design-system.md` §1.9。
  - **路线 B（当前用户默认）：设计自带 light / dark 配色** —— 只借宿主的明暗判定与几何变量
    （`body[data-ds-dark-theme]` 切换；`--dsh-frame-top-clearance` / `--dsh-frame-leading-clearance`），
    两套 token 显式定义在 `.fsr-page` 与 `body[data-ds-dark-theme] .fsr-page`（`src/client.js:465-490`、`:510-525`）：
    accent light `#0C5B66` / ink `#FFFFFF`，dark `#74C7D0` / ink `#0A1B1E`（含 hover `#094A53`/`#8ED4DB`、
    soft `#DDEEF0`/`#1B2E33`）。主按钮 `background:var(--fsr-accent); color:var(--fsr-accent-ink)`（浅 7.77:1、
    深 9.11:1）；开关开轨用 accent、开滑块 accent-ink；焦点环 `--fsr-focus`（light `#0C5B66` / dark `#74C7D0`）。
    整套原型 token 原样搬入（commit `a774c59`：13 控件 × 浅深全部 ≥4.5:1）。这就是 `design-system.md` §1 的表。
  - **兼容现有测试锁定规则（路线 B 必做）**：被锁的规则保留，其后紧跟**等特异度**规则让原型色实际生效，
    并加注释写清哪条只是满足断言、哪条才是生效色，**两条都不能删**：
    - `.fsr-btn-primary`：第一条保留 `color:var(--dsw-alias-label-primary-foreground,var(--fsr-accent-ink))`
      （满足「color 以 `var(--dsw-alias-label-primary-foreground,` 开头」的锁定断言），紧跟
      `.fsr-btn-primary{color:var(--fsr-accent-ink)}`（同为 0,1,0，后者胜；`src/client.js:585`）。
    - `.fsr-ok` / `.fsr-err`：两条被锁规则逐字保留，其后用等特异度属性选择器
      `[class~="fsr-ok"]{color:var(--fsr-ok)}`、`[class~="fsr-err"]{color:var(--fsr-err);white-space:pre-wrap}`
      让原型色生效（`src/client.js:713`）。
    - 静态断言同步改为：主按钮 `color:var(--fsr-accent-ink)`、源码包含 `--fsr-accent:#0C5B66` 与 `#74C7D0`、
      且 `:where()` 重置断言仍保留（`test/client-redesign.test.mjs:812-845`，commit `a774c59`）。
  - 选 B 就不要把控件全换成宿主 token；选 A 就不要保留原型品牌色。对比度断言两边都要跑
    （`scripts/check-panel-contrast.mjs` / 通用模板 `assets/host-render-harness/contrast-check.cjs`）。
- **证据**：commit `55a9c61`（错误的路线 A 尝试）、`a774c59`（恢复 0.28.1 原型配色）、`e61d3df`（注释说明锁定规则与
  生效规则）；用户纠正原话（本任务说明）；`src/client.js:465-490,510-525,585,713`；
  `test/client-redesign.test.mjs:812-845`。真机 0.28.0 UI 未取到（本机只有 0.27.2 且宿主 401 鉴权），诊断结论来自
  真实宿主 token CSS + harness 复现（`底稿/12:11,77,153`），**未核实**：真实 Electron 宿主内的最终观感。

---

## 换插件时的替换清单

| 本文 / dsh-feishu | 换插件时要换成 |
|---|---|
| `fsr-*` 类名、`data-fsr-focus`、`data-fsr-host` | 目标插件的类名前缀与 focus 标记（或沿用同一前缀约定，但先查旧测试） |
| `scripts/link-dsh-closure.mjs` | 目标仓库的 link/prepare/pretest 脚本（查 `package.json` scripts） |
| `dshFeishuPanel`、`@aiwayds/dsh-feishu`、`feishu/*` | 目标插件的 locale NS、包名、RPC 命名空间 |
| `html[data-platform='darwin']`、`--dsh-frame-top-clearance` | 宿主同一套平台门控与 clearance token（先 grep 仓库现有用法） |
| `--dsw-alias-*` token 名与明/暗取值 | 从目标仓库 node_modules 里的 `design-platform.css` 实查，不要凭印象 |
| 原型 `--fsr-accent` 等整套 light/dark token | 默认原样落地（设计自带两套配色，随 `body[data-ds-dark-theme]` 切换）；仅用户明确要求「融入宿主」时才换宿主 `--dsw-*` token（见 §12 与 `design-system.md` §1.9） |
| harness 里的 status/snapshot 夹具、slot key、rpc 前缀 | 目标插件 `actions.rpc` 实际返回形状、`plugins.row.config` 的 key、注册的 slot 名 |
| 测试锁死项清单（27 条 + 新增） | 目标仓库 `test/*.test.mjs` 现读并重新列 |
