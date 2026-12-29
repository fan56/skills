# dsh 宿主契约（面板落地硬约束）

事实来源：`~/repo/dsh-feishu` 主仓（下称 `repo/`）与宿主包
`repo/node_modules/@deepseek-ai/<pkg>/...`（下称 `host/`，符号链接，实体在
`/opt/homebrew/lib/node_modules/@deepseek-ai/dsh/node_modules/@deepseek-ai/<pkg>/`）。
每条都给出 `文件:行号`。换一个插件时，先读它的 `src/client.js` 和 `test/client.test.mjs`，
宿主约束不变，插件自己的注册点、键名、测试锁死项要重新核。

---

## 1. 面板不是独立页面，是宿主 slot 里的 React 组件

现状 `dsh-feishu` 用**同一个组件引用 `RowPage`** 注册进三个槽位。

| 槽位 | 注册内容 | 差异 | 证据 |
|---|---|---|---|
| `plugins.row.config`（Plugins 页某行插件的配置页） | `key: '@aiwayds/dsh-feishu#dsh-feishu'`，`locale: NS`，`inject: () => actions` | 不带 `standalone`；宿主已画面包屑/图标/标题/描述 | 注册 `repo/src/client.js:1320-1325`；宿主外壳 `host/dsh-client-ui-plugin-manager/src/client/PluginManagerPage.tsx:721-761`、`PluginManagerPage.module.css:1604-1609` |
| `main`（左侧导航可切换的全局主面板） | `key: 'dsh-feishu'`，`inject: () => ({ ...actions, formSource, standalone: true })` | 带 `standalone: true`；宿主不给标题栏/内边距/限宽 | 注册 `repo/src/client.js:1365-1370`；宿主无 header `host/dsh-client-ui-layout/src/client/AppFrame.module.css:68-82` |
| `sidebar.panellist`（左侧导航一行） | `id: 'dsh-feishu'`，`order: 20`，`label: () => t('panel')`，组件 `PanelIcon`（内联 SVG） | 仅在 `navbarEntry !== 'hide'` 时注册；读不到快照 fail-open 当 `'auto'`；订阅表单快照即时增删 | `repo/src/client.js:1378-1433`；测试 `repo/test/client.test.mjs:474-519` |

要点：

- 测试断言 `plugins.row.config` 与 `main` 是**同一个组件引用**（`repo/test/client.test.mjs:470-471`）。
  不要为两条路径写两个页面组件，用入参 `standalone` 分支样式/标题块。
- 注入来源：`inject` 数组固定为 `['slots','locale','remote','remote.credentials','connection']`，
  `configForms` 不进 inject、靠 `ctx.get('configForms')` 懒绑定（`repo/src/client.js:1280`，
  `repo/test/client.test.mjs:442-451`）。宿主把 `inject()` 结果摊平到 `props`，不是嵌套 `actions`
  （`repo/src/client.js:1200-1205` 注释与取值）。
- 线左侧栏宽 264–420（默认 280）；≥768 折叠成 56px rail（macOS desktop 直接隐藏）；
  中央列保底 **400px**；右侧面板默认占视口 45%、上限 70%（`host/dsh-client-ui-layout/README.md:30`）。
  这是常态，不是边角。

## 2. 主面板路径（`main`）的滚动与留白

宿主主列 `.centerCol` 是 `display:flex; flex-direction:column; overflow:hidden`，
`.mainPanel` 是 `flex:1; min-height:0`，**不画 header、不给 padding、不限宽**
（`host/dsh-client-ui-layout/src/client/AppFrame.module.css:68-82`）。

插件根必须是 bounded flex 子项自己滚：

```css
.fsr-page-standalone { box-sizing:border-box; flex:1 1 0%; min-height:0;
  overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain }
.fsr-page-standalone > * { flex-shrink:0 }
```

- 证据：`repo/src/client.js:416-422`（注释写得清楚：不约束高度会被宿主裁掉，折叠下方表单不可达），
  回归记录 `repo/CHANGELOG.md:40`。
