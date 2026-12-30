import { useEffect, useRef, type RefObject } from 'react'
import { getResponsiveSnapshot, subscribeResponsive } from '../../core/useResponsive'
import { DITHER_PALETTES, type DitherPlanetConfig } from './config'

const CAM_DIST = 6.2
const FOV_NORM = 6.2
const TILT_X = 0.36
const COS_TX = Math.cos(TILT_X)
const SIN_TX = Math.sin(TILT_X)
const PLANET_SPIN_RATE = 0.22
const ORBIT_IDLE_MS = 5000
const ORBIT_RETURN_MS = 1200

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

const FRAG = `#version 300 es
precision highp float;
precision highp int;

in vec2 vUv;
out vec4 outColor;

uniform vec2 uGridRes;
uniform vec2 uPlanetCenter;
uniform float uPlanetRadius;
uniform float uCamDistNorm;
uniform float uFovNorm;
uniform float uTime;
uniform float uRingDensity;
uniform mat3 uCamToPlanetSpin;
uniform mat3 uCamToRingPlane;
uniform vec3 uRingNormalCam;
uniform int uDitherMode;
uniform int uIsFront;
uniform int uColorCount;
uniform vec3 uPalette[5];
uniform vec2 uPointer;
uniform float uPointerActive;
uniform vec3 uRipple;

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
        mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
        mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.55;
  for (int i = 0; i < 4; i++) {
    v += a * noise3(p);
    p = p * 2.03 + vec3(17.1, 31.7, 11.3);
    a *= 0.48;
  }
  return v;
}

float bayer2(ivec2 p) {
  int x = p.x & 1;
  int y = p.y & 1;
  int idx = x + (y << 1);
  if (idx == 0) return 0.0;
  if (idx == 1) return 0.5;
  if (idx == 2) return 0.75;
  return 0.25;
}

float bayer4(ivec2 p) { return bayer2(p >> 1) * 0.25 + bayer2(p); }
float bayer8(ivec2 p) { return bayer4(p >> 1) * 0.25 + bayer2(p); }

float ditherThreshold(ivec2 cell) {
  if (uDitherMode == 1) return bayer4(cell) + 0.03125;
  if (uDitherMode == 2) return bayer2(cell) + 0.125;
  if (uDitherMode == 3) {
    vec2 f = fract(vec2(cell) * 0.25) - 0.5;
    return clamp(length(f) * 1.38, 0.02, 0.98);
  }
  if (uDitherMode == 4) {
    float row = float(cell.y & 3) * 0.25;
    float col = float((cell.x + (cell.y >> 1)) & 1) * 0.18;
    return fract(row + col + 0.08);
  }
  return bayer8(cell) + 0.0078125;
}

vec3 quantizePalette(float lum, float thresh) {
  float levels = float(uColorCount - 1);
  float scaled = clamp(lum, 0.0, 1.0) * levels;
  float lo = floor(scaled);
  float fracPart = scaled - lo;
  int idx = int(lo) + (fracPart > thresh ? 1 : 0);
  idx = clamp(idx, 0, uColorCount - 1);
  return uPalette[idx];
}

vec2 evalAnimatedRing(vec2 screenOffsetNorm, vec3 lightDir) {
  vec3 rayOrigin = vec3(0.0, 0.0, uCamDistNorm);
  vec3 rayDir = normalize(vec3(screenOffsetNorm.x / uFovNorm, screenOffsetNorm.y / uFovNorm, -1.0));
  float denom = dot(rayDir, uRingNormalCam);
  if (abs(denom) < 0.004) return vec2(0.0);

  float t = -dot(rayOrigin, uRingNormalCam) / denom;
  if (t <= 0.1) return vec2(0.0);

  vec3 hitCam = rayOrigin + rayDir * t;
  bool hitIsFront = hitCam.z > 0.0;
  if ((uIsFront == 1) != hitIsFront) return vec2(0.0);

  vec3 eq = uCamToRingPlane * hitCam;
  float r = length(eq.xz);
  if (r < 1.32 || r > 2.38) return vec2(0.0);

  float theta = atan(eq.z, eq.x);

  float cVeil = smoothstep(1.32, 1.40, r) * (1.0 - smoothstep(1.42, 1.47, r)) * 0.35;
  float bRing = smoothstep(1.44, 1.51, r) * (1.0 - smoothstep(1.70, 1.75, r));
  float aRing = smoothstep(1.85, 1.90, r) * (1.0 - smoothstep(2.24, 2.35, r)) * 0.82;
  float radialProfile = (cVeil + bRing + aRing) * uRingDensity;

  float omega = 0.85 * pow(1.65 / r, 1.45);
  float flowAngle = theta - uTime * omega;

  float trackId = floor(r * 16.0);
  float trackOmega = 0.82 * pow(1.65 / (trackId * 0.0625), 1.45);
  float trackAngle = theta - uTime * trackOmega;

  float stream1 = 0.5 + 0.5 * sin(trackAngle * 3.0 + trackId * 2.1);
  float stream2 = 0.5 + 0.5 * sin(trackAngle * 5.0 - trackId * 1.7 + sin(trackAngle * 2.0));
  float packets = pow(stream1 * 0.58 + stream2 * 0.42, 1.45);

  float spiralWave = 0.5 + 0.5 * sin(theta * 2.0 - r * 10.5 - uTime * 1.35);

  vec3 ringSamplePos = vec3(cos(flowAngle) * r * 3.2, sin(flowAngle) * r * 3.2, r * 5.5);
  float clumps = fbm(ringSamplePos);

  float dynamicDensity = radialProfile * (0.38 + 0.50 * packets + 0.24 * spiralWave * clumps);

  float projLight = dot(hitCam, lightDir);
  float perpDist2 = dot(hitCam, hitCam) - projLight * projLight;
  float planetShadow = 1.0;
  if (projLight < 0.0 && perpDist2 < 1.03) {
    planetShadow = mix(0.10, 1.0, smoothstep(0.86, 1.04, sqrt(max(0.0, perpDist2))));
  }

  float sunSide = 0.76 + 0.24 * clamp(dot(normalize(hitCam), lightDir), -1.0, 1.0);
  float totalPresence = clamp(dynamicDensity, 0.0, 1.15);
  float lum = clamp(dynamicDensity * 0.96 * planetShadow * sunSide, 0.0, 1.0);
  return vec2(lum, totalPresence);
}

void main() {
  ivec2 cell = ivec2(floor(vUv * uGridRes));
  float thresh = ditherThreshold(cell);

  vec2 p = (vec2(cell) + 0.5 - uPlanetCenter) / uPlanetRadius;
  float r2 = dot(p, p);

  vec3 lightDir = normalize(vec3(-0.75, 0.40, 0.53));

  float rippleBoost = 0.0;
  if (uRipple.z > 0.0) {
    float distR = length(vec2(cell) - uRipple.xy);
    float ringR = uRipple.z * length(uGridRes) * 0.55;
    float band = exp(-abs(distR - ringR) * 0.18) * (1.0 - uRipple.z);
    rippleBoost = band * 0.45;
  }

  float ptrBoost = 0.0;
  if (uPointerActive > 0.5) {
    float dPtr = length(vec2(cell) - uPointer);
    ptrBoost = exp(-dPtr / (uPlanetRadius * 0.9)) * 0.14;
  }

  vec2 ringVal = evalAnimatedRing(p, lightDir);

  if (uIsFront == 1) {
    float ringLum = clamp(ringVal.x + rippleBoost * 0.55 + ptrBoost * 0.5, 0.0, 1.0);
    float ringPresence = ringVal.y * 0.88;

    if (ringPresence > thresh && ringLum > thresh * 0.62) {
      vec3 col = quantizePalette(max(0.26, ringLum), thresh);
      outColor = vec4(col, 1.0);
      return;
    }
    outColor = vec4(0.0);
    return;
  }

  float lum = 0.0;

  if (r2 <= 1.0) {
    float z = sqrt(max(0.0, 1.0 - r2));
    vec3 normal = normalize(vec3(p.x, p.y, z));
    vec3 localP = uCamToPlanetSpin * normal;

    float continent = fbm(localP * 1.55);
    float fineRelief = fbm(localP * 3.8 + vec3(4.2));
    float surfaceAlbedo = mix(0.82, 1.06, smoothstep(0.32, 0.72, continent) * 0.72 + fineRelief * 0.28);

    float polar = smoothstep(0.72, 0.98, abs(localP.y)) * 0.10;

    float ndl = dot(normal, lightDir);
    float diffuse = pow(smoothstep(-0.18, 0.92, ndl), 1.08);

    float rim = pow(1.0 - z, 3.8) * (0.18 + 0.30 * smoothstep(-0.35, 0.55, -ndl));

    lum = clamp((diffuse * surfaceAlbedo + polar * max(0.0, ndl + 0.2)) * 0.94 + rim + ptrBoost + rippleBoost, 0.0, 1.0);
  } else {
    float dist = sqrt(r2);
    float corona = exp(-(dist - 1.0) * 6.8) * 0.13;
    float backRingLum = ringVal.x * 0.92;
    lum = clamp(max(corona, backRingLum) + rippleBoost * 0.65, 0.0, 1.0);
  }

  vec3 finalCol = quantizePalette(lum, thresh);
  outColor = vec4(finalCol, 1.0);
}`

