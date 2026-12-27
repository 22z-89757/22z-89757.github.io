import type { ThemeRegistry, ThemeRoot } from './themes'

export type ActiveTheme = Readonly<{ id: string; Root: ThemeRoot }>
type Snapshot = {
  active: ActiveTheme
  pendingId?: string
  failedId?: string
}

const preferenceKey = 'awk-blog.theme'

export function createSwitcher(registry: ThemeRegistry, storage = () => localStorage) {
  const listeners = new Set<() => void>()
  let state: Snapshot = { active: registry.fallback }
  let request = 0
  let committed: ActiveTheme | undefined

  function remember(id: string | null) {
    try {
      if (id === null) storage().removeItem(preferenceKey)
      else storage().setItem(preferenceKey, id)
    } catch {
      // 存储被禁用时，仍保留内存中的选择。
    }
  }

  function publish(next: Snapshot) {
    state = next
    listeners.forEach(listener => listener())
  }

  async function select(id: string, restoring = false) {
    const load = registry.loader(id)
    if (!load || id === state.pendingId) return
    const current = ++request
    const { active } = state
    if (id === active.id) {
      if (state.pendingId && active === registry.fallback) remember(null)
      if (state.pendingId || state.failedId) publish({ active })
      return
    }

    // 动态导入无法撤回。只有最后一次选择能改变显示结果。
    publish({ active, pendingId: id })
    let Root: ThemeRoot
    try {
      Root = (await load()).default
      if (!Root) throw new Error('界面未导出根组件')
    } catch {
      if (request !== current) return
      if (restoring) remember(null)
      publish({ active, failedId: id })
      return
    }
    if (request === current) publish({ active: { id, Root } })
  }

  return {
    switchTo: (id: string) => select(id),
    restore() {
      if (request !== 0) return
      let id
      try {
        id = storage().getItem(preferenceKey)
      } catch {
        return
      }
      if (id === null || id === registry.fallback.id) return
      if (!registry.loader(id)) return remember(null)
      return select(id, true)
    },
    mounted(active: ActiveTheme) {
      // 首屏和故障回退都使用原始 fallback，不能覆盖正在恢复的偏好。
      if (active !== state.active || active === committed || state.pendingId) return
      committed = active
      if (active !== registry.fallback) remember(active.id)
    },
    renderFailed(id: string) {
      if (id !== state.active.id || id === registry.fallback.id) return
      request++
      remember(null)
      publish({ active: registry.fallback, failedId: id })
    },
    getSnapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}
