import assert from 'node:assert/strict'
import { test, before, after } from 'node:test'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { compileDictionary } from '../../build/dictionary.ts'
import legacy from '../fixtures/dictionary-v1.json' with { type: 'json' }
const { entries } = legacy
const { index } = compileDictionary('content/dictionary')
const gameWords = index.entries.filter(e => e.category === 'game')

let browser, server, url
before(async () => {
  server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
  await server.listen()
  url = server.resolvedUrls.local[0] + 'toys/game-dev-dictionary'
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
})
after(async () => { await browser?.close(); await server?.close() })

async function visit(t, path = '', width = 1280, setup) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  t.after(async () => { await page.close(); assert.deepEqual(errors, []) })
  if (setup) await setup(page)
  await page.goto(url + path)
  await page.locator('article h2').waitFor()
  await page.locator('article [role=status]').waitFor({ state: 'hidden' })
  return page
}

const button = (page, name) => page.getByRole('button', { name, exact: true })
async function current(page, id) {
  await page.locator('#term-' + id).waitFor()
  await page.locator('article [role=status]').waitFor({ state: 'hidden' })
}
const disableGL = page => page.addInitScript(() => {
  const original = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
    return kind.startsWith('webgl') ? null : original.call(this, kind, ...args)
  }
})

test('双主题下检索、空结果、释义选择、参见与纯文字阅读', async t => {
  const page = await visit(t, '', 1280, disableGL)
  for (const theme of ['像素', '星点']) {
    await button(page, theme).click()
    await page.getByRole('button', { name: theme, pressed: true }).waitFor()
    const search = page.getByRole('searchbox')
    for (const query of ['遮蔽', ' ambient occl ', 'ao']) {
      await search.fill(query)
      const match = page.locator('#word-index a[href="#term-ambient-occlusion"]')
      assert.equal(await match.textContent(), '环境光遮蔽')
      await match.click()
      await current(page, 'ambient-occlusion')
      assert.match(await page.locator('article p[lang="en"]').textContent(), /Ambient Occlusion/)
    }
    await search.fill('xyz')
    await page.getByText('没有匹配词条').waitFor()
    await search.fill('')
    assert.equal(await page.locator('#word-index a').count(), index.entries.length)
    await search.fill('ao')
    await page.getByRole('link', { name: '粗糙度', exact: true }).click()
    await current(page, 'roughness')
    assert.equal(await search.inputValue(), '')
    const { definition } = entries.find(e => e.id === 'roughness')
    await page.getByText(definition, { exact: true }).selectText()
    assert.equal(await page.evaluate(() => getSelection().toString()), definition)
    assert.equal(await page.locator('article canvas').count(), 0)
    assert.equal(await toggle(page).getAttribute('aria-expanded'), 'false')
    assert.doesNotMatch(await page.locator('main').innerText(), /已掌握|学习进度/)
  }
  for (const word of entries) {
    await page.goto(url + '#term-' + word.id)
    await current(page, word.id)
    assert.deepEqual(await page.locator('article dt').allTextContents(), ['辨析', '原理', '参见'])
    assert.equal(await page.locator('article dd').nth(1).textContent(), word.principle)
  }
})

test('默认词、历史记录、主题和异常片段', async t => {
  const page = await visit(t)
  await current(page, 'ambient-occlusion')
  await page.goto(url + '?from=test#term-hit-stop')
  await current(page, 'hit-stop')
  assert.equal(await button(page, '分类索引').count(), 0)
  assert.equal(await page.locator('#word-index a[aria-current]').getAttribute('href'), '#term-hit-stop')
  await page.locator('#word-index a[aria-current]').click()
  await page.locator('article').getByRole('link', { name: '预备动作', exact: true }).click()
  await current(page, 'anticipation')
  await button(page, '星点').click()
  await page.getByRole('button', { name: '星点', pressed: true }).waitFor()
  await current(page, 'anticipation')
  await page.goBack()
  await current(page, 'hit-stop')
  assert.equal(await page.locator('#word-index a[aria-current]').getAttribute('href'), '#term-hit-stop')
  assert.equal(page.url(), url + '?from=test#term-hit-stop')
  await page.goForward()
  await current(page, 'anticipation')
  for (const hash of ['#term-bad', '#term-%xy']) {
    await page.goto(url + hash)
    await current(page, 'ambient-occlusion')
    await page.getByText(/未找到词条/).waitFor()
    assert.equal(page.url(), url + hash)
  }
})

