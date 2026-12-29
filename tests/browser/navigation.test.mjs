import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import examples from '../../src/dev/examples.json' with { type: 'json' }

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
    assert.equal(await page.getByRole('group', { name: '切换界面' }).count(), 0)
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
    const picker = page.getByRole('group', { name: '切换界面' })
    for (const theme of ['字符', '星点']) {
      await page.getByRole('button', { name: theme }).click()
      await page.getByRole('button', { name: theme, pressed: true }).waitFor()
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
        const right = await picker.boundingBox()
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
    await page.getByRole('button', { name: '星点' }).click()
    const active = page.getByRole('button', { name: '星点', pressed: true })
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
    const star = page.getByRole('button', { name: '星点' })
    await star.click()
    await page.locator('button[aria-busy=true]').waitFor()
    try {
      await page.getByRole('link', { name: '返回 Blog' }).click()
      await page.getByRole('link', { name: '返回主页' }).click()
      await page.getByRole('link', { name: 'Works', exact: true }).click()
      await page.locator('main h1').filter({ hasText: 'Works' }).waitFor()
    } finally {
      gate.resolve()
    }
    const active = page.getByRole('button', { name: '星点', pressed: true })
    await active.waitFor()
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
})
