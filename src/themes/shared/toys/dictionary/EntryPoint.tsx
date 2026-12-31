import { lazy, Suspense } from 'react'
import { useNavigation } from '../../../../core/navigation/useNavigation'
import Book from './Book'

const Dictionary = lazy(() => import('./Dictionary'))

export function DictionaryPreview() {
  return <svg aria-hidden="true" viewBox="0 0 320 200">
    <rect width="320" height="200" fill="#111529"/>
    <g transform="translate(78 36) scale(4.3)" color="#c5d2ff"><Book /></g>
    <text x="160" y="167" fill="#a4b9fa" textAnchor="middle" fontSize="12" letterSpacing="4">A — Z</text>
  </svg>
}

export default function EntryPoint() {
  const { page } = useNavigation()
  if (page.kind !== 'toy') return null
  return <Suspense fallback={<h1>{page.toy.title}</h1>}>
    <Dictionary title={page.toy.title} />
  </Suspense>
}