- 测试断言 CSS 文本必须包含这两条规则（`repo/test/client.test.mjs:672-673`）。
- 宿主根容器在 `main` 路径下是定高列；模拟验证用定高 800 + `overflow:hidden`
  （见 `verification.md` 的宿主滚动模拟）。

### macOS 顶部让位

- macOS desktop（`html[data-platform='darwin']`）发布 `--dsh-frame-top-clearance: 48px`，
  侧栏折叠时另有 `--dsh-frame-leading-clearance: 160px`（全屏 84px）；README 要求 entry 类主面板页
  自行在顶部让出该高度（`host/dsh-client-ui-layout/src/client/AppFrame.module.css:96-103`、
  `:198-206`，`host/dsh-client-ui-layout/README.md:43`）。
- 实现：顶栏 `padding-top: var(--dsh-frame-top-clearance, 0px)`；吸顶元素用同一个变量，
  不能 `top:0` 贴到窗口 chrome 上（原型默认 `--frame-top-clearance: 0px`，落地改读宿主变量；
  方案 A 的原来 `top:0` 被 oldfox 列为阻断，见 `底稿/04-评审-oldfox.md:54`、`:173`）。
- 现状 `dsh-feishu` 页面没有使用该变量（`repo/src/client.js:414-424` 无 clearance），
  重设计要补；真实 48px 宿主环境**未实测**（`底稿/06-终验-方案B.md:129`）。

## 3. Plugins 行路径（`plugins.row.config`）的滚动与标题

宿主 Plugins 页自带骨架：`.page` inline inset `clamp(24px,4vw,48px)`（≤767 时 20px），
内容列 `max-width: 960px`，`.pageBody` 是 `overflow-y:auto` 的滚动容器，底部 padding 48px
（`host/dsh-client-ui-plugin-manager/src/client/PluginManagerPage.module.css:9-13`、`:41`、`:60-90`）。

- 行详情页由宿主画：面包屑 `DetailTop`（返回 bundle）、图标、行标题、`rowId`/`moduleName`、描述；
  插件组件渲染在 `.detailSections`（`data-plugin-config`，`gap:32px; margin-top:32px`）里
  （`PluginManagerPage.tsx:721-761`，`PluginManagerPage.module.css:1604-1609`）。
- 所以行路径下：
  1. **隐藏插件自己的标题块**（现状 `client.js:919-932` 的 `PageHeader` 与宿主标题重复；
     原型用 `html[data-host="row"] .title-block{display:none}`，`方案B.html:164`）。
  2. **不要嵌套滚动**：宿主 `.pageBody` 已经滚；插件根不带 `fsr-page-standalone`
     （`repo/src/client.js:1206-1209`，测试 `repo/test/client.test.mjs:660-690`）。
  3. 内容列限宽 960（原型 `方案B.html:165-166`）。
- 行路径下宿主会注入 `form`（`ConfigPageForm`: `state` + `mutate`），`view==='summary'` 返回一个
  字符串作插件列表副标题（`PluginManagerPage.tsx:754`，`slot-contract.ts:154-183`；
  插件 `repo/src/client.js:1174-1188`，测试 `repo/test/client.test.mjs:607-616`）。
  `view==='summary'` 分支不得引入额外 hooks。
- 插件行路径下 `standalone` 不是 true（测试 `repo/test/client.test.mjs:670-671`）。
  用 `props.standalone === true` 决定是否加 `fsr-page-standalone`（`repo/src/client.js:1207-1209`）。

## 4. 容器宽度 ≠ 视口宽度（最容易阻断）

- 宿主机 1440 视口 + 中央列 480px 是正常态（侧栏 280 + 右栏 45%）；中央列最小 400px
  （`host/dsh-client-ui-layout/README.md:30`）。
