import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useTheme } from '../core/useTheme'
import {
  ThemeSwitcherSlotContext,
  type ThemeTriggerButtonProps,
  type ThemeTriggerRegistration,
} from './triggerSlot'
import styles from './GlobalUI.module.css'

type Props = {
  children: ReactNode
}

export default function ThemeToolbar({ children }: Props) {
  const { options, activeId, pendingId, switchTo } = useTheme()
  const [triggerSlot, setTriggerSlot] = useState<ThemeTriggerRegistration | null>(null)
  const [triggerHost, setTriggerHost] = useState<HTMLDivElement | null>(null)
  const [openAtThemeId, setOpenAtThemeId] = useState<string | null>(null)
  const toolbarRef = useRef<HTMLElement>(null)
  const panelId = useId()

  const hasMultiple = options.length > 1
  const isOpen = hasMultiple && openAtThemeId === activeId
  const appearance = triggerSlot?.appearance ?? 'dark'
  const activeLabel = options.find(option => option.id === activeId)?.label ?? ''

  const registerTrigger = useCallback((entry: ThemeTriggerRegistration) => {
    setTriggerSlot(prev =>
      prev && prev.token === entry.token && prev.appearance === entry.appearance ? prev : entry,
    )
  }, [])

  const unregisterTrigger = useCallback((token: symbol) => {
    setTriggerSlot(prev => (prev && prev.token === token ? null : prev))
  }, [])

  // 主题触发按钮字号或尺寸变化时，按实际高度给正文留空。
  useLayoutEffect(() => {
    if (!hasMultiple) return
    const bar = toolbarRef.current
    const host = bar?.parentElement
    if (!bar || !host) return
    const measure = () => host.style.setProperty('--toolbar-height', `${bar.offsetHeight}px`)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(bar)
    return () => {
      observer.disconnect()
      host.style.removeProperty('--toolbar-height')
    }
  }, [hasMultiple])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpenAtThemeId(null)
      toolbarRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target && toolbarRef.current?.contains(target)) return
      setOpenAtThemeId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [isOpen])

  const toggleOpen = useCallback(() => {
    setOpenAtThemeId(current => (current === activeId ? null : activeId))
  }, [activeId])

  const buttonProps = useMemo<ThemeTriggerButtonProps>(
    () => ({
      type: 'button',
      'aria-label': '切换界面',
      'aria-haspopup': 'dialog',
      'aria-expanded': isOpen,
      'aria-controls': panelId,
      'aria-busy': Boolean(pendingId),
      onClick: toggleOpen,
    }),
    [isOpen, panelId, pendingId, toggleOpen],
  )

  const slotContext = useMemo(
    () => (hasMultiple
      ? {
          register: registerTrigger,
          unregister: unregisterTrigger,
          triggerHost,
          renderProps: {
            buttonProps,
            activeLabel,
            isOpen,
            isPending: Boolean(pendingId),
          },
        }
      : null),
    [hasMultiple, registerTrigger, unregisterTrigger, triggerHost, buttonProps, activeLabel, isOpen, pendingId],
  )

  return (
    <ThemeSwitcherSlotContext.Provider value={slotContext}>
      {hasMultiple && (
        <header
          ref={toolbarRef}
          className={styles.toolbar}
          data-appearance={appearance}
          data-active-theme={activeId}
        >
          <div
            ref={setTriggerHost}
            className={styles.triggerHost}
            hidden={!triggerSlot}
          />
          {!triggerSlot && (
            <button {...buttonProps} className={styles.defaultTrigger}>
              <svg
                className={styles.defaultTriggerIcon}
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              >
                <rect x="2.2" y="2.2" width="4.6" height="4.6" rx="1" />
                <rect x="9.2" y="2.2" width="4.6" height="4.6" rx="1" />
                <rect x="2.2" y="9.2" width="4.6" height="4.6" rx="1" />
                <rect x="9.2" y="9.2" width="4.6" height="4.6" rx="1" />
              </svg>
              <span>{activeLabel}</span>
            </button>
          )}

          {isOpen && (
            <div
              id={panelId}
              role="dialog"
              aria-label="切换界面"
              className={styles.switcherPopover}
            >
              <div className={styles.switcherHeader}>
                <span className={styles.switcherTitle}>THEME</span>
                <span className={styles.switcherMeta}>{options.length} 款界面</span>
              </div>
              <div className={styles.switcherList} role="group" aria-label="切换界面">
                {options.map(({ id, label }, index) => {
                  const isActive = activeId === id
                  const isBusy = pendingId === id
                  return (
                    <button
                      key={id}
                      type="button"
                      className={styles.optionBtn}
                      aria-pressed={isActive}
                      aria-busy={isBusy}
                      onClick={() => {
                        if (isActive && !pendingId) {
                          setOpenAtThemeId(null)
                          return
                        }
                        switchTo(id)
                      }}
                    >
                      <span className={styles.optionIndex} aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className={styles.optionLabel}>{label}</span>
                      <span className={styles.optionState} aria-hidden="true">
                        {isBusy ? (
                          <span className={styles.optionSpinner} />
                        ) : isActive ? (
                          <span className={styles.optionDot} />
                        ) : null}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          <span role="status" className="sr-only">{pendingId && '正在加载界面'}</span>
        </header>
      )}
      {children}
    </ThemeSwitcherSlotContext.Provider>
  )
}
