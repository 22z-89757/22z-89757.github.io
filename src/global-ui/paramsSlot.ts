import { createContext, useContext } from 'react'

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
