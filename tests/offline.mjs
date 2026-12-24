import { strict as assert } from 'node:assert'
import { chromium, firefox, webkit } from 'playwright'

const engine = process.argv.includes('--firefox')
  ? firefox
  : process.argv.includes('--webkit')
    ? webkit
    : chromium
const game = new URL('../dist/Slinging-Script-Kiddies.html', import.meta.url)
const browser = await engine.launch(process.argv.includes('--edge') ? { channel: 'msedge' } : {})
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1440, height: 810 } })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('request', (request) => {
    const url = request.url()
    if (url !== game.href && !url.startsWith('data:') && !url.startsWith('blob:')) errors.push(url)
  })
  await page.goto(game.href)
  await page.locator('.play').click()
  await page.locator('.skip').click()
  await page.waitForSelector('#field:visible')
  await page.locator('#inspect').click()
  await page.waitForSelector('#hint:text("Three stars")')
  await page.keyboard.press('Space')
  await page.waitForSelector('#hint:text("intact")')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.results.won')
  const click = (route) => page.locator(`button[data-go="${route}"]:visible:not([inert] *)`).click()
  const saved = () => page.evaluate(() => localStorage.getItem('slingingScriptKiddies:1'))
  const campaign = await saved()
  assert.equal(JSON.parse(campaign).stars[0], 3)
  await click('watch')
  await page.waitForSelector('.results.won')
  assert.match(await page.locator('.results').innerText(), /Replay complete/i)
  await click('original')
  await page.keyboard.press('Escape')
  await click('more')
  await click('challenges')
  await click('challenge:duel')
  await page.keyboard.press('Enter')
  await click('pass')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.results.won')
  assert.match(await page.locator('.results').innerText(), /Draw/i)
  await click('home')
  await click('more')
  await click('workshop')
  await page.getByRole('button', { name: 'Sandbox ∞' }).click()
  await page.getByLabel('Gravity').selectOption({ index: 1 })
  await page.getByLabel('Hero', { exact: true }).selectOption({ index: 2 })
  await page.getByRole('button', { name: 'Reset prop' }).click()
  await click('pause')
  await click('home')
  assert.equal(await page.locator('.ws-sandbox').count(), 0)
  assert.equal(await saved(), campaign, 'practice must not write campaign progress')
  await click('more')
  await click('saves')
  const download = page.waitForEvent('download')
  await page.locator('[data-export]').click()
  const file = await download
  assert.match(file.suggestedFilename(), /\.json$/)
  page.once('dialog', (dialog) => dialog.accept())
  await Promise.all([
    page.waitForEvent('load'),
    page.locator('[data-backup]').setInputFiles(await file.path()),
  ])
  assert.deepEqual(JSON.parse(await saved()).stars, JSON.parse(campaign).stars)
  assert.deepEqual(errors, [])
  console.log(
    `Offline launch, first win, replay, pass-and-play, sandbox and save round-trip passed (${engine.name()})`,
  )
} finally {
  await browser.close()
}
