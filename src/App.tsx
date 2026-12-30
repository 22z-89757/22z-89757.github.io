import ThemeHost from './core/ThemeHost'
import GlobalUI from './global-ui/GlobalUI'
import { createContentDatabase } from './core/content/database'
import { contentFiles } from './core/content/source'
import { validateContent, withExamples } from './core/content/validate'
import NavigationProvider from './core/navigation/NavigationProvider'
import { useNavigation } from './core/navigation/useNavigation'
import { createRegistry } from './core/themes'
import { ContentContext } from './core/useContent'
import DitherPlanetTheme from './themes/dither-planet'

const content = validateContent(contentFiles)
const db = createContentDatabase(import.meta.env.DEV
  ? withExamples(content, (await import('./dev/examples.json')).default)
  : content)
const registry = createRegistry(
  { id: 'dither-planet', label: '像素', Root: DitherPlanetTheme },
  [{ id: 'antigravity', label: '星点', load: () => import('./themes/antigravity') }],
)

function Site() {
  const { page } = useNavigation()
  return <ThemeHost registry={registry} page={page} layout={GlobalUI} />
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
