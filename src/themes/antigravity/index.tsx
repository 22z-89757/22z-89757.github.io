import type { ThemeProps } from '../../core/themes'
import ThemeTriggerSlot from '../../global-ui/ThemeTriggerSlot'
import { HomeLinks, ReturnLink } from '../shared/Navigation'
import Section from '../shared/Section'
import Antigravity from './Antigravity'
import { getAntigravityProps } from './config'
import styles from './Antigravity.module.css'

function AntigravityThemeTrigger() {
  return (
    <ThemeTriggerSlot appearance="light">
      {({ buttonProps, activeLabel, isOpen }) => (
        <button {...buttonProps} className={styles.themeTrigger}>
          <svg
            className={styles.themeTriggerIcon}
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
          >
            <circle cx="4.5" cy="10.5" r="1.6" fill="#2359ce" />
            <circle cx="10.8" cy="5.2" r="1.9" fill="currentColor" />
            <circle cx="11.5" cy="11.5" r="1.15" fill="currentColor" opacity="0.45" />
            <circle cx="5.2" cy="4.8" r="1.05" fill="#2359ce" opacity="0.5" />
          </svg>
          <span className={styles.themeTriggerLabel}>{activeLabel}</span>
          <svg
            className={styles.themeTriggerChevron}
            data-open={isOpen}
            aria-hidden="true"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2.75 4.5 6 7.75 9.25 4.5" />
          </svg>
        </button>
      )}
    </ThemeTriggerSlot>
  )
}

export default function AntigravityTheme({ page }: ThemeProps) {
  const bgProps = page.kind === 'home' ? getAntigravityProps() : null

  return (
    <>
      <AntigravityThemeTrigger />
      {page.kind !== 'home' ? (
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
      ) : (
        <main tabIndex={-1} className={styles.theme}>
          <div className={styles.canvasWrap} aria-hidden="true">
            <Antigravity {...bgProps!} />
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
      )}
    </>
  )
}