const toggle = page => page.getByRole('button', { name: /实时演示/ })
const length = page => page.evaluate(() => history.length)

test('桌面常驻目录与手机折叠索引共用词条和当前选中项', async t => {
  const page = await visit(t)
  const nav = page.getByRole('navigation', { name: '词条索引' })
  const active = nav.locator('[aria-current]')
  const games = nav.locator(':scope > details').filter({ has: page.locator('summary', { hasText: '游戏' }) })
  const category = games.locator(':scope > summary')
  const lighting = games.locator('details > summary', { hasText: '光影与材质' })
  const motion = games.locator('details > summary', { hasText: '动作反馈' })
  assert.equal(await category.locator('span').textContent(), String(gameWords.length))
  await motion.press('Enter')
  await games.getByText('打击停顿').waitFor({ state: 'hidden' })
  await active.waitFor()
  await category.click()
  await active.waitFor({ state: 'hidden' })
  await page.getByRole('searchbox').fill('hit stop')
  await games.getByText('打击停顿').waitFor()
  const hits = gameWords.filter(e => [e.name, e.english, ...e.aliases ?? []].some(s => s?.toLowerCase().includes('hit stop')))
  assert.equal(await category.locator('span').textContent(), String(hits.length))
  assert.equal(await motion.locator('span').textContent(), String(hits.filter(e => e.group === 'motion').length))
  await nav.getByText('打击停顿').click()
  await current(page, 'hit-stop')
  assert.equal(await active.getAttribute('href'), '#term-hit-stop')
  assert.equal(await nav.locator('a').count(), index.entries.length)
  await page.setViewportSize({ width: 360, height: 800 })
  await nav.waitFor({ state: 'hidden' })
  await button(page, '分类索引').click()
  await category.waitFor()
  assert.equal(await active.getAttribute('href'), '#term-hit-stop')
  await lighting.click()
  await nav.getByText('轮廓光').waitFor({ state: 'hidden' })
  await active.waitFor()
  await lighting.click()
  await nav.getByText('轮廓光').click()
  await current(page, 'rim-light')
  await nav.waitFor({ state: 'hidden' })
  await page.setViewportSize({ width: 1024, height: 768 })
  await nav.waitFor()
  assert.equal(await active.getAttribute('href'), '#term-rim-light')
})

test('不同大分类的同名分组独立显示，搜索可跨类定位', async t => {
  const extra = { id: 'photo-light', name: '摄影用光', category: 'photo', group: 'lighting', url: '/dictionary/test.json' }
  const page = await visit(t, '', 1280, async p => {
    await p.route('**/dictionary/index.json', route => route.fulfill({ json: {
      ...index,
      categories: [...index.categories, { id: 'photo', name: '摄影', groups: [{ id: 'lighting', name: '光影与材质' }] }],
      entries: [...index.entries, extra],
    } }))
    await p.route('**/dictionary/test.json', route => route.fulfill({ json: { ...extra, definition: '摄影布光', related: [], demos: [] } }))
  })
  const nav = page.locator('#word-index')
  const photos = nav.locator(':scope > details').filter({ hasText: '摄影用光' })
  assert.ok((await photos.locator('details > summary').last().textContent()).startsWith('光影与材质'))
  assert.equal(await photos.locator('a').count(), 1)
  assert.equal(await nav.getByText('摄影用光').isVisible(), false)
  await page.getByRole('searchbox').fill('摄影用光')
  await photos.getByRole('link').click()
  await current(page, extra.id)
  await page.getByText('摄影 / 光影与材质', { exact: true }).waitFor()
  assert.equal(await page.locator('article dl,article [lang],article aside').count(), 0)
  assert.equal(await photos.locator('a[aria-current]').getAttribute('href'), '#term-photo-light')
})

