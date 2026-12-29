import type { ThemeProps } from '../../core/themes'
import { HomeLinks, ReturnLink } from '../shared/Navigation'
import Section from '../shared/Section'
import Antigravity from './Antigravity'
import { getAntigravityProps } from './config'
import styles from './Antigravity.module.css'

export default function AntigravityTheme({ page }: ThemeProps) {
  if (page.kind !== 'home') {
    return (
      <main
        id={page.kind === 'post' ? 'article' : undefined}
        tabIndex={-1}
        className={`${styles.theme} ${styles.contentPage}`}
      >
        <ReturnLink />
        <div className={styles.contentInner}>
          {page.kind === 'post' ? (
            <article>
              <h1 className={styles.articleTitle}>{page.title}</h1>
              <p className={styles.articleBody}>{page.body}</p>
            </article>
          ) : (
            <Section page={page} />
          )}
        </div>
      </main>
    )
  }

  const bgProps = getAntigravityProps()

  return (
    <main tabIndex={-1} className={styles.theme}>
      <div className={styles.canvasWrap} aria-hidden="true">
        <Antigravity {...bgProps} />
      </div>
      <section className={styles.hero}>
        <div className={styles.heroCard}>
          <h1 className={styles.title}>{page.name}</h1>
          <p className={styles.status}>{page.status}</p>
          <HomeLinks />
          <a className={styles.cta} href={page.githubUrl}>
            GitHub ↗
          </a>
        </div>
      </section>
    </main>
  )
}
