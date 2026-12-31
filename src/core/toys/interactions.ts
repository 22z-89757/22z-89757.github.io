import type { ZodType } from 'zod'

export function defineInteractions(entries: [string, ZodType][]): ReadonlyMap<string, ZodType> {
  const schemas = new Map<string, ZodType>()
  for (const [id, schema] of entries) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || schemas.has(id)) throw Error('交互键重复或格式无效 ' + id)
    schemas.set(id, schema)
  }
  return schemas
}

// 在此登记纯数据配置，同名 .tsx 视图按需加载。
export const interactionSchemas = defineInteractions([])
