import type { ContentDatabase } from '../content/database.ts'
import type { Items } from '../content/types.ts'
import { findToy, toys, type ToyMeta } from '../toys/toys.ts'
import { items, matchPath, type Section } from './routes.ts'

export type Page = Readonly<
  | ({ kind: 'home' } & ContentDatabase['site'])
  | { kind: 'blog'; posts: readonly Items['posts'][] }
  | { kind: 'post'; slug: string; title: string; body: string }
  | { kind: 'works'; projects: readonly Items['projects'][] }
  | { kind: 'toys'; toys: readonly ToyMeta[] }
  | { kind: 'toy'; toy: ToyMeta }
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
    case 'toys':
      return { kind: 'toys', toys }
    case 'toy': {
      const toy = findToy(target.slug)
      return toy ? { kind: 'toy', toy } : { kind: 'not-found' }
    }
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
  if (page.kind === 'post') return 'blog'
  if (page.kind === 'toy') return 'toys'
  return page.kind
}

export function pageTitle(page: Page) {
  if (page.kind === 'not-found') return '未找到页面'
  if (page.kind === 'post') return page.title
  if (page.kind === 'toy') return page.toy.title
  return items.find(item => item.id === page.kind)!.label
}
