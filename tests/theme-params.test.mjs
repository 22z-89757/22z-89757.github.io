import assert from 'node:assert/strict'
import test from 'node:test'
import {
  clampNumber,
  clearThemeParams,
  loadThemeParams,
  saveThemeParams,
  themeParamsKey,
} from '../src/core/themeParams.ts'

function memoryStorage() {
  const map = new Map()
  return {
    map,
    api: () => ({
      getItem: key => map.get(key) ?? null,
      setItem: (key, value) => { map.set(key, String(value)) },
      removeItem: key => { map.delete(key) },
    }),
  }
}

const defaults = { speed: 1, tiltDeg: 22, glyphCount: 84 }
const sanitize = (raw, fallback) => ({
  speed: clampNumber(raw.speed, 0, 2.5, fallback.speed),
  tiltDeg: Math.round(clampNumber(raw.tiltDeg, -45, 45, fallback.tiltDeg)),
  glyphCount: Math.round(clampNumber(raw.glyphCount, 24, 192, fallback.glyphCount)),
})

test('按主题 ID 隔离保存、读取与重置清除参数', () => {
  const store = memoryStorage()
  assert.equal(themeParamsKey('glyph-orbit'), 'awk-blog.theme-params.glyph-orbit')

  saveThemeParams('glyph-orbit', { speed: 1.8, tiltDeg: -15, glyphCount: 160 }, store.api)
  saveThemeParams('other-theme', { speed: 0.4, tiltDeg: 10, glyphCount: 40 }, store.api)

  assert.deepEqual(
    loadThemeParams('glyph-orbit', defaults, sanitize, store.api),
    { speed: 1.8, tiltDeg: -15, glyphCount: 160 },
  )
  assert.deepEqual(
    loadThemeParams('other-theme', defaults, sanitize, store.api),
    { speed: 0.4, tiltDeg: 10, glyphCount: 40 },
  )

  clearThemeParams('glyph-orbit', store.api)
  assert.equal(store.map.has(themeParamsKey('glyph-orbit')), false)
  assert.deepEqual(loadThemeParams('glyph-orbit', defaults, sanitize, store.api), defaults)
  assert.deepEqual(
    loadThemeParams('other-theme', defaults, sanitize, store.api),
    { speed: 0.4, tiltDeg: 10, glyphCount: 40 },
  )
})

test('JSON 损坏、非对象、非法类型或越界数值时安全裁剪并回退默认', () => {
  const store = memoryStorage()
  const key = themeParamsKey('glyph-orbit')

  store.map.set(key, '{broken-json')
  assert.deepEqual(loadThemeParams('glyph-orbit', defaults, sanitize, store.api), defaults)

  store.map.set(key, '[]')
  assert.deepEqual(loadThemeParams('glyph-orbit', defaults, sanitize, store.api), defaults)

  store.map.set(key, JSON.stringify({ speed: 99, tiltDeg: 'bad', glyphCount: -5 }))
  assert.deepEqual(
    loadThemeParams('glyph-orbit', defaults, sanitize, store.api),
    { speed: 2.5, tiltDeg: 22, glyphCount: 24 },
  )
})

test('浏览器禁用存储时读写与清除均不抛错并回退默认', () => {
  const denied = () => {
    throw new Error('SecurityError')
  }
  assert.doesNotThrow(() => saveThemeParams('glyph-orbit', { speed: 2, tiltDeg: 0, glyphCount: 100 }, denied))
  assert.doesNotThrow(() => clearThemeParams('glyph-orbit', denied))
  assert.deepEqual(loadThemeParams('glyph-orbit', defaults, sanitize, denied), defaults)
})
