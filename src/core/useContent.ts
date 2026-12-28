import { createContext, useContext } from 'react'
import type { ContentDatabase } from './content/database'

export const ContentContext = createContext<ContentDatabase | null>(null)

export function useContent() {
  const database = useContext(ContentContext)
  if (!database) throw new Error('useContent 需要在 ContentContext 中使用')
  return database
}
