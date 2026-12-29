# host-render-harness

把插件的经典客户端产物放进「宿主样式 + 宿主 React + 桩 ctx」里渲染的模板，用于落地后的真实样式/几何截图与验收。
它**不是**真实 Electron 宿主：只加载宿主样式表与 React 模块，宿主 slot 渲染器、rpc、credentials、configForms 都由本目录的桩替代。

来源：`dsh-feishu` 0.28.0 面板落地验证用的 `/tmp/impl-verify/harness/`（清理掉了 dsh-feishu 专属夹具）。

## 目录

| 文件 | 作用 |
|---|---|
| `loader.js` | 提供 `window.__ModuleLoader__` 与 `window.__getChunk`，让宿主 React chunk 与插件产物能按原方式加载 |
| `harness.html` | 宿主外壳近似（`frame / sidebarCol / centerCol / mainPanel`、row 的 `.rowScroll` + 960 列宽）+ 加载宿主 CSS 与脚本 |
| `harness.js` | 桩 `ctx`（locale、effect、slots、remote.credentials、connection.rpc、configForms）、加载插件、`mount('main'|'row', 'light'|'dark')`；**TARGET 配置在文件顶部** |
| `shots.cjs` | 宽度 × 主题 × 路径截图矩阵、每 tab 截图、可选 darwin 让位/窄列几何场景、输出 `metrics.json` |
| `contrast-check.cjs` | 计算样式 + 文字对比度断言：主/次/静默按钮、tab 选中/未选中、开关开/关、各态徽标、input/textarea；浅/深主题各跑一遍；断言 ≥4.5:1 且 `color` 胜出规则不是后代元素重置；缺控件时按同款类名创建探针；打印 ratio / 计算色 / 字号字重 / 胜出规则 |

`assets/` 不入库，由你从目标仓库复制（见下）。

## 环境变量

```bash
export NODE_PATH=$(dirname "$(find ~/.npm/_npx -maxdepth 3 -type d -name playwright -print -quit)")   # 提供 playwright（find 定位：~/.npm/_npx 下的 playwright）
export PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright          # Playwright 浏览器缓存
export PLAYWRIGHT_CHROMIUM_EXECUTABLE=$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell
export OUT_DIR=/tmp/<name>-verify/out                                       # 默认 ./out
# 可选（几何场景）：
export DARWIN_CLEARANCE=48px CENTER_COL=480                                 # 额外跑 darwin 让位 + 480px 中央列几何场景
```

- `NODE_PATH` 执行后 `echo $NODE_PATH` 应指向含 playwright 的 node_modules；若输出 `.` 表示 `~/.npm/_npx` 下没找到 playwright，先运行一次 `npx playwright --version` 生成缓存再重试；本机有多个 playwright 缓存时，确认取到的是你要用的版本。
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE`：本机 `NODE_PATH` 里的 Playwright 版本期望 `chromium_headless_shell-1224`，但缓存里装的是
  `-1228`，不指定会报 `Executable doesn't exist at .../chromium_headless_shell-1224/...`；按缓存实际目录指到
  `chrome-headless-shell`（其余 Playwright 版本同理，先 `ls $PLAYWRIGHT_BROWSERS_PATH`）。
- 实测版本：Chromium headless shell 1228（宿主机 arm64）+ Playwright + 宿主 React 19.3.1（`client.react.js` 报 19.3.1）。其他版本未验证。

## 怎么跑

1. 复制到临时目录（不要放进源码仓库）：

   ```bash
   cp -R ~/.agents/skills/dsh-plugin-panel-design/assets/host-render-harness /tmp/<name>-verify/harness
   ```

