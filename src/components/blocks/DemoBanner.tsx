import { FlaskConical } from 'lucide-react'
import { Icon } from '../basics/Icon'
import { TextLink } from '../basics/TextLink'

/**
 * DemoBanner — the strip at the top of every page in the demo (Sara, Dec 15, 2026). Not in Figma: built from Icon and TextLink.
 * Says the people are made up, and offers Feedback and Start over (a fresh demo, logged out).
 * It scrolls away with the page, so the sticky header stays where it is.
 */
export interface DemoBannerProps {
  onFeedback: () => void
  onStartOver: () => void
}

export function DemoBanner({ onFeedback, onStartOver }: DemoBannerProps) {
  return (
    <div role="note" className="mx-auto flex w-full max-w-[480px] items-center gap-s bg-pale-gold px-l">
      <Icon icon={FlaskConical} size="xsmall" className="text-dark-grey" />
      <p className="flex-1 text-label text-dark-grey">
        <span className="text-label-bold">Demo.</span> Everyone here is made up.
      </p>
      <TextLink onClick={onFeedback}>Feedback</TextLink>
      <TextLink onClick={onStartOver}>Start over</TextLink>
    </div>
  )
}
