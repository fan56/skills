# 斯堪的纳维亚冷调设计系统（dsh-plugin-panel-design）

来源：定稿原型 `方案B/dsh-feishu-配置页-方案B.html` 的 `:root` 与组件 CSS，
以及 `底稿/04-评审-oldfox.md`、`底稿/06-终验-方案B.md`、`底稿/12-真机按钮配色诊断.md` 的结论。
token 数值逐字抄自原型，不凭印象改。

> **配色策略（0.28.1 用户纠正）**：§1 的 light / dark token（含青色 `--accent*`）**就是落地默认配色**——面板用
> 这套设计自己的两套 token，只跟随宿主明暗模式（`body[data-ds-dark-theme]`）与几何变量，**不取宿主主题的颜色**。
> 只有用户明确要求「融入宿主 / 和宿主其它页面一致」时才改用宿主 `--dsw-*` token。用户说「和主题一致」时，先确认
> 指设计的 light/dark 主题还是宿主主题色（详见 §1.9 与 `implementation-lessons.md` §12）。

---

## 1. Token（全量）

### 1.1 颜色 — light（默认）

| token | 值 | 用途 |
|---|---|---|
| `--bg` | `#F4F6F8` | 页面底、卡片内嵌底（stat/op-list）、输入浅底 |
| `--surface` | `#FFFFFF` | 卡片、输入、按钮底 |
| `--surface-2` | `#EAEFF3` | 分段控件轨道、悬停、禁用底、骨架 |
| `--ink` | `#14212B` | 主文字、标题 |
| `--ink-2` | `#3E4E5B` | 次级文字、标签、tab 未选中 |
| `--ink-3` | `#566673` | 说明、辅助、占位、禁用文字 |
| `--line` | `#D5DDE4` | 卡片边框、分隔线、tab 边 |
| `--line-strong` | `#7F8F9C` | 输入/按钮/开关边框、虚线演示条 |
| `--accent` | `#0C5B66` | 主按钮、选中/激活、开关开态、焦点环 |
| `--accent-hover` | `#094A53` | 主按钮悬停 |
| `--accent-ink` | `#FFFFFF` | 主按钮/开态上的文字 |
| `--accent-soft` | `#DDEEF0` | 版本 chip、开态开关底、选中软底 |
| `--ok` | `#196A43` | 成功文字、状态点 |
| `--ok-bg` | `#E2F1E9` | 成功徽标底 |
| `--warn` | `#7E4A0D` | 警告文字、重连徽标 |
| `--warn-bg` | `#FBF0DC` | 警告徽标/notice 底 |
| `--danger` | `#A1242E` | 错误文字、stale 横幅、aria-invalid 边框 |
| `--danger-bg` | `#F8E5E7` | 错误徽标/notice 底 |
| `--focus` | `#0C5B66` | `:focus-visible` 轮廓 |

### 1.2 颜色 — dark

| token | 值 | 用途 |
|---|---|---|
| `--bg` | `#121417` | 页面底 |
| `--surface` | `#181C20` | 卡片、输入、按钮底 |
| `--surface-2` | `#1E2429` | 分段轨道、悬停、禁用底 |
| `--ink` | `#E8EEF2` | 主文字 |
| `--ink-2` | `#B7C3CB` | 次级文字 |
| `--ink-3` | `#93A2AD` | 说明、辅助 |
| `--line` | `#2A3238` | 卡片边、分隔线（很淡但可见，约 1.2–1.3:1） |
| `--line-strong` | `#5F6E79` | 输入/按钮/开关边框 |
| `--accent` | `#74C7D0` | 主按钮、选中、焦点环 |
| `--accent-hover` | `#8ED4DB` | 主按钮悬停 |
| `--accent-ink` | `#0A1B1E` | 主按钮/开态上的文字 |
| `--accent-soft` | `#1B2E33` | 版本 chip、开态底 |
| `--ok` | `#6FCB95` | 成功文字 |
| `--ok-bg` | `#14261C` | 成功徽标底 |
| `--warn` | `#E3AD63` | 警告文字 |
| `--warn-bg` | `#2A2115` | 警告底 |
| `--danger` | `#F08A92` | 错误文字 |
| `--danger-bg` | `#2F1A1E` | 错误底 |
| `--focus` | `#74C7D0` | 焦点环 |

