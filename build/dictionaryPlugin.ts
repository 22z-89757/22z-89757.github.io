import { extname, resolve, sep } from 'node:path'
import type { Plugin } from 'vite'
import { compileDictionary, mediaTypes } from './dictionary.ts'

export function dictionaryPlugin(): Plugin {
  let directory: string
  let build = false
  return {
    name: 'site-dictionary',
    configResolved(config) {
      directory = resolve(config.root, 'content/dictionary')
      build = config.command === 'build'
    },
    buildStart() {
      if (!build) return
      for (const [fileName, source] of compileDictionary(directory).files) {
        this.emitFile({ type: 'asset', fileName, source })
      }
    },
    configureServer(server) {
      let snapshot: ReturnType<typeof compileDictionary> | undefined
      server.watcher.add(directory)
      server.watcher.on('all', (_, file) => {
        if (!resolve(file).startsWith(directory + sep)) return
        snapshot = undefined
        server.ws.send({ type: 'full-reload' })
      })
      server.middlewares.use('/dictionary', (req, res) => {
        try {
          snapshot ??= compileDictionary(directory)
          const name = new URL(req.url!, 'http://localhost').pathname
          const bytes = snapshot.files.get('dictionary' + name)
          if (!bytes) return res.writeHead(404).end()
          res.setHeader('Content-Type', mediaTypes[extname(name)])
          res.setHeader('Cache-Control', 'no-store')
          res.setHeader('Accept-Ranges', 'bytes')
          const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '')
          if (range) {
            const start = Number(range[1])
            const end = Math.min(range[2] ? Number(range[2]) : Infinity, bytes.length - 1)
            if (start > end) return res.writeHead(416, { 'Content-Range': 'bytes */' + bytes.length }).end()
            res.writeHead(206, { 'Content-Range': `bytes ${start}-${end}/${bytes.length}`, 'Content-Length': end - start + 1 })
            return res.end(bytes.subarray(start, end + 1))
          }
          res.end(bytes)
        } catch (error) {
          const message = (error as Error).message
          server.config.logger.error(message)
          res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(message)
        }
      })
    },
  }
}
