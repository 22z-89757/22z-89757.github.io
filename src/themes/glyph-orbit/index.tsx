import { useEffect, useState } from 'react'
import type { ThemeProps } from '../../core/themes'
import { HomeLinks, ReturnLink } from '../shared/Navigation'
import Section from '../shared/Section'
import GlyphOrbitCanvas from './GlyphOrbitCanvas'
import { getGlyphOrbitConfig } from './config'
import styles from './GlyphOrbit.module.css'

type ThemeParams = {
  speed: number
  tiltDeg: number
  glyphCount: number
  dotCount: number
}

const DEFAULT_HOME = getGlyphOrbitConfig('home')

function defaultParams(): ThemeParams {
  return {
    speed: DEFAULT_HOME.speed,
    tiltDeg: DEFAULT_HOME.tiltDeg,
    glyphCount: DEFAULT_HOME.glyphCount,
    dotCount: DEFAULT_HOME.dotCount,
  }
}

export default function GlyphOrbitTheme({ page }: ThemeProps) {
  const isHome = page.kind === 'home'
  const baseConfig = getGlyphOrbitConfig(isHome ? 'home' : 'post')

  const [panelOpen, setPanelOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const [resetSignal, setResetSignal] = useState(0)
  const [params, setParams] = useState<ThemeParams>(defaultParams)

  useEffect(() => {
    if (!panelOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanelOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [panelOpen])

  const effectiveConfig = isHome
    ? {
      ...baseConfig,
      speed: params.speed,
      tiltDeg: params.tiltDeg,
      glyphCount: params.glyphCount,
      dotCount: params.dotCount,
    }
    : {
      ...baseConfig,
      speed: params.speed * 0.55,
      tiltDeg: params.tiltDeg,
      glyphCount: Math.round(params.glyphCount * 0.52),
      dotCount: Math.round(params.dotCount * 0.54),
    }

  const updateParam = <K extends keyof ThemeParams>(key: K, value: ThemeParams[K]) => {
    setParams(prev => ({ ...prev, [key]: value }))
  }

  const handleReset = () => {
    setParams(defaultParams())
    setPaused(false)
    setResetSignal(n => n + 1)
  }

  return (
    <div className={styles.theme}>
      <div className={styles.canvasWrap} aria-hidden="true">
        <GlyphOrbitCanvas {...effectiveConfig} paused={paused} resetSignal={resetSignal} />
      </div>

      <main id={page.kind === 'post' ? 'article' : undefined} tabIndex={-1} className={styles.main}>
        {isHome ? (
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
              <article className={styles.surface}>
                <h1 className={styles.articleTitle}>{page.title}</h1>
                <p className={styles.articleBody}>{page.body}</p>
              </article>
            ) : (
              <div className={styles.surface}>
                <Section page={page} />
              </div>
            )}
          </div>
        )}
      </main>

      <aside className={styles.dock} aria-label="字符主题参数">
        {panelOpen && (
          <div className={styles.dockPanel}>
            <div className={styles.dockHeader}>
              <span className={styles.dockTitle}>Orbit Params</span>
              <div className={styles.dockActions}>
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
              </div>
            </div>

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
          </div>
        )}

        <button
          type="button"
          className={styles.dockToggle}
          aria-expanded={panelOpen}
          onClick={() => setPanelOpen(v => !v)}
        >
          <span aria-hidden="true">⚙</span>
          参数
        </button>
      </aside>
    </div>
  )
}
