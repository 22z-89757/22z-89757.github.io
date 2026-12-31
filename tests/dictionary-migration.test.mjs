import assert from 'node:assert/strict'
import test from 'node:test'
import legacy from './fixtures/dictionary-v1.json' with { type: 'json' }
import { compileDictionary } from '../build/dictionary.ts'

test('原十词、分组、顺序、参见和实时演示无损迁移', () => {
  const { index: catalog, files } = compileDictionary('content/dictionary')
  assert.equal(catalog.defaultId, 'ambient-occlusion')
  for (const previous of legacy.entries) {
    const { url } = catalog.entries.find(item => item.id === previous.id)
    const { category, group, order, demos, ...fields } = JSON.parse(files.get(url.slice(1)))
    const parent = catalog.categories.find(c => c.id === category)
    const name = parent.groups.find(g => g.id === group).name
    const { demo, ...expected } = previous
    assert.deepEqual({ ...fields, category: parent.name, group: name }, expected)
    assert.equal(order, 10 * (legacy.entries.filter(w => w.group === name).indexOf(previous) + 1))
    assert.equal(demos.length, 1)
    assert.equal(demos[0].kind, 'effect')
    assert.equal(demos[0].config.effect, previous.id)
    if (demo) {
      const [item] = demos
      assert.deepEqual({ ...item.config, observe: item.observe, contrast: item.fallback }, demo)
    }
  }
})
