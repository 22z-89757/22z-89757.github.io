import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { useContent } from '../useContent'
import { activeSection, pageTitle, resolvePage } from './page'
import { href, items, type Destination } from './routes'
import { NavigationContext } from './useNavigation'

type Visit = { url: URL; action: 'initial' | 'push' | 'history' }

function scrollToAnchor(hash: string) {
  if (!hash) return
  try {
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  } catch {
    // 无效片段不影响页面内容。
  }
}

export default function NavigationProvider({ children }: { children: ReactNode }) {
  const db = useContent()
  const [visit, setVisit] = useState<Visit>(() => ({ url: new URL(location.href), action: 'initial' }))
  const page = resolvePage(visit.url.pathname, db)
  const title = `${pageTitle(page)} · ${db.site.name}`

  useEffect(() => {
    function sync() {
      const url = new URL(location.href)
      setVisit(previous => previous.url.href === url.href ? previous : { url, action: 'history' })
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  function navigate(target: Destination) {
    const url = new URL(href(target), location.origin)
    if (url.href === location.href) return
    history.pushState(null, '', url)
    setVisit({ url, action: 'push' })
  }

  useLayoutEffect(() => {
    document.title = title
    if (visit.action === 'push') {
      document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
    // 历史跳转和页内锚点沿用浏览器的滚动恢复，首次打开时正文刚挂载。
    if (visit.action === 'initial') scrollToAnchor(visit.url.hash)
  }, [visit, title])

  return (
    <NavigationContext.Provider value={{ page, items, activeId: activeSection(page), href, navigate }}>
      {children}
    </NavigationContext.Provider>
  )
}
