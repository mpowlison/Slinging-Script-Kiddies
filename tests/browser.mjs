import { strict as assert } from 'node:assert'
import { createServer } from 'vite'
import { chromium, firefox, webkit } from 'playwright'

const engine = process.argv.includes('--firefox')
  ? firefox
  : process.argv.includes('--webkit')
    ? webkit
    : chromium

const read = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('slingingScriptKiddies:1')))

async function phoneShot(page, x, y, pinchPhase) {
  if (engine !== chromium) {
    // Playwright exposes multi-touch dispatch only through Chromium's CDP.
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - 63, y + 19, { steps: 5 })
    await page.mouse.up()
    return
  }
  const session = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const start = { id: 1, x, y }
  try {
    // Measure the game's world transform, not the browser's page zoom.
    const waitForZoom = (zoomed) =>
      page.waitForFunction((zoomed) => {
        const field = document.querySelector('#field')
        const fit = Math.min(field.width / 1440, field.height / 810)
        const zoom = field.getContext('2d').getTransform().a / fit
        return zoomed ? zoom > 1.4 : Math.abs(zoom - 1) < 0.03
      }, zoomed)
    const pinch = async () => {
      await touch('touchStart', { ...start, x: x - 30 }, { id: 2, x: x + 60, y })
      await touch('touchMove', { ...start, x: x - 65 }, { id: 2, x: x + 100, y })
      await touch('touchEnd')
      await waitForZoom(true)
      assert.equal(await page.evaluate(() => visualViewport.scale), 1)
    }
    await waitForZoom(false)
    if (pinchPhase === 'ready') {
      await touch('touchStart', start)
      await touch('touchMove', { ...start, x: x - 30 })
      await page.waitForSelector('#hint:text("Release to launch")')
      await pinch()
      await page.waitForSelector('#aim-tools[data-mode="ready"]')
      assert.equal(await page.locator('#queue').getAttribute('data-key'), '0:ready')
    }
    await touch('touchStart', start)
    await touch('touchMove', { id: 1, x: x - 63, y: y + 19 })
    await touch('touchEnd')
    if (pinchPhase === 'flight') {
      await page.waitForSelector('#queue[data-key="1:flight"]')
      assert.equal((await read(page)).coffee, 0)
      await touch('touchStart', { ...start, x: x - 30 })
      await pinch()
      assert.equal(await page.locator('#queue').getAttribute('data-key'), '1:flight')
      assert.equal((await read(page)).coffee, 0, 'Airborne pinch must not trigger espresso')
    }
  } finally {
    await session.detach()
  }
}