> 落地时不要保留原型 `:root[data-theme]` 选择器，改用宿主 `--dsw-*` 或
> `body[data-ds-dark-theme]` 分支（见 `host-contract.md` §5）。
> `--accent` / `--accent-hover` / `--accent-ink` / `--accent-soft` 在落地时原样保留为设计的 light/dark 配色
> （随 `body[data-ds-dark-theme]` 切换），见 §1.9。

### 1.3 字体

- 无衬线：`"SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", "Segoe UI", sans-serif`
- 等宽：`"SF Mono", ui-monospace, "JetBrains Mono", Menlo, Consolas, "Liberation Mono", monospace`
- `body` 字号 `--fs-md` 14px、行高 `1.6`、`letter-spacing: 0.01em`、`-webkit-font-smoothing: antialiased`。
- 数字列用 `font-variant-numeric: tabular-nums`；内部 id/路径/版本号/文本域用等宽。

### 1.4 字号标尺

| token | 值 | 用在哪 |
|---|---|---|
| `--fs-xs` | `12px` | 说明、徽标、chip、反馈、更新时间、等宽文本 |
| `--fs-sm` | `13px` | 字段名、表格行、按钮、tab、kv |
| `--fs-md` | `14px` | 正文、卡片内指标值（窄容器下） |
| `--fs-lg` | `15px` | 卡片标题、指标值 |
| `--fs-xl` | `18px` | 页面标题 |
| `--lh-body` | `1.6` | 正文行高 |

标题字重 650（`.page-title`、`card-title`），字段名 600，按钮 550，徽标 550。最小 12px。

### 1.5 圆角

| token | 值 | 用在哪 |
|---|---|---|
| `--radius-sm` | `4px` | tab、徽标、stat、op-list、焦点环默认 |
| `--radius-md` | `6px` | 按钮、输入、下拉、文本域、notice、stale 横幅、分段控件外壳 |
| `--radius-lg` | `8px` | 卡片、指标卡 |
| 999px | — | chip、开关胶囊 |

### 1.6 间距与尺寸（原型字面量，落地可收敛为变量）

- 内容列：`--content-max: 1040px`；`.content` padding `20px 24px 40px`（≤767 视口 `14px 16px 32px`）。
- 顶栏内边距 `10px 24px`；顶栏 `padding-top: var(--frame-top-clearance)`。
- 卡片 padding `16px`（≤680 容器 `14px`）；卡片头下间距 `12px`；卡片间 gap `16px`。
- 指标卡 grid 4 列，gap `12px`（窄容器 2 列 gap `8px`），padding `12px 14px`。
- 字段行：3 列 `minmax(0,1fr) minmax(180px,250px) minmax(130px,170px)`，gap `4px 16px`，padding `12px 0`，
  首行 `padding-top:4px`，行间 1px `--line` 顶边。≤680 容器单列 `1fr`、gap `8px`。
- 控件高：输入/下拉/开关 `min-height:34px`；按钮 `min-height:32px`（`.btn-sm` 28px）；tab 28–30px；
  主题按钮 32px；chip 26–28px 可点。
- notice：padding `10px 12px`，gap `8px`，图标 15×15（`flex:none`）。
- 原型里间距与控件尺寸仍是 px 字面量（约 236 处）；这不是 must-fix，但新写时优先用变量，
  例如 `--sp-1..--sp-6`、`--control-h`（`底稿/06-终验-方案B.md:35-39`）。

### 1.7 动效

