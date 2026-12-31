import type { Effect } from '../../../../core/toys/effects'
import type { Renderer } from './Stage'

type Point = [number, number]
type Color = [number, number, number]

// 固定山脊与树木位置，调参时只改变空气或镜头遮罩。
const ridges: Point[][] = [
  [[0,142],[116,83],[228,151],[293,112],[441,214],[590,137],[682,166],[804,68],[960,128]],
  [[0,167],[178,131],[298,208],[386,195],[475,250],[658,203],[776,144],[960,186]],
  [[0,186],[153,236],[278,216],[418,282],[552,261],[648,233],[826,246],[960,190]],
  [[0,252],[132,232],[229,271],[363,309],[540,348],[734,291],[883,256],[960,222]],
  [[0,270],[124,306],[238,317],[393,388],[543,374],[701,330],[833,309],[960,291]],
  [[0,332],[73,316],[154,351],[289,399],[460,450],[653,403],[769,372],[894,335],[960,346]],
]

function height(points: Point[], x: number) {
  const i = points.findIndex(p => p[0] > x)
  if (i < 0) return points[points.length - 1][1]
  const [a, y] = points[i - 1]
  const [b, z] = points[i]
  return y + (z - y) * (x - a) / (b - a)
}

export function create(canvas: HTMLCanvasElement, effect: Effect): Renderer {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Canvas 2D 不可用')

  const pine = (x: number, y: number, h: number) => {
    ctx.fillRect(x - h * .022, y - h * .4, h * .044, h * .4 + 4)
    ctx.beginPath()
    for (let i = 0; i < 5; i++) {
      const tip = y - h + i * h * .125
      const width = h * (.086 + i * .026)
      ctx.moveTo(x, tip)
      ctx.lineTo(x + width, tip + h * .35)
      ctx.lineTo(x - width, tip + h * .35)
      ctx.closePath()
    }
    ctx.fill()
  }

  const draw: Renderer['draw'] = amount => {
    ctx.setTransform(canvas.width / 960, 0, 0, canvas.height / 432, 0, 0)
    const sky = ctx.createLinearGradient(0, 0, 0, 300)
    sky.addColorStop(0, '#716293')
    sky.addColorStop(.4, '#f29b87')
    sky.addColorStop(.78, '#ffda9c')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 960, 432)
    const glow = ctx.createRadialGradient(466, 147, 47, 466, 147, 250)
    glow.addColorStop(0, '#ffe6aa99')
    glow.addColorStop(1, '#ffe6aa00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 960, 432)
    ctx.beginPath()
    ctx.arc(466, 147, 48, 0, Math.PI * 2)
    ctx.fillStyle = '#fff5c9'
    ctx.fill()
    for (const [x, y, w] of [[49,83,144],[95,92,166],[656,61,113],[698,52,170],[493,132,85]]) {
      ctx.fillStyle = '#ffdebc77'
      ctx.fillRect(x, y, w, 3)
    }

    const haze = effect === 'atmospheric-perspective' ? amount / 100 : .73
    const air = [255, 195, 153]
    const terrain: Color[] = [[93,74,113],[79,65,103],[62,55,89],[47,47,78],[34,37,65],[18,22,44]]
    ridges.forEach((points, layer) => {
      const distance = (ridges.length - 1 - layer) / (ridges.length - 1)
      const mix = 1 - Math.exp(-2.65 * haze * distance ** 1.6)
      const color = terrain[layer].map((v, i) => Math.round(v + (air[i] - v) * mix))
      ctx.fillStyle = 'rgb(' + color.join(',') + ')'
      const ground = (x: number) => height(points, x) + Math.sin(.057*x + layer)*4 + Math.sin(.207*x)*1.8
      ctx.beginPath()
      ctx.moveTo(0, 432)
      for (let x = 0; x <= 960; x += 3) ctx.lineTo(x, ground(x))
      ctx.lineTo(960, 432)
      ctx.fill()
      if (layer >= 2) {
        for (let x = 0; x <= 960; x += 3 + layer) {
          const h = (layer - 1) * (8 + 4 * Math.sin(45*x) + 3 * Math.sin(x))
          pine(x, ground(x), h)
        }
      }
      if (layer === 4) {
        // 山脊上的瞭望塔
        const y = ground(734)
        ctx.fillRect(716, y - 85, 36, 100)
        ctx.fillRect(705, y - 91, 58, 7)
        ctx.fillRect(711, y - 110, 46, 20)
        ctx.beginPath()
        ctx.moveTo(698, y - 109)
        ctx.lineTo(734, y - 130)
        ctx.lineTo(770, y - 109)
        ctx.fill()
        ctx.fillRect(733, y - 148, 2, 26)
        ctx.fillStyle = '#ffca83'
        for (let i = 0; i < 3; i++) ctx.fillRect(716 + 13*i, y - 106, 10, 11)
      }
    })
    for (const [x,h] of [[0,163],[60,191],[105,139],[166,102],[212,70],[786,104],[851,120],[925,211],[960,130]]) {
      pine(x, height(ridges[5], x) + 10, h)
    }
    if (effect === 'vignette') {
      ctx.save()
      ctx.translate(480, 216)
      ctx.scale(480, 216)
      const mask = ctx.createRadialGradient(0, 0, .32, 0, 0, 1.4)
      mask.addColorStop(0, 'transparent')
      mask.addColorStop(1, '#020312')
      ctx.globalAlpha = amount / 100
      ctx.fillStyle = mask
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
    return false
  }
  return { draw }
}
