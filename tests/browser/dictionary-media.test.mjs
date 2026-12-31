import assert from 'node:assert/strict'
import { test, before, after } from 'node:test'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { build, preview } from 'vite'
import { chromium } from 'playwright-core'
import media from '../../templates/dictionary/media.json' with { type: 'json' }
import interactive from '../../templates/dictionary/interactive.json' with { type: 'json' }

let root, browser, server, url
const fixture = 'tests/fixtures/dictionary/'
const path = 'src/themes/shared/toys/dictionary/interactions'
const button = (p, name) => p.getByRole('button', { name, exact: true })
const select = (p, value) => p.getByRole('combobox').selectOption(value)
const toggle = p => p.locator('aside button[aria-expanded]')
const write = async word => {
  const dir = join(root, 'content/dictionary/entries', word.id)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'entry.json'), JSON.stringify(word))
  return dir
}
async function compile() {
  await build({ root, logLevel: 'silent' })
}

before(async () => {
  root = await mkdtemp(join(process.cwd(), '.dictionary-preview-'))
  for (const name of ['src', 'build', 'content', 'public', 'index.html', 'package.json', 'vite.config.ts']) {
    await cp(name, join(root, name), { recursive: true })
  }
  const registry = join(root, 'src/core/toys/interactions.ts')
  const original = await readFile(registry, 'utf8')
  await cp(fixture + 'registration.ts', join(root, 'src/core/toys/test-registration.ts'))
  await writeFile(registry, "import { timeline } from './test-registration.ts'\n" +
    original.replace('defineInteractions([])', "defineInteractions([['timeline', timeline]])"))
  await mkdir(join(root, path), { recursive: true })
  await cp(fixture + 'timeline.tsx', join(root, path, 'timeline.tsx'))
  await write(interactive)
  const alternate = structuredClone(interactive.demos[0])
  alternate.config.params.start = 2
  const second = structuredClone(media.demos.at(-1))
  second.id = 'other'
  second.title = '另一种停顿'
  second.config.initial = 60
  const dir = await write({ ...media, demos: [...media.demos, alternate, second] })
  await cp(fixture + 'assets', join(dir, 'assets'), { recursive: true })
  await compile()
  server = await preview({ root, configFile: false, appType: 'mpa', preview: { host: '127.0.0.1', port: 0 } })
  url = server.resolvedUrls.local[0] + 'toys/game-dev-dictionary/'
  browser = await chromium.launch({ channel: 'chrome' })
})
after(async () => {
  await browser?.close()
  await server?.close()
  if (root) await rm(root, { recursive: true, force: true })
})

async function visit(t, width = 1280, id = 'media-word', setup) {
  const page = await browser.newPage({ viewport: { width, height: 860 }, reducedMotion: 'reduce', hasTouch: width < 500 })
  const errors = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', e => errors.push(e.message))
  t.after(async () => { await page.close(); assert.deepEqual(errors, []) })
  if (setup) await setup(page)
  await page.goto(url + '#term-' + id)
  await toggle(page).waitFor()
  return page
}

test('多项只加载所选资源、状态与历史隔离，跳过未选项', async t => {
  const log = []
  const p = await visit(t, 1280, 'media-word', page => page.on('request', r => {
    if (r.url().includes('/dictionary/media/') || /\/(ImageView|MediaView|EffectView|timeline)-/.test(r.url())) log.push(r.url())
  }))
  const length = await p.evaluate(() => history.length)
  assert.deepEqual(log, [])
  await toggle(p).click()
  await p.getByAltText('橙色色块').waitFor()
  await p.waitForFunction(() => document.querySelector('aside img')?.naturalWidth > 0)
  assert.equal(await p.locator('option').count(), 7)
  assert.equal(log.filter(s => s.endsWith('.png')).length, 1)
  await select(p, 'main')
  const range = p.getByRole('slider')
  await range.press('ArrowRight')
  assert.ok(log.every(s => !/MediaView|timeline-|\.webm|\.wav/.test(s)))
  await select(p, 'other')
  assert.equal(await range.inputValue(), '60')
  await toggle(p).click()
  await toggle(p).click()
  assert.equal(await p.getByRole('combobox').inputValue(), 'other')
  await select(p, 'main')
  assert.equal(await range.inputValue(), '111')
  assert.equal(await p.evaluate(() => history.length), length)
})

