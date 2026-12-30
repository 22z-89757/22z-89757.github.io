import {
  Component,
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react'
import { createSwitcher, type ActiveTheme } from './switcher'
import type { Page, ThemeLayoutProps, ThemeRegistry } from './themes'
import { ThemeContext } from './useTheme'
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

type HostProps = {
  registry: ThemeRegistry
  page: Page
  layout: ComponentType<ThemeLayoutProps>
}

export default function ThemeHost({ registry, page, layout: Layout }: HostProps) {
  const [switcher] = useState(() => createSwitcher(registry))
  const { active, pendingId, failedId } = useSyncExternalStore(switcher.subscribe, switcher.getSnapshot)
  const controls = { options: registry.options, activeId: active.id, pendingId, failedId, switchTo: switcher.switchTo }

  useEffect(() => { void switcher.restore() }, [switcher])

  return (
    <ThemeContext.Provider value={controls}>
      {/* 仅场景按主题重新挂载，保留外层布局和控件。 */}
      <Layout pageKind={page.kind}>
        <ThemeBoundary key={active.id} onFailure={() => switcher.renderFailed(active.id)}>
          <ThemeView active={active} page={page} mounted={switcher.mounted} />
        </ThemeBoundary>
      </Layout>
    </ThemeContext.Provider>
  )
}
