import { useEffect, useRef } from 'react'
import type { GlyphOrbitConfig } from './config'

type GlyphItem = {
  char: string
  bx: number
  by: number
  bz: number
  latFactor: number
  bobPhase: number
  bobAmp: number
  baseSize: number
  brightTier: number
  weight: '600' | '700'
  spin: number
}

type StarDot = {
  bx: number
  by: number
  bz: number
  latFactor: number
  size: number
  twinklePhase: number
  twinkleSpeed: number
}

type MicroCross = {
  bx: number
  by: number
  bz: number
  latFactor: number
  size: number
  twinklePhase: number
  twinkleSpeed: number
}

type DrawItem =
  | { kind: 'dot'; sx: number; sy: number; vz: number; r: number; alpha: number }
  | { kind: 'cross'; sx: number; sy: number; vz: number; arm: number; alpha: number }
  | {
    kind: 'glyph'
    char: string
    weight: '600' | '700'
    sx: number
    sy: number
    vz: number
    sizePx: number
    rot: number
    alpha: number
    isMuted: boolean
  }

const MAX_GLYPHS = 192
const MAX_DOTS = 280
const MAX_CROSSES = 32
const FOV_SCALE = 1.72
const CAM_DIST = 3.5
// Slight X inclination (~10 deg) so equatorial bands read as 3D perspective ellipses
const TILT_X = 0.17
const COS_TX = Math.cos(TILT_X)
const SIN_TX = Math.sin(TILT_X)
const PLANET_SPIN_RATE = 0.22
const GLYPH_CHARS = ['@', '%', '#', '&', '!', '*', '—', '-', '%', '@', '&', '#', '!'] as const

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function createSceneData() {
  const rand = mulberry32(20261229)

  const glyphs: GlyphItem[] = []
  for (let i = 0; i < MAX_GLYPHS; i++) {
    const u = rand() * 2 - 1
    const phi = rand() * Math.PI * 2
    const shellR = 0.62 + Math.pow(rand(), 0.55) * 0.88
    const sinTheta = Math.sqrt(Math.max(0, 1 - u * u))
    glyphs.push({
      char: GLYPH_CHARS[Math.floor(rand() * GLYPH_CHARS.length)]!,
      bx: shellR * sinTheta * Math.cos(phi),
      by: shellR * u,
      bz: shellR * sinTheta * Math.sin(phi),
      latFactor: 0.88 + 0.24 * (1 - Math.abs(u)),
      bobPhase: rand() * Math.PI * 2,
      bobAmp: 0.015 + rand() * 0.025,
      baseSize: 11 + Math.pow(rand(), 1.4) * 23,
      brightTier: rand() < 0.42 ? 1.0 : 0.36,
      weight: rand() < 0.72 ? '700' : '600',
      spin: (rand() - 0.5) * 0.12,
    })
  }

  const starDots: StarDot[] = []
  for (let i = 0; i < MAX_DOTS; i++) {
    const u = rand() * 2 - 1
    const phi = rand() * Math.PI * 2
    const shellR = 0.36 + Math.pow(rand(), 0.55) * 1.22
    const sinTheta = Math.sqrt(Math.max(0, 1 - u * u))
    starDots.push({
      bx: shellR * sinTheta * Math.cos(phi),
      by: shellR * u,
      bz: shellR * sinTheta * Math.sin(phi),
      latFactor: 0.85 + 0.28 * (1 - Math.abs(u)),
      size: 0.8 + Math.pow(rand(), 2.0) * 2.0,
      twinklePhase: rand() * Math.PI * 2,
      twinkleSpeed: 1.1 + rand() * 2.5,
    })
  }

  const microCrosses: MicroCross[] = []
  for (let i = 0; i < MAX_CROSSES; i++) {
    const u = rand() * 2 - 1
    const phi = rand() * Math.PI * 2
    const shellR = 0.42 + Math.pow(rand(), 0.65) * 1.08
    const sinTheta = Math.sqrt(Math.max(0, 1 - u * u))
    microCrosses.push({
      bx: shellR * sinTheta * Math.cos(phi),
      by: shellR * u,
      bz: shellR * sinTheta * Math.sin(phi),
      latFactor: 0.9 + 0.2 * (1 - Math.abs(u)),
      size: 2.0 + Math.pow(rand(), 1.8) * 3.8,
      twinklePhase: rand() * Math.PI * 2,
      twinkleSpeed: 1.5 + rand() * 2.8,
    })
  }

  return { glyphs, starDots, microCrosses }
}

