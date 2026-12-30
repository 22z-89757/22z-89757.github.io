import type { ThemeLayoutProps } from '../core/themes'
import { useTheme } from '../core/useTheme'
import ThemeParamsLayer from './ThemeParamsLayer'
import ThemeToolbar from './ThemeToolbar'
import styles from './GlobalUI.module.css'

function ThemeLoadAlert() {
  const { failedId, switchTo } = useTheme()
  if (!failedId) return null

  return (
    <div role="alert" className={styles.alert}>
      界面加载失败
      <button type="button" onClick={() => switchTo(failedId)}>重试</button>
    </div>
  )
}

export default function GlobalUI({ pageKind, children }: ThemeLayoutProps) {
  const { options, activeId } = useTheme()
  return (
    <div className={styles.host}>
      {options.length > 1 && <ThemeToolbar />}
      <ThemeLoadAlert />
      <ThemeParamsLayer scope={`${activeId}:${pageKind}`}>
        {children}
      </ThemeParamsLayer>
    </div>
  )
}
