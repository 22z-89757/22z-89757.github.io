import assert from 'node:assert/strict'
import test from 'node:test'
import { createRegistry } from '../src/core/themes.ts'

const fallback = { id: 'default', label: '默认', Root: () => null }

test('注册表拒绝重复 ID，包括默认界面的 ID', () => {
  const entry = { id: 'one', label: '一', load: async () => ({ default: () => null }) }
  assert.throws(() => createRegistry(fallback, [entry, entry]), /重复/)
  assert.throws(() => createRegistry(fallback, [{ ...entry, id: fallback.id }]), /重复/)
})

test('列出可选界面不会调用加载器', () => {
  const registry = createRegistry(fallback, [
    { id: 'reader', label: '阅读', load: () => assert.fail('提前加载') },
  ])
  assert.deepEqual(registry.options, [
    { id: 'default', label: '默认' },
    { id: 'reader', label: '阅读' },
  ])
  assert.equal(registry.loader('missing'), undefined)
})