```css
--motion: 150ms;
--ease: cubic-bezier(0.2, 0, 0, 1);
```

- 只过渡 `background-color`/`border-color`/`color`/`transform`/`opacity`；不要 `transition: all`。
- tab 面板进入：`panel-in` opacity .72→1 + translateY(2px)→0，150ms。
- 必须加：

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### 1.8 容器查询断点（按面板宽度，不是视口）

| 容器 | 条件 | 变化 |
|---|---|---|
| `panel`（`.content`） | `max-width: 900px` | `.status-grid` 单列；`.metrics` 2 列 gap 8 |
| `panel` | `max-width: 680px` | `.field-row` 单列；`.field-control-row` 换行、按钮 flex 撑满；`.stat-grid` 2 列；`.kv-row` 88px + 1fr；卡片/指标卡 padding 收紧；指标值 14px |
| `topbar`（`.topbar`） | `max-width: 560px` | 顶栏 padding `8px 16px`；tab padding `4px 7px` 12px 字号；主题按钮收紧 |
| viewport | `max-width: 767px` | 只调页面外边距与演示条 padding（宿主页面 gutters） |

### 1.9 落地时的配色策略（默认设计自带 light/dark，按需融入宿主）

**默认（路线 B）：设计自带的 light / dark 两套 token 原样落地。** 把 §1.1 / §1.2 整套写到 `.fsr-page` 与
`body[data-ds-dark-theme] .fsr-page`；只借用宿主的明暗开关与几何变量（`body[data-ds-dark-theme]`、
`--dsh-frame-top-clearance`、`--dsh-frame-leading-clearance`），**不取宿主主题的颜色**。关键映射：
- accent light `#0C5B66` / hover `#094A53` / ink `#FFFFFF` / soft `#DDEEF0`；dark `#74C7D0` / `#8ED4DB` / `#0A1B1E` / `#1B2E33`
- 主按钮：`background:var(--fsr-accent); color:var(--fsr-accent-ink)`（浅 7.77:1 / 深 9.11:1）
- 开关开态：开轨 `var(--fsr-accent)`、开滑块 `var(--fsr-accent-ink)`；焦点环 `--fsr-focus`（light `#0C5B66` / dark `#74C7D0`）
- 其余 ok/warn/err、ink/bg/surface/line 全部取 §1.1 / §1.2 的 light/dark 表，由 `body[data-ds-dark-theme]` 整体切。
- 兼容被锁测试：保留被锁的宿主 token 规则，其后用等特异度规则让原型色胜出并写注释（`implementation-lessons.md` §12；
  `src/client.js:585,713`）。落地实测 13 控件 × 浅深均 ≥4.5:1（commit `a774c59`）。

**仅当用户明确要求「融入宿主主题 / 和宿主其它页面一致」时才走路线 A**：控件颜色全部从 `--dsw-alias-*` 取，
随 `body[data-ds-dark-theme]` 自动翻转。以下为路线 A 的参考对照（不是默认）。
实测 token（`底稿/12:29-38`）：`--dsw-alias-label-primary` 浅 `#0F1115` / 深 `#F9FAFB`；`label-secondary`
浅 `#61666B` / 深 `#CFD3D6`；`label-primary-foreground` 浅 `#FFF` / 深 `#0F1115`；`brand-primary`
浅 `#0F1115` / 深 `#F9FAFB`；`button-primary-fill` 浅 `#0F1115` / 深 `#F9FAFB`；`button-primary-hover`
浅 `#43454A` / 深 `#EBEEF2`；`label-tertiary` 浅 `rgb(129,133,140)` / 深 `rgb(173,178,184)`；
`border-l3` 浅 `rgba(0,0,0,.12)` / 深 `rgba(255,255,255,.16)`；`switch-thumb` 浅 `#FFF` / 深 `rgb(173,178,184)`；
`state-success-primary` 浅/深 `rgb(34,197,94)`，`state-error-primary` 浅 `rgb(236,19,19)` / 深 `rgb(242,90,90)`，
`state-warn-primary` 浅/深 `rgb(245,158,11)`。
**`--dsw-alias-label-on-color` 在浅/深两套主题都是 `rgb(255,255,255)`、不翻转，不要把它当主按钮文字色。**

