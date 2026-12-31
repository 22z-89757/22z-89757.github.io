import { useRef, useState } from 'react'
import SiteLink from '../../core/navigation/SiteLink'
import { useNavigation } from '../../core/navigation/useNavigation'
import type { ThemeProps } from '../../core/themes'
import { useThemeParamsState } from '../../core/useThemeParams'
import ThemeParamsSlot from '../../global-ui/ThemeParamsSlot'
import ThemeTriggerSlot from '../../global-ui/ThemeTriggerSlot'
import { ReturnLink } from '../shared/Navigation'
import Section from '../shared/Section'
import {
  DITHER_MODE_SHORT_LABELS,
  DITHER_PLANET_DEFAULT_PARAMS,
  getDitherPlanetConfig,
  sanitizeDitherPlanetParams,
  type DitherModeId,
  type DitherPaletteKey,
} from './config'
import { useDitherPlanetEngine } from './DitherPlanetCanvas'
import styles from './DitherPlanet.module.css'

function HomeScene({ name, status, githubUrl }: {
  name: string
  status: string
  githubUrl: string
}) {
  const { items } = useNavigation()
  const [paused, setPaused] = useState(false)
  const [resetSignal, setResetSignal] = useState(0)
  const { params, updateParam, reset } = useThemeParamsState(
    'dither-planet',
    { ...DITHER_PLANET_DEFAULT_PARAMS },
    sanitizeDitherPlanetParams,
  )

  const heroRef = useRef<HTMLElement>(null)
  const backCanvasRef = useRef<HTMLCanvasElement>(null)
  const frontCanvasRef = useRef<HTMLCanvasElement>(null)
  const telemetryRef = useRef<HTMLSpanElement>(null)

  const canvasConfig = getDitherPlanetConfig(params)

  useDitherPlanetEngine({
    ...canvasConfig,
    backCanvasRef,
    frontCanvasRef,
    hostRef: heroRef,
    telemetryRef,
    paused,
    resetSignal,
  })

  const handleReset = () => {
    reset()
    setPaused(false)
    setResetSignal(n => n + 1)
  }

  const modeLabel = DITHER_MODE_SHORT_LABELS[params.ditherMode] ?? 'BAYER 8×8'
  const ringLabel = `RING ${params.ringDensity.toFixed(2)} · ${paused ? 'PAUSED' : `${params.speed.toFixed(2)}×`}`
  const initialTilt = `${params.tiltDeg >= 0 ? '+' : '-'}${String(Math.abs(params.tiltDeg)).padStart(2, '0')}°`

  return (
    <div className={styles.theme}>
      <span className={`${styles.frameMark} ${styles.frameTl}`} aria-hidden="true" />
      <span className={`${styles.frameMark} ${styles.frameTr}`} aria-hidden="true" />
      <span className={`${styles.frameMark} ${styles.frameBl}`} aria-hidden="true" />
      <span className={`${styles.frameMark} ${styles.frameBr}`} aria-hidden="true" />

      <div className={styles.telemetry} aria-hidden="true">
        <strong>AWK · ORBITAL</strong>
        <span ref={telemetryRef}>{`AZ 000° · EL +00° · TILT ${initialTilt}`}</span>
      </div>

      <div className={styles.cornerSpec} aria-hidden="true">
        <strong>{`${modeLabel} · ${params.pixelSize}PX`}</strong>
        <span>{ringLabel}</span>
      </div>

      <main tabIndex={-1} className={styles.main}>
        <section ref={heroRef} className={styles.hero}>
          <canvas
            ref={backCanvasRef}
            className={`${styles.glLayer} ${styles.glBack}`}
            aria-hidden="true"
          />

          <div className={styles.copy}>
            <h1 className={styles.title}>{name}</h1>
            <p className={styles.status}>{status}</p>

            <nav className={styles.navList} aria-label="栏目">
              {items.filter(item => item.id !== 'home').map(({ id, label }) => (
                <SiteLink key={id} className={styles.navItem} to={{ kind: id }}>
                  {label}
                </SiteLink>
              ))}
            </nav>

            <div className={styles.footRow}>
              <a className={styles.githubLink} href={githubUrl}>
                GitHub ↗
              </a>
              <span className={styles.dragNote} aria-hidden="true">
                Drag planet to orbit · Click for wave
              </span>
            </div>
          </div>

          <canvas
            ref={frontCanvasRef}
            className={`${styles.glLayer} ${styles.glFront}`}
            aria-hidden="true"
          />
        </section>
      </main>

      <ThemeParamsSlot
        title="Dither Planet"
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
          <span>抖动矩阵</span>
          <select
            value={params.ditherMode}
            onChange={e => updateParam('ditherMode', Number(e.target.value) as DitherModeId)}
          >
            <option value={0}>Bayer 8×8（细腻阶梯）</option>
            <option value={1}>Bayer 4×4（经典像素）</option>
            <option value={2}>Bayer 2×2（硬朗棋盘）</option>
            <option value={3}>Halftone（印刷网点）</option>
            <option value={4}>Scanlines（复古横纹）</option>
          </select>
        </label>

        <label className={styles.paramRow}>
          <span>像素风格</span>
          <select
            value={params.paletteKey}
            onChange={e => updateParam('paletteKey', e.target.value as DitherPaletteKey)}
          >
            <option value="silver">冷银多阶（5 阶）</option>
            <option value="mono">1-Bit 极简黑白（2 阶）</option>
            <option value="cobalt">深空冷青（4 阶）</option>
            <option value="amber">复古琥珀（4 阶）</option>
          </select>
        </label>

        <label className={styles.paramRow}>
          <span>像素粒度</span>
          <input
            type="range"
            min="2"
            max="6"
            step="1"
            value={params.pixelSize}
            onChange={e => updateParam('pixelSize', parseInt(e.target.value, 10))}
          />
          <span className={styles.paramVal}>{params.pixelSize}px</span>
        </label>

        <label className={styles.paramRow}>
          <span>公转流速</span>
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
          <span>星环密度</span>
          <input
            type="range"
            min="0.4"
            max="1.6"
            step="0.05"
            value={params.ringDensity}
            onChange={e => updateParam('ringDensity', parseFloat(e.target.value))}
          />
          <span className={styles.paramVal}>{params.ringDensity.toFixed(2)}</span>
        </label>
      </ThemeParamsSlot>
    </div>
  )
}

