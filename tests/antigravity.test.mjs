import assert from 'node:assert/strict'
import test from 'node:test'
import { ANTIGRAVITY_COLORS, getAntigravityProps } from '../src/themes/antigravity/config.ts'

test('星点主题首页微粒配置采用亮白配色、完整交互与高 DPI 限制', () => {
  const home = getAntigravityProps()

  assert.equal(home.lightMode, true)
  assert.deepEqual(home.colors, [...ANTIGRAVITY_COLORS])
  assert.equal(home.particleShape, 'capsule')
  assert.equal(home.colorMode, 'flow')
  assert.equal(home.opacity, 1)
  assert.equal(home.clickRipple, true)
  assert.equal(home.autoAnimate, true)
  assert.ok((home.maxDevicePixelRatio ?? 0) <= 2)
})
