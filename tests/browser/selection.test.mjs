import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

async function doubleClickText(locator) {
  await locator.scrollIntoViewIfNeeded()
  // 取第一行文字的位置，避免点到宽标题的空白区域或段落间距。
  const position = await locator.evaluate(node => {
    window.getSelection().removeAllRanges()
    const range = document.createRange()
    range.selectNodeContents(node)
    const line = range.getClientRects()[0]
    const box = node.getBoundingClientRect()
    return { x: line.left - box.left + 6, y: line.top - box.top + line.height / 2 }
  })
  await locator.dblclick({ position })
}

async function checkDisplayText(page, locator) {
  await doubleClickText(locator)
  assert.equal(await page.evaluate(() => window.getSelection().toString()), '')
  const box = await locator.boundingBox()
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + 4, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 4, y, { steps: 8 })
  await page.mouse.up()
  assert.equal(await page.evaluate(() => window.getSelection().toString()), '')
}

async function checkSelectable(locator) {
  await doubleClickText(locator)
  assert.ok(await locator.evaluate(node => {
    const selection = window.getSelection()
    return node.contains(selection.anchorNode) && selection.toString().trim().length > 0
  }), `无法选择 ${locator}`)
}

test('按页面类型控制文字选择', async t => {
  const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
  t.after(() => server.close())
  await server.listen()
  const url = server.resolvedUrls.local[0]
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  context.setDefaultTimeout(8000)

  await t.test('主题切换和返回首页后，展示文字不可选，文章仍可选择', async () => {
    const page = await context.newPage()
    await page.goto(url)
    const switchTheme = async name => {
      const button = page.getByRole('button', { name, exact: true })
      await button.click()
      await page.getByRole('button', { name, pressed: true }).waitFor()
    }
    for (const name of ['像素', '星点']) {
      await switchTheme(name)
      await checkDisplayText(page, page.locator('main h1'))
      await checkDisplayText(page, page.locator('main p'))
    }
    await page.getByRole('link', { name: 'Blog', exact: true }).click()
    await page.getByRole('link', { name: '日落之后', exact: true }).click()
    for (const name of ['星点', '像素']) {
      await switchTheme(name)
      await checkSelectable(page.locator('article h1'))
      await checkSelectable(page.locator('article p').last())
    }
    await page.goBack()
    await page.getByRole('link', { name: '日落之后', exact: true }).waitFor()
    await page.goBack()
    await page.getByRole('link', { name: /GitHub/ }).waitFor()
    await checkDisplayText(page, page.locator('main h1'))
    await page.route('https://github.com/**', route => route.fulfill({ body: 'GitHub' }))
    await page.getByRole('link', { name: /GitHub/ }).click()
    await page.waitForURL('https://github.com/**')
  })

  await t.test('无样式主题自动继承，首页的输入、编辑和代码选区保留', async () => {
    const page = await context.newPage()
    await page.route('**/src/main.tsx*', route => route.fulfill({
      contentType: 'text/javascript',
      body: "import '/tests/browser/selection-fixture.tsx'",
    }))
    await page.goto(url)
    await checkDisplayText(page, page.locator('section h1'))
    for (const selector of ['input', 'textarea']) {
      const field = page.locator(selector)
      await field.dblclick({ position: { x: 12, y: 10 } })
      assert.ok(await field.evaluate(el => el.selectionEnd > el.selectionStart))
      await page.keyboard.type('edited')
      assert.equal(await field.inputValue(), 'edited')
    }
    const editor = page.locator('[contenteditable]')
    await checkSelectable(editor)
    await page.keyboard.type('edited')
    assert.equal(await editor.textContent(), 'edited')
    for (const selector of ['code', 'pre']) {
      await checkSelectable(page.locator(selector))
    }
  })
})