function DitherThemeTrigger() {
  return (
    <ThemeTriggerSlot appearance="dark">
      {({ buttonProps, activeLabel, isOpen }) => (
        <button {...buttonProps} className={styles.themeTrigger}>
          <svg
            className={styles.themeTriggerGlyph}
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
          >
            <rect x="2" y="2" width="4.5" height="4.5" fill="currentColor" />
            <rect x="9.5" y="2" width="4.5" height="4.5" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
            <rect x="2" y="9.5" width="4.5" height="4.5" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
            <rect x="9.5" y="9.5" width="4.5" height="4.5" fill="currentColor" />
          </svg>
          <span className={styles.themeTriggerTag} aria-hidden="true">THEME</span>
          <span className={styles.themeTriggerSep} aria-hidden="true">/</span>
          <span className={styles.themeTriggerLabel}>{activeLabel}</span>
          <svg
            className={styles.themeTriggerChevron}
            data-open={isOpen}
            aria-hidden="true"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="square"
          >
            <path d="M2.75 4.5 6 7.75 9.25 4.5" />
          </svg>
        </button>
      )}
    </ThemeTriggerSlot>
  )
}

export default function DitherPlanetTheme({ page }: ThemeProps) {
  return (
    <>
      <DitherThemeTrigger />
      {page.kind === 'home' ? (
        <HomeScene name={page.name} status={page.status} githubUrl={page.githubUrl} />
      ) : (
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
      )}
    </>
  )
}
