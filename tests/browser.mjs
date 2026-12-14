import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'

const errors = []
const button = (p, name) => p.getByRole('button', { name, exact: true })
const click = (p, name) => button(p, name).click()
const select = (p, name, value) => p.getByRole('combobox', { name, exact: true }).selectOption(String(value))
function observe(p) {
  p.setDefaultTimeout(30000)
  p.on('pageerror', e => errors.push(e.message))
  p.on('console', m => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.on('response', r => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
}
async function ready(p, id) {
  await p.getByTestId(id).or(p.getByRole('alert')).first().waitFor()
  await p.getByRole('status').waitFor({ state: 'hidden' })
  const alert = p.getByRole('alert')
  if (await alert.count()) assert.fail(await alert.first().textContent())
  assert.deepEqual(errors, [])
}
async function riding(p) {
  await p.waitForFunction(() => parseFloat(document.querySelector('[data-testid="distance"]')?.textContent) >= 2)
  assert.ok(await p.getByTestId('distance').isVisible())
}
async function photo(p) {
  const view = button(p, '切换视角')
  const before = await view.getAttribute('title')
  await p.keyboard.press('c')
  assert.notEqual(await view.getAttribute('title'), before)
  await p.keyboard.press('h')
  await p.getByTestId('distance').waitFor({ state: 'hidden' })
  await p.keyboard.press('h')
  await p.keyboard.press('p')
  await ready(p, 'photo')
  await p.keyboard.down('d')
  await p.waitForFunction(() => Number(document.querySelectorAll('input[type=range]')[4].value) > .3)
  await p.keyboard.up('d')
  await p.getByRole('slider').first().press('ArrowRight')
  const started = p.waitForEvent('download')
  await click(p, '保存照片')
  const download = await started
  assert.match(download.suggestedFilename(), /\.png$/)
  const bytes = await readFile(await download.path())
  assert.equal(bytes.subarray(1,4).toString(), 'PNG')
  assert.ok(bytes.length > 20000)
  await click(p, '关闭摄影')
  await ready(p, 'hud')
}
async function end(p) {
  await p.keyboard.press('Escape')
  await ready(p, 'pause')
  await click(p, '结束骑行')
  await ready(p, 'results')
  await click(p, '返回首页')
  await ready(p, 'home')
}
async function desktop(p) {
  await click(p, 'English')
  await click(p, '中文')
  await click(p, '开始骑行')
  await ready(p, 'hud')
  await p.keyboard.down('w')
  await riding(p)
  await p.keyboard.up('w')
  await photo(p)
  await end(p)
  await click(p, '我的装备')
  await select(p, '车型', 2)
  await select(p, '头盔', 3)
  await click(p, '返回')
  await click(p, '设置')
  await select(p, '画质', 1)
  await ready(p, 'settings')
  await p.getByLabel('动态模糊').check()
  await p.reload()
  await ready(p, 'home')
  await click(p, '我的装备')
  assert.equal(await p.getByLabel('车型').inputValue(), '2')
  assert.equal(await p.getByLabel('头盔').inputValue(), '3')
  await click(p, '返回')
  await click(p, '骑行记录')
  assert.equal(await p.getByRole('article').count(), 1)
  await click(p, '返回')
  console.log('PASS desktop controls, photo PNG, gear and ride history')
}
async function maps(p) {
  await click(p, '设置')
  await select(p, '画质', 1)
  await ready(p, 'settings')
  await p.getByLabel('动态模糊').check()
  await click(p, '返回')
  const modes = ['自由漫游','公路竞速','极速下山','鹈鹕速递','极限特技','随机冒险']
  for (let i=0; i<8; i++) {
    await click(p, '探索世界')
    await select(p, '地点', i)
    await ready(p, 'explore')
    await select(p, '玩法', i % modes.length)
    if (i===1) await select(p, '圈数', 2)
    if (i===3) await select(p, '重量 kg', 8)
    await click(p, '开始骑行')
    await ready(p, 'hud')
    await p.getByText(modes[i % modes.length], { exact:true }).waitFor()
    if (i%6 === 1) {
      await p.locator('.count').waitFor()
      assert.equal(await p.getByTestId('distance').textContent(), '0 m')
      await p.locator('.count').waitFor({ state:'hidden' })
    }
    await p.keyboard.down('w')
    await riding(p)
    await p.keyboard.up('w')
    await end(p)
    console.log('PASS map', i, modes[i % modes.length])
  }
}
async function reproduce(p, url) {
  await click(p, '探索世界')
  await select(p, '地点', 7)
  await ready(p, 'explore')
  await select(p, '玩法', 1)
  await select(p, '圈数', 2)
  await click(p, '随机种子')
  await ready(p, 'explore')
  const seed = await p.getByLabel('种子', {exact:true}).inputValue()
  assert.notEqual(seed, '2026')
  await click(p, '随机路线')
  await p.locator('.summary').waitFor()
  const route = await p.locator('.summary').textContent()
  await click(p, '分享路线')
  const link = await p.getByLabel('URL').inputValue()
  assert.ok(link.startsWith(url + '#ride='))
  await p.goto('about:blank')
  await p.goto(link)
  await ready(p, 'explore')
  assert.equal(await p.getByLabel('种子', {exact:true}).inputValue(), seed)
  assert.equal(await p.locator('.summary').textContent(), route)
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  await p.context().setOffline(true)
  await p.reload()
  await ready(p, 'explore')
  await click(p, '开始骑行')
  await ready(p, 'hud')
  await p.keyboard.down('w')
  await riding(p)
  await p.keyboard.up('w')
  await p.context().setOffline(false)
  console.log('PASS seeded route sharing and offline reload')
}
async function mobile(browser, url) {
  const p = await browser.newPage({ viewport:{width:393,height:852}, isMobile:true, hasTouch:true })
  observe(p)
  await p.goto(url)
  await ready(p, 'home')
  await button(p, '我的装备').tap()
  await select(p, '车型', 4)
  assert.equal(await p.getByLabel('车型').inputValue(), '4')
  const box = await p.locator('.drawer').boundingBox()
  assert.ok(box.y > 360, 'Equipment view needs space above controls')
  await mkdir('output/playwright', { recursive:true })
  await p.screenshot({path:'output/playwright/mobile-gear.png'})
  await button(p, '返回').tap()
  await button(p, '开始骑行').tap()
  await ready(p, 'hud')
  const touch = await p.context().newCDPSession(p)
  const { x, y, width, height } = await button(p, '骑行').boundingBox()
  const touchPoints = [{ x:x+width/2, y:y+height/2 }]
  await touch.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints })
  await riding(p)
  await touch.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] })
  await p.setViewportSize({width:852,height:393})
  await button(p, '暂停').tap()
  await ready(p, 'pause')
  await p.close()
  console.log('PASS mobile touch, rotation and pause')
}