| 控件 | 宿主 token（落地映射） | 预期对比度（`底稿/12:126-134` 实测） |
|---|---|---|
| 主按钮 | 背景 `--dsw-alias-button-primary-fill`；文字 `--dsw-alias-label-primary-foreground`；hover `--dsw-alias-button-primary-hover`；边框同背景 | 浅 18.90:1；深 18.08:1（hover 浅 9.59:1 / 深 16.24:1） |
| 次按钮 | 背景 `--dsw-alias-bg-layer-1`；文字 `--dsw-alias-label-primary`；边框 `--dsw-alias-border-l3`；hover 背景 `--dsw-alias-interactive-bg-hover` | 浅 18.90:1；深 15.03:1 |
| 静默按钮 | 透明底；文字 `--dsw-alias-label-secondary`；hover `interactive-bg-hover` + `label-primary` | 浅 5.80:1；深 12.11:1 |
| Tab 轨道 / 选中块 / 文字 | 轨道 `--dsw-alias-interactive-bg-hover`（或 `bg-module-platform`）；选中块 `--dsw-alias-bg-layer-1`（或 `bg-layer-3`）+ 边框 `--dsw-alias-border-l3`；未选中文字 `label-secondary`，选中 `label-primary`；13px，weight 500（或选中 600） | 浅未选 5.22:1 / 选中 18.90:1；深未选 9.77:1 / 选中 15.03:1（`bg-layer-3` 11.57:1） |
| 开关 | 关轨 `--dsw-alias-border-l3`；开轨 `--dsw-alias-brand-primary`；开滑块 `label-primary-foreground`；关滑块 `--dsw-alias-switch-thumb`；文字 `label-secondary`（开态 `label-primary`） | 开：浅 18.90:1；深 18.08:1 |
| 徽标 neutral | 背景 `--dsw-alias-bg-module-platform`；文字 `--dsw-alias-label-secondary` | 浅 5.36:1；深 8.03:1 |
| 徽标 ok/warn/danger | 宿主 Tag 配方：文字 `--dsw-alias-state-{success,warn,error}-primary`，背景 `color-mix(in srgb, <state> 10–12%, transparent)`——**浅色不达 AA**（ok 2.09:1、warn 1.96:1，宿主自身也如此）；改用可读性优先：文字 `color-mix(in srgb, <state> 50–70%, var(--dsw-alias-label-primary))`，背景 10–12% 淡染 | 浅色旧 60% 混色 ok 徽标仅 4.39:1（需 50% 才 ≥4.5）；深色宿主配方 ok 6.86:1 |
| 焦点环 | `--dsw-focus-ring-color`，fallback `--dsw-alias-state-business-primary` | 随宿主 |
| 输入框 / textarea | 文字 `--dsw-alias-label-primary`；背景 `bg-layer-1`；边框 `border-l3` | 浅/深均 ≥4.5:1（用对比度脚本验） |

- 无论走哪条路线，颜色要成为**唯一胜出规则**：不能有 `.fsr-page button{color:inherit}` 这类特异度 `(0,1,1)` 的后代重置压过组件类；
  重置必须写成 `.fsr-page :where(button,input,select,textarea){font:inherit;color:inherit}`（见 `implementation-lessons.md` §11）。
- 落地验证：浅/深两套主题对每个控件断言计算样式 + 对比度 ≥4.5:1 + 胜出规则不是后代重置（见 `verification.md` §3.5
  与 `assets/host-render-harness/contrast-check.cjs`）。

## 2. 版式

整体是「顶栏 + 分段控件 tab + 内容区」三段，不是独立网站，不画宿主侧栏/窗口外壳。

