export type ToyMeta = Readonly<{
  id: string
  title: string
  summary: string
  tag: string
}>

export const toys: readonly ToyMeta[] = [
  {
    id: 'game-dev-dictionary',
    title: '一个词典',
    summary: '收集一些专业术语和它们的含义',
    tag: 'Dictionary',
  },
  {
    id: 'glyph-orbit-sphere',
    title: '字符星尘球壳',
    summary: '纯 2D Canvas 3D 球壳投影，以倾斜地轴做星球式自转，保留抽象符号与星尘层次，支持拖拽观察与滚轮缩放。',
    tag: 'Canvas 2D',
  },
]

export function findToy(slug: string): ToyMeta | undefined {
  return toys.find(item => item.id === slug)
}
