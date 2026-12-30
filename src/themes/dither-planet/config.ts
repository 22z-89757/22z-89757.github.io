import { clampNumber } from '../../core/themeParams.ts'

export type DitherModeId = 0 | 1 | 2 | 3 | 4
export type DitherPaletteKey = 'silver' | 'mono' | 'cobalt' | 'amber'

export type DitherPlanetUserParams = {
  ditherMode: DitherModeId
  paletteKey: DitherPaletteKey
  pixelSize: number
  speed: number
  tiltDeg: number
  ringDensity: number
}

export type DitherPlanetConfig = Readonly<
  DitherPlanetUserParams & {
    interactive: boolean
    maxDpr: number
  }
>

export type PaletteSpec = Readonly<{
  count: number
  colors: readonly (readonly [number, number, number])[]
}>

export const DITHER_PALETTES: Readonly<Record<DitherPaletteKey, PaletteSpec>> = {
  silver: {
    count: 5,
    colors: [
      [5 / 255, 5 / 255, 7 / 255],
      [20 / 255, 26 / 255, 40 / 255],
      [62 / 255, 79 / 255, 114 / 255],
      [142 / 255, 168 / 255, 214 / 255],
      [242 / 255, 246 / 255, 255 / 255],
    ],
  },
  mono: {
    count: 2,
    colors: [
      [5 / 255, 5 / 255, 7 / 255],
      [240 / 255, 244 / 255, 252 / 255],
    ],
  },
  cobalt: {
    count: 4,
    colors: [
      [5 / 255, 6 / 255, 10 / 255],
      [16 / 255, 34 / 255, 64 / 255],
      [58 / 255, 118 / 255, 188 / 255],
      [218 / 255, 238 / 255, 255 / 255],
    ],
  },
  amber: {
    count: 4,
    colors: [
      [7 / 255, 6 / 255, 5 / 255],
      [52 / 255, 30 / 255, 12 / 255],
      [166 / 255, 104 / 255, 36 / 255],
      [255 / 255, 218 / 255, 152 / 255],
    ],
  },
}

export const DITHER_MODE_SHORT_LABELS: readonly string[] = [
  'BAYER 8×8',
  'BAYER 4×4',
  'BAYER 2×2',
  'HALFTONE',
  'SCANLINES',
]

const VALID_PALETTES = new Set<DitherPaletteKey>(['silver', 'mono', 'cobalt', 'amber'])

export const DITHER_PLANET_DEFAULT_PARAMS: Readonly<DitherPlanetUserParams> = {
  ditherMode: 0,
  paletteKey: 'silver',
  pixelSize: 2,
  speed: 1,
  tiltDeg: 20,
  ringDensity: 1,
}

export function sanitizeDitherPlanetParams(
  raw: Record<string, unknown>,
  defaults: DitherPlanetUserParams = DITHER_PLANET_DEFAULT_PARAMS,
): DitherPlanetUserParams {
  const modeNum = Math.round(clampNumber(raw.ditherMode, 0, 4, defaults.ditherMode)) as DitherModeId
  const paletteKey =
    typeof raw.paletteKey === 'string' && VALID_PALETTES.has(raw.paletteKey as DitherPaletteKey)
      ? (raw.paletteKey as DitherPaletteKey)
      : defaults.paletteKey

  return {
    ditherMode: modeNum,
    paletteKey,
    pixelSize: Math.round(clampNumber(raw.pixelSize, 2, 6, defaults.pixelSize)),
    speed: Math.round(clampNumber(raw.speed, 0, 2.5, defaults.speed) * 20) / 20,
    tiltDeg: Math.round(clampNumber(raw.tiltDeg, -45, 45, defaults.tiltDeg)),
    ringDensity: Math.round(clampNumber(raw.ringDensity, 0.4, 1.6, defaults.ringDensity) * 20) / 20,
  }
}

export function getDitherPlanetConfig(
  overrides: Partial<DitherPlanetUserParams> = {},
): DitherPlanetConfig {
  return {
    ditherMode: overrides.ditherMode ?? DITHER_PLANET_DEFAULT_PARAMS.ditherMode,
    paletteKey: overrides.paletteKey ?? DITHER_PLANET_DEFAULT_PARAMS.paletteKey,
    pixelSize: overrides.pixelSize ?? DITHER_PLANET_DEFAULT_PARAMS.pixelSize,
    speed: overrides.speed ?? DITHER_PLANET_DEFAULT_PARAMS.speed,
    tiltDeg: overrides.tiltDeg ?? DITHER_PLANET_DEFAULT_PARAMS.tiltDeg,
    ringDensity: overrides.ringDensity ?? DITHER_PLANET_DEFAULT_PARAMS.ringDensity,
    interactive: true,
    maxDpr: 2,
  }
}
