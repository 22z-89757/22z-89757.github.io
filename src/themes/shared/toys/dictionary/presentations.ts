import type { ComponentType } from 'react'
import type { Presentation } from '../../../../core/toys/dictionarySchema'

export type Values = Record<string, number | string | boolean>
export type ViewProps = {
  demo: Presentation
  state: Values
  save: (state: Values) => void
  fail: () => void
  visible: boolean
  reducedMotion: boolean
}

type ViewModule = { default: ComponentType<ViewProps> }
type Loader = () => Promise<ViewModule>
const interactions = import.meta.glob<ViewModule>('./interactions/*.tsx')

export const presentations = {
  effect: { label: '实时演示', load: () => import('./EffectView') },
  image: { label: '查看图片', load: () => import('./ImageView') },
  compare: { label: '双图对照', load: () => import('./ImageView') },
  audio: { label: '试听', load: () => import('./MediaView') },
  video: { label: '观看视频', load: () => import('./MediaView') },
  interactive: { label: '交互演示', load: (demo: Presentation) => {
    if (demo.kind !== 'interactive') throw Error('配置不匹配')
    const load = interactions['./interactions/' + demo.config.component + '.tsx']
    if (!load) throw Error('未注册交互')
    return load()
  } },
} satisfies Record<Presentation['kind'], { label: string; load: (demo: Presentation) => ReturnType<Loader> }>
