import type { ComponentPropsWithoutRef } from 'react'
import type { Destination } from './routes'
import { useNavigation } from './useNavigation'

type LinkProps = Omit<ComponentPropsWithoutRef<'a'>, 'href'> & { to: Destination }

export default function SiteLink({ to, onClick, ...props }: LinkProps) {
  const { href, navigate } = useNavigation()
  return (
    <a
      {...props}
      href={href(to)}
      onClick={event => {
        onClick?.(event)
        const link = event.currentTarget
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey
          || event.altKey || event.shiftKey || link.hasAttribute('download')
          || (link.target && link.target !== '_self') || link.origin !== location.origin) return
        event.preventDefault()
        navigate(to)
      }}
    />
  )
}
