import assert from 'node:assert/strict'
import { once } from 'node:events'
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, relative } from 'node:path'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { build } from 'vite'
import site from '../../content/site.json' with { type: 'json' }
import legacy from '../fixtures/dictionary-v1.json' with { type: 'json' }
import media from '../../templates/dictionary/media.json' with { type: 'json' }

const post = { id: 'route-test', title: '测试文章', body: '静态入口测试正文', category: 'notes' }

// 只提供磁盘上的文件和目录入口。缺失地址原样返回 404.html，禁止回退到首页。
async function serve(t, dist) {
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.txt': 'text/plain' }
  const files = new Map()
  for (const entry of await readdir(dist, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    files.set('/' + relative(dist, path).replaceAll('\\', '/'), await readFile(path))
  }
  const server = createServer((req, res) => {
    const { pathname, search } = new URL(req.url, 'http://localhost')
    if (files.has(pathname + '/index.html')) {
      res.writeHead(301, { Location: pathname + '/' + search }).end()
      return
    }
    const path = pathname.endsWith('/') ? pathname + 'index.html' : pathname
    const found = files.has(path)
    res.writeHead(found ? 200 : 404, { 'Content-Type': found ? types[extname(path)] ?? 'application/octet-stream' : 'text/html' })
    res.end(files.get(path) ?? files.get('/404.html'))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  return 'http://127.0.0.1:' + server.address().port
}

async function verifyStaticPages(t, dist) {
  const origin = await serve(t, dist)
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(6000)
  const errors = []
  const assets = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (!['script', 'stylesheet'].includes(response.request().resourceType())) return
    if (!response.ok()) errors.push(response.url())
    assets.push(response.url())
  })
  const heading = page.locator('main h1')
  for (const [path, title] of [
    ['/', site.name], ['/blog', 'Blog'], ['/works', 'Works'], ['/toys', 'Toys'], ['/toys/glyph-orbit-sphere', '字符星尘球壳'], ['/about', 'About'],
    ['/toys/game-dev-dictionary', '一个词典'],
    ['/blog/route-test', post.title],
  ]) {
    const suffix = path === '/blog/route-test' ? '?from=share#article' : ''
    const address = origin + path + suffix
    const canonical = origin + (path === '/' ? path : path + '/') + suffix
    assert.equal((await page.goto(address)).status(), 200)
    assert.equal(await heading.textContent(), title)
    assert.equal(page.url(), canonical)
    assert.equal((await page.reload()).status(), 200)
    assert.equal(await heading.textContent(), title)
    assert.equal(page.url(), canonical)
  }
  assert.equal(await page.locator('#article article p').last().textContent(), post.body)
  assert.ok(assets.some(url => url.endsWith('.css')) && assets.some(url => url.endsWith('.js')))
  assert.ok(!assets.some(url => url.includes('antigravity')))
  await page.getByRole('button', { name: '星点' }).click()
  await page.getByRole('button', { name: '星点', pressed: true }).waitFor()
  for (const ext of ['.js', '.css']) assert.ok(assets.some(url => url.includes('antigravity') && url.endsWith(ext)))
  assert.equal(await heading.textContent(), post.title)
  await page.getByRole('link', { name: '返回 Blog' }).click()
  assert.equal(page.url(), origin + '/blog')
  await page.getByRole('link', { name: '返回主页' }).click()
  assert.equal(page.url(), origin + '/')
  assert.deepEqual(await page.locator('nav a').allTextContents(), ['Blog', 'Works', 'Toys', 'About'])
  for (const word of legacy.entries) {
    const address = origin + '/toys/game-dev-dictionary/?shared#term-' + word.id
    await page.goto(address)
    await page.getByText(word.definition, { exact: true }).waitFor()
    await page.reload()
    await page.getByText(word.definition, { exact: true }).waitFor()
    assert.equal(await page.locator('article h2').textContent(), word.name)
    assert.equal(page.url(), address)
  }
  await page.getByRole('link', { name: '返回 Toys' }).click()
  assert.equal(page.url(), origin + '/toys')
  for (const path of ['/missing', '/blog/afterglow?preview=1#article', '/blog/route-test/extra']) {
    assert.equal((await page.goto(origin + path)).status(), 404)
    assert.equal(await heading.textContent(), '未找到页面')
    assert.equal(page.url(), origin + path)
    assert.equal(await page.locator('main a').count(), 2)
  }
  await page.getByRole('link', { name: 'Blog' }).click()
  await page.getByRole('link', { name: post.title }).waitFor()
  assert.deepEqual(errors, [])
  const notices = await fetch(origin + '/THIRD_PARTY_NOTICES.txt')
  assert.equal(notices.status, 200)
  assert.equal(await notices.text(), await readFile('public/THIRD_PARTY_NOTICES.txt', 'utf8'))
}

test('独立构建静态入口', async t => {
  // 仅复制构建输入，使用上层 node_modules。整个过程不改动正式内容与发布目录。
  const root = await mkdtemp(join(process.cwd(), '.navigation-build-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  for (const name of ['src', 'build', 'content', 'public', 'index.html', 'package.json', 'vite.config.ts']) {
    await cp(name, join(root, name), { recursive: true })
  }
  const dist = join(root, 'dist')
  const read = path => readFile(join(dist, path), 'utf8')
  async function compile(posts) {
    await writeFile(join(root, 'content/posts.json'), JSON.stringify(posts))
    await build({ root, logLevel: 'silent' })
  }

  await compile([])
  const index = await read('index.html')
  for (const entry of ['blog/index.html', 'works/index.html', 'toys/index.html', 'toys/glyph-orbit-sphere/index.html', 'about/index.html', '404.html']) {
    assert.equal(await read(entry), index)
  }
  assert.deepEqual(await readdir(join(dist, 'blog')), ['index.html'])

  await compile([post])
  assert.equal(await read('blog/route-test/index.html'), await read('index.html'))
  assert.deepEqual((await readdir(join(dist, 'blog'))).sort(), ['index.html', 'route-test'])
  for (const file of await readdir(join(dist, 'assets'))) {
    if (file.endsWith('.js')) {
      const js = await read('assets/' + file)
      assert.ok(!/preview-essays|afterglow|日落之后|山间回声/.test(js), file + ' 包含开发样例')
    }
  }
  await t.test('无回退静态服务上的直达、刷新、404、资源和许可', t => verifyStaticPages(t, dist))

  const backup = join(root, 'previous')
  await cp(dist, backup, { recursive: true })
  const catalogPath = join(root, 'content/dictionary/catalog.json')
  const catalog = JSON.parse(await readFile(catalogPath, 'utf8'))
  catalog.categories.push({ id: 'photo', name: '摄影', groups: [{ id: 'lens', name: '镜头' }] })
  await writeFile(catalogPath, JSON.stringify(catalog))
  const folder = join(root, 'content/dictionary/entries/extra-word')
  await mkdir(folder)
  const extra = { id: 'extra-word', name: '新增词', category: 'photo', group: 'lens', definition: '定义' }
  const file = join(folder, 'entry.json')
  await writeFile(file, JSON.stringify({ ...extra, definition: '' }))
  await assert.rejects(compile([]), /entry.json.*extra-word.*definition/)
  await writeFile(file, JSON.stringify(extra))
  await compile([])
  const original = JSON.parse(await read('dictionary/index.json')).entries.find(e => e.id === extra.id)
  assert.equal(original.name, extra.name)
  assert.deepEqual(JSON.parse(await read(original.url.slice(1))).demos, [])
  await cp('tests/fixtures/dictionary/assets', join(folder, 'assets'), { recursive: true })
  await writeFile(file, JSON.stringify({ ...extra, name: '改名后', demos: media.demos }))
  await compile([])
  const changed = JSON.parse(await read('dictionary/index.json')).entries.find(e => e.id === extra.id)
  assert.equal(changed.name, '改名后')
  assert.notEqual(changed.url, original.url)
  const origin = await serve(t, dist)
  const body = await (await fetch(origin + changed.url)).json()
  for (const { config } of body.demos) {
    for (const asset of [config.src, config.left?.src, config.right?.src, config.poster, config.captions].filter(Boolean)) {
      assert.equal((await fetch(origin + asset)).status, 200)
    }
  }
  const restored = await serve(t, backup)
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  await page.goto(origin + '/toys/game-dev-dictionary/#term-extra-word')
  await page.getByRole('heading', { name: '改名后' }).waitFor()
  await page.locator('aside button[aria-expanded]').click()
  await page.waitForFunction(() => document.querySelector('aside img')?.naturalWidth > 0)
  await page.goto(restored + '/toys/game-dev-dictionary/#term-hit-stop')
  await page.getByRole('button', { name: '实时演示' }).click()
  await page.getByRole('button', { name: '挥剑' }).click()
  const previous = await (await fetch(restored + '/dictionary/index.json')).json()
  assert.ok(!previous.entries.some(e => e.id === extra.id))
  for (const { id } of legacy.entries) {
    const entry = previous.entries.find(e => e.id === id)
    assert.equal((await (await fetch(restored + entry.url)).json()).id, id)
  }
  assert.deepEqual(await readdir(join(dist, 'blog')), ['index.html'])
  await mkdir(join(root, 'public/works'), { recursive: true })
  await writeFile(join(root, 'public/works/index.html'), '已有页面')
  await assert.rejects(compile([]), /静态入口冲突：works\/index\.html/)
})
