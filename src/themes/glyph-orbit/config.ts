import { clampNumber } from '../../core/themeParams.ts'

export type GlyphOrbitUserParams = {
  speed: number
  tiltDeg: number
  glyphCount: number
  dotCount: number
}

export type GlyphOrbitConfig = Readonly<
  GlyphOrbitUserParams & {
    crossCount: number
    opacity: number
    maskOpacity: number
    maskRadius: number
    interactive: boolean
    maxDpr: number
  }
>

export const GLYPH_ORBIT_DEFAULT_PARAMS: Readonly<GlyphOrbitUserParams> = {
  speed: 1,
  tiltDeg: 22,
  glyphCount: 84,
  dotCount: 120,
}

export function sanitizeGlyphOrbitParams(
  raw: Record<string, unknown>,
  defaults: GlyphOrbitUserParams = GLYPH_ORBIT_DEFAULT_PARAMS,
): GlyphOrbitUserParams {
  return {
    speed: Math.round(clampNumber(raw.speed, 0, 2.5, defaults.speed) * 20) / 20,
    tiltDeg: Math.round(clampNumber(raw.tiltDeg, -45, 45, defaults.tiltDeg)),
    glyphCount: Math.round(clampNumber(raw.glyphCount, 24, 192, defaults.glyphCount)),
    dotCount: Math.round(clampNumber(raw.dotCount, 20, 280, defaults.dotCount)),
  }
}

export function getGlyphOrbitConfig(
  overrides: Partial<GlyphOrbitUserParams> = {},
): GlyphOrbitConfig {
  return {
    speed: overrides.speed ?? GLYPH_ORBIT_DEFAULT_PARAMS.speed,
    tiltDeg: overrides.tiltDeg ?? GLYPH_ORBIT_DEFAULT_PARAMS.tiltDeg,
    glyphCount: overrides.glyphCount ?? GLYPH_ORBIT_DEFAULT_PARAMS.glyphCount,
    dotCount: overrides.dotCount ?? GLYPH_ORBIT_DEFAULT_PARAMS.dotCount,
    crossCount: 24,
    opacity: 1,
    maskOpacity: 0.42,
    maskRadius: 0.36,
    interactive: true,
    maxDpr: 2,
  }
}
