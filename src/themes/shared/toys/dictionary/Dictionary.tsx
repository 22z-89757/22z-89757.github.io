import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { prepareIndex } from '../../../../core/toys/dictionary'
import type { DictionaryIndex, Summary, Entry } from '../../../../core/toys/dictionarySchema'
import { useResource } from './useResource'
import Book from './Book'
import DemoPanel from './DemoPanel'
import styles from './Dictionary.module.css'

const fragment = () => location.hash
const demoKey = 'awk.dictionary.demoExpanded'
// 存储受限时，在当前页面的主题重挂载之间保留手动选择。
let sessionExpanded: boolean | undefined

function readExpanded() {
  if (sessionExpanded !== undefined) return sessionExpanded
  try {
    return localStorage.getItem(demoKey) === 'true'
  } catch {
    return false
  }
}

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

function resolve(hash: string, { byId, defaultWord }: ReturnType<typeof prepareIndex>) {
  if (!hash) return defaultWord
  try {
    if (hash.startsWith('#term-')) return byId.get(decodeURIComponent(hash.slice(6)))
  } catch {
    // 损坏的片段也保留原始地址。
  }
}

export default function Dictionary({ title }: { title: string }) {
  const index = useResource<DictionaryIndex>('/dictionary/index.json')
  return <section data-dictionary="" className={styles.dictionary} aria-label={title}>
    <h1><Book />{title}</h1>
    {index.data ? <Reader data={index.data} reload={index.retry} /> : index.failed
      ? <p role="alert">目录加载失败。 <button onClick={index.retry}>重试</button></p>
      : <p role="status">正在读取目录…</p>}
  </section>
}

function Reader({ data, reload }: { data: DictionaryIndex; reload: () => void }) {
  const catalog = useMemo(() => prepareIndex(data), [data])
  const hash = useSyncExternalStore(subscribe, fragment)
  const found = resolve(hash, catalog)
  const word = found ?? catalog.defaultWord
  const parent = catalog.categories.find(c => c.id === word.category)!
  const group = parent.groups.find(g => g.id === word.group)!
  const detail = useResource<Entry>(word.url)
  const entry = detail.data
  const names = [word.english, ...word.aliases ?? []].filter(Boolean).join(' · ')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(readExpanded)
  function toggleDemo() {
    const next = !expanded
    setExpanded(next)
    try {
      localStorage.setItem(demoKey, String(next))
      sessionExpanded = undefined
    } catch {
      sessionExpanded = next
    }
  }
  const heading = useRef<HTMLHeadingElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const index = useRef<HTMLElement>(null)
  const term = query.trim().toLowerCase()
  const { results, sections } = useMemo(() => catalog.search(term), [catalog, term])

  useLayoutEffect(() => {
    if (hash) heading.current?.focus({ preventScroll: true })
  }, [hash])

  useLayoutEffect(() => {
    const list = index.current
    if (!list) return
    for (const section of list.querySelectorAll('details')) {
      if (term || section.querySelector('[aria-current]')) section.open = true
    }
    const active = list.querySelector<HTMLElement>('[aria-current]')
    if (!active || !list.clientHeight) return
    const top = active.offsetTop
    if (top < list.scrollTop || top + active.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top - (list.clientHeight - active.offsetHeight) / 2
    }
  }, [word, term, open])

  function link(item: Summary, index = false) {
    const href = '#term-' + item.id
    return <a key={item.id} href={href} aria-current={item === word ? 'location' : undefined}
      onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return
        if (hash === href) {
          event.preventDefault()
          heading.current?.focus()
        }
        setQuery('')
        setOpen(false)
      }}>
      {item.name}{!index && <span aria-hidden="true"> ↗</span>}
    </a>
  }

  return <div className={styles.layout}>
    <div className={styles.lookup} onKeyDown={event => {
      if (event.key === 'Escape') {
        setQuery('')
        setOpen(false)
        search.current?.focus()
      }
    }}>
      <label>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
        </svg>
        <input ref={search} aria-label="搜索词条" type="search" placeholder="搜索中文、英文或缩写"
          value={query} onChange={event => { setQuery(event.target.value); setOpen(true) }}
          onClick={() => { if (query) setOpen(true) }}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && results.length === 1) {
              setOpen(false)
              setQuery('')
              location.hash = 'term-' + results[0].id
              heading.current?.focus()
            }
          }}/>
      </label>
      <button type="button" aria-expanded={open} aria-controls="word-index"
        onClick={() => { setQuery(''); setOpen(!open || !!query) }}>
        分类索引 <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>
      <nav id="word-index" ref={index} aria-label="词条索引">
        {!results.length && <p role="status">没有匹配词条</p>}
        {sections.map(category => <details key={category.id}>
          <summary>{category.name}<span>{category.count}</span></summary>
          {category.groups.map(group => <details key={group.id} open>
            <summary>{group.name}<span>{group.items.length}</span></summary>
            {group.items.map(item => link(item, true))}
          </details>)}
        </details>)}
      </nav>
    </div>
    <div className={styles.reading}>
      {!found && <p role="status">未找到词条，已显示默认词条。</p>}
      <article className={styles.entry}>
        <div className={styles.head}>
          <p>{parent.name} / {group.name}</p>
          <h2 id={'term-' + word.id} ref={heading} tabIndex={-1}>{word.name}</h2>
          {names && <p lang="en">{names}</p>}
          {entry ? <p className={styles.definition}>{entry.definition}</p> : detail.failed
            ? <p role="alert">词条加载失败。 <button onClick={detail.retry}>重试</button> <button onClick={reload}>刷新目录</button></p>
            : <p role="status">正在读取词条…</p>}
        </div>
        {!!entry?.demos.length && <DemoPanel key={word.id} demos={entry.demos}
          expanded={expanded} onToggle={toggleDemo} />}
        {entry && (entry.distinction || entry.principle || !!entry.related.length) && <dl>
          {entry.distinction && <><dt>辨析</dt><dd>{entry.distinction}</dd></>}
          {entry.principle && <><dt>原理</dt><dd>{entry.principle}</dd></>}
          {!!entry.related.length && <>
            <dt className={styles.related}>参见</dt>
            <dd>{entry.related.map(id => link(catalog.byId.get(id)!))}</dd>
          </>}
        </dl>}
      </article>
    </div>
  </div>
}
