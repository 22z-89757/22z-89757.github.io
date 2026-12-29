import { isContentId } from '../content/validate.ts'

const blogPath = '/blog'
const toysPath = '/toys'

export const items = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'blog', label: 'Blog', path: blogPath },
  { id: 'works', label: 'Works', path: '/works' },
  { id: 'toys', label: 'Toys', path: toysPath },
  { id: 'about', label: 'About', path: '/about' },
] as const

export type Section = typeof items[number]['id']
export type Destination =
  | { kind: Section }
  | { kind: 'post'; slug: string }
  | { kind: 'toy'; slug: string }

export function href(target: Destination): string {
  if (target.kind === 'post') {
    if (!isContentId(target.slug)) throw new Error(`无效文章标识「${target.slug}」`)
    return `${blogPath}/${target.slug}`
  }
  if (target.kind === 'toy') {
    if (!isContentId(target.slug)) throw new Error(`无效玩具标识「${target.slug}」`)
    return `${toysPath}/${target.slug}`
  }
  return items.find(item => item.id === target.kind)!.path
}

function matchSlug(path: string, prefix: string): string | null {
  if (!path.startsWith(prefix)) return null
  try {
    const slug = decodeURIComponent(path.slice(prefix.length))
    return isContentId(slug) ? slug : null
  } catch {
    return null
  }
}

export function matchPath(pathname: string): Destination | null {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  const item = items.find(item => item.path === path)
  if (item && (item.id !== 'home' || pathname === '/')) return { kind: item.id }

  const postSlug = matchSlug(path, blogPath + '/')
  if (postSlug) return { kind: 'post', slug: postSlug }

  const toySlug = matchSlug(path, toysPath + '/')
  if (toySlug) return { kind: 'toy', slug: toySlug }

  return null
}
