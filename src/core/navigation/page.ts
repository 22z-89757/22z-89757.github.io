import type { ContentDatabase } from '../content/database.ts'
import type { Items } from '../content/types.ts'
import { items, matchPath, type Section } from './routes.ts'

export type Page = Readonly<
  | ({ kind: 'home' } & ContentDatabase['site'])
  | { kind: 'blog'; posts: readonly Items['posts'][] }
  | { kind: 'post'; slug: string; title: string; body: string }
  | { kind: 'works'; projects: readonly Items['projects'][] }
  | { kind: 'lab' }
  | ({ kind: 'about' } & ContentDatabase['site'])
  | { kind: 'not-found' }
>

export function resolvePage(pathname: string, db: ContentDatabase): Page {
  const target = matchPath(pathname)
  if (!target) return { kind: 'not-found' }

  switch (target.kind) {
    case 'home':
    case 'about':
      return { kind: target.kind, ...db.site }
    case 'blog':
      return { kind: 'blog', posts: db.list('posts') }
    case 'works':
      return { kind: 'works', projects: db.list('projects') }
    case 'lab':
      return { kind: 'lab' }
    case 'post': {
      const post = db.get('posts', target.slug)
      return post
        ? { kind: 'post', slug: post.id, title: post.title, body: post.body }
        : { kind: 'not-found' }
    }
  }
}

export function activeSection(page: Page): Section | null {
  if (page.kind === 'not-found') return null
  return page.kind === 'post' ? 'blog' : page.kind
}

export function pageTitle(page: Page) {
  if (page.kind === 'not-found') return '未找到页面'
  if (page.kind === 'post') return page.title
  return items.find(item => item.id === page.kind)!.label
}