test('开合偏好跨目录、纯文字、前进后退及刷新保留，参数不跨词', async t => {
  const page = await visit(t, '#term-hit-stop', 1280, p =>
    p.route('**/dictionary/entries/roughness-*.json', async route => {
      const response = await route.fetch()
      await route.fulfill({ json: { ...await response.json(), demos: [] } })
    }))
  const choose = async id => {
    await page.locator('#word-index a[href="#term-' + id + '"]').click()
    await current(page, id)
  }
  assert.equal(await toggle(page).getAttribute('aria-expanded'), 'false')
  await toggle(page).click()
  await page.getByRole('slider').press('End')
  await choose('roughness')
  assert.equal(await page.locator('aside').count(), 0)
  await choose('anticipation')
  assert.equal(await page.getByRole('slider').inputValue(), '320')
  await page.goBack()
  await current(page, 'roughness')
  await page.goForward()
  await current(page, 'anticipation')
  assert.equal(await toggle(page).getAttribute('aria-expanded'), 'true')
  await page.reload()
  await page.locator('article canvas').waitFor()
  await toggle(page).click()
  await choose('hit-stop')
  await page.reload()
  assert.equal(await toggle(page).getAttribute('aria-expanded'), 'false')
  assert.equal(await page.locator('canvas').count(), 0)
})

test('禁用存储时仍可跨词和切换主题保持开合', async t => {
  const page = await visit(t, '#term-hit-stop', 1280, p => p.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw Error('不可用') } })
  }))
  await toggle(page).click()
  await page.locator('article a[href="#term-anticipation"]').click()
  await current(page, 'anticipation')
  await button(page, '星点').click()
  await page.getByRole('button', { name: '星点', pressed: true }).waitFor()
  assert.equal(await toggle(page).getAttribute('aria-expanded'), 'true')
  await page.locator('article canvas').waitFor()
})

test('双主题居中阅读、手机折叠、旋转和按需分栏', async t => {
  const page = await visit(t, '#term-hit-stop', 360)
  for (const theme of ['像素', '星点']) {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto(url + '#term-hit-stop')
    await button(page, theme).click()
    await page.getByRole('button', { name: theme, pressed: true }).waitFor()
    await current(page, 'hit-stop')
    assert.equal(await toggle(page).getAttribute('aria-expanded'), 'false')
    const mobilePanel = await page.locator('aside').boundingBox()
    const mobileHead = await page.locator('h2').boundingBox()
    assert.ok(mobilePanel.y + mobilePanel.height <= mobileHead.y)
    assert.equal(mobilePanel.x + mobilePanel.width, mobileHead.x + mobileHead.width)
    const count = await length(page)
    await toggle(page).press('Enter')
    const slider = page.getByRole('slider')
    await slider.press('ArrowRight')
    await page.locator('canvas').waitFor()
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('main button,main canvas,main input,main h1')]
      .every(el => el.getBoundingClientRect().right <= innerWidth && el.getBoundingClientRect().left >= 0)
      && document.querySelector('h1').getBoundingClientRect().top >= document.querySelector('[aria-pressed]').getBoundingClientRect().bottom))
    await page.setViewportSize({ width: 1280, height: 900 })
    const head = await page.locator('h2').boundingBox()
    const demo = await page.locator('aside').boundingBox()
    const details = await page.locator('article dl').boundingBox()
    const list = await page.locator('#word-index').boundingBox()
    assert.ok(list.x + list.width < head.x)
    assert.ok(head.x + head.width <= demo.x)
    assert.equal(await slider.inputValue(), '111')
    await button(page, '关闭效果').click()
    await toggle(page).click()
    assert.equal(await page.locator('canvas').count(), 0)
    const reading = await page.locator('h2').boundingBox()
    const area = await page.locator('article').boundingBox()
    assert.equal(reading.x * 2 + reading.width, area.x * 2 + area.width)
    assert.deepEqual(await page.locator('#word-index').boundingBox(), list)
    assert.ok(reading.width > head.width && reading.x > head.x)
    assert.equal((await page.locator('article dl').boundingBox()).width, reading.width)
    const collapsed = await page.locator('aside').boundingBox()
    assert.equal(collapsed.x + collapsed.width, reading.x + reading.width)
    assert.ok(collapsed.y + collapsed.height <= reading.y && collapsed.width < 150)
    await toggle(page).click()
    assert.deepEqual(await page.locator('article dl').boundingBox(), details)
    assert.equal(await slider.inputValue(), '111')
    assert.equal(await page.locator('output').textContent(), '0ms')
    assert.equal(await length(page), count)
    await page.goto(url + '#term-roughness')
    await current(page, 'roughness')
    assert.equal(await toggle(page).getAttribute('aria-expanded'), 'true')
    assert.equal(await slider.inputValue(), '80')
    assert.equal((await page.locator('h2').boundingBox()).width, head.width)
    await toggle(page).click()
    await page.goto(url + '#term-anticipation')
    await current(page, 'anticipation')
    assert.equal(await toggle(page).getAttribute('aria-expanded'), 'false')
    await toggle(page).click()
    assert.equal(await slider.inputValue(), '320')
    await toggle(page).click()
  }
  await page.getByRole('link', { name: '返回 Toys' }).click()
  assert.equal((await page.locator('main section').boundingBox()).width, 672)
})

