# 验证配方（dsh-plugin-panel-design）

事实来源：`底稿/02-验证-方案B.md`、`底稿/04-评审-oldfox.md`、`底稿/06-终验-方案B.md`、`底稿/12-真机按钮配色诊断.md`。
原则：**没看过的截图不算检查过；只量几何不等于检查过样式；跑不起来的写「未运行」；验证必须由没写实现的人做。**

---

## 1. 环境

```bash
export NODE_PATH=$(dirname "$(find ~/.npm/_npx -maxdepth 3 -type d -name playwright -print -quit)")
export PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright
```

- `NODE_PATH` 执行后 `echo $NODE_PATH` 应指向含 playwright 的 node_modules；若输出 `.` 表示 `~/.npm/_npx` 下没找到 playwright，先运行一次 `npx playwright --version` 生成缓存再重试；本机有多个 playwright 缓存时，确认取到的是你要用的版本。
- Node + Playwright 1.61，Chromium headless shell 1228。
- 临时脚本与截图放 `/tmp/skill-author/` 或 `/tmp/verify-<name>/`；不要写进源码目录。
- 原型支持查询参数：`?theme=dark|light`、`?host=page|main|row`（`方案B.html:10-18`、`:2399-2406`）。

## 2. 设计审计（必须 0 must-fix）

```bash
NODE_PATH=$(dirname "$(find ~/.npm/_npx -maxdepth 3 -type d -name playwright -print -quit)") \
PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright \
node ~/.zcode/cli/plugins/cache/zcode-plugins-official/design/<version>/skills/design/scripts/audit.mjs \
  "<原型HTML路径>" 1440,1024,768,390
```

- 审计脚本路径里的 `<version>` 用 `ls ~/.zcode/cli/plugins/cache/zcode-plugins-official/design/` 查，填本机实际版本（本机当前为 0.8.0）。
- 执行前 `echo $NODE_PATH` 应指向含 playwright 的 node_modules；若输出 `.` 先运行一次 `npx playwright --version` 生成缓存再重试；有多个 playwright 缓存时确认取到的是你要用的版本。
- 输出必须 `must fix: none`；advisory 要逐条读：`stretchedBox`（等高拉伸空白）、`leftEdge`（左缘不一致）、
  `layoutAnimation`（过渡了 `grid-template-rows`）是本次踩过的 advisory 类型。
- 审计脚本会生成临时截图目录，输出里会给路径；用 Read 逐张看关键图（至少 1440 与 390 的 light/dark）。
- 换模板/新原型时用同一命令；不要用 `--baseline` 把旧缺陷继承掉。

## 3. 截图矩阵

宽度集合：**1440 / 1024 / 960 / 768 / 390**。
主题：light / dark。每个 tab（状态 / 各配置 tab）各一张。

- 2 主题 × 5 宽度 × 2 tab = 20 张（本次早期版本）/ × 4 tab = 40 张（终版）。
- 截图脚本骨架（`/tmp/skill-author/shots.cjs`）：

```js
// NODE_PATH=... PLAYWRIGHT_BROWSERS_PATH=... node shots.cjs
const { chromium } = require('playwright')
const path = require('path')
const file = 'file://' + path.resolve(process.argv[2])
const out = '/tmp/skill-author/shots'
;(async () => {
  const browser = await chromium.launch()
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 1024, 960, 768, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 } })
      const errors = []
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
      page.on('pageerror', (e) => errors.push(String(e)))
      await page.goto(`${file}?theme=${theme}&host=page`)
      await page.waitForTimeout(150)
      // 每个 tab 分别截图；tab 选择器按目标原型改
      for (const tab of await page.locator('[role=tab]').all()) {
        await tab.click()
        await page.waitForTimeout(100)
        const name = await tab.getAttribute('id')
        await page.screenshot({ path: `${out}/${theme}-${width}-${name}.png`, fullPage: false })
      }
      // 横向溢出与越界断言
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      if (overflow > 0) console.log('OVERFLOW', theme, width, overflow)
      if (errors.length) console.log('ERRORS', theme, width, errors)
      await page.close()
    }
  }
  await browser.close()
})()
```

- 逐张 Read 截图；至少覆盖 1440、390 的 light/dark，以及窄容器/宿主模拟/关键状态图。
- 终验时 40 张回归图只逐张目视了 14 张，其余 26 张只有 DOM 断言——如实写「已断言未目视」。

