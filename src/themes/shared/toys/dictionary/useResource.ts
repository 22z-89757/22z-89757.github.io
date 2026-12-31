import { useEffect, useState } from 'react'

export function useResource<T>(url: string) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ url: string; attempt: number; data?: T }>()
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function read() {
      try {
        const response = await fetch(url, { signal, cache: 'no-cache' })
        if (!response.ok) throw Error(String(response.status))
        const data = await response.json()
        if (!signal.aborted) setResult({ url, attempt, data })
      } catch {
        if (!signal.aborted) setResult({ url, attempt })
      }
    }
    // 同一轮内卸载的视图无需发送请求（包括开发环境的严格模式重挂载）。
    queueMicrotask(() => { if (!signal.aborted) void read() })
    return () => controller.abort()
  }, [url, attempt])
  const current = result?.url === url && result.attempt === attempt ? result : undefined
  return { data: current?.data, failed: !!current && !current.data, retry: () => setAttempt(n => n + 1) }
}
