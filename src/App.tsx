import { motion, useReducedMotion } from 'framer-motion'

export default function App() {
  const reduceMotion = useReducedMotion()

  return (
    <main className="grid min-h-dvh place-items-center bg-[#f7f6f1] px-6 text-center text-zinc-950">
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
        <h1 className="text-5xl font-bold tracking-tighter sm:text-7xl">22z-89757</h1>
        <p className="mt-5 tracking-widest text-zinc-600">个人网站正在建设中</p>
        <a className="mt-8 inline-block rounded-full bg-zinc-950 px-6 py-3 font-medium text-white transition-colors hover:bg-indigo-600" href="https://github.com/22z-89757">
          GitHub ↗
        </a>
      </motion.div>
    </main>
  )
}
