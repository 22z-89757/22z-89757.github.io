import type { ThemeProps } from '../../core/themes'
import { HomeLinks, ReturnLink } from '../shared/Navigation'
import Section from '../shared/Section'
import Antigravity from './Antigravity'
import { getAntigravityProps } from './config'
import styles from './Antigravity.module.css'

export default function AntigravityTheme({ page }: ThemeProps) {
  const bgProps = getAntigravityProps(page.kind === 'home' ? 'home' : 'post')

  return (
    <main id={page.kind === 'post' ? 'article' : undefined} tabIndex={-1} className={styles.theme}>
      <div className={styles.canvasWrap} aria-hidden="true">
        <Antigravity {...bgProps} />
      </div>
      {page.kind === 'home' ? (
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
      ) : (
        <div className={styles.postWrap}>
          <ReturnLink />
          {page.kind === 'post' ? (
            <article className={styles.article}>
              <h1 className={styles.articleTitle}>{page.title}</h1>
              <p className={styles.articleBody}>{page.body}</p>
            </article>
          ) : (
            <div className={styles.article}><Section page={page} /></div>
          )}
        </div>
      )}
    </main>
  )
}