- 因此**断点必须按面板容器宽度**，不能用 `@media` 按视口：
  - 原型做法：`.content { container-type: inline-size; container-name: panel }` +
    `@container panel (max-width: 900px)` / `(max-width: 680px)`；
    顶栏 `container-type: inline-size; container-name: topbar` + `@container topbar (max-width: 560px)`
    （`方案B.html:267-270`、`700-730`；宿主路径模拟见 `底稿/04-评审-oldfox.md:19`、`:116`）。
  - 方案 A/B 原先都用 `@media` 视口断点，在 480 容器里字段说明被压成一字一行
    （`底稿/04-评审-oldfox.md:19`、`:56`、`:172`）；修复后用容器查询在 400/480/640 实测通过
    （`底稿/06-终验-方案B.md:53`）。
  - 若不想用容器查询，可用 `ResizeObserver` 测面板宽度切布局。
- 验证要**视口固定 1440**、把内容容器宽度改成 400/480/640 检查（`底稿/06-终验-方案B.md:53`）。

## 5. 主题必须接宿主机制，不要自建

- 宿主主题偏好 `light`/`dark`/`system` 在 Settings 选，持久化 `ui-theme`；
  投影到文档的机制是：`html { color-scheme }`、`body[data-ds-dark-theme]`（由 active colorScheme
  写入）、alias token `--dsw-*`、`--dsh-font-family-<role>` 等
  （`host/dsh-client-ui-theme/README.md:12`、`:28`、`:48`，
  `host/dsh-client-ui-layout/README.md:43`）。
- 插件读主题的方式：
  - CSS 里读 `--dsw-*` token（`host/dsh-client-ui-theme/README.md:28`）；
  - 或 Slot 组件通过标准 prop `useTheme(selector)`（需 inject `theme`）/ `ctx.theme.getTheme()`
    + `theme/change` 事件；判断明暗看 `active.colorScheme`（同上）。
  - 宿主**不会**把主题对象塞给未 inject `theme` 的插件（`repo/src/client.js:1280` 的 inject 不含 `theme`）。
- 原型为了可演示自建 `data-theme` + 主题切换按钮（`方案B.html:8-22`、`:803`）；
  **落地必须删除**：改为读 `body[data-ds-dark-theme]` 或用宿主 token/theme 服务。
  `prefers-color-scheme` 在宿主强制浅色 + OS 深色时会误判（`底稿/04-评审-oldfox.md:48`、`:182`）。
- 现状 `dsh-feishu` 有一批硬编码色在 dark 下失效：
  - 只用到 3 个真实存在的 `--dsw-alias-*` 变量；`--dsw-alias-border-secondary` 在宿主样式中
    **不存在**，边框全落到 fallback `rgba(0,0,0,.08~.15)`（`repo/src/client.js:427`、`:434-435`、`:441`、`:446-453`；
    `底稿/01-现状清单.md:246`）。
  - `.fsr-ok{color:#0a7d33}`、`.fsr-err{color:#c5303c}` 硬编码；`.fsr-btn-primary` 文本 `#fff` 硬编码，
    而 `--dsw-alias-brand-primary` 在 light 近黑 / dark 近白（`repo/src/client.js:436`、`:438`、`:452`；
    `底稿/01-现状清单.md:247-248`）。
  - 修复方向：用 `--dsw-alias-border-l1..l4`、`--dsw-alias-state-*`、`--dsw-alias-label-*` 等真实 token
    （取值见 `底稿/01-现状清单.md:262-283`），或按 `body[data-ds-dark-theme]` 写对应色。
- 原型 token 的明暗两套具体值见 `design-system.md`；落地到 `src/client.js` 时，把 token 映射到
  `--dsw-*` 或写两套 `body[data-ds-dark-theme]` 覆盖。

## 6. 代码约束（测试锁死，逐条对照）

`src/client.js` 是**手写的 classic script**，构建不转译：`tsc` 只编宿主半边，
`scripts/copy-client.mjs` 原样复制到 `lib/client.js`（`repo/package.json:39`，`repo/scripts/copy-client.mjs:1-20`）。

