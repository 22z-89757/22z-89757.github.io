import { useSyncExternalStore } from 'react'

export type ResponsiveSnapshot = Readonly<{
  width: number
  height: number
  isPortrait: boolean
  devicePixelRatio: number
  isTouch: boolean
  canHover: boolean
  reducedMotion: boolean
}>

type Listener = (snapshot: ResponsiveSnapshot) => void
const listeners = new Set<Listener>()
let snapshot: ResponsiveSnapshot | undefined
let resolution: MediaQueryList | undefined

let queries: { motion: MediaQueryList; hover: MediaQueryList; coarse: MediaQueryList } | undefined

function getQueries() {
  return queries ??= {
    motion: window.matchMedia('(prefers-reduced-motion: reduce)'),
    hover: window.matchMedia('(any-hover: hover)'),
    // 输入设备变化时重新读取触摸点数，粗指针也可能来自非触摸设备。
    coarse: window.matchMedia('(any-pointer: coarse)'),
  }
}

function readSnapshot(): ResponsiveSnapshot {
  const { innerWidth: width, innerHeight: height, devicePixelRatio, navigator } = window
  const { hover, motion } = getQueries()
  const next = {
    width,
    height,
    isPortrait: height >= width,
    devicePixelRatio: devicePixelRatio || 1,
    isTouch: navigator.maxTouchPoints > 0,
    canHover: hover.matches,
    reducedMotion: motion.matches,
  }
  // React 要求环境不变时返回同一个快照。
  const previous = snapshot
  const keys = Object.keys(next) as (keyof ResponsiveSnapshot)[]
  if (previous && keys.every(key => next[key] === previous[key])) return previous
  return Object.freeze(next)
}

export function getResponsiveSnapshot() {
  if (!snapshot || !listeners.size) snapshot = readSnapshot()
  return snapshot
}

// 只移动到另一块屏幕时，视口宽高可能保持不变。
function watchResolution(ratio: number) {
  resolution?.removeEventListener('change', refresh)
  resolution = window.matchMedia(`(resolution: ${ratio}dppx)`)
  resolution.addEventListener('change', refresh)
}

function refresh() {
  const next = readSnapshot()
  if (next === snapshot) return
  if (next.devicePixelRatio !== snapshot?.devicePixelRatio) watchResolution(next.devicePixelRatio)
  snapshot = next
  for (const listener of listeners) listener(next)
}

export function subscribeResponsive(listener: Listener) {
  if (!listeners.size) {
    const current = getResponsiveSnapshot()
    window.addEventListener('resize', refresh)
    for (const query of Object.values(getQueries())) query.addEventListener('change', refresh)
    watchResolution(current.devicePixelRatio)
  }
  listeners.add(listener)
  return () => {
    if (!listeners.delete(listener) || listeners.size) return
    window.removeEventListener('resize', refresh)
    for (const query of Object.values(getQueries())) query.removeEventListener('change', refresh)
    resolution?.removeEventListener('change', refresh)
    resolution = undefined
    queries = undefined
  }
}

export function useResponsive() {
  return useSyncExternalStore(subscribeResponsive, getResponsiveSnapshot)
}
