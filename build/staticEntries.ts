import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import type { ContentFiles } from '../src/core/content/types.ts'
import { validateContent } from '../src/core/content/validate.ts'
import { toys } from '../src/core/toys/toys.ts'
import { href, items } from '../src/core/navigation/routes.ts'

function entryFiles(posts: readonly { id: string }[]) {
  const routes = [
    ...items.filter(item => item.id !== 'home').map(item => item.path),
    ...posts.map(post => href({ kind: 'post', slug: post.id })),
    ...toys.map(toy => href({ kind: 'toy', slug: toy.id })),
  ]
  const paths = new Set(['index.html', '404.html'])
  for (const route of routes) {
    const path = route.slice(1) + '/index.html'
    if (paths.has(path)) throw new Error(`静态入口冲突：${path}`)
    paths.add(path)
  }
  return paths
}

// 直接复用 Vite 处理完资源路径的入口。主题、内容和脚本仍然共享。
export function staticEntries(files: ContentFiles): Plugin {
  let paths: Set<string>
  let publicDir: string
  return {
    name: 'site-static-entries',
    configResolved(config) {
      publicDir = config.publicDir
    },
    buildStart() {
      paths = entryFiles(validateContent(files).posts)
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const html = bundle['index.html']
        if (!html || html.type !== 'asset') this.error('缺少构建入口 index.html')
        for (const fileName of paths) {
          if ((publicDir && existsSync(join(publicDir, fileName))) || (fileName !== 'index.html' && bundle[fileName])) {
            this.error(`静态入口冲突：${fileName}`)
          }
          if (fileName === 'index.html') continue
          this.emitFile({ type: 'asset', fileName, source: html.source })
        }
      },
    },
  }
}
