import assert from 'node:assert/strict'
import test from 'node:test'
import { href, items, matchPath } from '../src/core/navigation/routes.ts'
import { activeSection, pageTitle, resolvePage } from '../src/core/navigation/page.ts'
import { createContentDatabase } from '../src/core/content/database.ts'
import { contentFiles } from '../src/core/content/source.ts'
import { validateContent, withExamples } from '../src/core/content/validate.ts'
import examples from '../src/dev/examples.json' with { type: 'json' }

test('五个入口的顺序、地址和反向匹配保持一致', () => {
  assert.deepEqual(items.map(item => [item.label, item.path]), [
    ['Home', '/'], ['Blog', '/blog'], ['Works', '/works'], ['Toys', '/toys'], ['About', '/about'],
  ])
  for (const { id, path } of items) {
    assert.equal(href({ kind: id }), path)
    assert.deepEqual(matchPath(path), { kind: id })
    if (id !== 'home') assert.deepEqual(matchPath(path + '/'), { kind: id })
  }
})

test('文章路径按标识往返，支持末尾斜杠和合法编码', () => {
  const post = { kind: 'post', slug: 'hello-1' }
  assert.equal(href(post), '/blog/hello-1')
  for (const path of ['/blog/hello-1', '/blog/hello-1/', '/blog/%68ello-1']) {
    assert.deepEqual(matchPath(path), post)
  }
})

test('拒绝空段、路径越界、非法文章标识和错误编码', () => {
  for (const path of ['//', '/missing', '/works//', '/blog//', '/blog//a', '/blog/a//',
    '/blog/a/b', '/blog/a%2Fb', '/blog/%', '/blog/%FF', '/blog/a--b', '/blog/%2E%2E']) {
    assert.equal(matchPath(path), null, path)
  }
  for (const slug of ['', '../index', 'A', 'bad/slug', 'a#b']) {
    assert.throws(() => href({ kind: 'post', slug }), /无效文章标识/)
  }
})

const empty = validateContent({ ...contentFiles, posts: [], projects: [] })

test('各页有明确归属，空集合依然能访问，未知地址不高亮首页', () => {
  const db = createContentDatabase(empty)
  for (const item of items) {
    const page = resolvePage(item.path, db)
    assert.equal(activeSection(page), item.id)
    assert.equal(pageTitle(page), item.label)
  }
  assert.deepEqual(resolvePage('/about', db), { kind: 'about', ...db.site })
  assert.deepEqual(resolvePage('/blog', db).posts, [])
  assert.deepEqual(resolvePage('/works', db).projects, [])
  for (const path of ['/unknown', '/blog/afterglow', '/blog/%']) {
    const page = resolvePage(path, db)
    assert.equal(page.kind, 'not-found')
    assert.equal(activeSection(page), null)
  }
})

test('列表保留源顺序和外链，文章按 ID 查找且归属文章栏目', () => {
  const posts = ['z', 'a'].map(id => ({ id, title: id, category: 'notes', body: '正文' }))
  const projects = ['y', 'b'].map(id => ({ id, title: id, category: 'game', summary: id }))
  projects[0].url = 'https://example.org/play'
  const read = () => createContentDatabase(validateContent({ ...contentFiles, posts, projects }))
  const db = read()
  assert.deepEqual(resolvePage('/blog', db).posts.map(p => p.id), ['z', 'a'])
  const works = resolvePage('/works', db).projects
  assert.deepEqual(works.map(p => p.id), ['y', 'b'])
  assert.equal(works[0].url, projects[0].url)
  assert.equal(works[1].url, undefined)
  assert.equal(activeSection(resolvePage('/blog/z/', db)), 'blog')
  posts[0].title = '新标题'
  assert.deepEqual(resolvePage('/blog/z', read()), { kind: 'post', title: '新标题', slug: 'z', body: '正文' })
})

test('旧预览链接按当前数据源解析，预览参数不能启用开发样例', () => {
  const path = new URL('https://example.org/blog/afterglow?preview=1#article').pathname
  const preview = createContentDatabase(withExamples(empty, examples))
  assert.equal(resolvePage(path, preview).title, '日落之后')
  assert.equal(resolvePage(path, createContentDatabase(empty)).kind, 'not-found')
})

test('Toys 子路径按标识往返，归属 Toys 栏目且拒绝非法路径', () => {
  const db = createContentDatabase(empty)
  const target = { kind: 'toy', slug: 'glyph-orbit-sphere' }
  assert.equal(href(target), '/toys/glyph-orbit-sphere')
  for (const path of ['/toys/glyph-orbit-sphere', '/toys/glyph-orbit-sphere/']) {
    assert.deepEqual(matchPath(path), target)
    const page = resolvePage(path, db)
    assert.equal(page.kind, 'toy')
    assert.equal(page.toy.id, 'glyph-orbit-sphere')
    assert.equal(activeSection(page), 'toys')
    assert.equal(pageTitle(page), '字符星尘球壳')
  }
  assert.equal(resolvePage('/toys/missing-toy', db).kind, 'not-found')
  for (const suffix of ['', '/']) {
    const path = href({ kind: 'toy', slug: 'game-dev-dictionary' })
    const dictionary = resolvePage(path + suffix, db)
    assert.equal(pageTitle(dictionary), '一个词典')
    assert.equal(activeSection(dictionary), 'toys')
  }
  for (const bad of ['/toys//', '/toys/a/b', '/toys/A']) {
    assert.equal(matchPath(bad), null, bad)
  }
  assert.throws(() => href({ kind: 'toy', slug: '../x' }), /无效玩具标识/)
})
