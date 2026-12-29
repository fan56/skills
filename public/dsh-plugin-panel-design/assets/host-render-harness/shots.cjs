/*
 * Screenshot matrix + layout metrics against the host-style harness.
 *
 * Run (Node 24+, Playwright resolvable):
 *   NODE_PATH=/path/to/node_modules \
 *   PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright \
 *   node shots.cjs
 *
 * Optional host-geometry scenario:
 *   DARWIN_CLEARANCE=48px CENTER_COL=480 node shots.cjs
 *
 * Outputs: $OUT_DIR/shots/*.png and $OUT_DIR/metrics.json (OUT_DIR defaults to ./out).
 */
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const { pathToFileURL } = require('url')

/* Replace every __REPLACE_*__ value with the target plugin's selectors / CSS vars. */
const CONFIG = {
  widths: [1440, 1024, 768, 390],
  heightFor: (width) => (width === 390 ? 844 : 900),
  themes: ['light', 'dark'],
  paths: ['main', 'row'],
  // Widths at which every tab is clicked and captured (add 390 to cover narrow tab pages).
  tabWidths: [1440],
  selectors: {
    root: '__REPLACE_ROOT_SELECTOR__',            // e.g. '.my-plugin-page'
    tab: '[role="tab"]',
    panel: '[role="tabpanel"]',
    topbar: '__REPLACE_TOPBAR_SELECTOR__',        // e.g. '.my-plugin-topbar'
    titleBlock: '__REPLACE_TITLE_BLOCK_SELECTOR__',
    scrollContent: '__REPLACE_SCROLL_CONTENT_SELECTOR__', // first card/metric used by the geometry check
  },
  // CSS custom properties the plugin uses for measured topbar height and macOS clearance.
  vars: {
    topbarH: '__REPLACE_TOPBAR_H_VAR__',          // e.g. '--my-plugin-topbar-h'
    topClearance: '__REPLACE_TOP_CLEARANCE_VAR__', // e.g. '--my-plugin-top-clearance'
  },
}

const OUT_DIR = process.env.OUT_DIR || path.join(__dirname, 'out')
const SHOT_DIR = path.join(OUT_DIR, 'shots')
const HARNESS_HTML = path.join(__dirname, 'harness.html')

