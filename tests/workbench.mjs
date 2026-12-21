import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const require = createRequire(import.meta.url)
// A closed repair copied from the checked-in drill, so the run detail is tested
// with real records. Removed again in finally.
const sample = '.proofshift/repairs/repair-Wbtest'
const broken = '.proofshift/repairs/repair-Wbbad1'
// A run that died before finally may have left these behind.
for (const dir of [sample, broken]) rmSync(dir, { recursive: true, force: true })
mkdirSync('.proofshift/repairs', { recursive: true })
mkdirSync(sample)
for (const name of ['events.jsonl', 'checkpoint.json', 'verified.json'])
  cpSync('runs/milestone/' + name, sample + '/' + name)
writeFileSync(sample + '/result.json', JSON.stringify({ status: 'local-pass', sonar: 'pending' }))
writeFileSync(
  sample + '/key.mjs.receipt',
  JSON.stringify({ hash: 'a'.repeat(64), attempt: 1, session: 's1', cents: 200, base: 'b'.repeat(64),
    source: readFileSync('apps/payments/key.mjs', 'utf8') }),
)
// An unreadable run, so the error state is shown from a real server failure.
mkdirSync(broken)
writeFileSync(broken + '/result.json', '{not json')
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const page = await browser.newPage({ viewport: { width: 1440, height: 920 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.setDefaultTimeout(4000)
const button = (name) => page.getByRole('button', { name, exact: true })
const locator = (selector) => page.locator(selector)
const visible = async (selector) => locator(selector).first().waitFor({ state: 'visible' })
const open = async (path) => {
  await page.goto(server.resolvedUrls.local[0] + '#' + path)
  await page.waitForFunction(
    (target) => document.querySelector('nav [aria-current]')?.hash === '#' + target,
    path.split('?')[0],
  )
  await page.evaluate(() => document.fonts.ready)
}
const audit = async () => {
  const violations = await page.evaluate(async () =>
    (
      await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })
    ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  )
  assert.deepEqual(violations, [], page.url() + ' ' + JSON.stringify(violations))
}

async function workflows() {
  await open('incident')
  await visible('text=EV-06')
  assert.deepEqual(await locator('.legend strong').allTextContents(), ['$6.00', '$3.00'])
  await button('Reduced witness').click()
  await visible('text=Retained 5 of 8')
  await locator('.point[aria-pressed=true]').press('ArrowLeft')
  await visible('text=EV-04')
  await page.getByText('View repair').click()
  await page.getByText('Open replay').click()
  await visible('text=Retained 5 of 8')
  await visible('text=EV-04')
  await button('Original trace').click()
  await page.getByLabel('Replay event').press('Home')
  await visible('text=EV-01')
  await page.getByLabel('Playback speed').selectOption('2')
  await button('Play replay').click()
  await button('Effects').focus()
  await visible('text=EV-02')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Effects')
  await button('Pause replay').click()
  await button('Next event').click()
  await visible('text=EV-03')
  await button('Play replay').click()
  await button('First divergence').click()
  await page.waitForTimeout(750)
  await visible('text=EV-06')
  await button('Play replay').click()
  await page.keyboard.press('Control+k')
  const find = page.getByRole('combobox', { name: 'Search workspace' })
  await find.fill('missing-record')
  await button('Clear search').click()
  await find.fill('EV-03')
  await find.press('Enter')
  await visible('text=EV-03')
  await page.waitForTimeout(750)
  await visible('text=EV-03')
  await visible('.spoken:has-text("Refund posted")')
  await page.getByLabel('Filter events').selectOption('Transport')
  await locator('th button').click()
  await visible('th[aria-sort=descending]')
  assert.equal(await locator('tbody tr').count(), 2)
  await locator('tbody button').first().click()
  await visible('text=EV-05')
  await page.reload()
  await visible('text=EV-05')
  assert.equal(await locator('tbody tr').count(), 2)
  const splitter = page.getByRole('separator')
  await splitter.press('ArrowRight')
  assert.equal(await splitter.getAttribute('aria-valuenow'), '63')
  await button('Evidence').click()
  await locator('.links a').last().click()
  await visible('text=preserves distinct partial refunds')
  await locator('summary').first().click()
  await visible('text=The simulated ledger')
  await page.getByLabel('Filter files').fill('unmatched')
  await visible('text=No matching files')
  await page.getByLabel('Filter files').fill('src')
  await visible('text=event.deliveryId')
  await visible('text=Review held')
  await button('Use dark theme').focus()
  await page.keyboard.press('Control+k')
  await page.keyboard.press('Escape')
  await locator('dialog').waitFor({ state: 'detached' })
  assert.equal(
    await page.evaluate(() => document.activeElement.getAttribute('aria-label')),
    'Use dark theme',
  )
  await page.keyboard.press('Meta+k')
  const search = page.getByRole('combobox', { name: 'Search workspace' })
  await search.fill('OP-0')
  await search.press('ArrowDown')
  await search.press('Enter')
  await visible('.op-select')
  assert.equal(await locator('.op-select').inputValue(), 'OP-02')
  await button('Zoom in').click()
  await visible('text=115%')
  const graph = locator('.graph')
  const old = await graph.getAttribute('style')
  await locator('.viewport').press('ArrowRight')
  assert.notEqual(old, await graph.getAttribute('style'))
  await button('Fit graph').click()
  await locator('.graph button').nth(3).click()
  await visible('text=The deliberately incorrect draft')
  await locator('.op-select').selectOption('OP-06')
  await locator('a[href="#recovery"]').last().click()
  await visible('text=The new process restores')
  await locator('button.record').last().click()
  await visible('text=Awaiting verdict')
  await open('overview')
  await page.getByLabel('Campaign status').selectOption('Waiting')
  await locator('tbody button').first().click()
  await visible('text=Waiting for the current replay')
  await open('report')
  assert.equal(await locator('article a').count(), 6)
  await locator('article a').last().click()
  await button('Reject').click()
  await button('Cancel').click()
  await button('Request revision').click()
  await button('Confirm local choice').click()
  await visible('text=Release unchanged')
  await open('incident')
  for (const state of ['error', 'empty', 'loading', 'denied', 'stale']) {
    await button('Demo data options').click()
    await locator('dialog a').filter({ hasText: state }).click()
    await visible(state === 'stale' ? '.banner' : '.empty')
  }
  await open('incident?event=missing')
  await visible('text=This record could not be found')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 844 })
  await button('Open navigation').click()
  assert.equal(await locator('dialog').evaluate((el) => getComputedStyle(el).animationName), 'none')
  await locator('dialog a[href="#overview"]').first().click()
  await visible('.campaigns')
  console.log('Workflow, interruption, focus, state and reduced-motion checks passed')
}

