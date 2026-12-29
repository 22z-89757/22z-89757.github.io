export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export type ThemeParamsSanitizer<T> = (raw: Record<string, unknown>, defaults: T) => T

const prefix = 'awk-blog.theme-params.'

export function themeParamsKey(themeId: string): string {
  return `${prefix}${themeId}`
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

function defaultStorage(): StorageLike {
  return localStorage
}

export function loadThemeParams<T extends Record<string, unknown>>(
  themeId: string,
  defaults: T,
  sanitize: ThemeParamsSanitizer<T>,
  storage: () => StorageLike = defaultStorage,
): T {
  let rawText: string | null = null
  try {
    rawText = storage().getItem(themeParamsKey(themeId))
  } catch {
    return { ...defaults }
  }
  if (!rawText) return { ...defaults }

  try {
    const parsed: unknown = JSON.parse(rawText)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...defaults }
    }
    return sanitize(parsed as Record<string, unknown>, defaults)
  } catch {
    return { ...defaults }
  }
}

export function saveThemeParams<T extends Record<string, unknown>>(
  themeId: string,
  value: T,
  storage: () => StorageLike = defaultStorage,
): void {
  try {
    storage().setItem(themeParamsKey(themeId), JSON.stringify(value))
  } catch {
    // 存储不可用时保留内存态参数，不抛错。
  }
}

export function clearThemeParams(
  themeId: string,
  storage: () => StorageLike = defaultStorage,
): void {
  try {
    storage().removeItem(themeParamsKey(themeId))
  } catch {
    // 存储不可用时静默忽略。
  }
}