test('目录、纯文字与折叠词不加载绘制模块，迟到的请求不能重新挂载', async t => {
  const requests = []
  let release
  const pending = new Promise(resolve => { release = resolve })
  const page = await visit(t, '#term-roughness', 1280, async p => {
    p.on('request', r => { if (/dictionary\/(motion|light|landscape)\.ts/.test(r.url())) requests.push(r.url()) })
    // 使用迁移前的六条文字夹具验证没有演示时的布局。
    for (const word of entries.filter(e => !e.demo)) {
      const { url } = index.entries.find(e => e.id === word.id)
      await p.route('**' + url, r => r.fulfill({ json: { ...word, demos: [] } }))
    }
    await p.route('**/dictionary/motion.ts*', async route => { await pending; await route.continue() })
  })
  for (const word of entries.filter(e => !e.demo)) {
    await page.goto(url + '#term-' + word.id)
    await current(page, word.id)
    assert.equal(await page.locator('canvas, article button').count(), 0)
  }
  await page.getByRole('link', { name: '返回 Toys' }).click()
  await page.locator('a[href="/toys/game-dev-dictionary"]').click()
  await current(page, 'ambient-occlusion')
  assert.equal(await toggle(page).getAttribute('aria-expanded'), 'false')
  assert.equal(await page.locator('canvas').count(), 0)
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto(url + '#term-hit-stop')
  await current(page, 'hit-stop')
  assert.deepEqual(requests, [])
  const start = page.waitForRequest('**/dictionary/motion.ts*')
  await toggle(page).click()
  await start
  await toggle(page).click()
  const finish = page.waitForResponse('**/dictionary/motion.ts*')
  release()
  await finish
  assert.equal(await page.locator('canvas').count(), 0)
  await toggle(page).click()
  await page.locator('canvas').waitFor()
  assert.equal(await page.locator('canvas').count(), 1)
})

test('图形能力不可用与模块加载失败都只影响演示', async t => {
  for (const setup of [disableGL, p => p.route('**/dictionary/light.ts*', route => route.abort())]) {
    const page = await visit(t, '', 1280, setup)
    await toggle(page).click()
    await page.getByText(/演示暂不可用/).waitFor()
    assert.equal(await page.getByRole('slider').count(), 0)
    await toggle(page).click()
    await page.goto(url + '#term-hit-stop')
    await current(page, 'hit-stop')
    await toggle(page).click()
    await button(page, '挥剑').click()
    await page.locator('canvas').waitFor()
  }
})

test('动画偏好、键盘、重播和场景清理', async t => {
  const page = await visit(t, '#term-hit-stop', 1280, p => p.addInitScript(() => {
    const original = CanvasRenderingContext2D.prototype.setTransform
    window.framesByCanvas = new Map()
    CanvasRenderingContext2D.prototype.setTransform = function (...args) {
      const counts = window.framesByCanvas
      counts.set(this.canvas, (counts.get(this.canvas) ?? 0) + 1)
      return original.apply(this, args)
    }
  }))
  const frames = () => page.evaluate(() => [...window.framesByCanvas.values()])
  async function still() {
    const [before, after] = await page.evaluate(async () => {
      const sample = async () => {
        for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
        return [...window.framesByCanvas.values()]
      }
      return [await sample(), await sample()]
    })
    assert.deepEqual(after, before)
  }
  await toggle(page).click()
  await page.waitForFunction(() => window.framesByCanvas.size === 1)
  await page.getByRole('slider').press('ArrowRight')
  await page.getByRole('searchbox').press('Enter')
  await still()
  const play = button(page, '挥剑')
  const start = (await frames())[0]
  await play.press('Enter')
  await page.waitForFunction(n => [...window.framesByCanvas.values()][0] > n + 2, start)
  await play.click()
  await play.click()
  await page.waitForTimeout(850)
  await still()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await play.click()
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await still()
  await page.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await still()
  for (const leave of [
    async () => { await toggle(page).click(); await toggle(page).click() },
    async () => {
      await page.goto(url + '#term-anticipation')
      await current(page, 'anticipation')
      assert.equal(await toggle(page).getAttribute('aria-expanded'), 'true')
    },
    async () => {
      await button(page, '星点').click()
      await page.getByRole('button', { name: '星点', pressed: true }).waitFor()
      assert.equal(await toggle(page).getAttribute('aria-expanded'), 'true')
    },
    async () => { await page.getByRole('link', { name: '返回 Toys' }).click() },
  ]) {
    await play.click()
    await leave()
    await still()
    assert.ok(await page.locator('canvas').count() <= 1)
  }
})

