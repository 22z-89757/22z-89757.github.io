import { isContentId } from '../content/validate.ts'

const blogPath = '/blog'

export const items = [
  { id: 'home', label: '首页', path: '/' },
  { id: 'blog', label: '文章', path: blogPath },
  { id: 'works', label: '作品', path: '/works' },
  { id: 'lab', label: '实验室', path: '/lab' },
  { id: 'about', label: '关于', path: '/about' },
] as const

export type Section = typeof items[number]['id']
export type Destination = { kind: Section } | { kind: 'post'; slug: string }

export function href(target: Destination): string {
  if (target.kind === 'post') {
    if (!isContentId(target.slug)) throw new Error(`无效文章标识「${target.slug}」`)
    return `${blogPath}/${target.slug}`
  }
  return items.find(item => item.id === target.kind)!.path
}

export function matchPath(pathname: string): Destination | null {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  const item = items.find(item => item.path === path)
  if (item && (item.id !== 'home' || pathname === '/')) return { kind: item.id }

  const prefix = blogPath + '/'
  if (!path.startsWith(prefix)) return null
  try {
    const slug = decodeURIComponent(path.slice(prefix.length))
    return isContentId(slug) ? { kind: 'post', slug } : null
  } catch {
    return null
  }
}