test('非画布交互的注册、复用、键盘、步进与复位', async t => {
  const p = await visit(t, 1280, 'step-word')
  await toggle(p).click()
  const position = n => p.getByRole('img', { name: '位置 ' + n }).waitFor()
  await position(1)
  assert.equal(await p.locator('aside canvas,aside input,aside select').count(), 0)
  await button(p, '正序').press('Enter')
  await button(p, '倒序').waitFor()
  await button(p, '下一步').press('Space')
  await position(2)
  await button(p, '上一步').click()
  await position(1)
  await button(p, '复位').click()
  await button(p, '正序').waitFor()
  await p.goto(url + '#term-media-word')
  await p.locator('#term-media-word').waitFor()
  assert.equal(await toggle(p).getAttribute('aria-expanded'), 'true')
  assert.equal(await p.getByRole('combobox').inputValue(), 'source')
  await select(p, 'steps')
  await position(2)
})

test('双图对照、移动端触摸、键盘复位与失败重试', async t => {
  for (const width of [1280, 360]) {
    const p = await visit(t, width)
    if (width === 360) {
      await button(p, '星点').click()
      await p.getByRole('button', { name: '星点', pressed: true }).waitFor()
    }
    await toggle(p).click()
    await p.getByAltText('橙色色块').waitFor()
    await p.waitForFunction(() => document.querySelector('aside img')?.naturalWidth > 0)
    await p.route('**/dictionary/media/*.png', route => route.abort(), { times: 1 })
    await select(p, 'pair')
    await p.getByText(/演示暂不可用/).waitFor()
    await button(p, '重试').click()
    const range = p.getByRole('slider', { name: '对照分界' })
    await range.waitFor()
    await p.waitForFunction(() => [...document.querySelectorAll('aside img')].filter(e => e.naturalWidth).length === 2)
    assert.deepEqual(await p.getByAltText('橙色', { exact: true }).boundingBox(), await p.getByAltText('青色').boundingBox())
    if (width === 360) {
      const box = await range.boundingBox()
      await p.touchscreen.tap(box.x + box.width * .8, box.y + box.height / 2)
      assert.ok(Number(await range.inputValue()) > 50)
    }
    await range.press('Home')
    assert.equal(await range.inputValue(), '0')
    await range.press('End')
    assert.equal(await range.inputValue(), '100')
    await button(p, '复位').click()
    assert.equal(await range.inputValue(), '50')
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
  }
})

test('音视频仅主动播放，支持定位、字幕、隐藏暂停、切换及解码失败隔离', async t => {
  const p = await visit(t)
  await toggle(p).click()
  await select(p, 'listen')
  const audio = p.locator('audio')
  await p.waitForFunction(() => document.querySelector('audio')?.duration > 2)
  assert.ok(await audio.evaluate(m => m.paused))
  await audio.evaluate(async m => { window.oldMedia = m; m.currentTime = 1; await m.play() })
  assert.ok(await audio.evaluate(m => !m.paused && m.currentTime >= .9))
  await select(p, 'watch')
  await p.waitForFunction(() => document.querySelector('video')?.duration > 2)
  assert.ok(await p.evaluate(() => window.oldMedia.paused && !window.oldMedia.hasAttribute('src')))
  const video = p.locator('video')
  assert.ok(await video.evaluate(m => m.paused && m.textTracks.length === 1))
  await video.evaluate(async m => {
    await m.play()
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await p.waitForFunction(() => document.querySelector('video').paused)
  await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')) })
  assert.ok(await video.evaluate(m => m.paused))
  await p.route('**/dictionary/media/*.wav', route => route.fulfill({ body: 'bad', contentType: 'audio/wav' }))
  await select(p, 'listen')
  await p.getByText(/演示暂不可用/).waitFor()
  await select(p, 'steps')
  await button(p, '下一步').waitFor()
})

test('快速切换甲乙甲时，最早的图像加载失败不影响新实例', async t => {
  let release
  const pending = new Promise(resolve => { release = resolve })
  let intercepted
  const started = new Promise(resolve => { intercepted = resolve })
  const p = await visit(t, 1280, 'media-word', page =>
    page.route('**/dictionary/media/*.png', async route => {
      intercepted()
      await pending
      await route.abort()
    }, { times: 1 }))
  await toggle(p).click()
  await started
  await select(p, 'steps')
  await button(p, '下一步').waitFor()
  await select(p, 'source')
  await p.getByAltText('橙色色块').waitFor({ state: 'attached' })
  release()
  await p.waitForFunction(() => document.querySelector('aside img')?.naturalWidth > 0)
  assert.equal(await p.getByRole('alert').count(), 0)
  assert.equal(await p.locator('aside img').count(), 1)
})
