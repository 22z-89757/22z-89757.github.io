import { createContext, useContext } from 'react'
import type { Page } from './page'
import type { Destination, Section, href, items } from './routes'

type Navigation = {
  page: Page
  items: typeof items
  activeId: Section | null
  href: typeof href
  navigate: (target: Destination) => void
}

export const NavigationContext = createContext<Navigation | null>(null)

export function useNavigation() {
  const navigation = useContext(NavigationContext)
  if (!navigation) throw new Error('useNavigation 需要在 NavigationProvider 中使用')
  return navigation
}
