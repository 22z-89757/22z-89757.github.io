import assert from 'node:assert/strict'
import test from 'node:test'
import { createRegistry } from '../src/core/themes.ts'
import { createSwitcher } from '../src/core/switcher.ts'

const fallback = { id: 'default', label: '默认', Root: () => null }
const loaded = { default: () => null }

function fixture(storage = () => preferences(null)) {
  const loads = []
  const entries = ['b', 'c'].map(id => ({
    id,
    label: id,
    load() {
      const deferred = Promise.withResolvers()
      loads.push(deferred)
      return deferred.promise
    },
  }))
  return { ...createSwitcher(createRegistry(fallback, entries), storage), loads }
}

function preferences(initial) {
  const writes = []
  return {
    writes,
    getItem: () => initial,
    setItem: (key, id) => writes.push([key, id]),
    removeItem: key => writes.push([key, null]),
  }
}

test('重复选择只加载一次，选回当前界面使在途请求失效', async () => {
  const { switchTo, getSnapshot, loads } = fixture()
  const first = switchTo('b')
  await switchTo('b')
  assert.equal(loads.length, 1)
  assert.equal(getSnapshot().pendingId, 'b')
  await switchTo('default')
  loads[0].resolve(loaded)
  await first
  assert.deepEqual(getSnapshot(), { active: fallback })
})

for (const result of ['resolve', 'reject']) {
  test(`过期的 ${result} 不影响最新界面或触发通知`, async () => {
    const { switchTo, subscribe, getSnapshot, loads } = fixture()
    const first = switchTo('b')
    const latest = switchTo('c')
    loads[1].resolve(loaded)
    await latest
    const chosen = getSnapshot()
    assert.equal(chosen.active.id, 'c')
    const unsubscribe = subscribe(() => assert.fail('过期请求不应通知界面'))
    loads[0][result](loaded)
    await first
    assert.equal(getSnapshot(), chosen)
    unsubscribe()
  })
}

test('再次选择同一目标时，先前的同名请求不能提前提交', async () => {
  const { switchTo, getSnapshot, loads } = fixture()
  const requests = [switchTo('b'), switchTo('c'), switchTo('b')]
  loads[0].resolve(loaded)
  await requests[0]
  assert.equal(getSnapshot().pendingId, 'b')
  assert.equal(getSnapshot().active.id, 'default')
  loads[1].reject(new Error('失败'))
  loads[2].resolve(loaded)
  await Promise.all(requests)
  assert.equal(getSnapshot().active.id, 'b')
  assert.equal(getSnapshot().failedId, undefined)
})

test('入口加载失败保留原界面，重试成功后清除错误', async () => {
  const { switchTo, getSnapshot, loads } = fixture()
  const first = switchTo('b')
  loads[0].reject(new Error('网络中断'))
  await first
  assert.deepEqual(getSnapshot(), { active: fallback, failedId: 'b' })
  const retry = switchTo('b')
  loads[1].resolve(loaded)
  await retry
  assert.equal(getSnapshot().active.Root, loaded.default)
  assert.equal(getSnapshot().failedId, undefined)
})

test('渲染异常回退到默认界面，默认界面异常不重复恢复', async () => {
  const { switchTo, getSnapshot, loads, renderFailed } = fixture()
  const first = switchTo('b')
  loads[0].resolve(loaded)
  await first
  renderFailed('b')
  const recovered = getSnapshot()
  assert.deepEqual(recovered, { active: fallback, failedId: 'b' })
  renderFailed('default')
  assert.equal(getSnapshot(), recovered)
})

test('恢复和重复挂载不会提前覆盖偏好，切回默认界面也会保存', async () => {
  const saved = preferences('b')
  const s = fixture(() => saved)
  s.mounted(s.getSnapshot().active)
  const restore = s.restore()
  s.restore()
  assert.equal(s.loads.length, 1)
  s.loads[0].resolve(loaded)
  await restore
  assert.deepEqual(saved.writes, [])
  s.mounted(s.getSnapshot().active)
  s.mounted(s.getSnapshot().active)
  await s.switchTo('default')
  s.mounted(s.getSnapshot().active)
  assert.deepEqual(saved.writes, [['awk-blog.theme', 'b'], ['awk-blog.theme', 'default']])
})

test('恢复失败或已移除的界面会清除失效偏好', async () => {
  for (const id of ['b', 'removed']) {
    const saved = preferences(id)
    const s = fixture(() => saved)
    const restore = s.restore()
    s.loads[0]?.reject(new Error('加载失败'))
    await restore
    assert.equal(s.getSnapshot().active, fallback)
    assert.deepEqual(saved.writes, [['awk-blog.theme', null]])
  }
})

test('恢复期间改选，迟到的失败不能清除新的选择', async () => {
  const saved = preferences('b')
  const s = fixture(() => saved)
  const restore = s.restore()
  const latest = s.switchTo('c')
  s.loads[1].resolve(loaded)
  await latest
  s.mounted(s.getSnapshot().active)
  s.loads[0].reject(new Error('过期'))
  await restore
  assert.deepEqual(saved.writes, [['awk-blog.theme', 'c']])
})

test('存储被拒绝时，仍可使用当前会话切换界面', async () => {
  const s = fixture(() => { throw new Error('禁止访问') })
  await s.restore()
  const selection = s.switchTo('b')
  s.loads[0].resolve(loaded)
  await selection
  s.mounted(s.getSnapshot().active)
  assert.equal(s.getSnapshot().active.id, 'b')
})