2. 从目标仓库复制宿主资产到 `assets/`（先 `npm run build` 产出 `lib/client.js`）：

   ```bash
   REPO=~/repo/<target-plugin>
   mkdir -p /tmp/<name>-verify/harness/assets
   cp "$REPO/node_modules/@deepseek-ai/dsh-client-ui-theme/src/styles/design-platform.css" \
      "$REPO/node_modules/@deepseek-ai/dsh-client-ui-theme/src/styles/base.css" \
      /tmp/<name>-verify/harness/assets/
   cp "$REPO/node_modules/@deepseek-ai/dsh-client-ui-react/lib/"{client.rolldown-runtime.js,client.react.js,client.react-dom.js,client.react-dom-client.js} \
      /tmp/<name>-verify/harness/assets/
   cp "$REPO/lib/client.js" /tmp/<name>-verify/harness/assets/plugin-client.js
   ```

   若目标仓库的构建产物路径不同（不是 `lib/client.js`），改最后一行；`harness.html` 的 `<script>` 文件名不变。

3. 填 `harness.js` 顶部的 `TARGET`（必须改的项）：

   - `localeNs`：插件 `ctx.locale.register(...)` 的命名空间；
   - `mainSlot` / `rowSlot`：插件注册的两个 slot 名（dsh 通常是 `main` 与 `plugins.row.config`）；
   - `rpcPrefix`：`ctx.connection.rpc.call('/api', '<前缀><endpoint>', …)` 的前缀（dsh-feishu 是 `feishu/`）；
   - `rpcFixtures.status`：**换成目标插件的 status 夹具**（`actions.rpc('status')` 实际返回的形状），目前是占位；
     `upgrade` / `config/write` 不需要就删掉；
   - `snapshot`：若插件用 `ctx.configForms`，返回目标插件的设置快照；不用则保持 `null`；
   - `useCredentials` / `credentialRefs`：是否桩 `ctx.remote.credentials` 以及 `describe()` 的 ref 名（dsh-feishu 是
     `DSH_FEISHU_APP_ID` / `DSH_FEISHU_APP_SECRET`）。

   还需要改：
   - `harness.js` 的 `mount()` 里 row 路径的占位文案 `__PLUGIN_TITLE__` / `__PLUGIN_PACKAGE__`（以及侧栏条目「插件面板」）；
   - `shots.cjs` 顶部 `CONFIG.selectors`（`root` / `topbar` / `titleBlock` / `scrollContent`，`tab` 与 `panel` 已是通用
     ARIA 选择器）和 `CONFIG.vars`（插件测顶栏高度与平台让位用的 CSS 变量名），所有 `__REPLACE_*__` 都要填；
   - 可选：`CONFIG.tabWidths` 默认 `[1440]`，加 `390` 可抓窄宽下每个 tab 的页面。

4. 运行：

   ```bash
   cd /tmp/<name>-verify/harness
   NODE_PATH=... PLAYWRIGHT_BROWSERS_PATH=... PLAYWRIGHT_CHROMIUM_EXECUTABLE=... OUT_DIR=/tmp/<name>-verify/out node shots.cjs
   ```

   输出：`$OUT_DIR/shots/*.png` 与 `$OUT_DIR/metrics.json`（含 `boot`、`logs`、每条截图的宽度/颜色/滚动宽度/顶栏高度/
   tab 文本与 `panel.hidden`；启动日志 `BOOT {...}` 应返回 `err:null`）。**用 Read 逐张看截图**，`logs` 必须无
   console error / pageerror。

   本次实测（dsh-feishu 真实 `lib/client.js`，48 张截图，`logs: []`）：`main-1440-light-tab0.png`（状态页，4 指标 +
   连接/运行/版本/动作/管理员卡片）、`main-1440-dark-tab3.png`（应用凭据，暗色底 `rgb(21,21,23)`、两凭据已配置 +
   保存/清除）、`main-390-light-tab1.png`（运行参数，390 宽字段单列、tab 单行）。

