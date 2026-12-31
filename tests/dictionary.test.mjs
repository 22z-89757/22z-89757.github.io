import assert from 'node:assert/strict'
import test from 'node:test'
import { feedback } from '../src/themes/shared/toys/dictionary/timeline.ts'
import { z } from 'zod'
import { entrySchema } from '../src/core/toys/dictionarySchema.ts'
import { defineInteractions, interactionSchemas } from '../src/core/toys/interactions.ts'
import { checkViews } from '../build/dictionary.ts'
import interactive from '../templates/dictionary/interactive.json' with { type: 'json' }

test('震动和闪白只在命中后出现，按各自的时钟衰减并归零', () => {
  const peak = feedback(0, 100)
  assert.equal(peak.flash, 1)
  assert.ok(peak.x > 0 && peak.y < 0)
  assert.equal(feedback(0, 50).x, peak.x / 2)
  assert.equal(feedback(90, 100).flash, .5)
  assert.equal(feedback(180, 100).flash, 0)
  assert.ok(Math.abs(feedback(120, 100).x) <= peak.x / 4)
  for (const f of [feedback(-1, 100), feedback(0, 0), feedback(240, 100), feedback(500, 100)]) {
    assert.ok(f.x === 0 && f.y === 0 && f.flash === 0)
  }
})

test('交互配置与加载器键集合一致', () => {
  const pair = ['timeline', z.strictObject({})]
  assert.throws(() => defineInteractions([pair, pair]), /重复/)
  const registry = defineInteractions([pair])
  assert.throws(() => checkViews([], registry), /缺少视图/)
  assert.throws(() => checkViews(['timeline.tsx', 'other.tsx'], registry), /未声明配置/)
  checkViews(['timeline.tsx'], registry)
})

test('时间轴模板需要注册对应交互', () => {
  assert.throws(() => entrySchema.parse(interactive))
  interactionSchemas.set('timeline', z.strictObject({ start: z.int().min(0).max(3) }))
  try {
    entrySchema.parse(interactive)
    const bad = structuredClone(interactive)
    bad.demos[0].config.params.start = 4
    assert.throws(() => entrySchema.parse(bad))
  } finally {
    interactionSchemas.delete('timeline')
  }
})

test('打击停顿同步冻结双方，预备动作只改变命中前时长', async () => {
  const { pose } = await import('../src/themes/shared/toys/dictionary/timeline.ts')
  for (const stop of [0, 60, 150]) {
    for (const windup of [0, 150, 320, 600]) {
      const impact = windup + 125
      const contact = pose(impact, windup, stop)
      assert.deepEqual(pose(impact - 30, windup, stop), pose(95, 0, 0))
      assert.deepEqual(pose(impact + stop / 2, windup, stop), contact)
      assert.deepEqual(pose(impact + stop, windup, stop), contact)
      const next = pose(impact + stop + 1, windup, stop)
      assert.notEqual(next.sword, contact.sword)
      assert.notEqual(next.target, contact.target)
      assert.equal(pose(impact + stop + 300, windup, stop).finished, true)
    }
  }
})