async function layouts() {
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  for (const width of [1440, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    for (const theme of ['light', 'dark']) {
      if (!(await locator('[data-theme=' + theme + ']').count()))
        await button('Use ' + theme + ' theme').click()
      for (const route of [
        'overview',
        'execution',
        'incident',
        'verification',
        'recovery',
        'report',
        'evolution',
        'runs',
        'runs?run=repair-Wbtest',
      ]) {
        await open(route)
        const overflow = await page.evaluate(() =>
          [document.body, ...document.querySelectorAll('main,.panel,.table-scroll')]
            .filter((el) => el.scrollWidth > el.clientWidth + 1)
            .map((el) => el.tagName + '.' + el.className + ' ' + el.scrollWidth + '/' + el.clientWidth + ' ' + (el.querySelector('tr')?.textContent ?? '')),
        )
        assert.deepEqual(overflow, [], width + ' ' + route)
        if (route === 'runs?run=repair-Wbtest') {
          await visible('.code-pair pre')
          assert.equal(await locator('.steps li').count(), 7)
          assert.match(await locator('.code-pair pre').last().textContent(), /entitlementId/)
        }
        if (route === 'incident') {
          const axes = await locator('.gridline span').evaluateAll((labels) =>
            labels.map((label) => label.getBoundingClientRect().height),
          )
          assert.equal(axes.length, 5)
          assert(
            axes.every((height) => height < 20),
            'Currency labels must stay on one line',
          )
        }
        if (width === 320 || width === 1440) await audit()
      }
    }
    console.log('Both themes passed at', width)
  }
}

async function evidence() {
  await open('runs')
  const pick = button('repair-Wbtest')
  await pick.focus()
  await pick.press('Enter')
  await page.waitForFunction(() => location.hash.endsWith('run=repair-Wbtest'))
  await visible('table.checks')
  // Name and state only: the evidence column holds hashes that differ per fixture.
  const rows = await locator('table.checks tbody tr').evaluateAll((trs) =>
    trs.map((tr) => [...tr.cells].slice(0, 2).map((td) => td.textContent).join(' ')),
  )
  assert.deepEqual(rows, [
    'Tirion key edit bound pass',
    'Tirion regression edit bound pending',
    'Independent verification pass',
    'Local verdict pass',
    'SonarQube pending',
  ])
  const unreadable = page.locator('tr', { hasText: 'repair-Wbbad1' }).locator('td').nth(1)
  assert.equal(await unreadable.textContent(), 'Unreadable evidence')
  await open('runs?run=repair-Wbbad1')
  await page.getByText('Unable to read this run.').waitFor()
  await open('runs?run=repair-Nonexx')
  await page.getByText('This run could not be found.').waitFor()
  const status = await page.evaluate(async () => [
    (await fetch('/api/evidence/runs/..%2F..%2Fpackage.json')).status,
    (await fetch('/api/evidence/runs/repair-Wbtest%2F..%2F..')).status,
    (await fetch('/api/evidence/runs', { method: 'POST' })).status,
  ])
  assert.deepEqual(status, [404, 404, 405])
}

try {
  await workflows()
  await evidence()
  await layouts()
  assert.deepEqual(errors, [])
} finally {
  rmSync(sample, { recursive: true, force: true })
  rmSync(broken, { recursive: true, force: true })
  await browser.close()
  await server.close()
}
