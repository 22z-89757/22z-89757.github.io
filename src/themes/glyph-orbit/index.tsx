import { useState } from 'react'
import ThemeParamsSlot from '../../core/ThemeParamsSlot'
import type { ThemeProps } from '../../core/themes'
import { useThemeParamsState } from '../../core/useThemeParams'
import { HomeLinks, ReturnLink } from '../shared/Navigation'
import Section from '../shared/Section'
import GlyphOrbitCanvas from './GlyphOrbitCanvas'
import {
  GLYPH_ORBIT_DEFAULT_PARAMS,
  getGlyphOrbitConfig,
  sanitizeGlyphOrbitParams,
} from './config'
import styles from './GlyphOrbit.module.css'

export default function GlyphOrbitTheme({ page }: ThemeProps) {
  const isHome = page.kind === 'home'
  const [paused, setPaused] = useState(false)
  const [resetSignal, setResetSignal] = useState(0)
  const { params, updateParam, reset } = useThemeParamsState(
    'glyph-orbit',
    { ...GLYPH_ORBIT_DEFAULT_PARAMS },
    sanitizeGlyphOrbitParams,
  )

  const handleReset = () => {
    reset()
    setPaused(false)
    setResetSignal(n => n + 1)
  }

  if (!isHome) {
    return (
      <div className={styles.theme}>
        <main
          id={page.kind === 'post' ? 'article' : undefined}
          tabIndex={-1}
          className={styles.contentPage}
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
      </div>
    )
  }

  const canvasConfig = getGlyphOrbitConfig(params)

  return (
    <div className={styles.theme}>
      <div className={styles.canvasWrap} aria-hidden="true">
        <GlyphOrbitCanvas {...canvasConfig} paused={paused} resetSignal={resetSignal} />
      </div>

      <main tabIndex={-1} className={styles.main}>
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

      <ThemeParamsSlot
        title="Orbit Params"
        appearance="dark"
        actions={(
          <>
            <button
              type="button"
              className={styles.dockBtn}
              aria-pressed={!paused}
              onClick={() => setPaused(v => !v)}
            >
              {paused ? '播放' : '暂停'}
            </button>
            <button type="button" className={styles.dockBtn} onClick={handleReset}>
              重置
            </button>
          </>
        )}
      >
        <label className={styles.paramRow}>
          <span>自转速度</span>
          <input
            type="range"
            min="0"
            max="2.5"
            step="0.05"
            value={params.speed}
            onChange={e => updateParam('speed', parseFloat(e.target.value))}
          />
          <span className={styles.paramVal}>{params.speed.toFixed(2)}×</span>
        </label>

        <label className={styles.paramRow}>
          <span>地轴倾角</span>
          <input
            type="range"
            min="-45"
            max="45"
            step="1"
            value={params.tiltDeg}
            onChange={e => updateParam('tiltDeg', parseInt(e.target.value, 10))}
          />
          <span className={styles.paramVal}>{params.tiltDeg}°</span>
        </label>

        <label className={styles.paramRow}>
          <span>符号数量</span>
          <input
            type="range"
            min="24"
            max="192"
            step="4"
            value={params.glyphCount}
            onChange={e => updateParam('glyphCount', parseInt(e.target.value, 10))}
          />
          <span className={styles.paramVal}>{params.glyphCount}</span>
        </label>

        <label className={styles.paramRow}>
          <span>星点数量</span>
          <input
            type="range"
            min="20"
            max="280"
            step="4"
            value={params.dotCount}
            onChange={e => updateParam('dotCount', parseInt(e.target.value, 10))}
          />
          <span className={styles.paramVal}>{params.dotCount}</span>
        </label>
      </ThemeParamsSlot>
    </div>
  )
}
