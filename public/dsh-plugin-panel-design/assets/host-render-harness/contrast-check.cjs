#!/usr/bin/env node
/*
 * Computed-style + text-contrast assertion example for host-render-harness.
 *
 * Fill every __REPLACE_*__ value in CONFIG (selectors + class names + reset guard).
 * Run after `shots.cjs`, from the harness copy that already has assets/ populated:
 *   NODE_PATH=... PLAYWRIGHT_BROWSERS_PATH=... PLAYWRIGHT_CHROMIUM_EXECUTABLE=... \
 *   node contrast-check.cjs
 *
 * Optional: PLUGIN_CLIENT=/path/to/lib/client.js — copies this harness to a temp dir
 * and swaps assets/plugin-client.js so the harness dir itself is not modified.
 * Exits non-zero on any ratio below CONFIG.minRatio, a winning colour rule that is a
 * descendant element reset, font expectation mismatch, or console/page error.
 */
const fs = require('fs')
const os = require('os')
const path = require('path')
const { createRequire } = require('module')
const { pathToFileURL } = require('url')

/* ── CONFIG: replace with the target plugin's selectors / classes ─────── */
const CONFIG = {
  harnessDir: process.env.PANEL_HARNESS_DIR || __dirname,
  pluginClient: process.env.PLUGIN_CLIENT || '',
  minRatio: 4.5,
  themes: ['light', 'dark'],
  mountPath: 'main',
  selectors: {
    root: '__REPLACE_ROOT_SELECTOR__',          // e.g. '.my-plugin-page'
    tab: '__REPLACE_TAB_SELECTOR__',            // e.g. '.my-plugin-tab' (all tabs are clicked)
  },
  // Winning `color` rule must NOT match this regex (guards against descendant element resets
  // such as `.root button{color:inherit}` outranking component classes).
  resetGuardPattern: '__REPLACE_RESET_GUARD_REGEX__',
  // One row per control. `probe` creates the element inside the root when the selector is
  // absent on the mounted page (same class the plugin uses, so component rules apply).
  targets: [
    {
      name: 'primary-button',
      selector: '__REPLACE_PRIMARY_BUTTON_SELECTOR__',
      probe: { tag: 'button', className: '__REPLACE_PRIMARY_BUTTON_CLASS__', text: '保存' },
      // Optional: expected computed `color` = the design's accent-ink variable per theme
      // (fill from the design tokens, e.g. light 'rgb(255, 255, 255)' / dark 'rgb(10, 27, 30)';
      // delete this key to skip). Do NOT hardcode a host token here unless the chosen route
      // is "blend into host theme".
      expectColor: { light: '__REPLACE_LIGHT_ACCENT_INK__', dark: '__REPLACE_DARK_ACCENT_INK__' },
    },
    {
      name: 'secondary-button',
      selector: '__REPLACE_SECONDARY_BUTTON_SELECTOR__',
      probe: { tag: 'button', className: '__REPLACE_SECONDARY_BUTTON_CLASS__', text: '刷新' },
    },
    {
      name: 'quiet-button',
      selector: '__REPLACE_QUIET_BUTTON_SELECTOR__',
      probe: { tag: 'button', className: '__REPLACE_QUIET_BUTTON_CLASS__', text: '清除' },
    },
    {
      name: 'tab-unselected',
      selector: '__REPLACE_TAB_UNSELECTED_SELECTOR__',
      probe: { tag: 'button', className: '__REPLACE_TAB_CLASS__', text: '状态' },
    },
    {
      name: 'tab-selected',
      selector: '__REPLACE_TAB_SELECTED_SELECTOR__',
      probe: { tag: 'button', className: '__REPLACE_TAB_SELECTED_CLASS__', text: '状态' },
    },
    {
      name: 'switch-on',
      selector: '__REPLACE_SWITCH_ON_SELECTOR__',
      probe: { tag: 'button', className: '__REPLACE_SWITCH_ON_CLASS__', text: '开' },
    },
    {
      name: 'switch-off',
      selector: '__REPLACE_SWITCH_OFF_SELECTOR__',
      probe: { tag: 'button', className: '__REPLACE_SWITCH_OFF_CLASS__', text: '关' },
    },
    {
      name: 'badge-neutral',
      selector: '__REPLACE_BADGE_NEUTRAL_SELECTOR__',
      probe: { tag: 'span', className: '__REPLACE_BADGE_NEUTRAL_CLASS__', text: '已配置' },
    },
    {
      name: 'badge-ok',
      selector: '__REPLACE_BADGE_OK_SELECTOR__',
      probe: { tag: 'span', className: '__REPLACE_BADGE_OK_CLASS__', text: '已配置' },
    },
    {
      name: 'badge-warn',
      selector: '__REPLACE_BADGE_WARN_SELECTOR__',
      probe: { tag: 'span', className: '__REPLACE_BADGE_WARN_CLASS__', text: '警告' },
    },
    {
      name: 'badge-danger',
      selector: '__REPLACE_BADGE_DANGER_SELECTOR__',
      probe: { tag: 'span', className: '__REPLACE_BADGE_DANGER_CLASS__', text: '错误' },
    },
    {
      name: 'input',
      selector: '__REPLACE_INPUT_SELECTOR__',
      probe: { tag: 'input', className: '__REPLACE_INPUT_CLASS__', text: '' },
    },
    {
      name: 'textarea',
      selector: '__REPLACE_TEXTAREA_SELECTOR__',
      probe: { tag: 'textarea', className: '__REPLACE_TEXTAREA_CLASS__', text: 'a' },
    },
  ],
}
/* ── end CONFIG ───────────────────────────────────────────────────────── */