## 3.5 落地后的计算样式与对比度断言（不能只量几何）

**缺口教训**：0.28.0 落地后真机主按钮文字变深、未选中 tab「极淡」。根因是插件自己的
`.fsr-page button{font:inherit;color:inherit}`（特异度 0,1,1）压过所有单类组件（0,1,0）；而上一轮 harness 的
`measure()` 只量几何（rects / 滚动 / 位置），没有断言颜色与字号，所以完全漏检。**「提交前跑过 harness」不等于「样式验证过」。**

落地后必须用宿主真实样式表（`design-platform.css` / `base.css`，必要时再加载宿主全局前端 CSS）+ 宿主 React 的
harness（`assets/host-render-harness/`），浅色与深色各跑一遍，对以下控件/状态断言：

1. **计算样式快照**：主按钮、次按钮、静默按钮、tab 未选中、tab 选中、开关开/关、neutral/ok/warn/danger 徽标、
   input、textarea 的 `color`、`backgroundColor`（连同祖先链做 alpha 合成）、`fontSize`、`fontWeight`、`fontFamily`。
2. **文字对比度**：文本与背景的对比度 ≥ **4.5:1**（大字号可 3:1）；任一主题不满足直接 fail（非 0 退出码）。
3. **胜出规则**：用 CDP `CSS.getMatchedStylesForNode`（或等效手段）拿到 `color` 的胜出规则，断言**不是后代元素重置规则**
   （如 `.root button{color:inherit}` / `.root input{…}`），否则 fail 并打印胜出选择器。
4. **控件缺失 / 不同 tab**：先点击所有 `role=tab` 让面板都挂载；页面上没有的控件，按插件同款类名在根内创建探针元素
   （`data-contrast-probe`），确保测的是组件规则而不是空选择器。
5. **字体度量回归**：初始化和对比度一起检查 `font-size` / `font-weight`（tab 未选中 13px/500、选中 13px/600 等），
   `font:inherit` 简写会一次性重置多项字体度量，只看颜色查不到。
6. **静态防回归**：在单测里加样式文本断言——禁止未包 `:where()` 的 `.root <元素>` 选择器声明 `color`/`font*`；
   主按钮文字必须用宿主 `--dsw-alias-label-primary-foreground`；禁止硬编码品牌色（如 `#0C5B66` / `#74C7D0` / `--fsr-accent`）。
   参考实现：`dsh-feishu` 的 `test/client-redesign.test.mjs`（22 条中的最后一条）与 `scripts/check-panel-contrast.mjs`
   （`npm run check:panel`，本地脚本、不进 CI、打印每个控件的 ratio/计算色/字号/胜出规则）。

**通用模板**：`assets/host-render-harness/contrast-check.cjs`（选择器与类名全是 `__REPLACE_*__` 占位，按目标插件填；
在已填好 `TARGET` 和 `assets/` 的 harness 目录里运行 `node contrast-check.cjs`）。本次用 dsh-feishu 0.28.1 的
`lib/client.js` 实跑：13 个控件 × 浅/深主题全部 PASS，`logs` 为空。

**目视复核不能省**：脚本通过后仍逐张看截图，对用户截图做像素采样（取按钮文字核心像素与背景色，与 `getComputedStyle`
对照）；真机 0.28.0 实例当时未取到（本机只装 0.27.2 且宿主 401），诊断结论来自真实宿主 token CSS + harness 复现
（`底稿/12:77,153`），报告里要如实写上「未在真实 Electron 宿主实时 DOM 验证」。

## 4. 容器宽度测试（视口固定 1440）

宿主机 1440 视口 + 中央列 480 是正常态。**只改内容容器宽度，不改视口**：

```js
// 视口固定 1440×1000
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.goto(`${file}?theme=light&host=main`)
for (const w of [400, 480, 640]) {
  await page.evaluate((w) => {
    const el = document.querySelector('.content') // 按目标原型的内容容器改
    el.style.width = w + 'px'
  }, w)
  await page.waitForTimeout(100)
  const res = await page.evaluate(() => {
    const content = document.querySelector('.content')
    const row = document.querySelector('.field-row')
    const cs = getComputedStyle(row)
    return {
      contentW: content.clientWidth,
      cols: cs.gridTemplateColumns,
      fieldH: row.getBoundingClientRect().height,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
  console.log(w, res)
  await page.screenshot({ path: `${out}/container-${w}-volatile.png` })
}
```