test('原有四个演示的范围、键盘控制和实时光影对照', async t => {
  const page = await visit(t, '', 1280, p => p.addInitScript(() => {
    const draw = WebGLRenderingContext.prototype.drawArrays
    window.samples = []
    WebGLRenderingContext.prototype.drawArrays = function (...args) {
      draw.apply(this, args)
      const pixels = new Uint8Array(this.drawingBufferWidth * this.drawingBufferHeight * 4)
      this.readPixels(0, 0, this.drawingBufferWidth, this.drawingBufferHeight, this.RGBA, this.UNSIGNED_BYTE, pixels)
      // 分别取球底、台阶内角和投影位置的小片区域。
      window.samples.push([[.52,.17],[.78,.35],[.40,.15]].map(([x,y]) => {
        const w = this.drawingBufferWidth
        const pos = Math.round(x*w) + Math.round(y*this.drawingBufferHeight)*w
        let sum = 0
        for (let i=-3; i<=3; i++) for (let j=-3; j<=3; j++) sum += pixels[4*(pos+i*w+j)]
        return Math.round(sum / 49)
      }))
    }
  }))
  for (const [id, initial, max, unit] of [
    ['ambient-occlusion', 80, 100, '%'], ['cast-shadow', 90, 100, '%'],
    ['hit-stop', 110, 250, 'ms'], ['anticipation', 320, 600, 'ms'],
  ]) {
    const before = await page.evaluate(() => window.samples.length)
    await page.goto(url + '#term-' + id)
    await current(page, id)
    assert.equal(await toggle(page).getAttribute('aria-expanded'), 'false')
    await toggle(page).click()
    const slider = page.getByRole('slider')
    const output = page.locator('output')
    await slider.waitFor()
    assert.equal(await slider.inputValue(), String(initial))
    assert.equal(await slider.getAttribute('max'), String(max))
    assert.equal(await output.textContent(), initial + unit)
    if (unit === '%') {
      await page.waitForFunction(n => window.samples.length > n, id === 'ambient-occlusion' ? 0 : before)
      const n = await page.evaluate(() => window.samples.length)
      await button(page, '关闭效果').click()
      await page.waitForFunction(count => window.samples.length > count, n)
      const [on, off] = await page.evaluate(() => window.samples.slice(-2))
      const diff = off.map((v,i) => v - on[i])
      if (id === 'ambient-occlusion') assert.ok(diff[0] > 3 && diff[1] > 3, JSON.stringify({on,off}))
      else assert.ok(diff[2] > 5, JSON.stringify({on,off}))
      await button(page, '开启效果').click()
    }
    await slider.press('ArrowRight')
    await button(page, '关闭效果').click()
    assert.equal(await output.textContent(), '0' + unit)
    await button(page, '开启效果').click()
    assert.equal(await output.textContent(), (initial + 1) + unit)
    await button(page, '关闭效果').click()
    await slider.press('End')
    assert.equal(await output.textContent(), max + unit)
    await button(page, '重置').click()
    assert.equal(await output.textContent(), initial + unit)
    await toggle(page).click()
  }
})

