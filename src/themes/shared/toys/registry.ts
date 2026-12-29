import type { ComponentType } from 'react'
import GlyphOrbitSphere, { GlyphOrbitPreview } from './GlyphOrbitSphere'

export type ToyRenderer = {
  Component: ComponentType
  Preview: ComponentType
}

export const toyRenderers: Record<string, ToyRenderer> = {
  'glyph-orbit-sphere': {
    Component: GlyphOrbitSphere,
    Preview: GlyphOrbitPreview,
  },
}
