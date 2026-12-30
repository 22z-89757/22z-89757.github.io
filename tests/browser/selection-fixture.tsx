import { createRoot } from 'react-dom/client'
import ThemeHost from '../../src/core/ThemeHost'
import GlobalUI from '../../src/global-ui/GlobalUI'
import { createRegistry } from '../../src/core/themes'

// 不带任何主题 CSS，验证新增主题只需照常注册。
export function Sample() {
  return (
    <section>
      <h1>Unstyled home</h1>
      <input defaultValue="selectable" />
      <textarea defaultValue="selectable" />
      <div contentEditable suppressContentEditableWarning>selectable</div>
      <code>selectable</code>
      <pre>selectable</pre>
    </section>
  )
}

const registry = createRegistry({ id: 'sample', label: '测试', Root: Sample })
const page = { kind: 'home', name: '测试', status: '', githubUrl: '' } as const

createRoot(document.getElementById('root')!).render(<ThemeHost registry={registry} page={page} layout={GlobalUI} />)
