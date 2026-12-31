import { z } from 'zod'
import { effects } from './effects.ts'
import { interactionSchemas } from './interactions.ts'

const text = z.string().trim().min(1)
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, '需要小写字母、数字或连字符')
const named = z.strictObject({ id, name: text })
const category = named.extend({ groups: z.array(named).min(1) })

export const catalogSchema = z.strictObject({
  version: z.literal(1),
  defaultId: id,
  categories: z.array(category).min(1),
}).superRefine(({ categories }, ctx) => {
  const seen = new Set<string>()
  categories.forEach((item, i) => {
    if (seen.has(item.id)) ctx.addIssue({ code: 'custom', path: ['categories', i, 'id'], message: '大分类重复' })
    seen.add(item.id)
    const groups = new Set<string>()
    item.groups.forEach((group, j) => {
      if (groups.has(group.id)) ctx.addIssue({ code: 'custom', path: ['categories', i, 'groups', j, 'id'], message: '分组重复' })
      groups.add(group.id)
    })
  })
})

const base = { id, title: text, observe: text, fallback: text }
const picture = z.strictObject({ src: text, alt: text })
const side = picture.extend({ label: text })
const effectConfig = z.strictObject({
  effect: z.enum(Object.keys(effects) as (keyof typeof effects)[]),
  initial: z.int().nonnegative(),
  model: text,
}).refine(c => c.initial <= effects[c.effect].max, { path: ['initial'], message: '超出效果范围' })

const demoSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...base, kind: z.literal('effect'), config: effectConfig }),
  z.strictObject({ ...base, kind: z.literal('image'), config: picture.extend({ caption: text }) }),
  z.strictObject({ ...base, kind: z.literal('compare'), config: z.strictObject({
    left: side, right: side, initial: z.int().min(0).max(100).default(50),
  }).refine(c => c.left.label !== c.right.label, { path: ['right', 'label'], message: '两侧标签须不同' }) }),
  z.strictObject({ ...base, kind: z.literal('audio'), config: z.strictObject({ src: text, transcript: text }) }),
  z.strictObject({ ...base, kind: z.literal('video'), config: z.strictObject({
    src: text, description: text, speech: z.boolean(), poster: text.optional(), captions: text.optional(),
  }).refine(c => !c.speech || !!c.captions, { path: ['captions'], message: '有语音的视频必须提供字幕' }) }),
  z.strictObject({ ...base, kind: z.literal('interactive'), config: z.strictObject({
    component: id, params: z.record(z.string(), z.json()),
  }).superRefine((config, ctx) => {
    const schema = interactionSchemas.get(config.component)
    if (!schema) return ctx.addIssue({ code: 'custom', path: ['component'], message: '未注册的交互组件' })
    const result = schema.safeParse(config.params)
    if (!result.success) for (const issue of result.error.issues) {
      ctx.addIssue({ code: 'custom', path: ['params', ...issue.path], message: issue.message })
    }
  }) }),
])

export const entrySchema = z.strictObject({
  id, category: id, group: id, name: text, definition: text, order: z.int().optional(),
  english: text.optional(), aliases: z.array(text).optional(),
  distinction: text.optional(), principle: text.optional(), related: z.array(id).default([]),
  demos: z.array(demoSchema).default([]),
}).superRefine(({ demos }, ctx) => {
  for (const field of ['id', 'title'] as const) {
    const seen = new Set<string>()
    demos.forEach((demo, i) => {
      if (seen.has(demo[field])) ctx.addIssue({ code: 'custom', path: ['demos', i, field], message: '词内演示重复' })
      seen.add(demo[field])
    })
  }
})

export type Catalog = z.infer<typeof catalogSchema>
export type Entry = z.infer<typeof entrySchema>
export type Presentation = Entry['demos'][number]
export type Summary = Pick<Entry, 'id' | 'name' | 'category' | 'group' | 'english' | 'aliases'> & { url: string }
export type DictionaryIndex = Catalog & { entries: Summary[] }

export function membershipError(entry: Entry, catalog: Catalog) {
  const parent = catalog.categories.find(c => c.id === entry.category)
  if (!parent) return 'category 未知大分类 ' + entry.category
  if (!parent.groups.some(group => group.id === entry.group)) return 'group 分组不属于 ' + entry.category
}