export type GlyphOrbitCanvasProps = GlyphOrbitConfig & {
  paused?: boolean
  resetSignal?: number
}

export default function GlyphOrbitCanvas(props: GlyphOrbitCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const configRef = useRef(props)
  const resetViewRef = useRef<(() => void) | null>(null)
  const redrawRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    configRef.current = props
    redrawRef.current?.()
  }, [props])

  useEffect(() => {
    if (props.resetSignal) resetViewRef.current?.()
  }, [props.resetSignal])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { glyphs, starDots, microCrosses } = createSceneData()
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let simTime = 0
    let lastTs = performance.now()
    let yaw = 0
    let pitch = 0
    let targetYaw = 0
    let targetPitch = 0
    let dragging = false
    let lastX = 0
    let lastY = 0
    let cssW = window.innerWidth
    let cssH = window.innerHeight

    const cam = {
      pos: [0, 0, CAM_DIST] as [number, number, number],
      right: [1, 0, 0] as [number, number, number],
      up: [0, 1, 0] as [number, number, number],
      fwd: [0, 0, -1] as [number, number, number],
    }

    const updateCamera = () => {
      yaw += (targetYaw - yaw) * 0.08
      pitch += (targetPitch - pitch) * 0.08

      const cy = Math.cos(yaw)
      const sy = Math.sin(yaw)
      const cp = Math.cos(pitch)
      const sp = Math.sin(pitch)

      const cx = CAM_DIST * cp * sy
      const cyPos = CAM_DIST * sp
      const cz = CAM_DIST * cp * cy

      cam.pos[0] = cx
      cam.pos[1] = cyPos
      cam.pos[2] = cz

      const fl = Math.hypot(cx, cyPos, cz) || 1
      const fx = -cx / fl
      const fy = -cyPos / fl
      const fz = -cz / fl
      cam.fwd[0] = fx
      cam.fwd[1] = fy
      cam.fwd[2] = fz

      let rx = -fz
      let rz = fx
      const rl = Math.hypot(rx, rz) || 1
      rx /= rl
      rz /= rl
      cam.right[0] = rx
      cam.right[1] = 0
      cam.right[2] = rz

      cam.up[0] = -rz * fy
      cam.up[1] = rz * fx - rx * fz
      cam.up[2] = rx * fy
    }

    const projectPoint = (px: number, py: number, pz: number) => {
      const dx = px - cam.pos[0]
      const dy = py - cam.pos[1]
      const dz = pz - cam.pos[2]

      const vx = dx * cam.right[0] + dy * cam.right[1] + dz * cam.right[2]
      const vy = dx * cam.up[0] + dy * cam.up[1] + dz * cam.up[2]
      const vz = dx * cam.fwd[0] + dy * cam.fwd[1] + dz * cam.fwd[2]

      if (vz <= 0.15) return null
      const sphereDiameter = Math.min(cssW, cssH) * 0.56
      const scale = (FOV_SCALE / vz) * sphereDiameter
      return {
        sx: cssW * 0.5 + vx * scale,
        sy: cssH * 0.5 - vy * scale,
        vz,
        scale,
      }
    }

    // Coherent planetary axial rotation around a tilted celestial pole
    const planetPos = (
      item: { bx: number; by: number; bz: number; latFactor: number },
      t: number,
      bob: number,
      cosTz: number,
      sinTz: number,
    ) => {
      const ang = t * PLANET_SPIN_RATE * item.latFactor
      const ca = Math.cos(ang)
      const sa = Math.sin(ang)
      // Spin around the planet's local polar axis (Y)
      const x1 = item.bx * ca - item.bz * sa
      const y1 = item.by + bob
      const z1 = item.bx * sa + item.bz * ca
      // Apply planetary axial obliquity (dynamic Z roll + slight X inclination)
      const x2 = x1 * cosTz - y1 * sinTz
      const y2 = x1 * sinTz + y1 * cosTz
      const y3 = y2 * COS_TX - z1 * SIN_TX
      const z3 = y2 * SIN_TX + z1 * COS_TX
      return [x2, y3, z3] as const
    }

    const drawPlus = (x: number, y: number, arm: number, alpha: number) => {
      const thick = Math.max(1, arm * 0.32)
      ctx.fillStyle = `rgba(242, 246, 255, ${alpha.toFixed(3)})`
      ctx.fillRect(x - arm, y - thick * 0.5, arm * 2, thick)
      ctx.fillRect(x - thick * 0.5, y - arm, thick, arm * 2)
    }

    const drawScene = () => {
      const cfg = configRef.current
      updateCamera()

      ctx.fillStyle = '#050507'
      ctx.fillRect(0, 0, cssW, cssH)

      const tiltRad = (cfg.tiltDeg * Math.PI) / 180
      const cosTz = Math.cos(tiltRad)
      const sinTz = Math.sin(tiltRad)

      const refScale = Math.min(cssW, cssH) * 0.28
      const drawList: DrawItem[] = []
      const opacity = cfg.opacity

      const activeDots = Math.min(MAX_DOTS, Math.round(cfg.dotCount))
      for (let i = 0; i < activeDots; i++) {
        const s = starDots[i]!
        const [x, y, z] = planetPos(s, simTime, Math.sin(simTime * 0.5 + s.twinklePhase) * 0.015, cosTz, sinTz)
        const proj = projectPoint(x, y, z)
        if (!proj) continue
        const depthNorm = Math.max(0, Math.min(1, (CAM_DIST + 1.5 - proj.vz) / 3.0))
        const tw = 0.58 + 0.42 * Math.sin(simTime * s.twinkleSpeed + s.twinklePhase)
        drawList.push({
          kind: 'dot',
          sx: proj.sx,
          sy: proj.sy,
          vz: proj.vz,
          r: Math.max(0.65, s.size * (proj.scale / refScale)),
          alpha: (0.14 + depthNorm * 0.78) * tw * opacity,
        })
      }

      const activeCrosses = Math.min(MAX_CROSSES, Math.round(cfg.crossCount))
      for (let i = 0; i < activeCrosses; i++) {
        const c = microCrosses[i]!
        const [x, y, z] = planetPos(c, simTime, Math.sin(simTime * 0.6 + c.twinklePhase) * 0.015, cosTz, sinTz)
        const proj = projectPoint(x, y, z)
        if (!proj) continue
        const depthNorm = Math.max(0, Math.min(1, (CAM_DIST + 1.5 - proj.vz) / 3.0))
        const tw = 0.5 + 0.5 * Math.sin(simTime * c.twinkleSpeed + c.twinklePhase)
        drawList.push({
          kind: 'cross',
          sx: proj.sx,
          sy: proj.sy,
          vz: proj.vz,
          arm: Math.max(1.5, c.size * (proj.scale / refScale)),
          alpha: (0.18 + depthNorm * 0.75) * tw * opacity,
        })
      }

      const activeGlyphs = Math.min(MAX_GLYPHS, Math.round(cfg.glyphCount))
      for (let i = 0; i < activeGlyphs; i++) {
        const g = glyphs[i]!
        const bob = Math.sin(simTime * 0.65 + g.bobPhase) * g.bobAmp
        const [x, y, z] = planetPos(g, simTime, bob, cosTz, sinTz)
        const proj = projectPoint(x, y, z)
        if (!proj) continue
        const depthNorm = Math.max(0, Math.min(1, (CAM_DIST + 1.5 - proj.vz) / 3.0))
        const isMuted = depthNorm < 0.46 || g.brightTier < 0.6
        const alpha = (isMuted ? 0.12 + depthNorm * 0.34 : 0.36 + depthNorm * 0.56) * opacity

        drawList.push({
          kind: 'glyph',
          char: g.char,
          weight: g.weight,
          sx: proj.sx,
          sy: proj.sy,
          vz: proj.vz,
          sizePx: Math.max(8, g.baseSize * (proj.scale / refScale)),
          rot: Math.sin(simTime * 0.5 + g.bobPhase) * g.spin,
          alpha,
          isMuted,
        })
      }

      drawList.sort((a, b) => b.vz - a.vz)

      for (let i = 0; i < drawList.length; i++) {
        const it = drawList[i]!
        if (it.kind === 'dot') {
          ctx.fillStyle = `rgba(235, 240, 248, ${it.alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.arc(it.sx, it.sy, it.r, 0, Math.PI * 2)
          ctx.fill()
        } else if (it.kind === 'cross') {
          drawPlus(it.sx, it.sy, it.arm, it.alpha)
        } else {
          ctx.save()
          ctx.translate(it.sx, it.sy)
          if (Math.abs(it.rot) > 0.01) ctx.rotate(it.rot)
          ctx.font = `${it.weight} ${it.sizePx.toFixed(1)}px "Inter", "Helvetica Neue", Arial, sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillStyle = it.isMuted
            ? `rgba(130, 136, 148, ${it.alpha.toFixed(3)})`
            : `rgba(240, 244, 250, ${it.alpha.toFixed(3)})`
          ctx.fillText(it.char, 0, 0)
          ctx.restore()
        }
      }

      // True circular radial dimming mask centered behind homepage hero (no rectangular box clip)
      if (cfg.maskOpacity > 0.005) {
        const cx = cssW * 0.5
        const cy = cssH * 0.5
        const r = Math.min(cssW, cssH) * cfg.maskRadius
        const peak = Math.max(0, Math.min(0.95, cfg.maskOpacity))
        const mask = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
        mask.addColorStop(0, `rgba(5, 5, 7, ${peak.toFixed(3)})`)
        mask.addColorStop(0.55, `rgba(5, 5, 7, ${(peak * 0.52).toFixed(3)})`)
        mask.addColorStop(1, 'rgba(5, 5, 7, 0)')
        ctx.fillStyle = mask
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const resize = () => {
      const parent = canvas.parentElement
      const rect = parent?.getBoundingClientRect()
      cssW = Math.max(240, Math.round(rect?.width || window.innerWidth))
      cssH = Math.max(240, Math.round(rect?.height || window.innerHeight))
      const dpr = Math.min(window.devicePixelRatio || 1, configRef.current.maxDpr)
      canvas.width = Math.round(cssW * dpr)
      canvas.height = Math.round(cssH * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (reducedMotion) drawScene()
    }

    const observer = new ResizeObserver(resize)
    if (canvas.parentElement) observer.observe(canvas.parentElement)
    resize()

    resetViewRef.current = () => {
      targetYaw = 0
      targetPitch = 0
    }
    redrawRef.current = () => {
      if (reducedMotion) drawScene()
    }

    const onPointerDown = (e: PointerEvent) => {
      if (!configRef.current.interactive || reducedMotion) return
      const target = e.target as HTMLElement | null
      if (target?.closest('a, button, input, label, aside, textarea, [contenteditable]')) return
      dragging = true
      lastX = e.clientX
      lastY = e.clientY
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || !configRef.current.interactive || reducedMotion) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      targetYaw -= dx * 0.0065
      targetPitch = Math.max(-1.2, Math.min(1.2, targetPitch + dy * 0.0065))
    }

    const onPointerUp = () => {
      dragging = false
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)

    let frameId = 0
    if (reducedMotion) {
      drawScene()
    } else {
      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - lastTs) * 0.001)
        lastTs = now
        if (!configRef.current.paused) {
          simTime += dt * configRef.current.speed
        }
        drawScene()
        frameId = requestAnimationFrame(loop)
      }
      frameId = requestAnimationFrame(loop)
    }

    return () => {
      cancelAnimationFrame(frameId)
      observer.disconnect()
      resetViewRef.current = null
      redrawRef.current = null
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  )
}
