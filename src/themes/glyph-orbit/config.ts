export type GlyphOrbitMode = 'home' | 'post'

export type GlyphOrbitConfig = Readonly<{
  glyphCount: number
  dotCount: number
  crossCount: number
  opacity: number
  speed: number
  tiltDeg: number
  maskOpacity: number
  maskRadius: number
  interactive: boolean
  maxDpr: number
}>

export function getGlyphOrbitConfig(mode: GlyphOrbitMode): GlyphOrbitConfig {
  if (mode === 'post') {
    return {
      glyphCount: 44,
      dotCount: 64,
      crossCount: 12,
      opacity: 0.42,
      speed: 0.55,
      tiltDeg: 22,
      maskOpacity: 0,
      maskRadius: 0.36,
      interactive: false,
      maxDpr: 2,
    }
  }

  return {
    glyphCount: 84,
    dotCount: 120,
    crossCount: 24,
    opacity: 1,
    speed: 1,
    tiltDeg: 22,
    maskOpacity: 0.42,
    maskRadius: 0.36,
    interactive: true,
    maxDpr: 2,
  }
}
