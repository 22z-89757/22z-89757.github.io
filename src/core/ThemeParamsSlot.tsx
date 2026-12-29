import { useLayoutEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  useThemeParamsSlotContext,
  type ThemeParamsAppearance,
} from './useThemeParams'

type ThemeParamsSlotProps = {
  title: string
  appearance?: ThemeParamsAppearance
  actions?: ReactNode
  children: ReactNode
}

export default function ThemeParamsSlot({
  title,
  appearance = 'dark',
  actions,
  children,
}: ThemeParamsSlotProps) {
  const slot = useThemeParamsSlotContext()
  const register = slot?.register
  const unregister = slot?.unregister
  const [token] = useState(() => Symbol('theme-params-slot'))

  useLayoutEffect(() => {
    if (!register) return
    register({ token, title, appearance })
  }, [register, token, title, appearance])

  useLayoutEffect(() => {
    if (!unregister) return
    return () => unregister(token)
  }, [unregister, token])

  if (!slot || !slot.isOpen) return null

  return (
    <>
      {actions && slot.headerActionsHost ? createPortal(actions, slot.headerActionsHost) : null}
      {slot.bodyHost ? createPortal(children, slot.bodyHost) : null}
    </>
  )
}
