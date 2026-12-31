import { useEffect, useRef } from 'react'
import { effects, type Effect } from '../../../../core/toys/effects'
import { getResponsiveSnapshot, subscribeResponsive } from '../../../../core/useResponsive'

export type Renderer = {
  draw: (amount: number, elapsed: number | null) => boolean
  dispose?: () => void
}
const scenes = {
  light: () => import('./light'),
  landscape: () => import('./landscape'),
  motion: () => import('./motion'),
}

type Props = { effect: Effect; amount: number; replay: number; onFailure: () => void }

export default function Stage({ effect, amount, replay, onFailure }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const update = useRef<(play: boolean) => void>(null)
  const latest = useRef({ amount, replay })
  useEffect(() => {
    const play = replay !== latest.current.replay
    latest.current = { amount, replay }
    update.current?.(play)
  }, [amount, replay])

  useEffect(() => {
    const element = canvas.current!
    let renderer: Renderer | undefined
    let disposed = false
    let frame = 0
    let start = 0
    let explicit = false
    let reduced = getResponsiveSnapshot().reducedMotion

    function fail() {
      if (!disposed) onFailure()
    }
    function draw(now: number) {
      if (!renderer || disposed || document.hidden) return
      try {
        // 震动、闪白用命中静帧预览，避免拖动时反复触发。
        const manual = effect === 'camera-shake' || effect === 'hit-flash'
        const elapsed = explicit || (!reduced && !manual) ? Math.max(0, now - start) : null
        if (renderer.draw(latest.current.amount, elapsed)) frame = requestAnimationFrame(draw)
      } catch { fail() }
    }
    function refresh(play = false) {
      cancelAnimationFrame(frame)
      explicit = play
      if (!renderer || disposed || document.hidden) return
      start = performance.now()
      frame = requestAnimationFrame(draw)
    }
    function resize() {
      const { devicePixelRatio, reducedMotion } = getResponsiveSnapshot()
      const width = Math.min(960, Math.round(element.clientWidth * devicePixelRatio))
      const height = Math.round(width * 0.45)
      if (!width || (element.width === width && element.height === height && reducedMotion === reduced)) return
      reduced = reducedMotion
      element.width = width
      element.height = height
      refresh()
    }
    function visibility() { refresh() }
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    resize()
    const unsubscribe = subscribeResponsive(resize)
    element.addEventListener('webglcontextlost', fail)
    document.addEventListener('visibilitychange', visibility)
    update.current = refresh
    const load = scenes[effects[effect].scene]()
    load.then(module => {
      if (disposed) return
      renderer = module.create(element, effect)
      refresh(explicit)
    }).catch(fail)

    return () => {
      disposed = true
      update.current = null
      cancelAnimationFrame(frame)
      observer.disconnect()
      unsubscribe()
      document.removeEventListener('visibilitychange', visibility)
      element.removeEventListener('webglcontextlost', fail)
      renderer?.dispose?.()
    }
  }, [effect, onFailure])
  return <canvas ref={canvas} role="img" aria-describedby="demo-description" />
}
