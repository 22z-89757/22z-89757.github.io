import { useLayoutEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  useThemeSwitcherSlotContext,
  type ThemeSwitcherAppearance,
  type ThemeTriggerRenderProps,
} from './triggerSlot'

type ThemeTriggerSlotProps = {
  appearance?: ThemeSwitcherAppearance
  children: (props: ThemeTriggerRenderProps) => ReactNode
}

export default function ThemeTriggerSlot({
  appearance = 'dark',
  children,
}: ThemeTriggerSlotProps) {
  const slot = useThemeSwitcherSlotContext()
  const register = slot?.register
  const unregister = slot?.unregister
  const [token] = useState(() => Symbol('theme-trigger-slot'))

  useLayoutEffect(() => {
    if (!register) return
    register({ token, appearance })
  }, [register, token, appearance])

  useLayoutEffect(() => {
    if (!unregister) return
    return () => unregister(token)
  }, [unregister, token])

  if (!slot || !slot.triggerHost) return null

  return createPortal(children(slot.renderProps), slot.triggerHost)
}
