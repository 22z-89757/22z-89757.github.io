import type { Effect } from '../../../../core/toys/effects'
import type { Renderer } from './Stage'
import fragment from './light.frag?raw'

export function create(canvas: HTMLCanvasElement, effect: Effect): Renderer {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
  if (!gl) throw Error('WebGL 不可用')
  const program = gl.createProgram()
  const buffer = gl.createBuffer()
  const dispose = () => {
    gl.useProgram(null)
    gl.deleteBuffer(buffer)
    gl.deleteProgram(program)
  }
  const attach = (type: number, source: string) => {
    const shader = gl.createShader(type)
    if (!shader) throw Error('无法创建着色器')
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  try {
    attach(gl.VERTEX_SHADER, 'attribute vec2 pos; void main(){gl_Position=vec4(pos,0.,1.);}')
    attach(gl.FRAGMENT_SHADER, fragment)
    gl.linkProgram(program)
    if (!buffer || !gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) ?? '着色器链接失败')
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const pos = gl.getAttribLocation(program, 'pos')
    gl.enableVertexAttribArray(pos)
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
    const size = gl.getUniformLocation(program, 'size')
    const strength = gl.getUniformLocation(program, 'strength')
    const material = gl.getUniformLocation(program, 'material')
    return {
      draw(amount) {
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.uniform2f(size, canvas.width, canvas.height)
        gl.uniform2f(strength, effect === 'ambient-occlusion' ? amount / 100 : .8,
          effect === 'cast-shadow' ? amount / 100 : .9)
        // 负值保留原有球体和台阶场景。零值表示材质演示的对照状态。
        gl.uniform2f(material, effect === 'rim-light' ? amount / 100 : -1,
          effect === 'roughness' ? amount / 100 : -1)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        if (gl.getError() !== gl.NO_ERROR) throw Error('绘制中断')
        return false
      },
      dispose,
    }
  } catch (error) {
    dispose()
    throw error
  }
}
