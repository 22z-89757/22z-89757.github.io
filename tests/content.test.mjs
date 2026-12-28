import assert from 'node:assert/strict'
import test from 'node:test'
import { contentFiles } from '../src/core/content/source.ts'
import { validateContent, withExamples } from '../src/core/content/validate.ts'
import { createContentDatabase } from '../src/core/content/database.ts'
import examples from '../src/dev/examples.json' with { type: 'json' }

function database(files) {
  return createContentDatabase(validateContent(files))
}

test('正式内容提供首页资料和有效的 GitHub 引用，文章和作品允许为空', () => {
  const { site, links, posts, projects } = validateContent(contentFiles)
  assert.ok(site.name.trim() && site.status.trim())
  const github = links.find(link => link.id === site.githubLinkId)
  assert.ok(github?.url)
  assert.ok(Array.isArray(posts) && Array.isArray(projects))
})

function fixture() {
  return {
    site: { name: '测试', status: '更新中', githubLinkId: 'github' },
    taxonomy: {
      categories: {
        posts: [{ id: 'notes', label: '随笔' }],
        projects: [{ id: 'game', label: '游戏' }],
        links: [{ id: 'social', label: '社交' }],
      },
      tags: [{ id: 'pixel-art', label: '像素画' }],
    },
    posts: [{ id: 'story', title: '日记', category: 'notes', body: '第一行\n第二行' }],
    projects: [{ id: 'train', title: '夜行列车', category: 'game', summary: '小游戏' }],
    links: [{ id: 'github', title: 'GitHub', category: 'social', url: 'https://github.com/' }],
  }
}

test('新增插件栏目和作品只需修改数据', () => {
  const files = fixture()
  files.taxonomy.categories.projects.push({ id: 'plugin', label: '插件' })
  files.projects.push({
    id: 'note-export', title: '笔记导出', category: 'plugin', summary: '把本地笔记导出为纯文本。',
  })
  const db = database(files)
  assert.equal(db.categories('projects').at(-1).label, '插件')
  assert.equal(db.list('projects', { category: 'plugin' })[0].id, 'note-export')
})

for (const [name, edit, error] of [
  ['重复作品', d => d.projects.push(d.projects[0]), /projects\.json\[1\]\.id.*重复/],
  ['非法标识', d => { d.posts[0].id = 'a--b' }, /posts\.json\[0\]\.id.*无效/],
  ['作品没有摘要', d => delete d.projects[0].summary, /projects\.json\[0\]\.summary/],
  ['空标题', d => { d.posts[0].title = ' ' }, /posts\.json\[0\]\.title/],
  ['非网页链接', d => { d.links[0].url = 'mailto:x@example.org' }, /links\.json\[0\]\.url/],
  ['相对地址', d => { d.projects[0].url = '/play' }, /projects\.json\[0\]\.url/],
  ['跨集合栏目', d => { d.posts[0].category = 'game' }, /posts\.json\[0\]\.category.*game/],
  ['失效标签', d => { d.links[0].tags = ['lost'] }, /links\.json\[0\]\.tags\[0\].*lost/],
  ['重复标签定义', d => d.taxonomy.tags.push(d.taxonomy.tags[0]), /taxonomy\.json\.tags\[1\]\.id.*重复/],
  ['主页引用失效', d => { d.links = [] }, /site\.json\.githubLinkId.*github/],
  ['条目类型错误', d => { d.posts = [null] }, /posts\.json\[0\].*对象/],
]) {
  test(`校验错误可定位到数据源：${name}`, () => {
    const input = fixture()
    edit(input)
    assert.throws(() => validateContent(input), error)
  })
}

test('主页解析链接，集合间允许相同 ID，空集合与未命中结果明确', () => {
  const files = fixture()
  files.posts[0].id = 'github'
  files.projects = []
  const db = database(files)
  assert.equal(db.site.githubUrl, db.get('links', 'github').url)
  assert.equal(db.get('posts', 'github').body, '第一行\n第二行')
  assert.deepEqual(db.get('posts', 'github').tags, [])
  assert.equal(db.get('projects', 'github'), undefined)
  assert.deepEqual(db.list('projects'), [])
  assert.deepEqual(db.list('posts', { tag: 'missing' }), [])
})

