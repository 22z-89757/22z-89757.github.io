import assert from 'node:assert/strict'
import test from 'node:test'
import { getGlyphOrbitConfig } from '../src/themes/glyph-orbit/config.ts'

test('字符主题首页启用完整交互与高 DPI 限制', () => {
  const home = getGlyphOrbitConfig('home')
  assert.equal(home.interactive, true)
  assert.equal(home.opacity, 1)
  assert.ok(home.maxDpr <= 2)
  assert.ok(home.glyphCount > 0 && home.dotCount > 0)
})

test('字符主题阅读模式降低密度、不透明度并关闭拖拽交互', () => {
  const home = getGlyphOrbitConfig('home')
  const post = getGlyphOrbitConfig('post')
  assert.equal(post.interactive, false)
  assert.ok(post.opacity < home.opacity)
  assert.ok(post.glyphCount < home.glyphCount)
  assert.ok(post.dotCount < home.dotCount)
  assert.ok(post.speed < home.speed)
})
