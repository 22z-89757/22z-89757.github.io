import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import test from 'node:test'
import { getResponsiveSnapshot, subscribeResponsive } from '../src/core/useResponsive.ts'

function mockWindow(t) {
  const queries = new Map()
  const win = Object.assign(new EventTarget(), {
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    navigator: { maxTouchPoints: 5 },
    matchMedia(media) {
      if (!queries.has(media)) {
        const matches = ['(any-hover: hover)', '(any-pointer: coarse)', `(resolution: ${win.devicePixelRatio}dppx)`].includes(media)
        queries.set(media, Object.assign(new EventTarget(), { media, matches }))
      }
      return queries.get(media)
    },
    change(media, matches) {
      const query = win.matchMedia(media)
      query.matches = matches
      query.dispatchEvent(new Event('change'))
    },
    listenerCount() {
      return getEventListeners(win, 'resize').length +
        [...queries.values()].reduce((sum, query) => sum + getEventListeners(query, 'change').length, 0)
    },
  })
  globalThis.window = win
  t.after(() => { delete globalThis.window })
  return win
}

test('并发订阅共享稳定快照，横竖屏、混合输入与动画偏好独立更新', t => {
  const win = mockWindow(t)
  const first = []
  const second = []
  const stopFirst = subscribeResponsive(value => first.push(value))
  const count = win.listenerCount()
  const stopSecond = subscribeResponsive(value => second.push(value))
  assert.equal(win.listenerCount(), count)
  const initial = getResponsiveSnapshot()
  assert.deepEqual(initial, {
    width: 1280, height: 800, isPortrait: false, devicePixelRatio: 1,
    isTouch: true, canHover: true, reducedMotion: false,
  })
  const before = first.length
  win.dispatchEvent(new Event('resize'))
  assert.equal(getResponsiveSnapshot(), initial)
  assert.equal(first.length, before)

  win.innerWidth = 390
  win.innerHeight = 844
  win.dispatchEvent(new Event('resize'))
  assert.equal(first.at(-1), second.at(-1))
  assert.deepEqual(first.at(-1), { ...initial, width: 390, height: 844, isPortrait: true })
  stopFirst()
  win.change('(any-hover: hover)', false)
  assert.equal(second.at(-1).canHover, false)
  assert.equal(second.at(-1).isTouch, true)
  win.navigator.maxTouchPoints = 0
  win.change('(any-pointer: coarse)', false)
  assert.equal(second.at(-1).isTouch, false)
  win.change('(prefers-reduced-motion: reduce)', true)
  assert.equal(second.at(-1).reducedMotion, true)
  assert.equal(first.length, before + 1)
  stopSecond()
  assert.equal(win.listenerCount(), 0)
})

test('仅像素比连续变化也更新，重新订阅时读取离开期间的新尺寸', t => {
  const win = mockWindow(t)
  const changes = []
  const stop = subscribeResponsive(value => changes.push(value))
  for (const ratio of [2, 1.5]) {
    const previous = win.devicePixelRatio
    win.devicePixelRatio = ratio
    win.change(`(resolution: ${previous}dppx)`, false)
    assert.equal(changes.at(-1).devicePixelRatio, ratio)
  }
  stop()
  assert.equal(win.listenerCount(), 0)
  win.innerWidth = 720
  const unsubscribe = subscribeResponsive(() => {})
  assert.equal(getResponsiveSnapshot().width, 720)
  unsubscribe()
  assert.equal(win.listenerCount(), 0)
})
