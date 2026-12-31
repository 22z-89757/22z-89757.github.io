import { createContext, useContext, type ButtonHTMLAttributes } from 'react'

export type ThemeSwitcherAppearance = 'dark' | 'light'

export type ThemeTriggerRegistration = Readonly<{
  token: symbol
  appearance: ThemeSwitcherAppearance
}>

export type ThemeTriggerButtonProps = Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'type' | 'aria-label' | 'aria-haspopup' | 'aria-expanded' | 'aria-controls' | 'aria-busy' | 'onClick'
>

export type ThemeTriggerRenderProps = Readonly<{
  buttonProps: ThemeTriggerButtonProps
  activeLabel: string
  isOpen: boolean
  isPending: boolean
}>

export type ThemeSwitcherSlotContextValue = Readonly<{
  register: (entry: ThemeTriggerRegistration) => void
  unregister: (token: symbol) => void
  triggerHost: HTMLDivElement | null
  renderProps: ThemeTriggerRenderProps
}>

export const ThemeSwitcherSlotContext = createContext<ThemeSwitcherSlotContextValue | null>(null)

export function useThemeSwitcherSlotContext() {
  return useContext(ThemeSwitcherSlotContext)
}
