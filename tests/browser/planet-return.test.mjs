import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

// 环面矩阵只受相机方向和固定倾角影响，星球持续自转不会干扰比较。
async function orientation(page) {
  return page.locator('canvas').first().evaluate(canvas => {
    const gl = canvas.getContext('webgl2')
    const program = gl.getParameter(gl.CURRENT_PROGRAM)
    return Array.from(gl.getUniform(program, gl.getUniformLocation(program, 'uCamToRingPlane')))
  })
}

test('像素行星松手五秒后平滑回正，重新拖拽重新计时，点击不延时', async t => {
  const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
  t.after(() => server.close())
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 760 }, reducedMotion: 'no-preference' })
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({ time: start })
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('canvas').first().waitFor()
  await page.clock.pauseAt(new Date(start.getTime() + 60000))
  await page.clock.runFor(32)
  const initial = await orientation(page)

  async function distanceAfter(ms) {
    await page.clock.fastForward(ms)
    const current = await orientation(page)
    return Math.hypot(...current.map((value, i) => value - initial[i]))
  }

  async function drag() {
    await page.mouse.move(150, 165)
    await page.mouse.down()
    await page.mouse.move(230, 225)
    await page.clock.runFor(512)
    await page.mouse.up()
  }

  await drag()
  const first = await distanceAfter(3000)
  assert.ok(first > 0.2)
  await drag()
  const second = await distanceAfter(3000)
  assert.ok(second > first, '等待期间再次拖拽应取消原有回正')
  await page.mouse.click(180, 200)
  assert.ok(await distanceAfter(1950) >= second * 0.98, '松手未满五秒应保持视角')
  const halfway = await distanceAfter(650)
  assert.ok(halfway > second * 0.2 && halfway < second * 0.8, '点击不应推迟回正')

  await drag()
  const resumed = await distanceAfter(4950)
  assert.ok(resumed > halfway, '回正期间应能重新拖拽并重计五秒')
  const returning = await distanceAfter(650)
  assert.ok(returning > resumed * 0.2 && returning < resumed * 0.8, '应逐渐靠近初始视角')
  assert.ok(await distanceAfter(650) < 0.001, '回正结束后应恢复初始视角')
})
