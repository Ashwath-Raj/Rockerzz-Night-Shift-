import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { evidencePlugin } from '../engine/projection.mjs'
import { EvidenceIndex } from '../engine/platform/evidence-index.mjs'
import { platformEvidencePlugin } from '../engine/platform/evidence-api.mjs'
import { loadPublishedEvidence } from '../engine/platform/import-evidence.mjs'
import { repairFixture } from './night/repair-fixture.mjs'
import { appendFileSync, chmodSync, cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const require = createRequire(import.meta.url)
// Never remove a fixed path from someone's actual evidence directory.
const sandbox = mkdtempSync(join(tmpdir(),'proofshift-browser-'))
const sample = join(sandbox,'.proofshift/repairs/repair-Wbtest')
const broken = join(sandbox,'.proofshift/repairs/repair-Wbbad1')
const good = repairFixture(sandbox,'repair-Wbgood')
const early = join(sandbox,'runs/local/qualification-Test01')
mkdirSync(early,{recursive:true})
writeFileSync(join(early,'preflight.json'),JSON.stringify({verdict:{main:good.main}}))
mkdirSync(sample)
for (const name of ['events.jsonl', 'checkpoint.json', 'verified.json'])
  cpSync('runs/milestone/' + name, sample + '/' + name)
writeFileSync(sample + '/result.json', JSON.stringify({ status: 'local-pass', sonar: 'pending' }))
writeFileSync(
  sample + '/key.mjs.receipt',
  JSON.stringify({ hash: 'a'.repeat(64), attempt: 1, session: 's1', cents: 200, base: 'b'.repeat(64),
    source: readFileSync('apps/payments/key.mjs', 'utf8') }),
)
const marker = process.env.TEST_TOKEN = 'v9!'
appendFileSync(join(sample,'events.jsonl'),JSON.stringify({at:new Date().toISOString(),event:'edit.rejected',
  status:marker,stack:marker,error:{secret:marker}})+'\n')
writeFileSync(join(sample,'proposal.json'),JSON.stringify({title:marker}))
// An unreadable run, so the error state is shown from a real server failure.
mkdirSync(broken)
writeFileSync(broken + '/result.json', '{not json')
const localToken='local-test-token-for-browser-search'
const dbPath=join(sandbox,'.proofshift/platform/evidence.sqlite')
mkdirSync(join(sandbox,'.proofshift/platform'),{mode:0o700})
if (process.platform!=='win32') chmodSync(join(sandbox,'.proofshift'),0o700)
writeFileSync(dbPath,'',{mode:0o600})
const index=new EvidenceIndex(dbPath)
index.ingest(loadPublishedEvidence(process.cwd()))
index.close()
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN })
const server = await preview({ configFile:false, plugins:[evidencePlugin(sandbox),platformEvidencePlugin(sandbox,()=>localToken)], preview: { host: '127.0.0.1', port: 0 } })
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
  const operation = locator('.graph button').first()
  await operation.focus()
  const old = await graph.getAttribute('style')
  await operation.press('ArrowRight')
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
  await open('report?example=1')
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
        'report?example=1',
        'report?run=repair-Wbtest',
        'evolution',
        'runs',
        'evidence-search',
        'runs?run=repair-Wbtest',
      ]) {
        await open(route)
        if (route.startsWith('report?run=')) await visible('.handover')
        if (!route.startsWith('runs') && !['report','report?run=repair-Wbtest','evidence-search'].includes(route)) await visible('.fixture-note')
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
  const blocked=await page.request.get(server.resolvedUrls.local[0]+'api/evidence/runs', {
    headers:{Origin:'https://foreign.invalid'},
  })
  assert.equal(blocked.status(),403)
  await open('evidence-search')
  assert.equal(await locator('.fixture-note').count(),0)
  await page.getByLabel('Search terms').fill('simulated refund histories')
  await page.getByLabel('Local operator token').fill('bad-token')
  await button('Search evidence').click()
  await page.getByRole('alert').filter({hasText:'Enter the local operator token'}).waitFor()
  assert.equal(await page.getByRole('region',{name:'Search results'}).count(),0)
  await page.getByLabel('Local operator token').fill(localToken)
  await page.getByLabel('Run ID').fill('qualification-GwFlah')
  await button('Search evidence').click()
  await page.getByRole('heading',{name:'493265664 simulated refund histories across 448 campaigns'}).waitFor()
  const result=locator('.evidence-hits li').first()
  assert.match(await result.textContent(),/result\.json.*63d040775896c0d03a11699c0ae8b38454aaa537/)
  await result.getByText('Related evidence').click()
  await result.getByText('Pinned source revision',{exact:false}).waitFor()
  await result.getByRole('link',{name:'qualification-GwFlah'}).click()
  await open('report')
  await visible('text=493,265,664')
  const tracks = await locator('.profile-count').evaluateAll(rows => rows.every(row => {
    const bar = row.lastElementChild.getBoundingClientRect()
    const frame = row.getBoundingClientRect()
    return bar.left>=frame.left && bar.right<=frame.right && bar.top>=frame.top && bar.bottom<=frame.bottom
  }))
  assert.ok(tracks)
  const campaign = page.getByRole('slider', { name: 'Campaign 448 of 448' })
  await campaign.press('Home')
  await visible('text=Campaign 1 of 448')
  assert.match(await locator('.scrub a').getAttribute('href'), /events.jsonl#L3$/)
  assert.match(await locator('.scrub output').textContent(), /643,968 histories/)
  await locator('.scrub input').press('End')
  assert.match(await locator('.scrub output').textContent(), /2,009,088 histories/)
  assert.equal(await locator('.fixture-note').count(),0)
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
    'Tirion key edit bound incomplete',
    'Tirion regression edit bound pending',
    'Independent verification incomplete',
    'Local verdict incomplete',
    'SonarQube pending',
    'Human review pending',
  ])
  assert.equal(await locator('table.checks .completed').count(),0)
  const response = await page.evaluate(async () => (await fetch('/api/evidence/runs/repair-Wbtest')).text())
  assert.ok(!response.includes(marker) && response.includes('[redacted]'))
  assert.ok(!(await locator('main').innerText()).includes(marker))
  await page.getByText('Open Moth report').click()
  await visible('.handover')
  assert.match(await locator('.handover').innerText(),/No attributable decision available/)
  assert.ok(!(await locator('main').innerText()).includes(marker))
  await open('runs?run=qualification-Test01')
  await visible('text=Preflight only')
  assert.equal(await locator('table.checks .completed').count(),0)
  await open('runs?run=repair-Wbgood')
  await page.getByText('Verified refund ledger', { exact: true }).click()
  await visible('text=commit · Duplicate refund')
  await visible('text=Replayed and matched both edits')
  assert.equal(await locator('table.checks .completed').count(),4)
  const original = good.state.read('key.mjs.receipt')
  good.save('key.mjs.receipt',{...original,hash:'a'.repeat(64)})
  await button('Refresh').click()
  await visible('table.checks >> text=mismatch')
  assert.equal(await locator('table.checks .completed').count(),0)
  good.save('key.mjs.receipt',original)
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
  rmSync(sandbox, { recursive: true, force: true })
  await browser.close()
  await server.close()
}
