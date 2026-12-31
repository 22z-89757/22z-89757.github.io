import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import examples from '../../src/dev/examples.json' with { type: 'json' }
import { openThemeSwitcher, switchTheme, themeDialog, themeTrigger } from './theme-helper.mjs'

async function fixture(browser, url) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(6000)
  await page.route('**/src/main.tsx*', route => route.fulfill({
    contentType: 'text/javascript',
    body: "import '/tests/browser/navigation-fixture.tsx'",
  }))
  await page.goto(url)
  await page.locator('output').waitFor()
  return page
}

test('统一导航与路由', async t => {
  const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
  t.after(() => server.close())
  await server.listen()
  const url = server.resolvedUrls.local[0]
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())

  await t.test('链接和主题自定义入口共用地址，不重复写历史', async () => {
    const page = await fixture(browser, url)
    assert.equal(await page.locator('nav a').count(), 4)
    assert.equal(await themeTrigger(page).count(), 0)
    assert.equal(await themeDialog(page).count(), 0)
    const link = page.getByText('链接', { exact: true })
    const length = await page.evaluate(() => history.length)
    assert.equal(await link.getAttribute('href'), '/works')
    await page.getByText('图标').click()
    assert.equal(page.url(), url + 'works')
    assert.equal(await page.getByRole('link', { name: '返回主页' }).getAttribute('href'), '/')
    assert.equal(await page.locator('output').textContent(), 'works')
    await link.click()
    assert.equal(await page.evaluate(() => history.length), length + 1)
    await page.goBack()
    await page.locator('output').filter({ hasText: 'home' }).waitFor()
    await page.goForward()
    await page.locator('output').filter({ hasText: 'works' }).waitFor()
    await page.goBack()
    await link.click()
    assert.equal(page.url(), url + 'works')
    await page.goBack()
    await page.getByText('直达文章').click()
    assert.equal(await page.locator('output').textContent(), 'blog')
    await page.goBack()
    assert.equal(page.url(), url)
    await page.close()
  })

  await t.test('两个主题的键盘导航、焦点、标题和窄屏布局', async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 320, height: 600 } })
    page.setDefaultTimeout(6000)
    await page.goto(url)
    const nav = page.getByRole('navigation', { name: '栏目' })
    await nav.waitFor()
    const labels = ['Blog', 'Works', 'Toys', 'About']
    const back = page.getByRole('link', { name: '返回主页' })
    const toolbar = page.locator('header[data-active-theme]')
    const trigger = themeTrigger(page)
    const originalToolbar = await toolbar.elementHandle()
    for (const [theme, appearance] of [['像素', 'dark'], ['星点', 'light']]) {
      await switchTheme(page, theme)
      assert.equal(await toolbar.getAttribute('data-appearance'), appearance)
      const dialog = await openThemeSwitcher(page)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      assert.equal(await dialog.getByRole('button', { name: theme, pressed: true }).count(), 1)
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert.ok(await trigger.evaluate(el => document.activeElement === el))
      await openThemeSwitcher(page)
      await page.mouse.click(16, 580)
      await dialog.waitFor({ state: 'hidden' })
      assert.deepEqual(await nav.locator('a').allTextContents(), labels)
      assert.equal(await page.locator('a[href="/"]').count(), 0)
      assert.equal(await page.locator('main nav').count(), 1)
      assert.equal(await page.locator('main button').count(), 0)
      for (const label of labels) {
        const link = nav.getByRole('link', { name: label, exact: true })
        await link.focus()
        await page.keyboard.press('Enter')
        await page.locator('main:focus').waitFor()
        assert.equal(await nav.count(), 0)
        assert.equal(await page.locator('main h1').innerText(), label)
        assert.ok((await page.title()).startsWith(label + ' · '))
        const left = await back.boundingBox()
        const right = await trigger.boundingBox()
        assert.ok(await toolbar.evaluate((node, original) => node === original, originalToolbar))
        assert.ok(left.x + left.width < right.x)
        assert.ok(right.y + right.height < (await page.locator('main h1').boundingBox()).y)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        await page.keyboard.press('Tab')
        assert.ok(await back.evaluate(el => el.matches(':focus-visible')))
        await page.keyboard.press('Enter')
        await nav.waitFor()
        assert.equal(page.url(), url)
      }
    }
    await page.close()
  })

  await t.test('场景渲染失败后全局选择器保留，提示可重试且旧参数不残留', async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(6000)
    await page.route('**/src/themes/antigravity/index.tsx*', route => route.fulfill({
      contentType: 'text/javascript',
      body: `export default function Scene() {
        if (!window.sceneReady) throw new Error('场景尚未就绪')
        return '场景已恢复'
      }`,
    }))
    await page.goto(url)
    const toolbar = page.locator('header[data-active-theme]')
    const original = await toolbar.elementHandle()
    const params = page.getByRole('button', { name: 'THEME PARAMS' })
    await params.click()
    const dialog = await openThemeSwitcher(page)
    await dialog.getByRole('button', { name: '星点' }).click()
    const retry = page.getByRole('alert').getByRole('button', { name: '重试' })
    await retry.waitFor()
    await dialog.getByRole('button', { name: '像素', pressed: true }).waitFor()
    assert.equal(await params.getAttribute('aria-expanded'), 'false')
    await page.evaluate(() => { window.sceneReady = true })
    await retry.click()
    await page.getByText('场景已恢复').waitFor()
    assert.ok(await toolbar.evaluate((node, before) => node === before, original))
    await themeTrigger(page).filter({ hasText: '星点' }).waitFor()
    assert.equal(await page.getByRole('alert').count(), 0)
    assert.equal(await params.count(), 0)
    await page.close()
  })

  await t.test('不接管组合键、中键、下载、新窗口、外链和原生锚点', async () => {
    const page = await fixture(browser, url)
    // 在应用处理完事件后记录是否已被取消，再阻止测试实际访问外站或打开窗口。
    await page.evaluate(() => {
      window.cancelled = []
      for (const type of ['click', 'auxclick']) {
        document.addEventListener(type, event => {
          if (event.target.hash) return
          window.cancelled.push(event.defaultPrevented)
          event.preventDefault()
        })
      }
    })
    const link = page.getByText('链接', { exact: true })
    await link.click({ modifiers: ['ControlOrMeta'] })
    await link.click({ button: 'middle' })
    for (const label of ['下载', '新窗口', '外链']) await page.getByText(label).click()
    assert.deepEqual(await page.evaluate(() => window.cancelled), Array(5).fill(false))
    assert.equal(page.url(), url)
    await page.getByText('锚点').click()
    await page.waitForURL(url + '#detail')
    await page.close()
  })

  await t.test('从首页逐级阅读并切换主题，后退与前进不跳过列表', async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(6000)
    await page.goto(url)
    await page.locator('nav').waitFor()
    const initial = await page.evaluate(() => {
      window.currentDocument = true
      return history.length
    })
    await page.getByRole('link', { name: 'Blog', exact: true }).click()
    const post = examples.posts[0]
    const entry = page.getByRole('link', { name: post.title, exact: true })
    await entry.click()
    const address = url + 'blog/' + post.id
    assert.equal(page.url(), address)
    await switchTheme(page, '星点')
    const active = themeTrigger(page).filter({ hasText: '星点' })
    await active.waitFor()
    assert.equal(await page.getByRole('link', { name: '返回 Blog' }).getAttribute('href'), '/blog')
    assert.equal(await page.locator('article p').last().textContent(), post.body)
    assert.equal(page.url(), address)
    assert.equal(await page.evaluate(() => history.length), initial + 2)
    await page.goBack()
    await entry.waitFor()
    assert.equal(page.url(), url + 'blog')
    await page.goBack()
    await page.getByRole('navigation', { name: '栏目' }).waitFor()
    await page.goForward()
    await entry.waitFor()
    await page.goForward()
    await page.locator('article').waitFor()
    assert.equal(page.url(), address)
    assert.ok(await active.isVisible())
    assert.equal(await page.evaluate(() => window.currentDocument), true)
    await page.close()
  })

  await t.test('兼容原预览链接，加载星点期间导航使用最新页面', async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(6000)
    const address = url + 'blog/afterglow?preview=1#article'
    await page.goto(address)
    await page.locator('main#article').waitFor()
    const gate = Promise.withResolvers()
    await page.route('**/src/themes/antigravity/index.tsx*', async route => {
      await gate.promise
      await route.continue()
    })
    const dialog = await openThemeSwitcher(page)
    await dialog.getByRole('button', { name: '星点' }).click()
    await dialog.locator('button[aria-busy=true]').waitFor()
    try {
      await page.getByRole('link', { name: '返回 Blog' }).click()
      await page.getByRole('link', { name: '返回主页' }).click()
      await page.getByRole('link', { name: 'Works', exact: true }).click()
      await page.locator('main h1').filter({ hasText: 'Works' }).waitFor()
    } finally {
      gate.resolve()
    }
    const active = themeTrigger(page).filter({ hasText: '星点' })
    await active.waitFor()
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(page.url(), url + 'works')
    assert.equal(await page.locator('main h1').innerText(), 'Works')
    assert.equal(await page.getByRole('link', { name: '返回主页' }).getAttribute('href'), '/')
    await page.goBack()
    await page.getByRole('navigation', { name: '栏目' }).waitFor()
    await page.goBack()
    await page.getByRole('link', { name: '日落之后' }).waitFor()
    await page.goBack()
    await page.locator('main#article').waitFor()
    assert.equal(page.url(), address)
    await page.reload()
    await active.waitFor()
    assert.equal(page.url(), address)
    assert.equal(await page.locator('main#article h1').innerText(), '日落之后')
    await page.close()
  })

  await t.test('错误路径保留原址，可回到首页或文章列表', async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(6000)
    for (const [bad, label, path] of [
      ['missing?x=1#test', '返回首页', ''],
      ['blog/no-such-post', 'Blog', 'blog'],
      ['blog/echo/extra', '返回首页', ''],
    ]) {
      await page.goto(url + bad)
      assert.equal(await page.locator('main h1').innerText(), '未找到页面')
      assert.equal(page.url(), url + bad)
      assert.equal(await page.locator('main a').count(), 2)
      await page.getByRole('link', { name: label }).click()
      assert.equal(page.url(), url + path)
    }
    await page.close()
  })

  await t.test('像素首页主题参数面板的展开、持久化、重置与跨主题自动显隐', async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } })
    page.setDefaultTimeout(6000)
    await page.goto(url)
    await page.getByRole('navigation', { name: '栏目' }).waitFor()

    const toggle = page.getByRole('button', { name: 'THEME PARAMS' })
    const speed = page.getByLabel('公转流速')
    const pixel = page.getByLabel('像素粒度')

    assert.equal(await page.locator('canvas').count(), 2)
    assert.equal(await page.locator('main button').count(), 0)
    assert.equal(await toggle.count(), 1)
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    assert.equal(await speed.count(), 0)

    await toggle.click()
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
    await speed.waitFor()

    // 320px 窄屏展开面板也不应产生横向溢出
    await page.setViewportSize({ width: 320, height: 600 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.setViewportSize({ width: 1280, height: 720 })

    await page.keyboard.press('Escape')
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    assert.equal(await speed.count(), 0)

    await toggle.click()
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
    await page.locator('main h1').click()
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    assert.equal(await speed.count(), 0)

    await toggle.click()
    await speed.fill('1.5')
    await pixel.fill('4')
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('awk-blog.theme-params.dither-planet')))
    assert.equal(saved.speed, 1.5)
    assert.equal(saved.pixelSize, 4)

    await page.reload()
    await toggle.waitFor()
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    await toggle.click()
    assert.equal(await speed.inputValue(), '1.5')
    assert.equal(await pixel.inputValue(), '4')

    // 面板展开状态下通过站内链接进入内容页，左下角入口、面板与主页画布应立即卸载
    await page.getByRole('link', { name: 'Blog', exact: true }).click()
    await page.locator('main h1').filter({ hasText: 'Blog' }).waitFor()
    assert.equal(await toggle.count(), 0)
    assert.equal(await speed.count(), 0)
    assert.equal(await page.locator('canvas').count(), 0)

    // 返回主页后入口重新出现且保持默认收起，已保存参数仍保留
    await page.getByRole('link', { name: '返回主页' }).click()
    await toggle.waitFor()
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    await toggle.click()
    assert.equal(await speed.inputValue(), '1.5')
    assert.equal(await pixel.inputValue(), '4')

    // 面板展开状态下切换到无参数主题（星点），左下角入口与面板应立即自动隐藏
    await switchTheme(page, '星点')
    assert.equal(await toggle.count(), 0)
    assert.equal(await speed.count(), 0)
    assert.equal(await page.locator('canvas').count(), 1)

    // 切回像素主题后入口恢复默认收起，已保存参数仍保留
    await switchTheme(page, '像素')
    await toggle.waitFor()
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    await toggle.click()
    assert.equal(await speed.inputValue(), '1.5')
    assert.equal(await pixel.inputValue(), '4')

    // 重置后恢复默认并清除持久化键
    await page.getByRole('button', { name: '重置' }).click()
    assert.equal(await speed.inputValue(), '1')
    assert.equal(await pixel.inputValue(), '2')
    assert.equal(await page.evaluate(() => localStorage.getItem('awk-blog.theme-params.dither-planet')), null)

    await page.reload()
    await toggle.waitFor()
    await toggle.click()
    assert.equal(await speed.inputValue(), '1')
    assert.equal(await pixel.inputValue(), '2')
    await page.close()
  })

  await t.test('像素与星点主题的内容页解耦：不挂载主页画布且隐藏主题参数入口', async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(6000)
    await page.goto(url)
    await page.getByRole('navigation', { name: '栏目' }).waitFor()

    const toggle = page.getByRole('button', { name: 'THEME PARAMS' })
    const firstPostPath = 'blog/' + examples.posts[0].id
    const contentPaths = ['blog', firstPostPath, 'works', 'toys', 'about', 'missing-page']

    for (const [theme, expectsHomeCanvases, expectsHomeParams] of [['像素', 2, 1], ['星点', 1, 0]]) {
      await page.goto(url)
      await switchTheme(page, theme)
      assert.equal(await page.locator('canvas').count(), expectsHomeCanvases)
      assert.equal(await toggle.count(), expectsHomeParams)

      for (const path of contentPaths) {
        await page.goto(url + path)
        await themeTrigger(page).filter({ hasText: theme }).waitFor()
        await page.locator('main h1').waitFor()
        assert.equal(await page.locator('canvas').count(), 0, `${theme} 主题下 /${path} 不应挂载主页画布`)
        assert.equal(await toggle.count(), 0, `${theme} 主题下 /${path} 不应显示主题参数按钮`)
      }

      // Toys 详情页只应保留正文内玩具自身的画布，不含主题背景画布和主题参数入口
      await page.goto(url + 'toys/glyph-orbit-sphere')
      await themeTrigger(page).filter({ hasText: theme }).waitFor()
      await page.locator('main canvas').waitFor()
      assert.equal(await page.locator('canvas').count(), 1)
      assert.equal(await toggle.count(), 0)
    }

    await page.close()
  })
})
