import { pageTitle, type Page } from '../../core/navigation/page'
import SiteLink from '../../core/navigation/SiteLink'
import { toyRenderers } from './toys/registry'
import styles from './Section.module.css'

type SectionPage = Exclude<Page, { kind: 'home' | 'post' }>

function sectionLabel(page: SectionPage) {
  switch (page.kind) {
    case 'blog': return '01 / Writing'
    case 'works': return '02 / Projects'
    case 'toys': return '03 / Playground'
    case 'toy': return `Toys · ${page.toy.tag}`
    case 'about': return '04 / Profile'
    case 'not-found': return '404'
  }
}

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
    case 'toys':
      return page.toys.length ? (
        <ul className={styles.toyGrid}>
          {page.toys.map((toy, index) => {
            const Preview = toyRenderers[toy.id]?.Preview
            return (
              <li key={toy.id}>
                <SiteLink className={styles.toyCard} to={{ kind: 'toy', slug: toy.id }}>
                  <div className={styles.toyCardMeta}>
                    <span aria-hidden="true" className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
                    <span className={styles.toyTag}>{toy.tag}</span>
                    <span aria-hidden="true" className={styles.arrow}>→</span>
                  </div>
                  {Preview && (
                    <div className={styles.toyThumb}>
                      <Preview />
                    </div>
                  )}
                  <h2>{toy.title}</h2>
                  <p>{toy.summary}</p>
                </SiteLink>
              </li>
            )
          })}
          {page.toys.length % 2 === 1 && (
            <li aria-hidden="true" className={styles.toyPlaceholder}>
              <div className={styles.toyCardMeta}>
                <span className={styles.number}>{String(page.toys.length + 1).padStart(2, '0')}</span>
                <span className={styles.toyTag}>Soon</span>
              </div>
              <p>预留栏位</p>
            </li>
          )}
        </ul>
      ) : <p>暂时还没有开放的小玩意。</p>
    case 'toy': {
      const Renderer = toyRenderers[page.toy.id]?.Component
      return (
        <div className={styles.toyDetail}>
          <p className={styles.toyDesc}>{page.toy.summary}</p>
          {Renderer ? <Renderer /> : <p>这个小玩意暂不可用。</p>}
        </div>
      )
    }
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
          <SiteLink className={styles.link} to={{ kind: 'blog' }}>Blog</SiteLink>
        </>
      )
  }
}

export default function Section({ page }: { page: SectionPage }) {
  if (page.kind === 'toy' && page.toy.id === 'game-dev-dictionary') {
    const Dictionary = toyRenderers[page.toy.id].Component
    return <Dictionary />
  }
  return (
    <section className={styles.section}>
      <header>
        <div>
          <p className={styles.label}>{sectionLabel(page)}</p>
          <h1>{pageTitle(page)}</h1>
        </div>
        <svg aria-hidden="true" className={styles.emblem} viewBox="-52 -52 104 104" stroke="currentColor" fill="none">
          {Array.from({ length: 12 }, (_, i) => (
            <ellipse key={i} rx="46" ry="19" transform={`rotate(${i * 15})`} />
          ))}
        </svg>
      </header>
      <Body page={page} />
    </section>
  )
}
