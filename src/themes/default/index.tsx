import { motion, useReducedMotion } from 'framer-motion'
import type { ThemeProps } from '../../core/themes'
import { useTheme } from '../../core/useTheme'

export default function DefaultTheme({ page }: ThemeProps) {
  const reduceMotion = useReducedMotion()
  const { options } = useTheme()

  if (page.kind === 'post') {
    return (
      <main id="article" className="min-h-dvh bg-[#f7f6f1] px-6 pt-32 pb-16 text-zinc-950">
        <article className="mx-auto max-w-2xl">
          <h1 className="mb-8 text-3xl font-bold tracking-tight sm:text-5xl">{page.title}</h1>
          <p className="text-lg leading-9 whitespace-pre-line text-zinc-700">{page.body}</p>
        </article>
      </main>
    )
  }

  return (
    <main className={`grid min-h-dvh place-items-center bg-[#f7f6f1] px-6 text-center text-zinc-950 ${options.length > 1 ? 'py-24' : ''}`}>
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
      >
        <svg aria-hidden="true" viewBox="-110 -110 220 220" className="mx-auto mb-8 w-44 text-indigo-600 sm:w-56" fill="none" stroke="currentColor">
          {Array.from({ length: 36 }, (_, i) => (
            <ellipse key={i} cx="32" rx="68" ry="27" transform={`rotate(${i * 10})`} />
          ))}
        </svg>
        <h1 className="text-5xl font-bold tracking-tighter sm:text-7xl">{page.name}</h1>
        <p className="mt-5 tracking-widest text-zinc-600">{page.status}</p>
        <a className="mt-8 inline-block rounded-full bg-zinc-950 px-6 py-3 font-medium text-white transition-colors hover:bg-indigo-600" href={page.githubUrl}>
          GitHub ↗
        </a>
      </motion.div>
    </main>
  )
}
