import type { ThemeProps } from '../../core/themes'
import Antigravity from './Antigravity'
import { getAntigravityProps } from './config'
import styles from './Antigravity.module.css'

export default function AntigravityTheme({ page }: ThemeProps) {
  const mode = page.kind
  const bgProps = getAntigravityProps(mode)

  return (
    <main id={mode === 'post' ? 'article' : undefined} className={styles.theme}>
      <div className={styles.canvasWrap} aria-hidden="true">
        <Antigravity {...bgProps} />
      </div>
      {page.kind === 'home' ? (
        <section className={styles.hero}>
          <div className={styles.heroCard}>
            <h1 className={styles.title}>{page.name}</h1>
            <p className={styles.status}>{page.status}</p>
            <a className={styles.cta} href={page.githubUrl}>
              GitHub ↗
            </a>
          </div>
        </section>
      ) : (
        <div className={styles.postWrap}>
          <article className={styles.article}>
            <p className={styles.articleMeta}>AWK / {page.slug}</p>
            <h1 className={styles.articleTitle}>{page.title}</h1>
            <p className={styles.articleBody}>{page.body}</p>
          </article>
        </div>
      )}
    </main>
  )
}
