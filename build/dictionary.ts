import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { imageSize } from 'image-size'
import { interactionSchemas } from '../src/core/toys/interactions.ts'
import { catalogSchema, entrySchema, membershipError, type Entry, type DictionaryIndex } from '../src/core/toys/dictionarySchema.ts'

export const mediaTypes: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.vtt': 'text/vtt', '.json': 'application/json',
}

type Files = Map<string, Buffer>
function digest(bytes: Buffer) {
  return createHash('sha256').update(bytes).digest('hex').slice(0, 20)
}

function checkMedia(bytes: Buffer, ext: string) {
  const tag = (at: number, n: number) => bytes.toString('ascii', at, at + n)
  const riff = tag(0, 4) === 'RIFF'
  switch (ext) {
    case '.wav': return riff && tag(8, 4) === 'WAVE'
    case '.mp3': return tag(0, 3) === 'ID3' || (bytes[0] === 255 && (bytes[1] & 224) === 224)
    case '.mp4': return tag(4, 4) === 'ftyp'
    case '.webm': return bytes.length > 4 && bytes.readUInt32BE(0) === 0x1a45dfa3
    case '.vtt': return /^\uFEFF?WEBVTT\b/.test(bytes.toString()) && bytes.includes('-->')
    default: return false
  }
}

function assetsFor(root: string, folder: string, entry: Entry, files: Files) {
  function asset(src: string, type: string, field: string) {
    try {
      const parts = src.split('/')
      const shared = parts[0] === 'shared'
      if ((!shared && parts[0] !== 'assets') || parts.length < 2 ||
        parts.some(p => !p || p === '.' || p === '..' || /[\\:?#%]/.test(p))) throw Error('仅允许 assets/ 或 shared/ 内的相对路径')
      let path = shared ? root : folder
      for (const part of parts) {
        if (!readdirSync(path).includes(part)) throw Error('文件不存在或大小写不一致')
        path = join(path, part)
        if (lstatSync(path).isSymbolicLink()) throw Error('资源不能使用符号链接')
      }
      const ext = extname(src).toLowerCase()
      if (!mediaTypes[ext]?.startsWith(type + '/') || !lstatSync(path).isFile()) throw Error('资源类型错误')
      const bytes = readFileSync(path)
      let ratio: number | undefined
      if (type === 'image') {
        const { width, height, type: detected } = imageSize(bytes)
        if (!width || !height || detected !== (ext === '.jpeg' ? 'jpg' : ext.slice(1))) throw Error('图像格式与扩展名不符')
        ratio = width / height
      } else if (!checkMedia(bytes, ext)) throw Error('资源格式与扩展名不符或内容为空')
      const file = 'dictionary/media/' + digest(bytes) + ext
      files.set(file, bytes)
      return { url: '/' + file, ratio }
    } catch (error) {
      throw Error(field + ' ' + src + ' ' + (error as Error).message)
    }
  }

  entry.demos.forEach((demo, i) => {
    const key = 'demos[' + i + '].config.'
    if (demo.kind === 'compare') {
      const { left, right } = demo.config
      const a = asset(left.src, 'image', key + 'left.src')
      const b = asset(right.src, 'image', key + 'right.src')
      if (a.ratio !== b.ratio) throw Error(key + 'right.src 对照图片宽高比不同')
      left.src = a.url
      right.src = b.url
    } else if (demo.kind === 'image' || demo.kind === 'audio' || demo.kind === 'video') {
      demo.config.src = asset(demo.config.src, demo.kind, key + 'src').url
      if (demo.kind === 'video') {
        if (demo.config.poster) demo.config.poster = asset(demo.config.poster, 'image', key + 'poster').url
        if (demo.config.captions) demo.config.captions = asset(demo.config.captions, 'text', key + 'captions').url
      }
    }
  })
}

function read(path: string) {
  if (lstatSync(path).isSymbolicLink()) throw Error('不允许符号链接 ' + path)
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    throw Error(path + ' ' + (error as Error).message)
  }
}

export function checkViews(names: string[], registered: ReadonlyMap<string, unknown>) {
  const keys = new Set(names.filter(name => name.endsWith('.tsx')).map(name => name.slice(0, -4)))
  for (const name of registered.keys()) {
    if (!keys.delete(name)) throw Error('交互组件缺少视图 ' + name)
  }
  if (keys.size) throw Error('交互视图未声明配置 ' + [...keys].join(', '))
}

export function compileDictionary(directory: string) {
  const root = realpathSync(directory)
  const views = join(root, '../../src/themes/shared/toys/dictionary/interactions')
  checkViews(existsSync(views) ? readdirSync(views) : [], interactionSchemas)
  const entries = join(root, 'entries')
  const catalogPath = join(root, 'catalog.json')
  const result = catalogSchema.safeParse(read(catalogPath))
  if (!result.success) throw Error(catalogPath + ' ' + result.error.message)
  const catalog = result.data
  if (lstatSync(entries).isSymbolicLink()) throw Error('不允许符号链接 ' + entries)
  const files: Files = new Map()
  const sources = new Map<string, string>()
  const records: Entry[] = []
  const errors: string[] = []
  for (const item of readdirSync(entries, { withFileTypes: true })) {
    const folder = join(entries, item.name)
    const path = join(folder, 'entry.json')
    const source = relative(root, path)
    if (item.isSymbolicLink()) {
      errors.push(source + ' 不允许符号链接')
      continue
    }
    if (!item.isDirectory()) continue
    try {
      const raw = read(path)
      const result = entrySchema.safeParse(raw)
      if (!result.success) {
        for (const issue of result.error.issues) {
          const field = issue.path.join('.').replace(/\.(\d+)(?=\.|$)/g, '[$1]')
          errors.push([source, raw?.id, field, issue.message].join(' '))
        }
        continue
      }
      const entry = result.data
      const origin = sources.get(entry.id)
      if (origin) errors.push(source + ' 重复 id ' + entry.id + ' 与 ' + origin)
      sources.set(entry.id, source)
      const invalid = membershipError(entry, catalog)
      if (invalid) errors.push(source + ' ' + entry.id + ' ' + invalid)
      records.push(entry)
      try {
        assetsFor(root, folder, entry, files)
      } catch (error) {
        errors.push(source + ' ' + entry.id + ' ' + (error as Error).message)
      }
    } catch (error) {
      errors.push(source + ' ' + (error as Error).message)
    }
  }
  if (!sources.has(catalog.defaultId)) errors.push('catalog.json defaultId 无效 ' + catalog.defaultId)
  for (const { id, related } of records) {
    related.forEach((target, i) => {
      if (!sources.has(target) || id === target || related.indexOf(target) !== i) {
        errors.push(sources.get(id) + ' ' + id + ' related[' + i + '] 无效或重复引用 ' + target)
      }
    })
  }
  if (errors.length) throw Error('content/dictionary\n' + errors.join('\n'))

  // 分类顺序由目录控制。分组内同序时以 ASCII 标识稳定排序。
  records.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || (a.id < b.id ? -1 : 1))
  const index: DictionaryIndex = { ...catalog, entries: [] }
  for (const entry of records) {
    const { id, name, category, group, english, aliases } = entry
    const bytes = Buffer.from(JSON.stringify(entry))
    const file = 'dictionary/entries/' + id + '-' + digest(bytes) + '.json'
    files.set(file, bytes)
    index.entries.push({ id, name, category, group, english, aliases, url: '/' + file })
  }
  files.set('dictionary/index.json', Buffer.from(JSON.stringify(index)))
  return { files, index }
}