- 400/480/640 都应是单列字段行、说明列宽 ≥内容宽 − padding（约 322/402/562），
  `scrollWidth == clientWidth`。
- 断言失败信号：说明列宽 <120px、行高 >4 行（一字一行）、横向溢出。

## 5. 宿主滚动模拟（主面板 main 路径）

宿主主列是定高 + `overflow:hidden` 的 flex 列；验证插件根是否自己滚：

```js
await page.goto(`${file}?theme=light&host=main`)
await page.evaluate(() => {
  document.documentElement.style.height = '800px'
  document.documentElement.style.overflow = 'hidden'
  document.body.style.height = '800px'
  document.body.style.overflow = 'hidden'
})
await page.mouse.move(700, 400)
await page.mouse.wheel(0, 900)   // 真实滚轮，不用 scrollTo
await page.waitForTimeout(150)
const scroll = await page.evaluate(() => {
  const root = document.querySelector('.frame') // 目标原型的滚动根
  return {
    rootOverflowY: getComputedStyle(root).overflowY,
    scrollTop: root.scrollTop,
    maxScroll: root.scrollHeight - root.clientHeight,
    lastBottom: [...root.querySelectorAll('*')].pop().getBoundingClientRect().bottom,
  }
})
console.log(scroll) // 期望 scrollTop > 0 且能到 maxScroll，最后元素 bottom <= 800
```

- 行路径 `?host=row`：不能嵌套滚动（内容容器 `overflow:visible`，由宿主 `.pageBody` 滚），
  标题块 `display:none`，内容列 max-width 960。
- macOS 让位：注入 `--dsh-frame-top-clearance: 48px` 到 `:root`，看顶栏与吸顶元素的 top 是否让出 48px。

## 6. 真实指针点击与探针

- 点击用 Playwright `locator.click()` / `page.mouse.click(x,y)`（真实指针），不要只 `element.click()`。
- 输入用 `locator.click()` + `keyboard.type()`，不要只改 `value`；验证 `input`/`change` 真的触发写入。
- 原生 `<select>`：headless Chromium 不渲染原生弹层；先用真实鼠标点击验证 `activeElement`，
  再用 `locator.selectOption()` 触发原生 change，并在报告里写明「弹层外观未看」。
- 每个交互后断言：
  - `activeElement` 不是 `BODY`（重绘后焦点恢复）；
  - 反馈文字出现（`保存中…`→`已保存`/`保存失败: …`/冲突文案）；
  - `aria-invalid` 只在格式非法时为 true，写失败时不设；
  - 二次确认：点击→确认/取消按钮出现、hint 出现→取消恢复→确认执行→最终反馈；
  - 没有 console/page error、没有失败网络请求。
- 探针脚本放 `/tmp/skill-author/probe.cjs`，把结果 JSON 存 `/tmp/skill-author/*.json`。
- 「保存中…」应立即出现（本次实测 30ms 内），不应有 300ms 级防抖延迟。

## 7. 覆盖核对方法

先读目标插件的现状清单（字段/状态项/操作）与 `src/client.js` 字典；脚本抽取原型字典与源码 zh 字典做逐键比对。

| 类 | 核对方法 | 输出 |
|---|---|---|
| 字段 | 集合对比：源码 `CONFIG_KEYS` 等 vs 原型 `[data-field]` 去重；控件类型、选项、校验、是否有行内保存按钮 | 应有多少 / 实际多少 / 差异列表 |
| 状态项 | 逐项列出现状清单编号 vs 原型 DOM 文本是否出现（含空态文案 `（无）`/`（未绑定）`/`（空）`/`未知`） | 应有多少 / 实际多少 / 差异列表 |
| 操作 | 逐项列出按钮/确认/成功/失败反馈；哪些可演示、哪些只有代码分支 | 应有多少 / 实际多少 / 差异列表 |
| 文案 | 逐字比对：标签 `key`、`explain_<key>`、`opt_*`、报错/反馈字符串与源码 zh 字典相等；页面标题/新增文案单列 | 差异行（原文 → 原型） |

- 字段 20 个时：20 标签 + 20 explain + 15 opt 全量比对；10 个时同样全量比对，不抽样。
- 状态项要区分「未知/无数据」与「假（未激活/未配置）」，不能推导成 false。
- 操作中的不可达分支（如版本失败无演示入口）标「未运行」，不要写成通过。

## 8. 已知缺陷类型清单（这次踩过的，逐条自查）

