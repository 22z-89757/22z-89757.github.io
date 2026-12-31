import type { Effect } from '../../../../core/toys/effects'
import type { Renderer } from './Stage'
import { feedback, pose } from './timeline'

export function create(canvas: HTMLCanvasElement, effect: Effect): Renderer {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Canvas 2D 不可用')
  const rect = (x: number, y: number, w: number, h: number, color: string | CanvasGradient, r = 0) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }

  const draw: Renderer['draw'] = (amount, elapsed) => {
    const windup = effect === 'anticipation' ? amount : 150
    const stop = effect === 'hit-stop' ? amount : 50
    const impact = windup + 125
    const still = effect === 'anticipation' ? windup : effect === 'hit-stop' ? impact + 80 : impact
    const time = elapsed ?? still
    const { sword, target, force, finished } = pose(time, windup, stop)
    const { x, y, flash } = feedback(time - impact, amount)
    ctx.setTransform(canvas.width / 960, 0, 0, canvas.height / 432, 0, 0)
    ctx.save()
    if (effect === 'camera-shake') ctx.translate(x, y)
    const sky = ctx.createLinearGradient(0, 0, 0, 420)
    sky.addColorStop(0, '#32295b')
    sky.addColorStop(1, '#bc84a1')
    rect(-24, -16, 1008, 464, sky)
    rect(668, 50, 120, 120, '#ffda99', 60)
    for (let i = -1; i < 12; i++) {
      const y = 180 + 56 * Math.sin(i * 2)
      rect(i * 85, y, 88, 300, '#564676')
      rect(i * 85 + 20, y + 20, 9, 22, '#ffbc87')
    }
    rect(-24, 336, 1008, 112, '#221e39')
    rect(-24, 336, 1008, 8, '#ffc38d')
    for (let i = -80; i <= 960; i += 80) rect(i, 350, 74, 4, '#51416a')

    ctx.save()
    ctx.translate(586, 337)
    ctx.rotate(target)
    const targetColor = (r: number, g: number, b: number) => {
      const tint = effect === 'hit-flash' ? flash : 0
      return 'rgb(' + [r, g, b].map(v => Math.round(v + (255 - v) * tint)).join(',') + ')'
    }
    rect(-32, -182, 64, 182, targetColor(173, 88, 59), 9)
    rect(-24, -180, 10, 177, targetColor(223, 139, 81))
    for (const band of [-158, -51]) rect(-37, band, 74, 19, targetColor(72, 48, 71), 5)
    ctx.restore()

    rect(309, 273, 34, 64, '#191831', 9)
    rect(367, 273, 34, 64, '#191831', 9)
    rect(306, 197, 97, 105, '#262447', 24)
    rect(295, 129, 115, 98, '#181933', 38)
    rect(351, 164, 59, 32, '#534578', 14)
    rect(383, 171, 9, 17, '#6bffeb', 4)
    rect(210, 216, 131, 19, '#ed574f', 8)
    rect(288, 207, 128, 25, '#ff815b', 10)
    ctx.save()
    ctx.translate(402, 235)
    ctx.rotate(sword)
    rect(-22, -9, 84, 18, '#41273c')
    rect(49, -32, 13, 64, '#ffc469', 5)
    rect(62, -12, 110, 24, '#aff5ff', 5)
    rect(62, -11, 110, 8, 'white')
    ctx.restore()
    if (force > 0) {
      ctx.save()
      ctx.translate(566, 235)
      for (let i = 0; i < 10; i++) {
        ctx.rotate(Math.PI / 5)
        rect(12 + 90 * (1 - force), -3, 52 * force, 6, '#fff1a2')
      }
      ctx.restore()
    }
    ctx.restore()
    if (effect === 'camera-shake') {
      // 取景框位于镜头变换之外，提供稳定的观察基准。
      for (const left of [24, 936]) {
        for (const top of [24, 408]) {
          rect(left, top, left < 480 ? 42 : -42, 4, '#fff6da')
          rect(left, top, 4, top < 216 ? 32 : -28, '#fff6da')
        }
      }
    }
    return elapsed !== null && !finished
  }
  return { draw }
}