async function main() {
  const launchOptions = { headless: true }
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) launchOptions.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
  const browser = await chromium.launch(launchOptions)
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const logs = []
  page.on('console', (msg) => logs.push(`console.${msg.type()}: ${msg.text()}`))
  page.on('pageerror', (err) => logs.push(`pageerror: ${err.message}`))

  await page.goto(pathToFileURL(HARNESS_HTML).href)
  await page.waitForFunction(() => window.__bootInfo || window.__bootError, { timeout: 15000 })
  const boot = await page.evaluate(() => ({
    info: window.__bootInfo ? { keys: window.__bootInfo.keys, reactVersion: window.__bootInfo.reactVersion } : null,
    err: window.__bootError || null,
  }))
  console.log('BOOT', JSON.stringify(boot))
  if (!boot.info) {
    console.log(logs.join('\n'))
    await browser.close()
    process.exit(1)
  }

  fs.mkdirSync(SHOT_DIR, { recursive: true })
  const metrics = []

  async function settle() {
    await page.waitForSelector(CONFIG.selectors.root, { timeout: 10000 })
    await page.waitForTimeout(350)
  }

  async function measure(pathName, width, theme, tabLabel) {
    return page.evaluate(({ selectors, vars, pathName, width, theme, tabLabel }) => {
      const root = document.querySelector(selectors.root)
      if (!root) return { pathName, width, theme, tabLabel, error: 'root not found' }
      const scrollEl = pathName === 'main' ? root : (document.querySelector('.rowScroll') || root)
      const rootStyle = getComputedStyle(root)
      const topbar = document.querySelector(selectors.topbar)
      const titleBlock = document.querySelector(selectors.titleBlock)
      const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) } }
      return {
        pathName, width, theme, tabLabel,
        pageBg: rootStyle.backgroundColor,
        pageColor: rootStyle.color,
        rootClass: root.className,
        scrollPaddingTop: rootStyle.scrollPaddingTop,
        varTopbarH: rootStyle.getPropertyValue(vars.topbarH).trim(),
        refTopbarH: topbar ? getComputedStyle(topbar).height : null,
        rootScrollWidth: scrollEl.scrollWidth,
        rootClientWidth: scrollEl.clientWidth,
        docScrollWidth: document.documentElement.scrollWidth,
        docClientWidth: document.documentElement.clientWidth,
        titleBlockDisplay: titleBlock ? getComputedStyle(titleBlock).display : null,
        topbar: rect(topbar),
        tabs: [...document.querySelectorAll(selectors.tab)].map((el) => {
          const r = el.getBoundingClientRect()
          return { text: el.textContent.trim(), selected: el.getAttribute('aria-selected'), top: Math.round(r.top), right: Math.round(r.right) }
        }),
        panels: [...document.querySelectorAll(selectors.panel)].map((el) => ({ hidden: el.hidden, h: Math.round(el.getBoundingClientRect().height) })),
      }
    }, { selectors: CONFIG.selectors, vars: CONFIG.vars, pathName, width, theme, tabLabel })
  }

  async function shot(name) {
    await page.screenshot({ path: path.join(SHOT_DIR, name) })
  }

  // 1) Width x theme x path matrix on the default tab.
  for (const width of CONFIG.widths) {
    await page.setViewportSize({ width, height: CONFIG.heightFor(width) })
    for (const theme of CONFIG.themes) {
      for (const pathName of CONFIG.paths) {
        await page.evaluate(({ pathName, theme }) => window.__harness.mount(pathName, theme), { pathName, theme })
        await settle()
        const name = `${pathName}-${width}-${theme}-default.png`
        await shot(name)
        metrics.push({ shot: name, ...(await measure(pathName, width, theme, 'default')) })
      }
    }
  }

  // 2) Every tab at each tabWidths entry, light & dark, main & row.
  for (const width of CONFIG.tabWidths) {
    await page.setViewportSize({ width, height: CONFIG.heightFor(width) })
    for (const theme of CONFIG.themes) {
      for (const pathName of CONFIG.paths) {
        await page.evaluate(({ pathName, theme }) => window.__harness.mount(pathName, theme), { pathName, theme })
        await settle()
        const tabCount = await page.locator(CONFIG.selectors.tab).count()
        for (let i = 0; i < tabCount; i += 1) {
          const label = await page.locator(CONFIG.selectors.tab).nth(i).innerText()
          await page.locator(CONFIG.selectors.tab).nth(i).click()
          await page.waitForTimeout(240)
          const name = `${pathName}-${width}-${theme}-tab${i}.png`
          await shot(name)
          metrics.push({ shot: name, ...(await measure(pathName, width, theme, label.trim())) })
        }
      }
    }
  }

  // 3) Optional host-geometry scenario: darwin clearance + narrow center column.
  const clearance = process.env.DARWIN_CLEARANCE
  const centerCol = Number(process.env.CENTER_COL || 0)
  if (clearance || centerCol) {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.evaluate(({ clearance, centerCol }) => {
      if (clearance) document.documentElement.style.setProperty('--dsh-frame-top-clearance', clearance)
      if (centerCol) {
        const style = document.createElement('style')
        style.textContent = `.frame{grid-template-columns:240px ${centerCol}px !important}.sidebarCol{display:block !important}`
        document.head.appendChild(style)
      }
      window.__harness.mount('main', 'light')
    }, { clearance, centerCol })
    await settle()
    await page.waitForTimeout(250)
    await shot('main-1440-light-geometry.png')
    const geo = await page.evaluate(({ selectors, vars }) => {
      const root = document.querySelector(selectors.root)
      const topbar = document.querySelector(selectors.topbar)
      const cs = getComputedStyle(root)
      const first = document.querySelector(selectors.scrollContent)
      return {
        rootScrollPaddingTop: cs.scrollPaddingTop,
        varTopClearance: cs.getPropertyValue(vars.topClearance).trim(),
        varTopbarH: cs.getPropertyValue(vars.topbarH).trim(),
        topbarHeight: topbar ? topbar.getBoundingClientRect().height : null,
        firstContentTop: first ? Math.round(first.getBoundingClientRect().top) : null,
      }
    }, { selectors: CONFIG.selectors, vars: CONFIG.vars })
    const scrollCheck = await page.evaluate((selectors) => {
      const root = document.querySelector(selectors.root)
      const target = document.querySelectorAll(selectors.scrollContent)[2] || document.querySelector(selectors.scrollContent)
      const topbar = document.querySelector(selectors.topbar)
      if (!root || !target) return null
      root.scrollTop = 0
      target.scrollIntoView({ block: 'start' })
      return {
        topbarBottom: topbar ? topbar.getBoundingClientRect().bottom : null,
        targetTop: target.getBoundingClientRect().top,
      }
    }, CONFIG.selectors)
    metrics.push({ shot: 'main-1440-light-geometry.png', geometry: geo, scrollCheck })
  }

  fs.writeFileSync(path.join(OUT_DIR, 'metrics.json'), JSON.stringify({ boot, logs, metrics }, null, 2))
  console.log('shots:', fs.readdirSync(SHOT_DIR).length, 'logs:', JSON.stringify(logs.slice(0, 10)))
  await browser.close()
}

main().catch((error) => { console.error(error); process.exit(1) })
