import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, symlinkSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'
import { compileDictionary } from '../build/dictionary.ts'
import { dictionaryPlugin } from '../build/dictionaryPlugin.ts'
import catalog from '../content/dictionary/catalog.json' with { type: 'json' }
import text from '../templates/dictionary/text.json' with { type: 'json' }
import effect from '../templates/dictionary/effect.json' with { type: 'json' }
import media from '../templates/dictionary/media.json' with { type: 'json' }

function setup(t) {
  const root = mkdtempSync(join(process.cwd(), '.dictionary-check-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const dir = join(root, 'content/dictionary')
  function write(word, folder = word.id) {
    const path = join(dir, 'entries', folder)
    mkdirSync(path, { recursive: true })
    writeFileSync(join(path, 'entry.json'), JSON.stringify(word))
    return path
  }
  write(text)
  writeFileSync(join(dir, 'catalog.json'), JSON.stringify({ ...catalog, defaultId: text.id }))
  return { root, dir, write, compile: () => compileDictionary(dir) }
}

test('跨文件关联、冲突定位、稳定排序和默认词', t => {
  const { write, compile, dir } = setup(t)
  write({ ...effect, related: [text.id], order: 2 })
  write({ ...text, related: [effect.id] })
  assert.deepEqual(compile().index.entries.map(e => e.id), [effect.id, text.id])
  write(text, 'copy')
  assert.throws(compile, /(?=.*copy)(?=.*first-word).*重复 id/)
  write({ ...text, id: 'other', related: ['other', 'missing'] }, 'copy')
  assert.throws(compile, /related\[0\].*other[\s\S]*related\[1\].*missing/)
  write({ ...text, id: 'other', group: 'bad' }, 'copy')
  assert.throws(compile, /group/)
  writeFileSync(join(dir, 'catalog.json'), JSON.stringify(catalog))
  assert.throws(compile, /defaultId/)
})

test('媒体边界、同图复用、类型和比例', t => {
  const { write, compile, dir } = setup(t)
  const folder = write(media)
  cpSync('tests/fixtures/dictionary/assets', join(folder, 'assets'), { recursive: true })
  cpSync(join(folder, 'assets'), join(dir, 'shared'), { recursive: true })
  const data = structuredClone(media)
  data.demos[0].config.src = 'shared/before.png'
  write(data)
  const { files, index } = compile()
  assert.equal([...files.keys()].filter(k => k.includes('/media/')).length, 5)
  assert.doesNotMatch(JSON.stringify(index), /definition|demos|observe|\.png/)
  const detail = JSON.parse(files.get(index.entries.find(e => e.id === media.id).url.slice(1)))
  assert.equal(detail.demos[0].config.src, detail.demos[1].config.left.src)
  symlinkSync(join(dir, 'shared'), join(folder, 'assets/link'), 'junction')
  for (const src of ['assets/../file.png','assets/Before.png','assets/missing.png','assets/silence.wav',
    'https://example.org/a.png','assets/portrait.png','assets/link/before.png']) {
    data.demos[1].config.right.src = src
    write(data)
    assert.throws(compile, /entry.json.*media-word.*demos\[1\].config.right.src/)
  }
})

test('开发预览检测词条新增、资源改名、删除与恢复', async t => {
  const { root, write } = setup(t)
  const server = await createServer({ root, configFile: false, logLevel: 'silent',
    plugins: [dictionaryPlugin()], server: { host: '127.0.0.1', port: 0 } })
  try {
    const ready = new Promise(resolve => server.watcher.once('ready', resolve))
    await server.listen()
    await ready
    const url = server.resolvedUrls.local[0] + 'dictionary/index.json'
    async function expect(status, part) {
      for (let i = 0; i < 80; i++) {
        const res = await fetch(url)
        if (res.status === status && (await res.text()).includes(part)) return
        await new Promise(resolve => setTimeout(resolve, 50))
      }
      assert.fail(part + await (await fetch(url)).text())
    }
    await expect(200, text.id)
    const folder = write(media)
    cpSync('tests/fixtures/dictionary/assets', join(folder, 'assets'), { recursive: true })
    await expect(200, media.id)
    const image = join(folder, 'assets/before.png')
    renameSync(image, image + '.bak')
    await expect(500, 'before.png')
    renameSync(image + '.bak', image)
    await expect(200, media.id)
    write({ ...text, name: '保留词' })
    rmSync(folder, { recursive: true })
    await expect(200, '保留词')
    assert.equal((await (await fetch(url)).json()).entries.length, 1)
  } finally { await server.close() }
})
