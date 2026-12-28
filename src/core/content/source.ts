import site from '../../../content/site.json' with { type: 'json' }
import posts from '../../../content/posts.json' with { type: 'json' }
import projects from '../../../content/projects.json' with { type: 'json' }
import links from '../../../content/links.json' with { type: 'json' }
import taxonomy from '../../../content/taxonomy.json' with { type: 'json' }
import type { ContentFiles } from './types.ts'

export const contentFiles = { site, posts, projects, links, taxonomy } satisfies ContentFiles
