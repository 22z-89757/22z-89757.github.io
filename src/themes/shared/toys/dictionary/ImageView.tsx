import { useEffect, useState } from 'react'
import type { ViewProps } from './presentations'
import styles from './Dictionary.module.css'

// 显式终止上次加载，避免快速切回同一图片时复用仍在等待的旧请求。
function Picture({ src, alt, fail, reveal }: { src: string; alt: string; fail: () => void; reveal?: number }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    const controller = new AbortController()
    let objectUrl: string | undefined
    async function read() {
      const response = await fetch(src, { signal: controller.signal })
      if (!response.ok) throw Error('图片不可用')
      const blob = await response.blob()
      if (!controller.signal.aborted) {
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      }
    }
    void read().catch(() => { if (!controller.signal.aborted) fail() })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [src, fail])
  return <img src={url} alt={alt} onError={fail}
    style={reveal === undefined ? undefined : { clipPath: `inset(0 ${100 - reveal}% 0 0)` }} />
}

export default function ImageView({ demo, state, save, fail }: ViewProps) {
  if (demo.kind === 'image') {
    const { src, alt, caption } = demo.config
    return <figure><Picture src={src} alt={alt} fail={fail}/><figcaption>{caption}</figcaption></figure>
  }
  if (demo.kind !== 'compare') throw Error('图片配置错误')
  const { left, right, initial } = demo.config
  const position = Number(state.position ?? initial)
  return <>
    <div className={styles.labels}><span>{left.label}</span><span>{right.label}</span></div>
    <div className={styles.compare}>
      <Picture src={right.src} alt={right.alt} fail={fail}/>
      <Picture src={left.src} alt={left.alt} fail={fail} reveal={position}/>
      <span style={{ left: position + '%' }} />
    </div>
    <div className={styles.controls}>
      <input aria-label="对照分界" aria-describedby="demo-description" type="range" min="0" max="100"
        value={position} aria-valuetext={left.label + ' ' + position + '%'}
        onChange={event => save({ position: event.target.valueAsNumber })}/>
      <output>{position}%</output>
      <button onClick={() => save({ position: initial })}>复位</button>
    </div>
  </>
}