type GLPipeline = {
  prog: WebGLProgram
  vs: WebGLShader
  fs: WebGLShader
  vao: WebGLVertexArrayObject
  buf: WebGLBuffer
  uniforms: {
    uGridRes: WebGLUniformLocation | null
    uPlanetCenter: WebGLUniformLocation | null
    uPlanetRadius: WebGLUniformLocation | null
    uCamDistNorm: WebGLUniformLocation | null
    uFovNorm: WebGLUniformLocation | null
    uTime: WebGLUniformLocation | null
    uRingDensity: WebGLUniformLocation | null
    uCamToPlanetSpin: WebGLUniformLocation | null
    uCamToRingPlane: WebGLUniformLocation | null
    uRingNormalCam: WebGLUniformLocation | null
    uDitherMode: WebGLUniformLocation | null
    uIsFront: WebGLUniformLocation | null
    uColorCount: WebGLUniformLocation | null
    uPalette: WebGLUniformLocation | null
    uPointer: WebGLUniformLocation | null
    uPointerActive: WebGLUniformLocation | null
    uRipple: WebGLUniformLocation | null
  }
}

function createGLPipeline(gl: WebGL2RenderingContext): GLPipeline | null {
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s)
      return null
    }
    return s
  }
  const vs = compile(gl.VERTEX_SHADER, VERT)
  const fs = compile(gl.FRAGMENT_SHADER, FRAG)
  const prog = gl.createProgram()
  if (!vs || !fs || !prog) return null

  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    return null
  }

  const vao = gl.createVertexArray()
  const buf = gl.createBuffer()
  if (!vao || !buf) return null

  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'aPos')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

  const u = (name: string) => gl.getUniformLocation(prog, name)
  return {
    prog,
    vs,
    fs,
    vao,
    buf,
    uniforms: {
      uGridRes: u('uGridRes'),
      uPlanetCenter: u('uPlanetCenter'),
      uPlanetRadius: u('uPlanetRadius'),
      uCamDistNorm: u('uCamDistNorm'),
      uFovNorm: u('uFovNorm'),
      uTime: u('uTime'),
      uRingDensity: u('uRingDensity'),
      uCamToPlanetSpin: u('uCamToPlanetSpin'),
      uCamToRingPlane: u('uCamToRingPlane'),
      uRingNormalCam: u('uRingNormalCam'),
      uDitherMode: u('uDitherMode'),
      uIsFront: u('uIsFront'),
      uColorCount: u('uColorCount'),
      uPalette: u('uPalette[0]'),
      uPointer: u('uPointer'),
      uPointerActive: u('uPointerActive'),
      uRipple: u('uRipple'),
    },
  }
}