test('跨集合复用标签，组合筛选取交集并保留文件顺序', () => {
  const files = fixture()
  const tags = ['pixel-art']
  files.posts[0].tags = tags
  files.taxonomy.categories.projects.push({ id: 'tool', label: '工具' })
  const game = files.projects[0]
  files.projects.push(
    { ...game, id: 'z', tags },
    { ...game, id: 'brush', category: 'tool', tags },
    { ...game, id: 'a', tags },
  )
  const db = database(files)
  assert.equal(db.tags[0].label, '像素画')
  assert.deepEqual(db.list('posts', { tag: 'pixel-art' }).map(p => p.id), ['story'])
  const games = db.list('projects', { category: 'game', tag: 'pixel-art' })
  assert.deepEqual(games.map(p => p.id), ['z', 'a'])
  assert.deepEqual(db.list('projects').map(p => p.id), ['train', 'z', 'brush', 'a'])
})

test('改标题或栏目不改 ID，数据源的后续修改不会影响旧快照', () => {
  const files = fixture()
  const first = database(files)
  files.taxonomy.categories.posts.push({ id: 'tech', label: '技术' })
  Object.assign(files.posts[0], { title: '新标题', category: 'tech' })
  const second = database(files)
  assert.equal(first.get('posts', 'story').title, '日记')
  assert.equal(second.get('posts', 'story').title, '新标题')
  assert.equal(second.get('posts', 'story').category, 'tech')
  assert.deepEqual(second.list('posts', { category: 'notes' }), [])
})

test('公开记录、嵌套标签和查询结果不会被另一主题改写', () => {
  const db = database(fixture())
  const post = db.get('posts', 'story')
  assert.throws(() => { db.site.name = '改写' }, TypeError)
  assert.throws(() => { post.title = '改写' }, TypeError)
  assert.throws(() => post.tags.push('pixel-art'), TypeError)
  assert.throws(() => { db.tags[0].label = '改写' }, TypeError)
  assert.throws(() => db.categories('links').pop(), TypeError)
  assert.throws(() => db.list('posts').pop(), TypeError)
  assert.throws(() => db.list('posts', { category: 'notes' }).pop(), TypeError)
  assert.equal(db.list('posts')[0], post)
  assert.equal(post.title, '日记')
})

test('开发文章追加在正式文章后，正式快照中没有示例及其栏目', () => {
  const content = validateContent(fixture())
  const preview = createContentDatabase(withExamples(content, examples))
  const release = createContentDatabase(content)
  assert.deepEqual(preview.list('posts').map(p => p.id), ['story', 'afterglow', 'echo'])
  assert.deepEqual(preview.list('posts', { category: 'preview-essays' }).map(p => p.title), ['日落之后', '山间回声'])
  assert.deepEqual(release.list('posts').map(p => p.id), ['story'])
  assert.deepEqual(release.categories('posts').map(c => c.id), ['notes'])
})

test('示例与正式内容的 ID 冲突报告两处来源', () => {
  const files = fixture()
  files.posts[0].id = 'afterglow'
  const content = validateContent(files)
  assert.throws(() => withExamples(content, examples),
    /src\/dev\/examples\.json\.posts\[0\]\.id.*afterglow.*content\/posts\.json\[0\]\.id/)
  assert.equal(content.posts[0].title, '日记')
  files.taxonomy.categories.posts.push({ id: 'preview-essays', label: '冲突' })
  assert.throws(() => withExamples(validateContent(files), examples),
    /examples\.json\.categories.*taxonomy\.json\.categories\.posts/)
})

test('开发数据无法补全正式引用，示例自身也必须通过校验', () => {
  const files = fixture()
  files.posts[0].category = 'preview-essays'
  assert.throws(() => withExamples(validateContent(files), examples),
    /content\/posts\.json\[0\]\.category.*preview-essays/)
  const broken = structuredClone(examples)
  broken.posts[0].body = ' '
  assert.throws(() => withExamples(validateContent(fixture()), broken), /examples\.json\.posts\[0\]\.body/)
})
