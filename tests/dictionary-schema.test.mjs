import assert from 'node:assert/strict'
import test from 'node:test'
import { catalogSchema, entrySchema, membershipError } from '../src/core/toys/dictionarySchema.ts'

const word = { id: 'first', name: '首词', definition: '定义', category: 'art', group: 'color' }
const base = { id: 'one', title: '试一试', observe: '观察', fallback: '说明' }

test('新领域首词、版本、稳定标识和分类归属', () => {
  const catalog = { version: 1, defaultId: 'first', categories: [
    { id: 'art', name: '艺术', groups: [{ id: 'color', name: '颜色' }] },
    { id: 'game', name: '游戏', groups: [{ id: 'motion', name: '动作' }] },
  ] }
  const entry = entrySchema.parse(word)
  assert.deepEqual(entry.demos, [])
  assert.equal(membershipError(entry, catalogSchema.parse(catalog)), undefined)
  assert.match(membershipError({ ...entry, group: 'motion' }, catalog), /group/)
  assert.match(membershipError({ ...entry, category: 'bad' }, catalog), /category/)
  assert.throws(() => catalogSchema.parse({ ...catalog, version: 2 }))
  for (const patch of [{ id: '../bad' }, { definition: ' ' }, { script: 'run' }, { demo: {} }]) {
    assert.throws(() => entrySchema.parse({ ...word, ...patch }))
  }
})

test('演示配置、文本替代、标题和标识', () => {
  const parse = demos => entrySchema.parse({ ...word, demos })
  const left = { src: 'assets/a.png', label: '前', alt: '原图' }
  const right = { ...left, label: '后' }
  const effect = { ...base, kind: 'effect', config: { effect: 'hit-stop', initial: 110, model: '模拟' } }
  const cases = [
    [effect, { initial: 251 }], [effect, { effect: 'unknown' }],
    [{ ...base, kind: 'image', config: { src: 'a.jpg', alt: '景物', caption: '注释' } }, { alt: '' }],
    [{ ...base, kind: 'compare', config: { left, right } }, { right: left }],
    [{ ...base, kind: 'audio', config: { src: 'a.wav', transcript: '声音' } }, { transcript: '' }],
    [{ ...base, kind: 'video', config: { src: 'a.mp4', description: '图', speech: false } }, { speech: true }],
  ]
  for (const [demo, patch] of cases) {
    parse([demo])
    assert.throws(() => parse([{ ...demo, config: { ...demo.config, ...patch } }]))
  }
  assert.throws(() => parse([effect, { ...effect, id: 'two' }]))
  assert.throws(() => parse([effect, { ...effect, title: '测试' }]))
  assert.throws(() => parse([{ ...base, kind: 'interactive', config: { component: 'unknown', params: {} } }]))
  assert.throws(() => parse([{ ...base, kind: 'script' }]))
})
