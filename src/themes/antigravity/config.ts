import type { AntigravityProps } from './Antigravity'

export type AntigravityMode = 'home' | 'post'

export const ANTIGRAVITY_COLORS = ['#2C64ED', '#F84240', '#FFD200'] as const

export function getAntigravityProps(mode: AntigravityMode): AntigravityProps {
  const isPost = mode === 'post'
  return {
    count: isPost ? 700 : 1000,
    magnetRadius: 18,
    ringRadius: 16,
    waveSpeed: isPost ? 0.25 : 0.4,
    waveAmplitude: isPost ? 0.65 : 1,
    waveCount: 3,
    particleSize: 1,
    lerpSpeed: 0.05,
    colors: [...ANTIGRAVITY_COLORS],
    colorMode: 'flow',
    colorSpeed: isPost ? 0.03 : 0.05,
    autoAnimate: !isPost,
    particleVariance: 0.3,
    depthFactor: 0.25,
    pulseSpeed: 3,
    particleShape: 'capsule',
    fieldMode: 'repel',
    fieldStrength: 10,
    ambient: isPost ? 0.08 : 0.12,
    interactive: true,
    clickRipple: !isPost,
    intro: true,
    lightMode: true,
    opacity: isPost ? 0.34 : 1,
    maxDevicePixelRatio: 2,
  }
}
