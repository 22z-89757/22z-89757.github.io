import { useState } from 'react'
import { effects } from '../../../../core/toys/effects'
import Stage from './Stage'
import type { ViewProps } from './presentations'
import styles from './Dictionary.module.css'

export default function EffectView({ demo, state, save, fail }: ViewProps) {
  const [replay, setReplay] = useState(0)
  if (demo.kind !== 'effect') throw Error('效果配置错误')
  const { effect, initial, model } = demo.config
  const { label, unit, max, scene } = effects[effect]
  const value = Number(state.value ?? initial)
  const enabled = state.enabled !== false
  const amount = enabled ? value : 0
  return <>
    <Stage effect={effect} amount={amount} replay={replay} onFailure={fail} />
    <fieldset className={styles.controls}>
      <label htmlFor="amount">{label}</label>
      <input type="range" id="amount" min="0" max={max} value={value}
        aria-valuetext={value + unit + (enabled ? '' : '，效果已关闭')}
        onChange={event => save({ value: event.target.valueAsNumber, enabled: true })}/>
      <output htmlFor="amount">{amount}{unit}</output>
      <button onClick={() => save({ value, enabled: !enabled })}>{enabled ? '关闭效果' : '开启效果'}</button>
      <button onClick={() => save({ value: initial, enabled: true })}>重置</button>
      {scene === 'motion' && <button onClick={() => setReplay(n => n + 1)}>挥剑</button>}
    </fieldset>
    <small>{model}</small>
  </>
}
