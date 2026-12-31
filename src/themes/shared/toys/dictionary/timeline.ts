export function pose(elapsed: number, windup: number, stop: number) {
  const impact = elapsed - windup - 125
  // 接触后双方共享动作时钟。停顿期间时间始终为零。
  const recovery = Math.max(0, impact - stop)
  const sword = elapsed < windup ? -.85 - 1.66 * elapsed / windup
    : impact < 0 ? 2.51 * impact / 125 : -.85 * Math.min(1, recovery / 300)
  const force = impact < 0 ? 0 : Math.max(0, 1 - recovery / 240)
  return { sword, target: force * .14, force, finished: recovery >= 300 }
}

// 从命中时刻独立计时，镜头和颜色不会因角色停顿而暂停。
export function feedback(time: number, strength: number) {
  const t = Math.max(0, time)
  const amount = time < 0 ? 0 : strength / 100
  const shake = amount * Math.max(0, 1 - t / 240) ** 2
  return {
    x: 22 * Math.cos(t * .11) * shake,
    y: -12 * Math.cos(t * .16) * shake,
    flash: amount * Math.max(0, 1 - t / 180),
  }
}
