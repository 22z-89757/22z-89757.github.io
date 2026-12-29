import { useEffect, useRef, useState } from 'react'
import styles from './GlyphOrbitSphere.module.css'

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

const MAX_GLYPHS = 112
const MAX_DOTS = 160
const MAX_CROSSES = 36
const FOV_SCALE = 1.72
const DEFAULT_CAM_DIST = 3.55
const TILT_Z = 0.38
const TILT_X = 0.17
const COS_TZ = Math.cos(TILT_Z)
const SIN_TZ = Math.sin(TILT_Z)
const COS_TX = Math.cos(TILT_X)
const SIN_TX = Math.sin(TILT_X)
const PLANET_SPIN_RATE = 0.24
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
    const shellR = 0.58 + Math.pow(rand(), 0.55) * 0.88
    const sinTheta = Math.sqrt(Math.max(0, 1 - u * u))
    glyphs.push({
      char: GLYPH_CHARS[Math.floor(rand() * GLYPH_CHARS.length)]!,
      bx: shellR * sinTheta * Math.cos(phi),
      by: shellR * u,
      bz: shellR * sinTheta * Math.sin(phi),
      latFactor: 0.88 + 0.24 * (1 - Math.abs(u)),
      bobPhase: rand() * Math.PI * 2,
      bobAmp: 0.015 + rand() * 0.025,
      baseSize: 10.5 + Math.pow(rand(), 1.45) * 21.5,
      brightTier: rand() < 0.42 ? 1.0 : 0.36,
      weight: rand() < 0.72 ? '700' : '600',
      spin: (rand() - 0.5) * 0.12,
    })
  }

  const starDots: StarDot[] = []
  for (let i = 0; i < MAX_DOTS; i++) {
    const u = rand() * 2 - 1
    const phi = rand() * Math.PI * 2
    const shellR = 0.34 + Math.pow(rand(), 0.55) * 1.18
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
    const shellR = 0.4 + Math.pow(rand(), 0.65) * 1.04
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

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function GlyphOrbitPreview() {
  return (
    <svg aria-hidden="true" viewBox="0 0 240 150" fill="none">
      <rect width="240" height="150" fill="#000000" />
      <circle cx="120" cy="75" r="54" stroke="#ffffff" strokeOpacity="0.1" strokeDasharray="2 4" />
      <circle cx="76" cy="48" r="1.4" fill="#e5e7eb" fillOpacity="0.8" />
      <circle cx="164" cy="44" r="1.2" fill="#e5e7eb" fillOpacity="0.65" />
      <circle cx="174" cy="96" r="1.5" fill="#e5e7eb" fillOpacity="0.75" />
      <circle cx="68" cy="102" r="1.1" fill="#e5e7eb" fillOpacity="0.55" />
      <circle cx="132" cy="28" r="1.6" fill="#ffffff" fillOpacity="0.9" />
      <circle cx="110" cy="122" r="1.2" fill="#e5e7eb" fillOpacity="0.7" />
      <text x="86" y="64" fill="#ffffff" fillOpacity="0.92" fontSize="18" fontWeight="700" fontFamily="Inter, sans-serif">@</text>
      <text x="142" y="66" fill="#d4d4d8" fillOpacity="0.68" fontSize="15" fontWeight="700" fontFamily="Inter, sans-serif">%</text>
      <text x="112" y="88" fill="#ffffff" fillOpacity="0.95" fontSize="21" fontWeight="700" fontFamily="Inter, sans-serif">#</text>
      <text x="150" y="102" fill="#a1a1aa" fillOpacity="0.52" fontSize="14" fontWeight="600" fontFamily="Inter, sans-serif">&amp;</text>
      <text x="84" y="104" fill="#d4d4d8" fillOpacity="0.72" fontSize="14" fontWeight="700" fontFamily="Inter, sans-serif">!</text>
      <text x="122" y="50" fill="#a1a1aa" fillOpacity="0.46" fontSize="13" fontWeight="600" fontFamily="Inter, sans-serif">*</text>
      <text x="64" y="80" fill="#a1a1aa" fillOpacity="0.45" fontSize="13" fontWeight="600" fontFamily="Inter, sans-serif">—</text>
      <text x="166" y="78" fill="#e4e4e7" fillOpacity="0.82" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">+</text>
    </svg>
  )
}

export default function GlyphOrbitSphere() {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [speed, setSpeed] = useState(1.0)
  const [density, setDensity] = useState(1.0)
  const [resetTick, setResetTick] = useState(0)

  const stateRef = useRef({
    playing: !prefersReducedMotion(),
    speed: 1.0,
    density: 1.0,
    targetYaw: 0,
    targetPitch: 0,
    targetCamDist: DEFAULT_CAM_DIST,
  })

  useEffect(() => {
    stateRef.current.playing = playing
  }, [playing])

  useEffect(() => {
    stateRef.current.speed = speed
  }, [speed])

  useEffect(() => {
    stateRef.current.density = density
  }, [density])

  useEffect(() => {
    if (resetTick === 0) return
    stateRef.current.targetYaw = 0
    stateRef.current.targetPitch = 0
    stateRef.current.targetCamDist = DEFAULT_CAM_DIST
  }, [resetTick])

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { glyphs, starDots, microCrosses } = createSceneData()

    let simTime = 0
    let lastTs = performance.now()
    let yaw = 0
    let pitch = 0
    let camDist = DEFAULT_CAM_DIST
    let dragging = false
    let lastX = 0
    let lastY = 0

    let cssW = 560
    let cssH = 560
    let dpr = 1

    const cam = {
      pos: [0, 0, DEFAULT_CAM_DIST] as [number, number, number],
      right: [1, 0, 0] as [number, number, number],
      up: [0, 1, 0] as [number, number, number],
      fwd: [0, 0, -1] as [number, number, number],
    }

    const resize = () => {
      const rect = stage.getBoundingClientRect()
      cssW = Math.max(200, Math.round(rect.width))
      cssH = Math.max(200, Math.round(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(cssW * dpr)
      canvas.height = Math.round(cssH * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(stage)
    resize()

    const onPointerDown = (e: PointerEvent) => {
      dragging = true
      lastX = e.clientX
      lastY = e.clientY
      stage.setPointerCapture(e.pointerId)
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      stateRef.current.targetYaw -= dx * 0.0075
      stateRef.current.targetPitch = Math.max(-1.3, Math.min(1.3, stateRef.current.targetPitch + dy * 0.0075))
    }

    const onPointerEnd = () => {
      dragging = false
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      stateRef.current.targetCamDist = Math.max(
        2.3,
        Math.min(5.2, stateRef.current.targetCamDist + e.deltaY * 0.002),
      )
    }

    stage.addEventListener('pointerdown', onPointerDown)
    stage.addEventListener('pointermove', onPointerMove)
    stage.addEventListener('pointerup', onPointerEnd)
    stage.addEventListener('pointercancel', onPointerEnd)
    stage.addEventListener('wheel', onWheel, { passive: false })

    const updateCamera = () => {
      yaw += (stateRef.current.targetYaw - yaw) * 0.08
      pitch += (stateRef.current.targetPitch - pitch) * 0.08
      camDist += (stateRef.current.targetCamDist - camDist) * 0.1

      const cy = Math.cos(yaw)
      const sy = Math.sin(yaw)
      const cp = Math.cos(pitch)
      const sp = Math.sin(pitch)

      const cx = camDist * cp * sy
      const cyPos = camDist * sp
      const cz = camDist * cp * cy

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
      const scale = (FOV_SCALE / vz) * (Math.min(cssW, cssH) * 0.5)
      return {
        sx: cssW * 0.5 + vx * scale,
        sy: cssH * 0.5 - vy * scale,
        vz,
        scale,
      }
    }

    const planetPos = (item: { bx: number; by: number; bz: number; latFactor: number }, t: number, bob: number) => {
      const ang = t * PLANET_SPIN_RATE * item.latFactor
      const ca = Math.cos(ang)
      const sa = Math.sin(ang)
      const x1 = item.bx * ca - item.bz * sa
      const y1 = item.by + bob
      const z1 = item.bx * sa + item.bz * ca
      const x2 = x1 * COS_TZ - y1 * SIN_TZ
      const y2 = x1 * SIN_TZ + y1 * COS_TZ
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

    let frameId = 0
    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) * 0.001)
      lastTs = now
      if (stateRef.current.playing) {
        simTime += dt * stateRef.current.speed
      }

      updateCamera()

      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, cssW, cssH)

      const drawList: DrawItem[] = []
      const densityMul = stateRef.current.density
      const activeGlyphs = Math.min(MAX_GLYPHS, Math.round(80 * densityMul))
      const activeDots = Math.min(MAX_DOTS, Math.round(115 * densityMul))
      const activeCrosses = Math.min(MAX_CROSSES, Math.round(24 * densityMul))

      for (let i = 0; i < activeDots; i++) {
        const s = starDots[i]!
        const [x, y, z] = planetPos(s, simTime, Math.sin(simTime * 0.5 + s.twinklePhase) * 0.015)
        const proj = projectPoint(x, y, z)
        if (!proj) continue
        const depthNorm = Math.max(0, Math.min(1, (camDist + 1.45 - proj.vz) / 2.85))
        const tw = 0.58 + 0.42 * Math.sin(simTime * s.twinkleSpeed + s.twinklePhase)
        drawList.push({
          kind: 'dot',
          sx: proj.sx,
          sy: proj.sy,
          vz: proj.vz,
          r: Math.max(0.65, s.size * (proj.scale / (cssW * 0.28))),
          alpha: (0.14 + depthNorm * 0.8) * tw,
        })
      }

      for (let i = 0; i < activeCrosses; i++) {
        const c = microCrosses[i]!
        const [x, y, z] = planetPos(c, simTime, Math.sin(simTime * 0.6 + c.twinklePhase) * 0.015)
        const proj = projectPoint(x, y, z)
        if (!proj) continue
        const depthNorm = Math.max(0, Math.min(1, (camDist + 1.45 - proj.vz) / 2.85))
        const tw = 0.5 + 0.5 * Math.sin(simTime * c.twinkleSpeed + c.twinklePhase)
        drawList.push({
          kind: 'cross',
          sx: proj.sx,
          sy: proj.sy,
          vz: proj.vz,
          arm: Math.max(1.5, c.size * (proj.scale / (cssW * 0.29))),
          alpha: (0.18 + depthNorm * 0.78) * tw,
        })
      }

      for (let i = 0; i < activeGlyphs; i++) {
        const g = glyphs[i]!
        const bob = Math.sin(simTime * 0.65 + g.bobPhase) * g.bobAmp
        const [x, y, z] = planetPos(g, simTime, bob)
        const proj = projectPoint(x, y, z)
        if (!proj) continue
        const depthNorm = Math.max(0, Math.min(1, (camDist + 1.45 - proj.vz) / 2.85))
        const isMuted = depthNorm < 0.46 || g.brightTier < 0.6
        const alpha = isMuted ? 0.12 + depthNorm * 0.36 : 0.38 + depthNorm * 0.58

        drawList.push({
          kind: 'glyph',
          char: g.char,
          weight: g.weight,
          sx: proj.sx,
          sy: proj.sy,
          vz: proj.vz,
          sizePx: Math.max(8, g.baseSize * (proj.scale / (cssW * 0.27))),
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

      frameId = requestAnimationFrame(renderFrame)
    }

    frameId = requestAnimationFrame(renderFrame)

    return () => {
      cancelAnimationFrame(frameId)
      observer.disconnect()
      stage.removeEventListener('pointerdown', onPointerDown)
      stage.removeEventListener('pointermove', onPointerMove)
      stage.removeEventListener('pointerup', onPointerEnd)
      stage.removeEventListener('pointercancel', onPointerEnd)
      stage.removeEventListener('wheel', onWheel)
    }
  }, [])

  const handleReset = () => {
    setSpeed(1.0)
    setDensity(1.0)
    setResetTick(n => n + 1)
  }

  return (
    <div className={styles.wrap}>
      <div
        ref={stageRef}
        className={styles.stage}
        role="img"
        aria-label="3D 字符星尘球壳交互画布，可拖拽旋转与滚轮缩放"
      >
        <canvas ref={canvasRef} className={styles.canvas} />
      </div>

      <div className={styles.controls}>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.button}
            aria-pressed={playing}
            onClick={() => setPlaying(v => !v)}
          >
            {playing ? '暂停' : '播放'}
          </button>
          <button type="button" className={styles.button} onClick={handleReset}>
            重置视角
          </button>
        </div>

        <div className={styles.sliders}>
          <label className={styles.slider}>
            <span>速度</span>
            <input
              type="range"
              min="0.15"
              max="2.2"
              step="0.05"
              value={speed}
              onChange={e => setSpeed(parseFloat(e.target.value))}
            />
          </label>
          <label className={styles.slider}>
            <span>密度</span>
            <input
              type="range"
              min="0.4"
              max="1.4"
              step="0.05"
              value={density}
              onChange={e => setDensity(parseFloat(e.target.value))}
            />
          </label>
        </div>

        <span className={styles.hint}>拖拽旋转 · 滚轮缩放</span>
      </div>
    </div>
  )
}
