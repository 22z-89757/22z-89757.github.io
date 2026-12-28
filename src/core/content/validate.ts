import type { Content, ContentFiles, Items, Term } from './types.ts'

type Row = Record<string, unknown>

function invalid(path: string, reason: string): never {
  throw new Error(`${path}：${reason}`)
}

function object(value: unknown, path: string): Row {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid(path, '应为对象')
  return value as Row
}

function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) invalid(path, '应为数组')
  return value
}

function text(value: unknown, path: string) {
  if (typeof value !== 'string' || !value.trim()) invalid(path, '应为非空字符串')
  return value
}

export function isContentId(value: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
}

function identifier(value: unknown, path: string) {
  const id = text(value, path)
  if (!isContentId(id)) invalid(path, `无效标识「${id}」`)
  return id
}

function url(value: unknown, path: string) {
  const address = text(value, path)
  if (!/^https?:\/\/[^/\s]/i.test(address) || !URL.canParse(address)) {
    invalid(path, '需要绝对 HTTP(S) 地址')
  }
  return address
}

function rows<T>(value: unknown, path: string, read: (row: Row, path: string) => T) {
  const seen = new Map<string, string>()
  return array(value, path).map((value, index) => {
    const at = `${path}[${index}]`
    const row = object(value, at)
    const id = identifier(row.id, at + '.id')
    if (seen.has(id)) invalid(at + '.id', `「${id}」与 ${seen.get(id)}.id 重复`)
    seen.set(id, at)
    return { id, ...read(row, at) }
  })
}

function terms(value: unknown, path: string): Term[] {
  return rows(value, path, (row, at) => ({ label: text(row.label, at + '.label') }))
}

function fields(categories: readonly Term[], tags: readonly Term[]) {
  const allowed = new Set(categories.map(term => term.id))
  const knownTags = new Set(tags.map(term => term.id))
  return (row: Row, at: string) => {
    const category = identifier(row.category, at + '.category')
    if (!allowed.has(category)) invalid(at + '.category', `本集合没有栏目「${category}」`)
    const ids = row.tags === undefined ? [] : array(row.tags, at + '.tags')
    return {
      title: text(row.title, at + '.title'),
      category,
      tags: ids.map((value, i) => {
        const path = `${at}.tags[${i}]`
        const id = identifier(value, path)
        if (!knownTags.has(id)) invalid(path, `没有标签「${id}」`)
        return id
      }),
    }
  }
}

function readPosts(value: unknown, path: string, categories: readonly Term[], tags: readonly Term[]): Items['posts'][] {
  const common = fields(categories, tags)
  return rows(value, path, (row, at) => ({
    ...common(row, at),
    body: text(row.body, at + '.body'),
  }))
}

export function validateContent(files: ContentFiles): Content {
  const taxonomy = object(files.taxonomy, 'content/taxonomy.json')
  const path = 'content/taxonomy.json.categories'
  const groups = object(taxonomy.categories, path)
  const categories = {
    posts: terms(groups.posts, path + '.posts'),
    projects: terms(groups.projects, path + '.projects'),
    links: terms(groups.links, path + '.links'),
  }
  const tags = terms(taxonomy.tags, 'content/taxonomy.json.tags')
  const postItems = readPosts(files.posts, 'content/posts.json', categories.posts, tags)

  const projectFields = fields(categories.projects, tags)
  const projects = rows(files.projects, 'content/projects.json', (row, at) => ({
    ...projectFields(row, at),
    summary: text(row.summary, at + '.summary'),
    ...(row.url !== undefined && { url: url(row.url, at + '.url') }),
  }))

  const linkFields = fields(categories.links, tags)
  const links = rows(files.links, 'content/links.json', (row, at) => ({
    ...linkFields(row, at),
    url: url(row.url, at + '.url'),
    ...(row.description !== undefined && { description: text(row.description, at + '.description') }),
  }))

  const data = object(files.site, 'content/site.json')
  const site = {
    name: text(data.name, 'content/site.json.name'),
    status: text(data.status, 'content/site.json.status'),
    githubLinkId: identifier(data.githubLinkId, 'content/site.json.githubLinkId'),
  }
  if (!links.some(link => link.id === site.githubLinkId)) {
    invalid('content/site.json.githubLinkId', `content/links.json 中没有「${site.githubLinkId}」`)
  }

  return { site, categories, tags, posts: postItems, projects, links }
}

function append<T extends { id: string }>(
  base: readonly T[], basePath: string, extra: readonly T[], extraPath: string,
) {
  const original = new Map(base.map((row, index) => [row.id, index]))
  extra.forEach(({ id }, index) => {
    if (original.has(id)) {
      invalid(`${extraPath}[${index}].id`, `「${id}」与 ${basePath}[${original.get(id)}].id 重复`)
    }
  })
  return [...base, ...extra]
}

// 正式内容必须能独立通过校验，示例不能补全失效引用。
export function withExamples(content: Content, examples: unknown): Content {
  const path = 'src/dev/examples.json'
  const data = object(examples, path)
  const categories = append(
    content.categories.posts, 'content/taxonomy.json.categories.posts',
    terms(data.categories, path + '.categories'), path + '.categories',
  )
  const posts = readPosts(data.posts, path + '.posts', categories, content.tags)
  return {
    ...content,
    categories: { ...content.categories, posts: categories },
    posts: append(content.posts, 'content/posts.json', posts, path + '.posts'),
  }
}
