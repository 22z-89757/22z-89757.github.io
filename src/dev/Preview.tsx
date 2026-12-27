import { useEffect, useState, type MouseEvent } from 'react'
import ThemeHost from '../core/ThemeHost'
import type { Page, ThemeRegistry } from '../core/themes'
import styles from './Preview.module.css'

const posts = [
  {
    kind: 'post',
    slug: 'afterglow',
    title: '日落之后',
    body: `傍晚六点，我把相机架在楼顶，想拍下太阳沉入楼群的那一刻。快门响了三次，一栋新盖的办公楼就把太阳挡住了。

收起脚架时，身后的窗户一扇接一扇亮起来。最远处那排窗子恰好接住了最后一束光。过了两分钟，橘红色从玻璃上退去，换成一小片很淡的蓝。

回家翻照片，最喜欢的一张是临走前随手拍的。画面的角落里，有人正踮起脚收一件被风吹得鼓起来的白衬衫。`,
  },
  {
    kind: 'post',
    slug: 'echo',
    title: '山间回声',
    body: `走到山腰，手机彻底没了信号。我把它调到飞行模式，留在口袋里录音。原本打算录一段风声，回去给小游戏做背景。

林子里很难找到一整分钟的安静。树枝刮过背包，鞋底踩碎干叶，还有一只鸟，在我停下来的时候也跟着停下来。

剪辑时我留下了最后十秒。远处有人关上铁门，山谷接过去，轻轻又关了一次。`,
  },
] as const

function currentPost() {
  return posts.find(post => location.pathname === `/blog/${post.slug}`)
}

export default function Preview({ registry, home }: { registry: ThemeRegistry; home: Page }) {
  const [post, setPost] = useState(currentPost)

  useEffect(() => {
    const sync = () => setPost(currentPost())
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const href = event.currentTarget.href
    if (href === location.href) return
    history.pushState(null, '', href)
    setPost(currentPost())
    window.scrollTo(0, 0)
  }

  return (
    <ThemeHost registry={registry} page={post ?? home}>
      <nav aria-label="示例导航" className={styles.nav}>
        <a href="/" aria-current={!post ? 'page' : undefined} onClick={navigate}>首页</a>
        {posts.map(item => (
          <a
            key={item.slug}
            href={`/blog/${item.slug}?preview=1#article`}
            aria-current={item === post ? 'page' : undefined}
            onClick={navigate}
          >
            {item.title}
          </a>
        ))}
      </nav>
    </ThemeHost>
  )
}
