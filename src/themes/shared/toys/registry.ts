import type { ComponentType } from 'react'
import GlyphOrbitSphere, { GlyphOrbitPreview } from './GlyphOrbitSphere'
import Dictionary, { DictionaryPreview } from './dictionary/EntryPoint'

export type ToyRenderer = {
  Component: ComponentType
  Preview: ComponentType
}

export const toyRenderers: Record<string, ToyRenderer> = {
  'game-dev-dictionary': { Component: Dictionary, Preview: DictionaryPreview },
  'glyph-orbit-sphere': {
    Component: GlyphOrbitSphere,
    Preview: GlyphOrbitPreview,
  },
}
