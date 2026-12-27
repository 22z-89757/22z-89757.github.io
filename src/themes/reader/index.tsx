import type { ThemeProps } from '../../core/themes'
import styles from './Reader.module.css'

function Orbit() {
  return (
    <svg className={styles.orbit} viewBox="-200 -200 400 400" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#ffde9d" />
          <stop offset="1" stopColor="#ec7654" />
        </linearGradient>
        <pattern id="lines" width="4" height="5" patternUnits="userSpaceOnUse">
          <path stroke="#151e32" strokeWidth="1.5" d="M0 0h4" />
        </pattern>
      </defs>
      <g stroke="currentColor" strokeWidth=".75">
        <circle r="183" strokeDasharray="1 6" opacity=".7" />
        <circle r="160" opacity=".3" />
        <circle r="118" opacity=".25" />
        <path opacity=".22" d="M-195 0h390M0-195v390" />
      </g>
      <circle r="86" fill="url(#sun)" />
      <path d="M-86 0a86 86 0 0 0 172 0Z" fill="url(#lines)" />
      <g transform="rotate(-32)" stroke="currentColor">
        <path d="M-198 0A198 58 0 0 1 198 0" strokeDasharray="3 5" opacity=".45" />
        <path d="M-198 0A198 58 0 0 0 198 0" />
        <circle cx="160" cy="34" r="6" fill="currentColor" />
      </g>
      <path fill="currentColor" d="M-103-133l2 10 10 2-10 2-2 10-2-10-10-2 10-2zM105 87l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" />
    </svg>
  )
}

export default function Reader({ page }: ThemeProps) {
  return (
    <main id={page.kind === 'post' ? 'article' : undefined} className={styles.reader}>
      {page.kind === 'home' ? (
        <div className={styles.cover}>
          <div>
            <p className={styles.kicker}>AWK / JOURNAL</p>
            <h1>{page.name}</h1>
            <p>{page.status}</p>
            <a href={page.githubUrl}>GitHub ↗</a>
          </div>
          <Orbit />
        </div>
      ) : (
        <article className={styles.article}>
          <p className={styles.kicker}>AWK / {page.slug}</p>
          <h1>{page.title}</h1>
          <p className={styles.body}>{page.body}</p>
        </article>
      )}
    </main>
  )
}
