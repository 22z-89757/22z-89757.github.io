import { useCallback, useRef, useState } from 'react'
import {
  clearThemeParams,
  loadThemeParams,
  saveThemeParams,
  type ThemeParamsSanitizer,
} from './themeParams'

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
