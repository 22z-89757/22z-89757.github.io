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
  const target = page.kind === 'post'
    ? { kind: 'blog' as const, label: '返回 Blog' }
    : page.kind === 'toy'
      ? { kind: 'toys' as const, label: '返回 Toys' }
      : { kind: 'home' as const, label: '返回主页' }
  return (
    <SiteLink className={styles.back} to={{ kind: target.kind }}>
      <span aria-hidden="true">←</span>{target.label}
    </SiteLink>
  )
}
