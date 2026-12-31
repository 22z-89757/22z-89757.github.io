export const themeTrigger = page => page.getByRole('button', { name: '切换界面' })

export const themeDialog = page => page.getByRole('dialog', { name: '切换界面' })

export async function openThemeSwitcher(page, { tap = false } = {}) {
  const trigger = themeTrigger(page)
  if ((await trigger.getAttribute('aria-expanded')) !== 'true') {
    if (tap) await trigger.tap()
    else await trigger.click()
  }
  const dialog = themeDialog(page)
  await dialog.waitFor()
  return dialog
}

export async function switchTheme(page, name, { tap = false } = {}) {
  const trigger = themeTrigger(page)
  const dialog = await openThemeSwitcher(page, { tap })
  const option = dialog.getByRole('button', { name, exact: true })
  if (tap) await option.tap()
  else await option.click()
  await trigger.filter({ hasText: name }).waitFor()
  await dialog.waitFor({ state: 'hidden' })
}