| 约束 | 要求 | 证据 |
|---|---|---|
| classic script | 无顶层 `import`/`export`；用 `window.__ModuleLoader__.load({ id: PACKAGE, factory })` 注册 | `repo/src/client.js:33-37`、`:550-555`；测试 `repo/test/client.test.mjs:873-876` |
| React | 只 `require('react')`（宿主单例）；`const h = React.createElement` | `repo/src/client.js:553` |
| 禁用宿主 primitives 包 | 源码不得含 `require('@deepseek-ai/dsh-client-ui-primitives')` | 测试 `repo/test/client.test.mjs:869-871` |
| `apply()` 恰好 3 个 effect | 字典、样式、侧栏入口，各一个 `ctx.effect` | `repo/src/client.js:1283-1294`、`:1378-1433`；测试 `repo/test/client.test.mjs:521-529` |
| 两个槽位同一组件 | `plugins.row.config` 与 `main` 注册同一个 `RowPage` 引用 | `repo/src/client.js:1320-1370`；测试 `repo/test/client.test.mjs:454-471` |
| `main` 带 `standalone: true` | `plugins.row.config` 不得带 | `repo/src/client.js:1324`、`:1369`；测试 `repo/test/client.test.mjs:660-671` |
| 开关必须是原生 `button[role=switch]` | `aria-checked` 必须是 boolean；按钮可见文字只能是 `开`/`关`（或 en `On`/`Off`） | `repo/src/client.js:587-597`；测试 `repo/test/client.test.mjs:630-658` |
| 样式注入 | `<style data-plugin="@aiwayds/dsh-feishu">` 加到 `document.head`，卸载时移除 | `repo/src/client.js:1286-1294` |
| 类名前缀 | 统一 `fsr-*` | `repo/src/client.js:414-458` |
| 源码必须包含的字符串 | `'/api'`、`RPC_NAMESPACE = 'feishu'`、五个 endpoint `status/unbind/reconnect/config/write/upgrade`、`action: 'check'`、`action: 'run'`、20 个 key 字符串、`fsr-page-standalone` 两条 CSS | 测试 `repo/test/client.test.mjs:846-880`、`:660-668` |
| i18n 20 key 断言 | `CONFIG_KEYS`（12 volatile + 6 identity + 2 plaintext = 20）在 zh/en 都有非空 `key` 与 `explain_<key>` | `repo/test/client.test.mjs:531-548` |
| 侧栏注册 | `id:'dsh-feishu'`、`order:20`、`locale:NS`、`label` 为函数；`navbarEntry==='hide'` 才移除；运行中改即时生效 | `repo/test/client.test.mjs:474-519`；`repo/src/client.js:1378-1433` |
| 缺 props 不抛异常 | `form` 缺失、`status` 缺 `connection`、`ops`/`creds` 缺失、`t` 抛错都不能抛；整页 try/catch 输出 `sectionUnavailable` | `repo/src/client.js:1229-1253`、`:938-942`、`:1222-1233`；测试 `repo/test/client.test.mjs:618-629`、`:725-744` |

> 注：上一条说 README 与测试名数量和实现口径不一致（README 写十个、实际 12 个；测试名 "nine hot keys"
> 实际 `HOT_KEYS` 12 个）——`底稿/01-现状清单.md:354`、`repo/test/client.test.mjs:35-44`、`:860`。
> 换插件时以 `test/client.test.mjs` 和 `src/config.ts` 为准，以测试实际断言为准。

## 7. 写入语义：两类通道不能混，也不要有全局保存按钮

