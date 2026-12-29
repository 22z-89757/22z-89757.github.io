import type { AntigravityProps } from './Antigravity'

export const ANTIGRAVITY_COLORS = ['#2C64ED', '#F84240', '#FFD200'] as const

export function getAntigravityProps(): AntigravityProps {
  return {
    count: 1000,
    magnetRadius: 18,
    ringRadius: 16,
    waveSpeed: 0.4,
    waveAmplitude: 1,
    waveCount: 3,
    particleSize: 1,
    lerpSpeed: 0.05,
    colors: [...ANTIGRAVITY_COLORS],
    colorMode: 'flow',
    colorSpeed: 0.05,
    autoAnimate: true,
    particleVariance: 0.3,
    depthFactor: 0.25,
    pulseSpeed: 3,
    particleShape: 'capsule',
    fieldMode: 'repel',
    fieldStrength: 10,
    ambient: 0.12,
    interactive: true,
    clickRipple: true,
    intro: true,
    lightMode: true,
    opacity: 1,
    maxDevicePixelRatio: 2,
  }
}
