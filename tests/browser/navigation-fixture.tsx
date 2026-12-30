import { createRoot } from 'react-dom/client'
import { createContentDatabase } from '../../src/core/content/database'
import { contentFiles } from '../../src/core/content/source'
import { validateContent, withExamples } from '../../src/core/content/validate'
import { ContentContext } from '../../src/core/useContent'
import NavigationProvider from '../../src/core/navigation/NavigationProvider'
import SiteLink from '../../src/core/navigation/SiteLink'
import { useNavigation } from '../../src/core/navigation/useNavigation'
import { HomeLinks, ReturnLink } from '../../src/themes/shared/Navigation'
import ThemeHost from '../../src/core/ThemeHost'
import GlobalUI from '../../src/global-ui/GlobalUI'
import { createRegistry } from '../../src/core/themes'
import examples from '../../src/dev/examples.json'

const db = createContentDatabase(withExamples(validateContent(contentFiles), examples))

export function Example() {
  const { activeId, navigate, page } = useNavigation()
  return (
    <main tabIndex={-1} style={{ paddingTop: 'var(--page-start)' }}>
      <output>{activeId}</output>
      {page.kind === 'home' ? <HomeLinks /> : <ReturnLink />}
      <button onClick={() => navigate({ kind: 'works' })}>图标</button>
      <SiteLink to={{ kind: 'works' }}>链接</SiteLink>
      <SiteLink to={{ kind: 'post', slug: 'afterglow' }}>直达文章</SiteLink>
      <SiteLink to={{ kind: 'toys' }} download>下载</SiteLink>
      <SiteLink to={{ kind: 'toys' }} target="_blank">新窗口</SiteLink>
      <a href="https://example.org/">外链</a>
      <a href="#detail">锚点</a>
      <div id="detail">详情</div>
    </main>
  )
}

const registry = createRegistry({ id: 'single', label: '测试', Root: Example })

function SingleTheme() {
  const { page } = useNavigation()
  return <ThemeHost registry={registry} page={page} layout={GlobalUI} />
}

createRoot(document.getElementById('root')!).render(
  <ContentContext.Provider value={db}>
    <NavigationProvider><SingleTheme /></NavigationProvider>
  </ContentContext.Provider>,
)
