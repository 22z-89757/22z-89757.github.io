import ThemeHost from './core/ThemeHost'
import { createContentDatabase } from './core/content/database'
import { contentFiles } from './core/content/source'
import { validateContent, withExamples } from './core/content/validate'
import { createRegistry, type Page } from './core/themes'
import { ContentContext } from './core/useContent'
import Preview from './dev/Preview'
import DefaultTheme from './themes/default'

const content = validateContent(contentFiles)
const db = createContentDatabase(import.meta.env.DEV
  ? withExamples(content, (await import('./dev/examples.json')).default)
  : content)
const home: Page = { kind: 'home', ...db.site }
const registry = createRegistry(
  { id: 'default', label: '默认', Root: DefaultTheme },
  [{ id: 'antigravity', label: '星点', load: () => import('./themes/antigravity') }],
)

export default function App() {
  return (
    <ContentContext.Provider value={db}>
      {import.meta.env.DEV
        ? <Preview registry={registry} home={home} />
        : <ThemeHost registry={registry} page={home} />}
    </ContentContext.Provider>
  )
}
