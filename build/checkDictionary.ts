import { compileDictionary } from './dictionary.ts'

try {
  const { files, index } = compileDictionary('content/dictionary')
  const assets = [...files].filter(([name]) => name.startsWith('dictionary/media/'))
  console.log(`词库校验通过，${index.entries.length} 个词条，${assets.length} 份去重后的媒体`)
  for (const [name, bytes] of assets) console.log(name, bytes.length, '字节')
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 1
}
