import { useLayoutEffect, useRef } from 'react'
import { useTheme } from '../core/useTheme'
import styles from './GlobalUI.module.css'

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

export default function ThemeToolbar() {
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
