import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ThemeParamsSlotContext, type ThemeParamsRegistration } from './paramsSlot'
import styles from './GlobalUI.module.css'

type Props = {
  scope: string
  children: ReactNode
}

export default function ThemeParamsLayer({ scope, children }: Props) {
  const [paramsSlot, setParamsSlot] = useState<ThemeParamsRegistration | null>(null)
  const [openScope, setOpenScope] = useState<string | null>(null)
  const [headerActionsHost, setHeaderActionsHost] = useState<HTMLDivElement | null>(null)
  const [bodyHost, setBodyHost] = useState<HTMLDivElement | null>(null)
  const paramsDockRef = useRef<HTMLElement>(null)

  const paramsOpen = paramsSlot !== null && openScope === scope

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
    <ThemeParamsSlotContext.Provider value={slotContext}>
      {children}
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
            onClick={() => setOpenScope(current => (current === scope ? null : scope))}
          >
            <svg
              className={styles.paramsGear}
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            >
              <path d="M10 1.5h4l.5 2.6 1.3.55 2.2-1.5L20.85 6l-1.5 2.2.55 1.3 2.6.5v4l-2.6.5-.55 1.3 1.5 2.2L18 20.85l-2.2-1.5-1.3.55-.5 2.6h-4l-.5-2.6-1.3-.55-2.2 1.5L3.15 18l1.5-2.2-.55-1.3-2.6-.5v-4l2.6-.5.55-1.3L3.15 6 6 3.15l2.2 1.5 1.3-.55Z" />
              <circle cx="12" cy="12" r="3.6" />
            </svg>
            THEME PARAMS
          </button>
        </aside>
      )}
    </ThemeParamsSlotContext.Provider>
  )
}