5. 计算样式与对比度断言（落地后必跑，不能只量几何）：

   - 填 `contrast-check.cjs` 顶部 `CONFIG`：`selectors.root`、`selectors.tab`、`resetGuardPattern`（胜出规则禁止匹配的
     后代元素重置正则，如 `'\\.my-root\\s+(?:button|input|select|textarea)\\b'`），以及 `targets` 里每个控件的
     `selector` 与 `probe { tag, className, text }`（用插件同款类名；selector 在页面上找不到时会在根内创建一个探针）。
     所有 `__REPLACE_*__` 都要填。`primary-button` 的 `expectColor` 填**设计的 accent-ink 变量计算色**
     （如 light `rgb(255, 255, 255)` / dark `rgb(10, 27, 30)`；不需要该断言就删掉这个 key）；除非用户明确要求
     「融入宿主主题」，否则不要在这里写宿主 token 色值。
   - 运行（在已填好 `TARGET` 且 `assets/` 已放好的 harness 目录）：

     ```bash
     NODE_PATH=... PLAYWRIGHT_BROWSERS_PATH=... PLAYWRIGHT_CHROMIUM_EXECUTABLE=... node contrast-check.cjs
     # 可选：PLUGIN_CLIENT=/path/to/lib/client.js —— 复制 harness 到临时目录并替换 assets/plugin-client.js
     ```

   - 它会依次挂载 light / dark，点击所有 tab，确保控件存在，然后逐控件输出：
     `PASS/FAIL <name> ratio=<n> color=… bg=… font=<size>/<weight> winner=<选择器>`；
     任一 ratio < 4.5、胜出规则命中 `resetGuardPattern`、或出现 console/page error 即非 0 退出。
     可选给 target 加 `expectFontSize` / `expectFontWeight` 断言字体度量。
   - 实测（dsh-feishu 0.28.1 原型配色实现）：13 控件 × light/dark 全部 PASS；例如浅色主按钮
     `ratio=7.77 color=rgb(255,255,255) bg=rgb(12,91,102) winner=.fsr-btn-primary`，深色主按钮
     `ratio=9.11 color=rgb(10,27,30) bg=rgb(116,199,208)`。
   - 同时要在单测里加静态断言：禁止未包 `:where()` 的 `.root <元素>` 选择器声明 `color`/`font*`；主按钮文字色
     指向设计的 accent-ink 变量（如 `--fsr-accent-ink`）；设计的两套 accent token 都在源码里（参考 `dsh-feishu` 的
     `test/client-redesign.test.mjs` 最后一条）。若走「融入宿主」路线，改为断言宿主 foreground token。

6. 几何场景（可选）：

   ```bash
   DARWIN_CLEARANCE=48px CENTER_COL=480 node shots.cjs
   ```

   额外输出 `main-1440-light-geometry.png` 与 `metrics.json` 中 `geometry` / `scrollCheck`：
   `rootScrollPaddingTop`、`CONFIG.vars.topClearance` / `CONFIG.vars.topbarH` 两个变量的值、顶栏高度、首内容 top、
   `scrollIntoView` 后的 `topbarBottom` vs `targetTop`。（几何场景本次未跑。）

## 已知限制

- 不加载真实的 `AppFrame.module.css`（CSS Modules 的 `:global()` 浏览器不能直读）；外壳是按它关键规则手写的近似，
  `--dsh-frame-top-clearance` 用内联变量注入。
- 不验证真实 slot 渲染器的 props 合并、真实 `configForms`/`connection.rpc`/credentials 服务、路由/侧栏切换、主题切换时机。
- `harness.js` 只桩了 dsh-feishu 用到的 ctx 成员；目标插件若读别的服务（例如 `ctx.theme`、额外 `ctx.inject`），
  在 `ctx` 对象里补桩，或先确认测试锁死项是否允许。
- 只渲染 zh 字典（`locale.bind` 读 `dicts[ns].zh`）；英文界面未覆盖。
- 长度/行宽按 900 高视口；390 宽用 844 高。
- 启动失败时看 `metrics.json`/控制台里的 `window.__bootError`：常见原因是 `assets/` 缺 chunk 文件，或 `TARGET.localeNs`
  与插件不一致导致 `t()` 返回裸 key。
