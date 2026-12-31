import { useLayoutEffect, useRef } from 'react'
import type { ViewProps } from './presentations'

export default function MediaView({ demo, visible, fail }: ViewProps) {
  const container = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const media = container.current!.querySelector('audio, video') as HTMLMediaElement
    if (demo.kind === 'audio' || demo.kind === 'video') media.src = demo.config.src
    function error() { fail() }
    media.addEventListener('error', error)
    return () => {
      media.removeEventListener('error', error)
      media.pause()
      media.removeAttribute('src')
      media.load()
    }
  }, [demo, fail])
  useLayoutEffect(() => {
    if (!visible) container.current?.querySelector<HTMLMediaElement>('audio, video')?.pause()
  }, [visible])

  return <div ref={container}>
    {demo.kind === 'audio' && <>
      <audio controls preload="metadata" aria-label={demo.title}/>
      <p>{demo.config.transcript}</p>
    </>}
    {demo.kind === 'video' && <>
      <video controls playsInline preload="metadata" poster={demo.config.poster} aria-label={demo.title}>
        {demo.config.captions && <track kind="captions" src={demo.config.captions} srcLang="zh" label="中文" default onError={fail}/>}
      </video>
      <p>{demo.config.description}</p>
    </>}
  </div>
}
