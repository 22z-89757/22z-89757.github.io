import { createContext, useCallback, useContext, useRef, useState } from 'react'
import {
  clearThemeParams,
  loadThemeParams,
  saveThemeParams,
  type ThemeParamsSanitizer,
} from './themeParams'

export type ThemeParamsAppearance = 'dark' | 'light'

export type ThemeParamsRegistration = Readonly<{
  token: symbol
  title: string
  appearance: ThemeParamsAppearance
}>

export type ThemeParamsSlotContextValue = Readonly<{
  register: (entry: ThemeParamsRegistration) => void
  unregister: (token: symbol) => void
  isOpen: boolean
  headerActionsHost: HTMLDivElement | null
  bodyHost: HTMLDivElement | null
}>

export const ThemeParamsSlotContext = createContext<ThemeParamsSlotContextValue | null>(null)

export function useThemeParamsSlotContext() {
  return useContext(ThemeParamsSlotContext)
}

export function useThemeParamsState<T extends Record<string, unknown>>(
  themeId: string,
  defaults: T,
  sanitize: ThemeParamsSanitizer<T>,
) {
  const defaultsRef = useRef(defaults)

  const [params, setParamsState] = useState<T>(() =>
    loadThemeParams(themeId, defaults, sanitize),
  )

  const updateParam = useCallback(
    <K extends keyof T>(key: K, value: T[K]) => {
      setParamsState(prev => {
        const next = { ...prev, [key]: value }
        saveThemeParams(themeId, next)
        return next
      })
    },
    [themeId],
  )

  const reset = useCallback(() => {
    const fresh = { ...defaultsRef.current }
    clearThemeParams(themeId)
    setParamsState(fresh)
  }, [themeId])

  return { params, updateParam, reset }
}
