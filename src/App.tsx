import ThemeHost from './core/ThemeHost'
import { createRegistry, type Page } from './core/themes'
import Preview from './dev/Preview'
import DefaultTheme from './themes/default'

const home: Page = {
  kind: 'home',
  name: '22z-89757',
  status: '个人网站正在建设中',
  githubUrl: 'https://github.com/22z-89757',
}
const registry = createRegistry(
  { id: 'default', label: '默认', Root: DefaultTheme },
  import.meta.env.DEV
    ? [{ id: 'reader', label: '阅读', load: () => import('./themes/reader') }]
    : [],
)

export default function App() {
  if (import.meta.env.DEV) return <Preview registry={registry} home={home} />
  return <ThemeHost registry={registry} page={home} />
}
