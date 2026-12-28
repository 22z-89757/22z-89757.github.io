import { pageTitle, type Page } from '../../core/navigation/page'
import SiteLink from '../../core/navigation/SiteLink'
import styles from './Section.module.css'

type SectionPage = Exclude<Page, { kind: 'home' | 'post' }>

const labels = { blog: 'Blog', works: 'Works', lab: 'Lab', about: 'About', 'not-found': '404' }

function Body({ page }: { page: SectionPage }) {
  switch (page.kind) {
    case 'blog':
      return page.posts.length ? (
        <ul>
          {page.posts.map((post, index) => (
            <li key={post.id}>
              <SiteLink className={styles.row} to={{ kind: 'post', slug: post.id }}>
                <span aria-hidden="true" className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
                {post.title}
                <span aria-hidden="true" className={styles.arrow}>→</span>
              </SiteLink>
            </li>
          ))}
        </ul>
      ) : <p>暂时还没有发布文章。</p>
    case 'works':
      return page.projects.length ? (
        <ul>
          {page.projects.map(project => (
            <li className={styles.project} key={project.id}>
              <h2>{project.url
                ? <a href={project.url}>{project.title} ↗</a>
                : project.title}</h2>
              <p>{project.summary}</p>
            </li>
          ))}
        </ul>
      ) : <p>暂时还没有公开的作品。</p>
    case 'lab':
      return <p>暂时还没有开放的实验。</p>
    case 'about':
      return (
        <>
          <h2>{page.name}</h2>
          <p>{page.status}</p>
          <a className={styles.link} href={page.githubUrl}>GitHub ↗</a>
        </>
      )
    case 'not-found':
      return (
        <>
          <p>这个地址没有对应的页面。</p>
          <SiteLink className={styles.link} to={{ kind: 'home' }}>返回首页</SiteLink>
          <SiteLink className={styles.link} to={{ kind: 'blog' }}>文章列表</SiteLink>
        </>
      )
  }
}

export default function Section({ page }: { page: SectionPage }) {
  return (
    <section className={styles.section}>
      <header>
        <div>
          <p className={styles.label}>{labels[page.kind]}</p>
          <h1>{pageTitle(page)}</h1>
        </div>
        <svg aria-hidden="true" viewBox="-52 -52 104 104" stroke="currentColor" fill="none">
          {Array.from({ length: 12 }, (_, i) => (
            <ellipse key={i} rx="46" ry="19" transform={`rotate(${i * 15})`} />
          ))}
        </svg>
      </header>
      <Body page={page} />
    </section>
  )
}
