import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { createSwitcher, type ActiveTheme } from './switcher'
import type { Page, ThemeRegistry } from './themes'
import { ThemeContext, useTheme } from './useTheme'
import {
  ThemeParamsSlotContext,
  type ThemeParamsRegistration,
} from './useThemeParams'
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
}

function Toolbar() {
  const toolbar = useRef<HTMLElement>(null)
  // 主题选项换行或字号变化时，按实际高度给正文留空。
  useLayoutEffect(() => {
    const bar = toolbar.current!
    const host = bar.parentElement!
    const measure = () => host.style.setProperty('--toolbar-height', `${bar.offsetHeight}px`)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(bar)
    return () => {
      observer.disconnect()
      host.style.removeProperty('--toolbar-height')
    }
  }, [])

  return <header ref={toolbar} className={styles.toolbar}><ThemePicker /></header>
}

export default function ThemeHost({ registry, page }: HostProps) {
  const [switcher] = useState(() => createSwitcher(registry))
  const { active, pendingId, failedId } = useSyncExternalStore(switcher.subscribe, switcher.getSnapshot)
  const controls = { options: registry.options, activeId: active.id, pendingId, switchTo: switcher.switchTo }
  const showPicker = registry.options.length > 1

  const [paramsSlot, setParamsSlot] = useState<ThemeParamsRegistration | null>(null)
  const [openScope, setOpenScope] = useState<string | null>(null)
  const [headerActionsHost, setHeaderActionsHost] = useState<HTMLDivElement | null>(null)
  const [bodyHost, setBodyHost] = useState<HTMLDivElement | null>(null)
  const paramsDockRef = useRef<HTMLElement>(null)

  const currentScope = `${active.id}:${page.kind}`
  const paramsOpen = paramsSlot !== null && openScope === currentScope

  const registerParams = useCallback((entry: ThemeParamsRegistration) => {
    setParamsSlot(prev =>
      prev && prev.token === entry.token && prev.title === entry.title && prev.appearance === entry.appearance
        ? prev
        : entry,
    )
  }, [])

  const unregisterParams = useCallback((token: symbol) => {
    setParamsSlot(prev => (prev && prev.token === token ? null : prev))
    setOpenScope(null)
  }, [])

  useEffect(() => { void switcher.restore() }, [switcher])

  useEffect(() => {
    if (!paramsOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenScope(null)
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target && paramsDockRef.current?.contains(target)) return
      setOpenScope(null)
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [paramsOpen])

  const slotContext = useMemo(
    () => ({
      register: registerParams,
      unregister: unregisterParams,
      isOpen: paramsOpen,
      headerActionsHost,
      bodyHost,
    }),
    [registerParams, unregisterParams, paramsOpen, headerActionsHost, bodyHost],
  )

  return (
    <ThemeContext.Provider value={controls}>
      <ThemeParamsSlotContext.Provider value={slotContext}>
        <div className={styles.host}>
          {showPicker && <Toolbar />}
          {failedId && (
            <div role="alert" className={styles.alert}>
              界面加载失败
              <button type="button" onClick={() => switcher.switchTo(failedId)}>重试</button>
            </div>
          )}
          <ThemeBoundary key={active.id} onFailure={() => switcher.renderFailed(active.id)}>
            <ThemeView active={active} page={page} mounted={switcher.mounted} />
          </ThemeBoundary>
          {paramsSlot && (
            <aside
              ref={paramsDockRef}
              className={styles.paramsDock}
              data-appearance={paramsSlot.appearance}
              aria-label="主题参数"
            >
              {paramsOpen && (
                <div className={styles.paramsPanel}>
                  <div className={styles.paramsHeader}>
                    <span className={styles.paramsTitle}>{paramsSlot.title}</span>
                    <div ref={setHeaderActionsHost} className={styles.paramsActions} />
                  </div>
                  <div ref={setBodyHost} className={styles.paramsBody} />
                </div>
              )}
              <button
                type="button"
                className={styles.paramsToggle}
                aria-expanded={paramsOpen}
                onClick={() => setOpenScope(scope => (scope === currentScope ? null : currentScope))}
              >
                <span aria-hidden="true">⚙</span>
                主题参数
              </button>
            </aside>
          )}
        </div>
      </ThemeParamsSlotContext.Provider>
    </ThemeContext.Provider>
  )
}
