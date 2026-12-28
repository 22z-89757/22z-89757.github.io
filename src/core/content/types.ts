export type Site = Readonly<{
  name: string
  status: string
  githubLinkId: string
}>

export type Term = Readonly<{ id: string; label: string }>

type Item = Readonly<{
  id: string
  title: string
  category: string
  tags: readonly string[]
}>

export type Items = {
  posts: Item & Readonly<{ body: string }>
  projects: Item & Readonly<{ summary: string; url?: string }>
  links: Item & Readonly<{ url: string; description?: string }>
}

export type Collection = keyof Items
export type Collections = { [K in Collection]: readonly Items[K][] }
export type ContentFiles = Record<'site' | 'taxonomy' | Collection, unknown>

// 通过校验后，省略的标签统一为空列表。
export type Content = Collections & {
  site: Site
  categories: Record<Collection, readonly Term[]>
  tags: readonly Term[]
}