test('六个新增演示按需加载，单变量开关产生对应的画面差异', async t => {
  const page = await visit(t, '', 1280, p => p.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, options) {
      return original.call(this, kind, kind === 'webgl' ? { ...options, preserveDrawingBuffer: true } : options)
    }
  }))
  const sample = async points => page.locator('canvas').evaluate(async (canvas, points) => {
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
    const copy = document.createElement('canvas')
    copy.width = canvas.width
    copy.height = canvas.height
    const ctx = copy.getContext('2d')
    ctx.drawImage(canvas, 0, 0)
    return points.map(([x,y]) => {
      const pixel = ctx.getImageData(x * copy.width, y * copy.height, 1, 1).data
      return pixel[0] + pixel[1] + pixel[2]
    })
  }, points)
  // 每项比较两个位置，区分远近、中心与边缘、亮斑峰值与宽度、场景与界面、木桩与背景。
  for (const [id, initial, points, check] of [
    ['atmospheric-perspective', 76, [[.83,.28],[.11,.95]], (a,b) => a > 100 && b === 0],
    ['vignette', 65, [[.04,.03],[.5,.5]], (a,b) => a < -90 && b === 0],
    ['rim-light', 90, [[.335,.37],[.5,.5]], (a,b) => a > 100 && b === 0],
    ['roughness', 80, [[.554,.322],[.506,.32]], (a,b) => a < -30 && b > 30],
    ['camera-shake', 54, [[.8,.785],[.04,.06]], (a,b) => a < -100 && b === 0],
    ['hit-flash', 95, [[.628,.43],[.8,.25]], (a,b) => a > 300 && b === 0],
  ]) {
    await page.goto(url + '#term-' + id)
    await current(page, id)
    assert.equal(await page.locator('canvas').count(), 0)
    await toggle(page).click()
    const slider = page.getByRole('slider')
    assert.equal(await slider.inputValue(), String(initial))
    await page.waitForFunction(() => {
      const c = document.querySelector('canvas')
      if (!c) return false
      const copy = document.createElement('canvas').getContext('2d')
      copy.drawImage(c, 0, 0)
      return copy.getImageData(10, 10, 1, 1).data[0] > 0
    })
    const on = await sample(points)
    await button(page, '关闭效果').click()
    const off = await sample(points)
    assert.ok(check(on[0] - off[0], on[1] - off[1]), JSON.stringify({ id, on, off }))
    await slider.press('End')
    assert.equal(await page.locator('output').textContent(), '100%')
    await toggle(page).click()
    await toggle(page).click()
    assert.equal(await slider.inputValue(), '100')
    await button(page, '重置').click()
    assert.equal(await slider.inputValue(), String(initial))
    if (id === 'camera-shake' || id === 'hit-flash') {
      await button(page, '挥剑').click()
      await page.waitForTimeout(800)
      const end = await sample(points)
      assert.equal(end[0], off[0], id)
    }
    await toggle(page).click()
  }
})

test('千词只取目标正文，快速切词丢弃旧请求，失败时可重试', async t => {
  const requests = []
  let release
  const wait = new Promise(resolve => { release = resolve })
  const samples = Array.from({ length: 1000 }, (_, i) => ({
    id: 'sample-' + i, name: '测试' + i, group: 'motion', category: 'game', url: '/dictionary/sample-' + i + '.json',
  }))
  const page = await visit(t, '', 1280, async p => {
    p.on('request', r => {
      if (new URL(r.url()).pathname.startsWith('/dictionary/')) requests.push(r.url())
    })
    await p.route('**/dictionary/index.json', r => r.fulfill({ json: { ...index, entries: [...index.entries, ...samples] } }))
    await p.route('**/dictionary/sample-1.json', async r => {
      await wait
      await r.fulfill({ json: { ...samples[1], definition: '旧数据', related: [], demos: [] } })
    })
    await p.route('**/dictionary/sample-2.json', r => r.abort())
  })
  const search = page.getByRole('searchbox')
  await search.fill('测试999')
  assert.equal(await page.locator('#word-index a').count(), 1)
  assert.equal(requests.length, 2, requests.join(', '))
  await search.fill('')
  const start = page.waitForRequest('**/dictionary/sample-1.json')
  await page.goto(url + '#term-sample-1')
  await start
  await page.goto(url + '#term-sample-2')
  await page.getByText(/词条加载失败/).waitFor()
  release()
  await page.route('**/dictionary/sample-2.json', r => r.fulfill({ json: {
    ...samples[2], definition: '恢复成功', related: [], demos: [],
  } }))
  await button(page, '重试').click()
  await page.getByText('恢复成功').waitFor()
  assert.equal(await page.locator('h2').textContent(), '测试2')
  assert.equal(await page.getByText('旧数据').count(), 0)
  await page.goto(url + '#term-sample-3')
  await button(page, '刷新目录').waitFor()
  samples[3].url = '/dictionary/revised.json'
  await page.route('**/dictionary/revised.json', r => r.fulfill({ json: {
    ...samples[3], definition: '更新后的词条', related: [], demos: [],
  } }))
  await button(page, '刷新目录').click()
  await page.getByText('更新后的词条').waitFor()
  assert.equal(page.url(), url + '#term-sample-3')
})
