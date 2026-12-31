export const effects = {
  'ambient-occlusion': { label: '遮蔽强度', max: 100, unit: '%', scene: 'light' },
  'cast-shadow': { label: '投影浓度', max: 100, unit: '%', scene: 'light' },
  'atmospheric-perspective': { label: '雾量', max: 100, unit: '%', scene: 'landscape' },
  vignette: { label: '边缘压暗', max: 100, unit: '%', scene: 'landscape' },
  'rim-light': { label: '边缘亮度', max: 100, unit: '%', scene: 'light' },
  roughness: { label: '粗糙度', max: 100, unit: '%', scene: 'light' },
  'hit-stop': { label: '停顿', max: 250, unit: 'ms', scene: 'motion' },
  'camera-shake': { label: '震幅', max: 100, unit: '%', scene: 'motion' },
  'hit-flash': { label: '闪白强度', max: 100, unit: '%', scene: 'motion' },
  anticipation: { label: '蓄势', max: 600, unit: 'ms', scene: 'motion' },
} as const

export type Effect = keyof typeof effects