function loadPlaywright() {
  const req = createRequire(__filename)
  try { return req('playwright') } catch { /* try env paths */ }
  const roots = []
  if (process.env.NODE_PATH) roots.push(...process.env.NODE_PATH.split(path.delimiter))
  const npx = path.join(os.homedir(), '.npm', '_npx')
  if (fs.existsSync(npx)) {
    for (const entry of fs.readdirSync(npx)) roots.push(path.join(npx, entry, 'node_modules'))
  }
  for (const root of roots) {
    try { return createRequire(path.join(root, 'noop.js'))('playwright') } catch { /* next */ }
  }
  throw new Error('playwright not found; set NODE_PATH to a node_modules directory that contains it')
}

function findChromium() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
  const cache = path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright')
  if (!fs.existsSync(cache)) return undefined
  for (const entry of fs.readdirSync(cache)) {
    if (!entry.startsWith('chromium_headless_shell-')) continue
    const dir = path.join(cache, entry)
    for (const plat of fs.readdirSync(dir)) {
      const candidate = path.join(dir, plat, 'chrome-headless-shell')
      if (fs.existsSync(candidate)) return candidate
    }
  }
  return undefined
}

async function main() {
  let harnessDir = CONFIG.harnessDir
  if (CONFIG.pluginClient) {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-contrast-'))
    fs.cpSync(harnessDir, temp, { recursive: true })
    fs.copyFileSync(CONFIG.pluginClient, path.join(temp, 'assets', 'plugin-client.js'))
    harnessDir = temp
  }
  if (!fs.existsSync(path.join(harnessDir, 'assets', 'plugin-client.js'))) {
    throw new Error(`missing ${path.join(harnessDir, 'assets', 'plugin-client.js')} (copy the built client artifact)`)
  }
  const guard = new RegExp(CONFIG.resetGuardPattern)

  const { chromium } = loadPlaywright()
  const executablePath = findChromium()
  const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const logs = []
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return
    const text = msg.text()
    if (text.includes('Unsafe attempt to load URL file:')) return
    logs.push(`console.error: ${text}`)
  })
  page.on('pageerror', (err) => logs.push(`pageerror: ${err.message}`))
  await page.goto(pathToFileURL(path.join(harnessDir, 'harness.html')).href)
  await page.waitForFunction(() => window.__bootInfo || window.__bootError, { timeout: 15000 })
  const boot = await page.evaluate(() => ({ error: window.__bootError || null }))
  if (boot.error) throw new Error(`harness boot failed: ${boot.error}`)

  const cdp = await page.context().newCDPSession(page)
  await cdp.send('DOM.enable')
  await cdp.send('CSS.enable')

  let failures = 0
  for (const theme of CONFIG.themes) {
    await page.evaluate(({ mountPath, theme }) => window.__harness.mount(mountPath, theme), { mountPath: CONFIG.mountPath, theme })
    await page.waitForSelector(CONFIG.selectors.root, { timeout: 10000 })
    await page.waitForTimeout(400)
    // Click every tab so lazily shown panels are in the DOM, then create missing probes.
    await page.evaluate(({ rootSel, tabSel, targets }) => {
      const root = document.querySelector(rootSel)
      if (!root) return
      for (const tab of document.querySelectorAll(tabSel)) tab.click()
      for (const target of targets) {
        if (document.querySelector(target.selector)) continue
        const el = document.createElement(target.probe.tag)
        el.className = target.probe.className
        el.textContent = target.probe.text
        el.setAttribute('data-contrast-probe', target.name)
        root.appendChild(el)
      }
    }, { rootSel: CONFIG.selectors.root, tabSel: CONFIG.selectors.tab, targets: CONFIG.targets })
    await page.waitForTimeout(200)
    console.log(`\n=== ${theme} ===`)
    for (const target of CONFIG.targets) {
      const result = await page.evaluate((selector) => {
        const el = document.querySelector(selector)
        if (!el) return null
        const parse = (value) => {
          const s = String(value || '').trim()
          if (s === 'transparent' || s === '') return { r: 0, g: 0, b: 0, a: 0 }
          if (s.startsWith('color(')) {
            const nums = (s.match(/[\d.]+/g) || []).map(Number)
            return { r: nums[0] * 255, g: nums[1] * 255, b: nums[2] * 255, a: nums.length > 3 ? nums[3] : 1 }
          }
          const nums = (s.match(/[\d.]+/g) || []).map(Number)
          return { r: nums[0] ?? 0, g: nums[1] ?? 0, b: nums[2] ?? 0, a: nums.length > 3 ? nums[3] : 1 }
        }
        const over = (top, bottom) => ({
          r: top.r * top.a + bottom.r * (1 - top.a),
          g: top.g * top.a + bottom.g * (1 - top.a),
          b: top.b * top.a + bottom.b * (1 - top.a),
          a: 1,
        })
        const chain = []
        for (let node = el; node !== null; node = node.parentElement) chain.unshift(node)
        let bg = { r: 255, g: 255, b: 255, a: 1 }
        for (const node of chain) bg = over(parse(getComputedStyle(node).backgroundColor), bg)
        const fg = over(parse(getComputedStyle(el).color), bg)
        const lin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
        const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
        const l1 = lum(fg); const l2 = lum(bg)
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
        const cs = getComputedStyle(el)
        return {
          color: cs.color, backgroundColor: cs.backgroundColor,
          fg: `rgb(${fg.r.toFixed(0)},${fg.g.toFixed(0)},${fg.b.toFixed(0)})`,
          bg: `rgb(${bg.r.toFixed(0)},${bg.g.toFixed(0)},${bg.b.toFixed(0)})`,
          ratio: +ratio.toFixed(2),
          fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontFamily: cs.fontFamily,
        }
      }, target.selector)
      if (result === null) {
        console.error(`FAIL ${theme} ${target.name}: selector ${target.selector} not found`)
        failures += 1
        continue
      }
      const { root: docRoot } = await cdp.send('DOM.getDocument', { depth: 1 })
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: docRoot.nodeId, selector: target.selector })
      let winner = '(none)'
      if (nodeId) {
        try {
          const matched = await cdp.send('CSS.getMatchedStylesForNode', { nodeId })
          const withColor = []
          for (const entry of matched.matchedCSSRules ?? []) {
            const hasColor = (entry.rule.style.cssProperties ?? []).some((prop) => prop.name === 'color' && !prop.disabled)
            if (hasColor) withColor.push(entry.rule.selectorList.text)
          }
          if (withColor.length > 0) winner = withColor[withColor.length - 1]
        } catch { /* best-effort winner */ }
      }
      const ratioOk = result.ratio >= (target.minRatio ?? CONFIG.minRatio)
      const guardOk = !guard.test(winner)
      const colorOk = target.expectColor === undefined || target.expectColor[theme] === undefined || result.color === target.expectColor[theme]
      const fontSizeOk = target.expectFontSize === undefined || result.fontSize === target.expectFontSize
      const fontWeightOk = target.expectFontWeight === undefined || result.fontWeight === String(target.expectFontWeight)
      const ok = ratioOk && guardOk && colorOk && fontSizeOk && fontWeightOk
      if (!ok) failures += 1
      console.log(
        `${ok ? 'PASS' : 'FAIL'} ${target.name.padEnd(16)} ratio=${result.ratio.toFixed(2)} ` +
        `color=${result.fg} bg=${result.bg} font=${result.fontSize}/${result.fontWeight} winner=${winner}` +
        `${guardOk ? '' : '  <- descendant reset wins'}` +
        `${colorOk ? '' : `  <- expected color ${target.expectColor[theme]}`}` +
        `${fontSizeOk && fontWeightOk ? '' : '  <- font expectation mismatch'}`,
      )
    }
  }

  if (logs.length > 0) {
    console.error('\nconsole/page errors:\n' + logs.join('\n'))
    failures += logs.length
  }
  await browser.close()
  if (failures > 0) {
    console.error(`\n${failures} contrast check failure(s)`)
    process.exit(1)
  }
  console.log('\nAll computed-style / contrast checks passed (light + dark).')
}

main().catch((error) => { console.error(error); process.exit(1) })