- **吸顶顶栏** `.topbar`：`position:sticky; top:0; z-index:20; background:var(--bg); border-bottom:1px solid var(--line); padding-top:var(--frame-top-clearance)`。
  - 左侧标题块：`h1` 18px + 版本 chip（等宽、accent-soft）；Plugins 行路径隐藏整个标题块。
  - 右侧工具：分段 tab + 原型主题按钮（落地删除）。
  - 窄容器（≤560 容器宽）tab 与标题换两行，不横向滚动。
- **分段控件 tab** `.tabs`：inline-flex，2px padding，`--surface-2` 底 + `--line` 边 + 6px 圆角；
  选中项 `--surface` 底 + `--line` 边 + 650 字重；≥28px 高。`role=tablist/tab/tabpanel`，
  ArrowLeft/Right 循环，Home 第一个，End 最后一个，非选中 `tabindex=-1`。
  - tab 数量：**按插件字段真实分组决定**。本次 dsh-feishu 是 4 个（状态 / 运行参数 / 身份与接入 / 应用凭据），
    是产品拍板的结果（`底稿/06-终验-方案B.md:45`）；字段少（例如 <8 个）不要硬拆，1–2 个 tab 或单页即可。
    删掉某个区块（如明文只读）也是产品决定，要用户确认后才做。
- **内容区** `.content`：`max-width: var(--content-max)`、居中、`container-type: inline-size`；
  每个 panel 一个 `<section role=tabpanel>`。
- 内容宽度：主面板路径限宽 1040 居中；行路径宿主限宽 960，插件内容同宽 960。

### 卡片 / 表格 / 定义列表 / 指标卡：何时用

| 形式 | 什么时候用 | 注意 |
|---|---|---|
| 卡片 `.card`（8px 圆角、1px 边、16px 内边距） | 逻辑上独立的一组信息或操作；每组一个标题 | 卡内不再套卡（避免卡片套卡片）；一屏不要摆满卡片墙 |
| 定义列表 `.kv`（`104px 1fr`，行间 1px 顶边） | 只读详情：连接状态、运行态、版本、动作；键短（≤6 字）值可变长 | 长值 `overflow-wrap:anywhere`；`dt` 用 `--ink-2`、`dd` 用 `--sm` |
| 指标卡 `.metric-card` | 只放 3–4 个「一眼结论」：状态 + 短值（长连接、激活状态、配置状态、绑定会话） | 只放结论，不复述详情卡字段；标签不挂内部 key；值窄容器可换行 |
| 数据表格 | 多个同类记录、列对齐、需要扫读（>3 行同结构） | 数字列右对齐 tabular-nums；行高要有呼吸；不加斑马纹 |
| 内嵌小卡 `.stat`（`--bg` 底、6px 圆角） | 一组计数（配置/已配对/环境变量/生效并集） | 4 列 grid，≤680 容器 2 列；标签 12px 三级色，数值 15px 600 |
| 列表 `.op-list` | open_id 等原始标识符逐行展示 | 等宽 12px、`--bg` 底、6px padding、`overflow-wrap:anywhere` |

**指标卡 vs 详情卡（避免重复）**：指标卡只放「结论」（状态/on-off/绑没绑），详情卡只放「细节」
（重连次数、最近错误、时间、域名、作用域、路径）。同一个字段只能出现一次；校验方式是在 DOM 文本里
对比指标卡与详情卡标签无重复（`底稿/06-终验-方案B.md:60`）。

### 状态 tab 推荐结构

1. 顶部 `.status-top`：左侧「演示数据」徽标（落地删），右侧唯一「上次更新 HH:MM:SS + 刷新」。
   **整个状态区只有一个刷新按钮**，卡片标题不再各自重复（原型的 B-10、`底稿/02-验证-方案B.md:79-83`）。