async function sprint(p) {
  await click(p, '探索世界')
  await click(p, '起点')
  const loc = await p.locator('.chart circle').first().boundingBox()
  const x = loc.x + loc.width / 2, y = loc.y + loc.height / 2
  await p.mouse.click(x, y)
  await select(p, '玩法', 2)
  await click(p, '终点')
  await p.mouse.click(x, y)
  await p.getByRole('alert').waitFor()
  assert.ok(await button(p, '开始骑行').isDisabled())
  await p.mouse.click(x, y - 20)
  await p.locator('.summary').waitFor()
  const route = await p.locator('.summary').textContent()
  await click(p, '开始骑行')
  await ready(p, 'hud')
  await p.keyboard.down('w')
  await ready(p, 'results')
  await p.keyboard.up('w')
  await p.getByRole('heading', { name:'挑战完成' }).waitFor()
  console.log('PASS custom route, zero-length rejection and finish', route)
}

async function scenario(run) {
  const browser = await chromium.launch({channel:'chrome'})
  try {
    if (run === mobile) await mobile(browser, url)
    else {
      const p = await browser.newPage({ viewport: { width: 1100, height: 720 }, permissions:['clipboard-write','clipboard-read'] })
      observe(p)
      await p.goto(url)
      await ready(p, 'home')
      await run(p, url)
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

const site = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = 'http://127.0.0.1:' + site.httpServer.address().port + '/'
try {
  for (const run of [sprint, desktop, maps, reproduce, mobile]) await scenario(run)
} finally {
  if (errors.length) console.error(errors)
  await site.close()
}