const server = await createServer({ server: { host: '127.0.0.1', port: 5179, watch: null } })
await server.listen()
let browser
try {
  browser = await engine.launch(process.argv.includes('--edge') ? { channel: 'msedge' } : {})
  const errors = []
  const open = async (width, height, hasTouch = false) => {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.setDefaultTimeout(12000)
    await page.goto(server.resolvedUrls.local[0])
    await page.waitForSelector('.play')
    return page
  }
  const page = await open(1440, 810)
  const click = (id) => page.locator(`button[data-go="${id}"]:visible:not([inert] *)`).click()
  const key = (k) => page.keyboard.press(k)
  await click('mute')
  assert.equal((await read(page)).mute, true)
  await key('m')
  assert.equal((await read(page)).mute, false)
  await click('settings')
  await page.locator('[data-opt="contrast"]').check()
  await click('back')
  await click('crew')
  await click('hero:2')
  await click('choose')
  assert.equal((await read(page)).hero, 2)
  await click('crew')
  await click('hero:0')
  await click('choose')
  await click('map')
  await click('east')
  assert.equal(await page.locator('.node:disabled').count(), 5)
  await click('back')
  await click('play')
  await click('skip')
  await page.waitForSelector('#hint:text("Blast forward with espresso propulsion")')
  await key('r')
  for (let i = 0; i < 20; i++) await key('r')
  await page.mouse.move(240, 528)
  await page.mouse.down()
  await page.mouse.move(110, 568, { steps: 6 })
  await page.waitForFunction(() => document.querySelector('#hint').textContent.startsWith('Release'))
  await page.mouse.up()
  await page.waitForSelector('.results.won')
  await click('next')
  await page.waitForSelector('.clinic')
  await click('reply:1')
  assert.match(await page.locator('.diagnosis').innerText(), /backwards/)
  await key('Escape')
  await click('map')
  await click('level:1')
  await page.waitForSelector('.clinic')
  await page.reload()
  await click('play')
  await click('reply:2')
  assert.match(await page.locator('.diagnosis').innerText(), /couples therapy/)
  await click('discharge')
  assert.equal((await read(page)).visits, 1)
  await page.reload()
  await click('play')
  await page.waitForSelector('#field:visible')
  await key('p')
  await page.waitForSelector('.pause-choices')
  await key('Escape')
  await key('Enter')
  await key('Space')
  assert.equal((await read(page)).coffee, 1)
  await page.reload()
  await page.waitForSelector('.play')
  const p = await read(page)
  assert.ok(p.best[0] > 0 && p.stars[0] === 3 && p.badges.includes(0) && p.contrast)
  const setClinic = async mode => {
    await click('settings')
    await click('preferences')
    await page.locator('#clinic-mode').selectOption(mode)
    assert.equal((await read(page)).clinicMode, mode)
    await click('back')
    await click('back')
  }
  await setClinic('off')
  const beforeVisit = await read(page)
  await click('visit')
  await click('reply:1')
  await click('discharge')
  await page.waitForSelector('.play:visible')
  assert.deepEqual(await read(page), beforeVisit)
  await setClinic('mandatory')
  await click('map')
  await click('level:0')
  await click('reply:2')
  await click('discharge')
  await page.waitForSelector('#field:visible')
  await key('r')
  await click('reply:1')
  await click('discharge')
  assert.deepEqual((await read(page)).answers, beforeVisit.answers)
  await key('p')
  await click('home')
  await setClinic('review')
  await page.reload()
  await click('map')
  await click('level:0')
  await key('Enter')
  await page.waitForSelector('.clinic')
  assert.match(await page.locator('.case small').innerText(), /VICTORY/)
  await click('reply:2')
  await click('discharge')
  await click('watch')
  await page.waitForSelector('.results.won')
  await click('original')
  await click('restart')
  await key('r')
  for (let i = 0; i < 3; i++) {
    const description = [
      'Blast forward with espresso propulsion.',
      'Split into three response pods in a fan.',
      'Slam straight down for a seismic reboot.',
    ][i]
    assert.ok((await page.locator('#hint').textContent()).includes(description))
    await page.mouse.move(240, 528)
    await page.mouse.down()
    await page.mouse.move(232, 571)
    await page.mouse.up()
    await page.waitForFunction((text) => document.querySelector('#hint').textContent === text, description)
    assert.equal(await page.locator('#special').getAttribute('data-hero'), String(i))
    if (i < 2)
      await page.waitForFunction((n) => document.querySelector('#queue').children.length === n, 2 - i)
  }
  await page.waitForSelector('.clinic')
  assert.match(await page.locator('.case small').innerText(), /DEFEAT/)
  await click('reply:1')
  await click('discharge')
  await page.waitForSelector('.results:not(.won)')
  await click('restart')
  assert.equal(await page.locator('#score').innerText(), '0')
  await key('p')
  await click('home')
  await click('settings')
  await click('confirm')
  await click('erase')
  assert.equal((await read(page)).stars[0], 0)
  assert.equal((await read(page)).visits, 0)
  await page.close()
  const phone = await open(844, 390, true)
  await phone.locator('.play').tap()
  await phone.locator('.skip').tap()
  await phone.waitForSelector('#field:visible')
  await phoneShot(phone, 192, 254, 'flight')
  await phone.waitForSelector('.results.won')
  await phone.setViewportSize({ width: 390, height: 844 })
  await phone.locator('[data-go="next"]').tap()
  await phone.locator('[data-go="reply:1"]').tap()
  await phone.locator('[data-go="discharge"]').tap()
  await phone.locator('[data-go="pause"]').tap()
  await phone.locator('[data-go="home"]').tap()
  await phone.waitForSelector('.play')
  await phone.close()
  const portrait = await open(390, 844, true)
  await portrait.locator('.play').tap()
  await portrait.locator('.skip').tap()
  await portrait.waitForSelector('#field:visible')
  await phoneShot(portrait, 120, 450, 'ready')
  await portrait.waitForSelector('.results.won')
  assert.equal((await read(portrait)).stars[0], 3)
  await portrait.close()
  assert.deepEqual(errors, [])
  console.log(
    `Desktop and both phone orientations passed (${engine.name()}, ${engine === chromium ? 'native pinch' : 'mouse drag fallback'})`,
  )
} finally {
  await browser?.close()
  await server.close()
}