2. 指标带 `.metrics`（4 项）。
3. 两列 `.status-grid`：连接状态卡、运行状态卡、版本/升级卡、动作卡、管理员名单卡、应用凭据卡。
   注意等高拉伸导致短卡留白（D-01，`底稿/06-终验-方案B.md:21-27`）：配对短卡或让版本+动作合并/跨列，
   不要 `align-items:stretch` 后留 125px 空白。
4. 版本/升级块独立成卡或顶栏常驻，不塞进连接卡（oldfox #17，`底稿/04-评审-oldfox.md:187`）；
   动作块独立成卡，不要没有标题地夹在两张卡之间（oldfox #8，`:178`）。

## 3. 组件模式

### 3.1 状态行 `.state`

`inline-flex; gap:6px; font: 600 13px`；`.dot` 8px 圆点 `background:currentColor`；
变体 `state-ok`（ok）、`state-warn`（warn）、`state-danger`（danger）、`state-muted`（ink-3）。
用在指标值、状态摘要；不要用纯颜色表达状态，同时要有文字。

### 3.2 字段行 `.field-row`

三列：信息（标签 + 说明 + 可选额外提示）/ 控件 / 反馈（`minmax(130px,170px)`）。

- 标签：`.field-name` 13px 600；switch 用 `<span id=lbl-...>`（`aria-labelledby`），
  其他控件用 `<label for=...>`。有「会重连机器人」等语义时加 `.badge`（warn）在标签同行。
- 说明：`.field-desc` 13px `--ink-3`，放在控件上方/左侧信息列，不藏在 tooltip 里。
- 控件：switch（原生 `button[role=switch]`，轨道 28×16 + thumb 12px，可见文字仅 开/关，开态 accent-soft 底）；
  select（原生 `<select>`，自绘 12px 箭头，data: SVG 按主题两色）；number（`input[type=number]`，`inputmode=numeric`）；
  text（等宽 + 行内保存按钮）；textarea（等宽，`resize:vertical`，`min-height:78px`，行内主按钮）。
- 行内反馈列：`.field-feedback` 12px，`min-height:20px`，`role=status aria-live=polite`；
  `fb-saving`（ink-3）、`fb-ok`（ok, 550）、`fb-err`（danger, 550）。控件 `aria-describedby` 同时指向说明与反馈。
- 写入语义：switch/select 改动即写；number 每次合法 `input` 即时校验并写（**不要防抖**，
  原型的 320ms 防抖与现状不符，B-08）；text/textarea 带行内保存按钮。失败时回滚控件值，
  只设反馈文字，不要把写入失败标成 `aria-invalid`（只有格式非法才设 `aria-invalid=true`）。
- 行高承诺：三列固定会在无反馈时占 170px 空白，这是原型的已知取舍（`底稿/02-验证-方案B.md:99-100`）；
  窄容器下折叠为单列。

### 3.3 二次确认（行内展开，不用弹窗）

模式：点击动作按钮 → 同一位置替换为「确认 X」（主/危险按钮）+「取消」（quiet），旁边 `confirmHint`
「再次点击以确认」；确认中按钮标签变化，取消恢复；完成后回到原按钮并显示结果反馈。
现有四个：升级、解绑当前会话、强制重连、清除凭据。保留原 `confirmHint` 文案，不发明全局确认弹窗。

### 3.4 刷新与上次更新时间

- 顶部唯一工具栏：`上次更新 HH:MM:SS`（等宽）+「刷新」；点击后按钮 `读取中…` 且 disabled。
- 刷新失败但已有数据：保留旧数据，顶部加 `.stale-banner`（danger-bg、danger 文字、15×15 警告图标
  `flex:none`，文案 `读取运行状态失败：{msg}`）；**SVG 必须写尺寸**，否则会撑成 968×968
  （oldfox #2，`底稿/04-评审-oldfox.md:170`）。
- 无 `connection.rpc` 等降级态不渲染刷新按钮（dead button 是 B-02）。

