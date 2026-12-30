import type { ComponentType, ReactNode } from 'react'
import type { Page } from './navigation/page'

export type { Page } from './navigation/page'

export type ThemeProps = { page: Page }
export type ThemeLayoutProps = { pageKind: Page['kind']; children: ReactNode }
export type ThemeRoot = ComponentType<ThemeProps>
export type ThemeOption = Readonly<{ id: string; label: string }>
export type ThemeEntry = ThemeOption & {
  load: () => Promise<{ default: ThemeRoot }>
}

export function createRegistry(
  fallback: ThemeOption & { Root: ThemeRoot },
  others: readonly ThemeEntry[] = [],
) {
  const entries = new Map<string, ThemeEntry['load']>()
  const options: ThemeOption[] = []
  const first = { ...fallback, load: async () => ({ default: fallback.Root }) }
  for (const { id, label, load } of [first, ...others]) {
    if (!id.trim() || entries.has(id)) throw new Error(`无效或重复的界面 ID「${id}」`)
    options.push({ id, label })
    entries.set(id, load)
  }

  return {
    fallback,
    options: options as readonly ThemeOption[],
    loader: (id: string) => entries.get(id),
  }
}

export type ThemeRegistry = ReturnType<typeof createRegistry>
