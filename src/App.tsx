import ThemeHost from './core/ThemeHost'
import { createContentDatabase } from './core/content/database'
import { contentFiles } from './core/content/source'
import { validateContent, withExamples } from './core/content/validate'
import NavigationProvider from './core/navigation/NavigationProvider'
import { useNavigation } from './core/navigation/useNavigation'
import { createRegistry } from './core/themes'
import { ContentContext } from './core/useContent'
import GlyphOrbitTheme from './themes/glyph-orbit'

const content = validateContent(contentFiles)
const db = createContentDatabase(import.meta.env.DEV
  ? withExamples(content, (await import('./dev/examples.json')).default)
  : content)
const registry = createRegistry(
  { id: 'glyph-orbit', label: '字符', Root: GlyphOrbitTheme },
  [{ id: 'antigravity', label: '星点', load: () => import('./themes/antigravity') }],
)

function Site() {
  const { page } = useNavigation()
  return <ThemeHost registry={registry} page={page} />
}

export default function App() {
  return (
    <ContentContext.Provider value={db}>
      <NavigationProvider>
        <Site />
      </NavigationProvider>
    </ContentContext.Provider>
  )
}