### 3.5 版本 / 升级块

- 当前版本、最新版本、更新状态行；有新版本显示可点 chip `vX → vY`（等宽 accent chip），点击重新检查；
- 「检查更新」「升级」按钮，升级两步确认；状态：`已是最新`（ok）/`检查中…`/`升级中…`/`已升级到 {version}，重启 dsh 后生效`/失败 + 重试；
- 版本 chip 在降级态显示 `（无）` 或隐藏，不能与卡片矛盾（B-07）；
- 挂载自动检查一次、不轮询（`底稿/01-现状清单.md:180`、`:352`）。

### 3.6 动作块

独立卡片（标题如「会话操作」），每行一个动作：说明 + 按钮 + 二次确认 + 结果反馈
（`已解绑`、`重连完成`、`操作失败：{msg}`）。忙时禁用。无 `rpc` 时整块隐藏。

### 3.7 状态态（空 / 加载 / 错 / 降级）

| 态 | 呈现 | 要求 |
|---|---|---|
| 加载中（首次） | `读取中…` + 3–4 条 10px 高骨架条（`--surface-2`） | 不要空白或闪布局 |
| 空数据 | 独立 `.state-card`：标题「暂无状态数据」+ 说明「暂时没有可显示的运行状态，可重新读取或检查连接。」+「重新读取」 | 不要写 endpoint；不要把未知推导成「未激活/未配置」 |
| 首次读取失败 | 错误文案 `读取运行状态失败：{msg}` + 「重试」 | 重试要能真正回到正常或再次失败 |
| 有数据后刷新失败 | 顶部 stale 横幅 + 旧数据保留 | 图标 15×15 |
| 宿主无 rpc | 顶部 `宿主未提供 connection.rpc，无法读取状态。`（产品文案可改成新人可执行的下一步），动作块隐藏，身份字段禁用，版本显示 `（无）` | 不出现死按钮 |
| 无表单（formSource 缺失） | 运行参数区替换为「宿主未提供可写表单（重启 dsh 后本插件才有可写字段）。」 | |
| 凭据服务不可用 | 「暂时无法读取应用凭据。请重启 dsh 后再试；如仍失败，请检查凭据服务是否已启用。」；仅可读时「凭据服务不可写，当前仅可查看状态。」 | 不要「宿主未提供凭据服务」黑话 |
| 整页异常 | try/catch 输出 `该区块在当前宿主不可用：{msg}` | React 侧保证缺 props 不抛 |

## 4. 状态覆盖清单（原型必须都能通过演示开关切到）

- 读取：加载中、正常、空数据、首次失败、已有数据后刷新失败（stale）、宿主无 rpc、无表单、凭据服务不可用/不可写。
- 连接：`idle` / `connecting` / `connected` / `reconnecting` / `failed` / `unknown`（未知文案回落「未知」）。
- 写入：保存中、已保存、保存失败、revision 冲突（`已被其他端修改，请重试`）、校验错误（`请输入数字`、
  `必须在 {min} 到 {max} 之间`、`引用名只能由字母、数字、下划线组成，且不能以数字开头。`）。
- 版本：检查中、已是最新、有更新（chip 可点）、升级中、已升级（重启提示）、检查失败、升级失败 + 重试。
- 动作：成功/失败 + 四个二次确认 + 取消。
- 凭据：已配置/未配置、可写/不可写、清除二次确认、空 draft 禁用保存。
- 禁用：无 rpc 时的身份控件、无 formSource 时的运行参数、忙时按钮。
- 连接未知/字段缺失不抛异常、不推导假状态。

## 5. 文案规则

- 不暴露内部接口名和内部 key：`feishu/status`、`connection.rpc`、`armed`/`configured`/`statePath`
  这类原始 key 不能裸挂在产品 UI（保留原标签的英文 key 可放括号/ tooltip：
  「激活状态（armed）」，或彻底翻译）。
