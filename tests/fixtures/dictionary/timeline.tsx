import type { ViewProps } from '../presentations'

export default function Timeline({ demo, state, save }: ViewProps) {
  if (demo.kind !== 'interactive') throw Error('无效时间轴')
  const start = Number(demo.config.params.start)
  const step = Number(state.step ?? start)
  const reverse = state.reverse === true
  return <>
    <svg viewBox="0 0 120 30" role="img" aria-label={'位置 ' + step}>
      <path d="M15 15H105" stroke="currentColor" />
      <circle cx={15 + (reverse ? 3 - step : step) * 30} cy={15} r={5} fill="currentColor" />
    </svg>
    <button onClick={() => save({ step, reverse: !reverse })}>{reverse ? '倒序' : '正序'}</button>
    <button disabled={!step} onClick={() => save({ step: step - 1, reverse })}>上一步</button>
    <button disabled={step === 3} onClick={() => save({ step: step + 1, reverse })}>下一步</button>
    <button onClick={() => save({})}>复位</button>
  </>
}
