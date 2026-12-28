import SiteLink from '../../core/navigation/SiteLink'
import { useNavigation } from '../../core/navigation/useNavigation'
import styles from './Navigation.module.css'

export function HomeLinks() {
  const { items } = useNavigation()
  return (
    <nav className={styles.links} aria-label="栏目">
      {items.filter(item => item.id !== 'home').map(({ id, label }) => (
        <SiteLink key={id} to={{ kind: id }}>{label}</SiteLink>
      ))}
    </nav>
  )
}

export function ReturnLink() {
  const { page } = useNavigation()
  if (page.kind === 'not-found' || page.kind === 'home') return null
  const post = page.kind === 'post'
  return (
    <SiteLink className={styles.back} to={{ kind: post ? 'blog' : 'home' }}>
      <span aria-hidden="true">←</span>{post ? '返回文章列表' : '返回主页'}
    </SiteLink>
  )
}
