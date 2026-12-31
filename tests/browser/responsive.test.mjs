import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { switchTheme, themeTrigger } from './theme-helper.mjs'

async function expectAnimation(page) {
  const start = await page.evaluate(() => window.drawCount)
  await page.waitForFunction(n => window.drawCount >= n + 8, start)
}

async function expectStill(page) {
  // 留出媒体查询变更、画布重排和最后一次静态绘制所需的帧。
  const counts = await page.evaluate(async () => {
    const sample = async () => {
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
      return window.drawCount
    }
    return [await sample(), await sample()]
  })
  assert.equal(counts[0], counts[1], '画布仍在连续绘制')
}

async function resizeStill(page, width) {
  const start = await page.evaluate(() => window.drawCount)
  await page.setViewportSize({ width, height: 844 })
  await page.waitForFunction(n => window.drawCount > n && window.drawWidth === innerWidth, start)
  await expectStill(page)
}

test('两个主题独立响应视口变化、触屏导航与动态偏好', async t => {
  const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
  t.after(() => server.close())
  await server.listen()
  const url = server.resolvedUrls.local[0]
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  t.after(() => browser.close())
  const page = await browser.newPage({
    hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference',
  })
  page.setDefaultTimeout(10000)
  // 两种绘制调用分别对应像素行星和实例化粒子，卸载的画布若继续绘制也会计入。
  await page.addInitScript(() => {
    window.drawCount = 0
    const gl = WebGL2RenderingContext.prototype
    for (const method of ['drawArrays', 'drawArraysInstanced']) {
      const draw = gl[method]
      gl[method] = function (...args) {
        window.drawCount++
        window.drawWidth = this.drawingBufferWidth
        return draw.apply(this, args)
      }
    }
  })
  await page.goto(url)
  for (const theme of ['像素', '星点']) {
    if (theme === '星点') await switchTheme(page, theme, { tap: true })
    const selected = themeTrigger(page).filter({ hasText: theme })
    await selected.waitFor()
    await expectAnimation(page)
    const params = page.getByRole('button', { name: 'THEME PARAMS' })
    if (theme === '像素') {
      await params.tap()
      await page.getByRole('button', { name: '暂停' }).tap()
      await params.tap()
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expectStill(page)

    if (theme === '像素') {
      for (const width of [901, 900, 901]) {
        await resizeStill(page, width)
        assert.equal(await page.getByText('AWK · ORBITAL').isVisible(), width > 900)
        // 着色器坐标原点在左下角，窄屏时行星中心从中线移向上方。
        const centerY = await page.locator('canvas').first().evaluate(canvas => {
          const gl = canvas.getContext('webgl2')
          const program = gl.getParameter(gl.CURRENT_PROGRAM)
          const read = key => gl.getUniform(program, gl.getUniformLocation(program, key))
          return read('uPlanetCenter')[1] / read('uGridRes')[1]
        })
        assert.ok(Math.abs(centerY - (width > 900 ? 0.5 : 0.7)) < 0.01)
      }
    } else {
      const heading = page.locator('main h1')
      await resizeStill(page, 641)
      const wide = await heading.evaluate(el => parseFloat(getComputedStyle(el).fontSize))
      await resizeStill(page, 640)
      assert.ok(await heading.evaluate(el => parseFloat(getComputedStyle(el).fontSize)) < wide - 1)
    }

    await resizeStill(page, 390)
    assert.equal(page.url(), url)
    assert.ok(await selected.isVisible())
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    if (theme === '像素') {
      await params.tap()
      await page.getByRole('button', { name: '播放' }).tap()
      await params.tap()
    }
    await expectAnimation(page)
    await page.getByRole('link', { name: 'Works', exact: true }).tap()
    await page.waitForURL(url + 'works')
    await page.locator('canvas').waitFor({ state: 'detached' })
    await expectStill(page)
    await page.getByRole('link', { name: '返回主页' }).tap()
  }
})
