import assert from 'node:assert/strict'
import test from 'node:test'
import { ANTIGRAVITY_COLORS, getAntigravityProps } from '../src/themes/antigravity/config.ts'

test('首页与文章模式均采用亮白配色与高 DPI 限制', () => {
  const home = getAntigravityProps('home')
  const post = getAntigravityProps('post')

  assert.equal(home.lightMode, true)
  assert.equal(post.lightMode, true)
  assert.deepEqual(home.colors, [...ANTIGRAVITY_COLORS])
  assert.equal(home.particleShape, 'capsule')
  assert.equal(home.colorMode, 'flow')
  assert.ok((home.maxDevicePixelRatio ?? 0) <= 2)
  assert.ok((post.maxDevicePixelRatio ?? 0) <= 2)
})

test('文章模式降低不透明度、微粒数并关闭点击涟漪以保障阅读清晰度', () => {
  const home = getAntigravityProps('home')
  const post = getAntigravityProps('post')

  assert.equal(home.opacity, 1)
  assert.ok((post.opacity ?? 1) <= 0.4)
  assert.ok((post.count ?? 0) < (home.count ?? 0))
  assert.equal(home.clickRipple, true)
  assert.equal(post.clickRipple, false)
  assert.equal(post.autoAnimate, false)
})
