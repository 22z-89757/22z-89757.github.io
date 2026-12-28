import { useEffect, useState, type MouseEvent } from 'react'
import { useContent } from '../core/useContent'
import ThemeHost from '../core/ThemeHost'
import type { Page, ThemeRegistry } from '../core/themes'
import styles from './Preview.module.css'

function currentId() {
  return /^\/blog\/([^/]+)$/.exec(location.pathname)?.[1]
}

export default function Preview({ registry, home }: { registry: ThemeRegistry; home: Page }) {
  const db = useContent()
  const [id, setId] = useState(currentId)
  const post = id ? db.get('posts', id) : undefined
  const page: Page = post
    ? { kind: 'post', slug: post.id, title: post.title, body: post.body }
    : home

  useEffect(() => {
    const sync = () => setId(currentId())
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const href = event.currentTarget.href
    if (href === location.href) return
    history.pushState(null, '', href)
    setId(currentId())
    window.scrollTo(0, 0)
  }

  return (
    <ThemeHost registry={registry} page={page}>
      <nav aria-label="示例导航" className={styles.nav}>
        <a href="/" aria-current={!post ? 'page' : undefined} onClick={navigate}>首页</a>
        {db.list('posts').map(item => (
          <a
            key={item.id}
            href={`/blog/${item.id}?preview=1#article`}
            aria-current={item.id === post?.id ? 'page' : undefined}
            onClick={navigate}
          >
            {item.title}
          </a>
        ))}
      </nav>
    </ThemeHost>
  )
}