- 原始英文标签要么翻译，要么挂 `title`/tooltip；`source` 枚举 `config|env|refs|none`
  映射为人话（配置文件/环境变量/凭据服务/无）。
- 报错写新人可执行的下一步：「暂时无法读取应用凭据。请重启 dsh 后再试；如仍失败，请检查凭据服务是否已启用。」
  而不是「宿主未提供 connection.rpc」。
- 保留现有字段标签/说明/选项/报错原文（重设计不改写含义）；逐字复制的现有文案包括
  `（无）`、`（未绑定）`、`（空）`、`未知`、`已保存`、`保存失败`、`再次点击以确认`、`已是最新`。
- 演示数据必须标注「演示数据」徽标；演示开关条固定在内容之外（独立 footer、上下虚线边框、
  标题「原型演示开关，非真实界面」）；落地时全部删除。
- 中文全角标点，数字与中文间加空格；不用 emoji；不用「实时/自动刷新」承诺（`explain_statusIntervalMs`
  原文中的「实时」是既有说明，保留原文）。

## 6. 风格边界：什么会让它退化成通用 SaaS 仪表盘

- 卡片墙 / 一屏 6+ 张白卡；
- 顶部 4 个等宽 KPI 砖（大数字 + 小标签）当装饰，而不是只放 3–4 个真结论；
- 卡片套卡片（card 嵌 card）；
- 胶囊滥用（tab、徽标、按钮全是 pill）；本系统里只有 chip 与 switch 用 999px；
- 渐变、投影、彩色大底、indigo 紫、emoji、图标堆砌；
- 2 列网格里短卡被拉伸成大块空白（`stretch` 的 125px 空白，D-01）；
- 视觉密度靠加大间距撑「高级」：间距克制（16/12/8/4），靠层级与留白呼吸，不靠装饰。
- 冷调但不要冷灰蓝「后台模板」感：用 `--ink` 偏蓝黑 + `--accent` 深青，浅灰蓝底 `#F4F6F8`，
  唯一强强调色用于主操作/选中/焦点。（落地默认沿用这套——设计自己的 light/dark 配色只随宿主明暗切换；仅用户明确
  要求融入宿主时才改用宿主 token，见 §1.9。）

## 7. 可访问性

- 语义：`<header>` / `<main>` / `<section role=tabpanel>` / `<dl>` / `<ul>`；标题层级不跳级。
- 键盘：tablist 支持 ArrowLeft/Right/Home/End（Home→第一个，End→最后一个）；所有控件原生可聚焦；
  行内确认按钮在重绘后恢复焦点。
- 焦点：`:focus-visible { outline:2px solid var(--focus); outline-offset:2px }`；输入框再加 1px 边；
  dark 焦点环用 `--accent`（对比度 ≥7:1）。落地默认仍用 `--fsr-focus`（light `#0C5B66` / dark `#74C7D0`）；
  仅走「融入宿主」路线时才换宿主 `--dsw-focus-ring-color`（见 §1.9）；不用 `outline:none` 无补偿。
- 重绘后焦点恢复：记录 `activeElement` 的语义 key（`data-action`/`data-field` 等），重绘后按 key 恢复；
  原型实现见 `方案B.html:1281-1323` 的 `focusKeyOf`/`restoreFocus`/`withFocusRestore`。
- 对比度：正文/说明 ≥4.5:1，非文本（边框、焦点）≥3:1；原型实测 light/dark 均 0 项低于 4.5:1
  （`底稿/02-验证-方案B.md:191`）。
- `prefers-reduced-motion: reduce` 停掉过渡与动画（见 §1.7）。
- 触控目标 ≥24×24（手机宽度）；switch/按钮 28–34px 高。
- 图标 `aria-hidden="true"`；明确的 `aria-label` 用于图标按钮；`role=status aria-live=polite` 用于行内反馈；
  错误 banner 可用 `role=alert`。
