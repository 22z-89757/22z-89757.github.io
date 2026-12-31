import type { DictionaryIndex, Summary } from './dictionarySchema.ts'

export function prepareIndex(index: DictionaryIndex) {
  const byId = new Map(index.entries.map(word => [word.id, word]))
  const rows = index.entries.map(word => ({
    word,
    fields: [word.name, word.english ?? '', ...word.aliases ?? []].map(s => s.toLowerCase()),
  }))
  function search(term: string) {
    const results: Summary[] = []
    const buckets = new Map<string, Summary[]>()
    for (const { word, fields } of rows) {
      if (term && !fields.some(field => field.includes(term))) continue
      const key = word.category + '/' + word.group
      if (!buckets.has(key)) buckets.set(key, [])
      buckets.get(key)!.push(word)
      results.push(word)
    }
    const sections = index.categories.map(category => {
      const groups = category.groups.map(group => ({
        ...group, items: buckets.get(category.id + '/' + group.id) ?? [],
      })).filter(group => group.items.length)
      return { ...category, groups, count: groups.reduce((n, group) => n + group.items.length, 0) }
    }).filter(category => category.count)
    return { results, sections }
  }
  return { byId, search, categories: index.categories, defaultWord: byId.get(index.defaultId)! }
}