function disposePipeline(gl: WebGL2RenderingContext, pipe: GLPipeline) {
  gl.deleteBuffer(pipe.buf)
  gl.deleteVertexArray(pipe.vao)
  gl.deleteProgram(pipe.prog)
  gl.deleteShader(pipe.vs)
  gl.deleteShader(pipe.fs)
}

export type DitherPlanetCanvasProps = DitherPlanetConfig & {
  backCanvasRef: RefObject<HTMLCanvasElement | null>
  frontCanvasRef: RefObject<HTMLCanvasElement | null>
  hostRef: RefObject<HTMLElement | null>
  telemetryRef?: RefObject<HTMLSpanElement | null>
  paused?: boolean
  resetSignal?: number
}

export function useDitherPlanetEngine(props: DitherPlanetCanvasProps) {
  const { backCanvasRef, frontCanvasRef, hostRef, telemetryRef, resetSignal } = props
  const configRef = useRef(props)
  const resetViewRef = useRef<(() => void) | null>(null)
  const redrawRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    configRef.current = props
    redrawRef.current?.()
  }, [props])

  useEffect(() => {
    if (resetSignal) resetViewRef.current?.()
  }, [resetSignal])

  useEffect(() => {
    const backCanvas = backCanvasRef.current
    const frontCanvas = frontCanvasRef.current
    const host = hostRef.current
    if (!backCanvas || !frontCanvas || !host) return

    const glBack = backCanvas.getContext('webgl2', { alpha: false, antialias: false })
    const glFront = frontCanvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
    })
    if (!glBack || !glFront) return

    const backPipe = createGLPipeline(glBack)
    const frontPipe = createGLPipeline(glFront)
    if (!backPipe || !frontPipe) return

    let environment = getResponsiveSnapshot()
    let cssW = 0
    let cssH = 0
    let narrow = false
    let gridW = 320
    let gridH = 200
    let simTime = 0
    let lastTs = performance.now()
    let yaw = 0
    let pitch = 0
    let targetYaw = 0
    let targetPitch = 0
    let activePointer: number | null = null
    let dragMoved = false
    let returnAt = Infinity
    let returnFrom: { yaw: number; pitch: number } | undefined
    let downX = 0
    let downY = 0
    let lastX = 0
    let lastY = 0
    let ptrGridX = 0
    let ptrGridY = 0
    let ptrActive = 0
    let telemetryTick = 0
    const ripple = { x: 0, y: 0, age: -1 }
    const palFlat = new Float32Array(15)

    const cam = {
      pos: [0, 0, CAM_DIST] as [number, number, number],
      right: [1, 0, 0] as [number, number, number],
      up: [0, 1, 0] as [number, number, number],
      fwd: [0, 0, -1] as [number, number, number],
    }

    const cancelReturn = () => {
      returnAt = Infinity
      returnFrom = undefined
    }

    const updateCamera = (now: number) => {
      if (!environment.reducedMotion && now >= returnAt) {
        // 从当前视角沿较短的方向回正，避免多圈拖拽后反向绕行。
        returnFrom ??= { yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), pitch }
        const t = Math.min(1, (now - returnAt) / ORBIT_RETURN_MS)
        const remaining = 1 - t * t * (3 - 2 * t)
        yaw = targetYaw = returnFrom.yaw * remaining
        pitch = targetPitch = returnFrom.pitch * remaining
        if (t === 1) cancelReturn()
      } else {
        yaw += (targetYaw - yaw) * 0.085
        pitch += (targetPitch - pitch) * 0.085
      }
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

    const buildTransforms = (cosTz: number, sinTz: number, spinAngle: number) => {
      const cs = Math.cos(-spinAngle)
      const ss = Math.sin(-spinAngle)
      const basis = [
        [cam.right[0], cam.up[0], -cam.fwd[0]],
        [cam.right[1], cam.up[1], -cam.fwd[1]],
        [cam.right[2], cam.up[2], -cam.fwd[2]],
      ] as const
      const camToRingPlane = new Float32Array(9)
      const camToPlanetSpin = new Float32Array(9)
      for (let col = 0; col < 3; col++) {
        const wx = basis[0][col]!
        const wy = basis[1][col]!
        const wz = basis[2][col]!
        const yA = wy * COS_TX + wz * SIN_TX
        const zA = -wy * SIN_TX + wz * COS_TX
        const xB = wx * cosTz + yA * sinTz
        const yB = -wx * sinTz + yA * cosTz

        camToRingPlane[col * 3 + 0] = xB
        camToRingPlane[col * 3 + 1] = yB
        camToRingPlane[col * 3 + 2] = zA

        camToPlanetSpin[col * 3 + 0] = xB * cs - zA * ss
        camToPlanetSpin[col * 3 + 1] = yB
        camToPlanetSpin[col * 3 + 2] = xB * ss + zA * cs
      }

      const nxW = -sinTz
      const nyW = cosTz * COS_TX
      const nzW = cosTz * SIN_TX
      const ringNormalCam = new Float32Array([
        nxW * cam.right[0] + nyW * cam.right[1] + nzW * cam.right[2],
        nxW * cam.up[0] + nyW * cam.up[1] + nzW * cam.up[2],
        -(nxW * cam.fwd[0] + nyW * cam.fwd[1] + nzW * cam.fwd[2]),
      ])
      return { camToPlanetSpin, camToRingPlane, ringNormalCam }
    }

    const renderPass = (
      gl: WebGL2RenderingContext,
      pipe: GLPipeline,
      isFront: boolean,
      cxGrid: number,
      cyGridGL: number,
      planetRadiusGrid: number,
      transforms: ReturnType<typeof buildTransforms>,
      palCount: number,
      cfg: DitherPlanetCanvasProps,
    ) => {
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height)
      if (isFront) {
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }

      gl.useProgram(pipe.prog)
      gl.bindVertexArray(pipe.vao)

      const u = pipe.uniforms
      gl.uniform2f(u.uGridRes, gridW, gridH)
      gl.uniform2f(u.uPlanetCenter, cxGrid, cyGridGL)
      gl.uniform1f(u.uPlanetRadius, planetRadiusGrid)
      gl.uniform1f(u.uCamDistNorm, CAM_DIST)
      gl.uniform1f(u.uFovNorm, FOV_NORM)
      gl.uniform1f(u.uTime, simTime)
      gl.uniform1f(u.uRingDensity, cfg.ringDensity)
      gl.uniformMatrix3fv(u.uCamToPlanetSpin, false, transforms.camToPlanetSpin)
      gl.uniformMatrix3fv(u.uCamToRingPlane, false, transforms.camToRingPlane)
      gl.uniform3fv(u.uRingNormalCam, transforms.ringNormalCam)
      gl.uniform1i(u.uDitherMode, cfg.ditherMode)
      gl.uniform1i(u.uIsFront, isFront ? 1 : 0)
      gl.uniform1i(u.uColorCount, palCount)
      gl.uniform3fv(u.uPalette, palFlat)
      gl.uniform2f(u.uPointer, ptrGridX, ptrGridY)
      gl.uniform1f(u.uPointerActive, ptrActive)
      gl.uniform3f(u.uRipple, ripple.x, ripple.y, ripple.age > 0 ? ripple.age : -1.0)

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    const updateTelemetry = (tiltDeg: number) => {
      const el = telemetryRef?.current
      if (!el) return
      const az = (((simTime * PLANET_SPIN_RATE - yaw) * 180 / Math.PI) % 360 + 360) % 360
      const elev = Math.round((pitch * 180) / Math.PI)
      const elStr = `${elev >= 0 ? '+' : '-'}${String(Math.abs(elev)).padStart(2, '0')}°`
      const tVal = Math.round(tiltDeg)
      const tStr = `${tVal >= 0 ? '+' : '-'}${String(Math.abs(tVal)).padStart(2, '0')}°`
      el.textContent = `AZ ${String(Math.round(az)).padStart(3, '0')}° · EL ${elStr} · TILT ${tStr}`
    }

    const drawScene = (now = performance.now()) => {
      const cfg = configRef.current
      gridW = Math.max(80, Math.floor(cssW / cfg.pixelSize))
      gridH = Math.max(80, Math.floor(cssH / cfg.pixelSize))

      updateCamera(now)

      const minGrid = Math.min(gridW, gridH)
      const cxGrid = narrow ? gridW * 0.52 : gridW * 0.64
      const cyGridTop = narrow ? gridH * 0.3 : gridH * 0.5
      const cyGridGL = gridH - cyGridTop
      const planetRadiusGrid = narrow ? minGrid * 0.145 : minGrid * 0.175

      const tiltRad = (cfg.tiltDeg * Math.PI) / 180
      const transforms = buildTransforms(Math.cos(tiltRad), Math.sin(tiltRad), simTime * PLANET_SPIN_RATE)

      const pal = DITHER_PALETTES[cfg.paletteKey] ?? DITHER_PALETTES.silver
      palFlat.fill(0)
      for (let i = 0; i < pal.colors.length; i++) {
        const c = pal.colors[i]!
        palFlat[i * 3 + 0] = c[0]
        palFlat[i * 3 + 1] = c[1]
        palFlat[i * 3 + 2] = c[2]
      }

      renderPass(glBack, backPipe, false, cxGrid, cyGridGL, planetRadiusGrid, transforms, pal.count, cfg)
      renderPass(glFront, frontPipe, true, cxGrid, cyGridGL, planetRadiusGrid, transforms, pal.count, cfg)

      telemetryTick++
      if (environment.reducedMotion || telemetryTick % 5 === 1) {
        updateTelemetry(cfg.tiltDeg)
      }
    }

    const resize = () => {
      // 构图跟随主题 CSS 的视口断点，绘图分辨率仍按画布容器计算。
      const rect = host.getBoundingClientRect()
      const nextW = Math.max(240, Math.round(rect.width || environment.width))
      const nextH = Math.max(240, Math.round(rect.height || environment.height))
      const nextNarrow = environment.width <= 900
      const dpr = Math.min(environment.devicePixelRatio, configRef.current.maxDpr)
      const width = Math.round(nextW * dpr)
      const height = Math.round(nextH * dpr)
      if (cssW === nextW && cssH === nextH && narrow === nextNarrow &&
          backCanvas.width === width && backCanvas.height === height) return
      cssW = nextW
      cssH = nextH
      narrow = nextNarrow
      for (const cv of [backCanvas, frontCanvas]) {
        if (cv.width !== width) cv.width = width
        if (cv.height !== height) cv.height = height
      }
      if (environment.reducedMotion) drawScene()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()

    resetViewRef.current = () => {
      cancelReturn()
      targetYaw = 0
      targetPitch = 0
      if (environment.reducedMotion) {
        yaw = 0
        pitch = 0
        drawScene()
      }
    }
    redrawRef.current = () => {
      if (environment.reducedMotion) drawScene()
      else updateTelemetry(configRef.current.tiltDeg)
    }

    const onPointerDown = (e: PointerEvent) => {
      if (!configRef.current.interactive || environment.reducedMotion || activePointer !== null) return
      const target = e.target as HTMLElement | null
      if (target?.closest('a, button, input, select, label, aside, textarea, [contenteditable]')) return
      activePointer = e.pointerId
      dragMoved = false
      downX = e.clientX
      lastX = e.clientX
      downY = e.clientY
      lastY = e.clientY
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!configRef.current.interactive || environment.reducedMotion) return
      const heroRect = backCanvas.getBoundingClientRect()
      ptrGridX = ((e.clientX - heroRect.left) / cssW) * gridW
      ptrGridY = ((heroRect.bottom - e.clientY) / cssH) * gridH
      ptrActive = 1

      if (activePointer !== e.pointerId) return
      if (!dragMoved) {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) <= 5) return
        dragMoved = true
        cancelReturn()
      }
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      targetYaw -= dx * 0.0065
      targetPitch = Math.max(-0.95, Math.min(0.95, targetPitch + dy * 0.0065))
    }

    const finishDrag = () => {
      if (activePointer !== null && dragMoved) returnAt = performance.now() + ORBIT_IDLE_MS
      activePointer = null
    }

    const onPointerEnd = (e: PointerEvent) => {
      if (activePointer !== e.pointerId) return
      finishDrag()
      if (!dragMoved && e.type === 'pointerup' && !environment.reducedMotion) {
        const heroRect = backCanvas.getBoundingClientRect()
        ripple.x = ((e.clientX - heroRect.left) / cssW) * gridW
        ripple.y = ((heroRect.bottom - e.clientY) / cssH) * gridH
        ripple.age = 0.001
      }
    }

    const onPointerLeave = () => {
      ptrActive = 0
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerEnd)
    window.addEventListener('pointercancel', onPointerEnd)
    window.addEventListener('blur', finishDrag)
    document.documentElement.addEventListener('pointerleave', onPointerLeave)

    let frameId = 0
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) * 0.001)
      lastTs = now
      if (!configRef.current.paused) {
        simTime += dt * configRef.current.speed
      }
      if (ripple.age > 0) {
        ripple.age += dt * 0.85
        if (ripple.age >= 1.0) ripple.age = -1
      }
      drawScene(now)
      frameId = requestAnimationFrame(loop)
    }
    if (!environment.reducedMotion) frameId = requestAnimationFrame(loop)

    const unsubscribe = subscribeResponsive(next => {
      const previous = environment
      environment = next
      if (next.width !== previous.width || next.devicePixelRatio !== previous.devicePixelRatio) resize()
      if (next.reducedMotion === previous.reducedMotion) return
      if (next.reducedMotion) {
        cancelAnimationFrame(frameId)
        finishDrag()
        returnFrom = undefined
        ptrActive = 0
        ripple.age = -1
        targetYaw = yaw
        targetPitch = pitch
        drawScene()
      } else {
        lastTs = performance.now()
        returnAt = Math.max(returnAt, lastTs)
        frameId = requestAnimationFrame(loop)
      }
    })

    return () => {
      unsubscribe()
      cancelAnimationFrame(frameId)
      observer.disconnect()
      resetViewRef.current = null
      redrawRef.current = null
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerEnd)
      window.removeEventListener('pointercancel', onPointerEnd)
      window.removeEventListener('blur', finishDrag)
      document.documentElement.removeEventListener('pointerleave', onPointerLeave)
      disposePipeline(glBack, backPipe)
      disposePipeline(glFront, frontPipe)
    }
  }, [backCanvasRef, frontCanvasRef, hostRef, telemetryRef])
}