| 类别 | 通道 | 语义 | 证据 |
|---|---|---|---|
| volatile（改完即生效） | 宿主 settings 表单：`props.formSource.mutate([{op:'set', path:[key], value}], snapshot.revision)` | 每次改动即写；冲突（返回 false）重读快照用新 revision 重试一次，仍失败显示 `已被其他端修改，请重试` | `repo/src/client.js:610-629`、`:690-701`；`host/dsh-settings/README.md:33`；`repo/src/config.ts:287-296` |
| identity（写入后重连机器人） | `rpc('config/write', { key, value })` → `/api/feishu/config/write` | 宿主 `configEditor.edit` 写 profile patch 并触发重载；`status` 优先、表单快照兜底读值 | `repo/src/client.js:690-701`、`:516-538`；`repo/src/panel-rpc.ts:278-303`；`host/dsh-config-editor/README.md:28-31` |
| plaintext（明文凭据） | 两路都拒绝，只读展示 | `validateConfigWrite` 拒绝；`config/write` 返回错误 | `repo/src/config.ts:317-320`；`repo/src/panel-rpc.ts:290-293` |

- 宿主 `configForms` 只投影 volatile 字段（`host/dsh-settings/README.md:33`），所以 identity 字段的
  值要从 `status` 读（`repo/src/client.js:516-538`）。
- 不存在「全局保存按钮」：现状 volatile 改完即写，identity 的 `operators`/`appIdRef`/`appSecretRef` 带
  行内保存按钮（`repo/src/client.js:716-749`，`底稿/01-现状清单.md:225-228`）。
  重设计不得发明全局保存/未保存提示条（`底稿/06-终验-方案B.md:104-105`）。
- 端点固定 5 个：`PANEL_ENDPOINTS = ['status','unbind','reconnect','config/write','upgrade']`
  （`repo/src/panel-rpc.ts:31-33`）；RPC 走 `ctx.connection.rpc.call('/api', 'feishu/<endpoint>', payload ?? {})`
  （`repo/src/client.js:1297-1305`）。
- `status` 不轮询、不推送：挂载拉一次，在刷新按钮、身份写入成功、动作成功后重拉
  （`repo/src/client.js:829-855`、`:1239`、`:1249`；`底稿/01-现状清单.md:176`、`:351`）。
  重设计不要加自动刷新/倒计时/「实时」承诺（`底稿/06-终验-方案B.md:107`）。

## 8. 落地时从原型到 React 的转换清单

- 原型是纯 HTML/JS（`方案B.html` 是 DOM 字符串拼接）；落地要改写为 `React.createElement`
  风格，不能保留 `innerHTML`/`document.querySelector` 那套。
- 保留原型的 token 定义：主题色放两套（`body[data-ds-dark-theme]` 或 `--dsw-*` 映射），
  字号/圆角/动效变量放 `:root`，所有可调值集中在顶部。
- 组件状态用 `useState`/`useEffect`；注意 `apply()` 只有 3 个 effect（`repo/test/client.test.mjs:521-529`），
  页面内部 hooks 放在页面组件里（现状 `PageBody` 统一放 hooks，`repo/src/client.js:1180-1200`）。
- 二次确认用行内展开态（`confirm` 状态），不用 `window.confirm`/弹窗；原型四个确认：
  升级、解绑、强制重连、清除凭据（`底稿/06-终验-方案B.md:102-103`）。
- 重绘后恢复焦点（`底稿/06-终验-方案B.md:65` 的 `withFocusRestore`）；React 里用 ref 记录
  语义 key 再 `focus()`。
- 原型演示条（`footer.demo-bar`）、`演示数据` 徽标、来源行在落地时全部删除
  （`底稿/04-评审-oldfox.md:125`、`:201`）。

## 未核实 / 不能当事实的部分

- 真实 `dsh`/Electron 宿主里的渲染效果未实测（原型只做了 CSS 变量注入与定高模拟）；
  侧栏入口显隐（原型无宿主侧栏）未验证（`底稿/06-终验-方案B.md:126-135`）。
- 凭据保存/清除是否让运行中 bot 热重载：宿主文档未明确（`底稿/01-现状清单.md:370`）。
- `dsh-desktop-host` 包内部是否额外覆盖样式未查到（`底稿/01-现状清单.md:372`）。
- `docs/web-styling.md` 在已安装宿主包内未找到（`底稿/01-现状清单.md:371`）。
