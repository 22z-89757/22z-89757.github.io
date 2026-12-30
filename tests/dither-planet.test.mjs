import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DITHER_PALETTES,
  DITHER_PLANET_DEFAULT_PARAMS,
  getDitherPlanetConfig,
  sanitizeDitherPlanetParams,
} from '../src/themes/dither-planet/config.ts'

test('像素行星主题默认配置匹配 Bayer 8x8、冷银 5 阶与 2px 粒度', () => {
  const home = getDitherPlanetConfig()
  assert.equal(home.interactive, true)
  assert.ok(home.maxDpr <= 2)
  assert.equal(home.ditherMode, 0)
  assert.equal(home.paletteKey, 'silver')
  assert.equal(home.pixelSize, 2)
  assert.equal(home.speed, 1)
  assert.equal(home.tiltDeg, 20)
  assert.equal(home.ringDensity, 1)
  assert.equal(DITHER_PALETTES[home.paletteKey].count, 5)
})

test('像素行星主题参数校验裁剪越界值并回退非法类型', () => {
  assert.deepEqual(
    sanitizeDitherPlanetParams({
      ditherMode: 99,
      paletteKey: 'unknown',
      pixelSize: 20,
      speed: 10,
      tiltDeg: -90,
      ringDensity: 'invalid',
    }),
    {
      ditherMode: 4,
      paletteKey: DITHER_PLANET_DEFAULT_PARAMS.paletteKey,
      pixelSize: 6,
      speed: 2.5,
      tiltDeg: -45,
      ringDensity: DITHER_PLANET_DEFAULT_PARAMS.ringDensity,
    },
  )
  assert.deepEqual(
    sanitizeDitherPlanetParams({
      ditherMode: -2,
      paletteKey: 'mono',
      pixelSize: 0,
      speed: -1,
      tiltDeg: 18.6,
      ringDensity: 0.1,
    }),
    {
      ditherMode: 0,
      paletteKey: 'mono',
      pixelSize: 2,
      speed: 0,
      tiltDeg: 19,
      ringDensity: 0.4,
    },
  )
})
