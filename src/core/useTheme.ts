import { createContext, useContext } from 'react'
import type { ThemeOption } from './themes'

export type ThemeControls = {
  options: readonly ThemeOption[]
  activeId: string
  pendingId?: string
  failedId?: string
  switchTo: (id: string) => void
}

export const ThemeContext = createContext<ThemeControls | null>(null)

export function useTheme() {
  const controls = useContext(ThemeContext)
  if (!controls) throw new Error('useTheme 需要在 ThemeHost 中使用')
  return controls
}
