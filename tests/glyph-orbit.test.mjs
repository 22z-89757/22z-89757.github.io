import assert from 'node:assert/strict'
import test from 'node:test'
import {
  GLYPH_ORBIT_DEFAULT_PARAMS,
  getGlyphOrbitConfig,
  sanitizeGlyphOrbitParams,
} from '../src/themes/glyph-orbit/config.ts'

test('字符主题首页配置启用完整交互、中心圆形遮罩与高 DPI 限制', () => {
  const home = getGlyphOrbitConfig()
  assert.equal(home.interactive, true)
  assert.equal(home.opacity, 1)
  assert.ok(home.maxDpr <= 2)
  assert.ok(home.maskOpacity > 0 && home.maskOpacity < 0.6)
  assert.equal(home.glyphCount, GLYPH_ORBIT_DEFAULT_PARAMS.glyphCount)
  assert.equal(home.dotCount, GLYPH_ORBIT_DEFAULT_PARAMS.dotCount)
})

test('字符主题参数校验裁剪越界值并回退非法类型', () => {
  assert.deepEqual(
    sanitizeGlyphOrbitParams({ speed: 10, tiltDeg: -90, glyphCount: 999, dotCount: 'invalid' }),
    { speed: 2.5, tiltDeg: -45, glyphCount: 192, dotCount: GLYPH_ORBIT_DEFAULT_PARAMS.dotCount },
  )
  assert.deepEqual(
    sanitizeGlyphOrbitParams({ speed: -1, tiltDeg: 18.6, glyphCount: 4, dotCount: 0 }),
    { speed: 0, tiltDeg: 19, glyphCount: 24, dotCount: 20 },
  )
})
