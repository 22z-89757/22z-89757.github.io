import type { Collection, Collections, Content, Items } from './types.ts'

type Filter = { category?: string; tag?: string }
type Index = { [K in Collection]: ReadonlyMap<string, Items[K]> }

// 只冻结校验器生成的快照，原始文件对象仍归调用方所有。
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child)
    Object.freeze(value)
  }
  return value
}

function index<T extends { id: string }>(items: readonly T[]) {
  return new Map(items.map(item => [item.id, item]))
}

export function createContentDatabase(content: Content) {
  const data = freeze(content)
  const collections: Collections = data
  const byId: Index = {
    posts: index(data.posts),
    projects: index(data.projects),
    links: index(data.links),
  }
  const { name, status, githubLinkId } = data.site
  const github = byId.links.get(githubLinkId)!

  return Object.freeze({
    site: Object.freeze({ name, status, githubUrl: github.url }),
    tags: data.tags,
    categories(kind: Collection) {
      return data.categories[kind]
    },
    get<K extends Collection>(kind: K, id: string): Items[K] | undefined {
      return byId[kind].get(id)
    },
    list<K extends Collection>(kind: K, { category, tag }: Filter = {}): readonly Items[K][] {
      const items = collections[kind]
      if (category === undefined && tag === undefined) return items
      return Object.freeze(items.filter(item =>
        (category === undefined || item.category === category)
        && (tag === undefined || item.tags.includes(tag)),
      ))
    },
  })
}

export type ContentDatabase = ReturnType<typeof createContentDatabase>
