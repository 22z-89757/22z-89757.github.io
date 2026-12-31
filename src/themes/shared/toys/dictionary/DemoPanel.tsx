import { Component, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from 'react'
import { useResponsive } from '../../../../core/useResponsive'
import type { Presentation } from '../../../../core/toys/dictionarySchema'
import { presentations, type Values, type ViewProps } from './presentations'
import styles from './Dictionary.module.css'

function subscribe(listener: () => void) {
  document.addEventListener('visibilitychange', listener)
  return () => document.removeEventListener('visibilitychange', listener)
}

class ViewBoundary extends Component<{ children: ReactNode; onError: () => void }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onError() }
  render() { return this.state.failed ? null : this.props.children }
}

// 每次激活都有独立实例。晚到的模块或回调不能影响后来的同名演示。
function ActiveView({ demo, state, save, retry }: {
  demo: Presentation; state: Values; save: (state: Values) => void; retry: () => void
}) {
  const { reducedMotion } = useResponsive()
  const visible = useSyncExternalStore(subscribe, () => !document.hidden)
  const [View, setView] = useState<ComponentType<ViewProps>>()
  const [failed, setFailed] = useState(false)
  const alive = useRef(true)
  const fail = useCallback(() => setFailed(true), [])
  useEffect(() => {
    alive.current = true
    let cancelled = false
    async function load() {
      try {
        const module = await presentations[demo.kind].load(demo)
        if (!cancelled) setView(() => module.default)
      } catch {
        if (!cancelled) fail()
      }
    }
    void load()
    return () => { cancelled = true; alive.current = false }
  }, [demo, fail])

  if (failed) return <div role="alert">
    <p>演示暂不可用。{demo.fallback}</p>
    <button onClick={retry}>重试</button> <small>仍无法载入时请刷新页面。</small>
  </div>
  if (!View) return <p role="status">正在加载演示…</p>
  return <ViewBoundary onError={fail}>
    <View demo={demo} state={state} save={value => { if (alive.current) save(value) }}
      fail={fail} reducedMotion={reducedMotion} visible={visible} />
  </ViewBoundary>
}

export default function DemoPanel({ demos, expanded, onToggle }: {
  demos: Presentation[]
  expanded: boolean
  onToggle: () => void
}) {
  const [selected, select] = useState(demos[0].id)
  const [attempt, setAttempt] = useState(0)
  const [states, setStates] = useState(new Map<string, Values>())
  const demo = demos.find(item => item.id === selected)!
  const label = demos.length > 1 ? `演示（${demos.length}）` : presentations[demo.kind].label
  return <aside className={styles.panel} aria-label={label}>
    <button className={styles.toggle} aria-expanded={expanded} aria-controls="demo-body" onClick={onToggle}>
      {!expanded && <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M3 2a1 1 0 0 1 1.5-.86l10 6a1 1 0 0 1 0 1.72l-10 6A1 1 0 0 1 3 14Z" />
      </svg>}
      <strong>{label}</strong>{expanded && <span>收起 ↑</span>}
    </button>
    <div id="demo-body" hidden={!expanded}>
      {expanded && <>
        {demos.length > 1 && <label className={styles.chooser}>选择演示
          <select value={selected} onChange={event => select(event.target.value)}>
            {demos.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </label>}
        <ActiveView key={selected + ':' + attempt} demo={demo} state={states.get(selected) ?? {}}
          save={value => setStates(previous => new Map(previous).set(selected, value))}
          retry={() => setAttempt(n => n + 1)} />
        <p>{demo.observe}</p>
        <span id="demo-description" className="sr-only">{demo.fallback}</span>
      </>}
    </div>
  </aside>
}