| 类型 | 现象 | 判据 / 修法 |
|---|---|---|
| SVG 无尺寸撑爆 | 警告图标渲染成 968×968，撑满一屏 | `.xxx svg { width:15px; height:15px; flex:none }`；所有内联 SVG 显式尺寸 |
| 降级态死按钮 | 无 rpc 时仍渲染「刷新」，点击无反应 | 降级态不渲染或禁用并说明；交互后必有可见反馈 |
| 重绘丢焦点 | 刷新/确认/保存后 `activeElement === BODY` | 重绘前记语义 key，重绘后恢复；或局部更新 |
| 视口断点 | 1440 视口 + 480 容器时字段说明一字一行 | 用 `@container` 或 `ResizeObserver` 按容器宽度 |
| 重复刷新控件 | 4 张卡各一个刷新 + 各一份「上次更新」 | 状态区顶部唯一刷新；卡片标题不放刷新 |
| 防抖与「即写」不符 | 数字输入等 320ms 才写，与现状每次 onChange 即写不同 | 去掉防抖，合法即时写 |
| 暴露内部接口名 | `数据来源 feishu/status`、空态写 endpoint、`connection.rpc` | 产品文案改用户语言；内部信息只留演示条 |
| 原始英文标签 | `armed`/`configured`/`statePath`、`source` 枚举裸显示 | 翻译或括号+tooltip；枚举映射人话 |
| 等高拉伸空白 | 两列 grid 短卡被拉到等高，底部空白 125px | 配对短卡、合并/跨列或 `align-items:start` |
| 明文未设置态永不出现 | 只读输入恒显示「（已设置）」 | 按状态切换已设置/未设置，并给演示入口 |
| 空数据被当假 | 空数据/无 rpc 推导成「未激活/未配置」 | 显式空态「暂无状态数据」，未知不等于 false |
| 文案指向错 | 警告写「下方应用凭据」但卡片在上方 | 改序或改文案 |
| 主题自建 | 自建 `data-theme` + 主题按钮，不接宿主 | 读 `body[data-ds-dark-theme]`/`--dsw-*`/theme 服务；删原型切换按钮 |
| 演示数据未标注 / 未清理 | 配置 tab 没「演示数据」；落地残留演示条 | 每个 tab 标「演示数据」；落地删干净 |
| 全局保存按钮 | 发明「保存全部」/未保存提示条 | 保持两类写入语义：volatile 即写，identity 行内保存 |
| tab Home/End 错 | Home/End 与方向键共用 toggle 逻辑 | Home→第一个、End→最后一个、Arrow 循环 |
| 写入失败设 aria-invalid | 服务端失败也把输入框标 red | 只回滚值；格式非法才设 invalid |
| 后代元素重置压过组件类 | 主按钮文字变深（浅 2.43:1 / 深 1.86:1）、tab 未选中 14px/400、输入框字体度量丢失；几何 harness 看不出 | 重置写 `.root :where(button,input,select,textarea){font:inherit;color:inherit}`；加静态断言 + 对比度脚本（§3.5） |
| 自带品牌色不随宿主翻转 | 原型青色主按钮/开关放进黑白灰宿主很突兀，深色下文字对比 1.86:1 | 控件全部映射宿主 token（`design-system.md` §1.9）；`label-on-color` 不翻转，不能当主按钮文字 |

## 9. 判定规则

1. **没看过的截图不算检查过**：DOM 断言通过 ≠ 目视检查；报告里写清看了哪些图、哪些只有断言。
2. **跑不起来的写「未运行」**：不写通过、不写省略、不默认没问题；在「未验证项」列出原因。
3. **验证必须由没写实现的人做**（或至少换一个上下文重新从零核）；实现者的自报问题要单列复核。
4. 每个缺陷给：位置（文件:行号或选择器）、现象、证据（截图/JSON/命令输出）、建议修法、严重度
   （阻断/重要/次要）。统计数字要能对上清单条目。
5. 「独立验证」与「终验」分开：验证报告后若文件又被改动，以最终文件哈希重新核阻断项
   （见 `底稿/04-评审-oldfox.md:7`）。
6. 最终交付前记录被测文件 sha256 与 mtime；验证开始/结束两次哈希一致。
7. **颜色/对比度必须断言，不能只看截图或只量几何**：浅/深主题各跑一次计算样式 + 对比度 + 胜出规则检查（§3.5）；
   截图目视是补充，不是替代。
