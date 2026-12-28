import { Component, useEffect, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createSwitcher, type ActiveTheme } from './switcher'
import type { Page, ThemeRegistry } from './themes'
import { ThemeContext, useTheme } from './useTheme'
import styles from './ThemeHost.module.css'

class ThemeBoundary extends Component<{
  children: ReactNode
  onFailure: () => void
}> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFailure()
  }

  render() {
    return this.state.failed
      ? <p role="alert" className={styles.fatal}>界面暂时无法显示，请刷新页面重试。</p>
      : this.props.children
  }
}

// 在错误边界内确认挂载，渲染失败的组件不会执行此处的 effect。
function ThemeView({ active, page, mounted }: {
  active: ActiveTheme
  page: Page
  mounted: (active: ActiveTheme) => void
}) {
  useLayoutEffect(() => mounted(active), [active, mounted])
  return (
    <div className={styles.page} data-page-kind={page.kind}>
      <active.Root page={page} />
    </div>
  )
}

function ThemePicker() {
  const { options, activeId, pendingId, switchTo } = useTheme()
  return (
    <div className={styles.picker} role="group" aria-label="切换界面">
      {options.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={activeId === id}
          aria-busy={pendingId === id}
          onClick={() => switchTo(id)}
        >
          {label}
        </button>
      ))}
      <span role="status" className="sr-only">{pendingId && '正在加载界面'}</span>
    </div>
  )
}

type HostProps = {
  registry: ThemeRegistry
  page: Page
  children?: ReactNode
}

export default function ThemeHost({ registry, page, children }: HostProps) {
  const [switcher] = useState(() => createSwitcher(registry))
  const { active, pendingId, failedId } = useSyncExternalStore(switcher.subscribe, switcher.getSnapshot)
  const controls = { options: registry.options, activeId: active.id, pendingId, switchTo: switcher.switchTo }

  useEffect(() => { void switcher.restore() }, [switcher])

  return (
    <ThemeContext.Provider value={controls}>
      {registry.options.length > 1 && (
        <header className={styles.toolbar}>
          {children}
          <ThemePicker />
        </header>
      )}
      {failedId && (
        <div role="alert" className={styles.alert}>
          界面加载失败
          <button type="button" onClick={() => switcher.switchTo(failedId)}>重试</button>
        </div>
      )}
      <ThemeBoundary key={active.id} onFailure={() => switcher.renderFailed(active.id)}>
        <ThemeView active={active} page={page} mounted={switcher.mounted} />
      </ThemeBoundary>
    </ThemeContext.Provider>
  )
}
