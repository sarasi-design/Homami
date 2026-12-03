import type { ReactNode } from 'react'
import { Footprints, Handshake, House, Moon, Sun } from 'lucide-react'
import { Tag } from '../basics/Tag'
import { DetailRow } from '../basics/DetailRow'
import { OFFERS, availabilityLabel, euros } from '../../lib/sitters'
import type { SitterProfile } from '../../lib/sitters'

/**
 * OffersSection — Figma "Offers- Section" (8:1799, on Daniel's profile 127:9167):
 * a card (12px corners, Soft grey border, 16px padding).
 *
 * Hierarchy (Sara, Dec 3 2026): the card opens with a plain-words heading, so the bold
 * line alone tells you if this person can help:
 *   heading   when, in Heading/Name: "Can help from 3 Sep", "Can help now"
 *   details   where, in Label light grey: "Up to 30 km from Málaga Centro"
 *   offers    quiet outline Tags (colour is kept for status, e.g. the Tag under the name)
 *   prices    one row per priced service, then the free exchange options, under a thin line
 * Only priced services are listed. `action` sits top-right (e.g. Edit on your own profile).
 */
export interface OffersSectionProps {
  sitter: Omit<SitterProfile, 'user_id'>
  action?: ReactNode
}

/** "Available from 3 Sep" → "Can help from 3 Sep"; "Not available right now" stays as it is. */
function whenHeading(from: string | null, until: string | null) {
  const label = availabilityLabel(from, until)
  return label.startsWith('Available') ? label.replace(/^Available/, 'Can help') : label
}

function whereLine(s: OffersSectionProps['sitter']) {
  if (s.travels === false) return s.area ? `Doesn’t travel, pets come to ${s.area}` : 'Doesn’t travel, pets come to them'
  if (s.radius_km) return `Up to ${s.radius_km} km${s.area ? ` from ${s.area}` : ''}`
  return s.area
}

export function OffersSection({ sitter, action }: OffersSectionProps) {
  const offers = OFFERS.filter((o) => sitter.offers.includes(o.id))
  const prices = [
    { icon: Sun, label: 'Daily rate', value: sitter.daily_rate, unit: 'day' },
    { icon: Moon, label: 'Overnight stay', value: sitter.overnight_rate, unit: 'night' },
    { icon: Footprints, label: 'Dog walking', value: sitter.walk_rate, unit: 'hour' },
  ].filter((p) => p.value !== null)
  const exchanges = [
    sitter.stay_for_care && { icon: House, label: 'Stay in exchange for care' },
    sitter.sitting_exchange && { icon: Handshake, label: 'Pet sitting exchange' },
  ].filter(Boolean) as { icon: typeof House; label: string }[]
  const where = whereLine(sitter)

  return (
    <div className="flex flex-col gap-l rounded-card border border-soft-grey p-l">
      <div className="flex items-start justify-between gap-m">
        <div className="flex flex-col gap-xs">
          <h3 className="text-heading-name text-dark-grey">{whenHeading(sitter.available_from, sitter.available_until ?? null)}</h3>
          {where && <p className="text-label-light text-medium-grey">{where}</p>}
        </div>
        {action}
      </div>

      {offers.length > 0 ? (
        <div className="flex flex-wrap gap-s">
          {offers.map((o) => (
            <Tag key={o.id} shape="square" size="small" color="outline">
              {o.label}
            </Tag>
          ))}
        </div>
      ) : (
        <p className="text-label text-medium-grey">Nothing chosen yet</p>
      )}

      {(prices.length > 0 || exchanges.length > 0) && (
        <div className="flex flex-col gap-m border-t border-light-grey pt-l">
          {prices.map((p) => (
            <DetailRow key={p.label} icon={p.icon}>
              {p.label}: <strong>{euros(p.value as number)}</strong> / {p.unit}
            </DetailRow>
          ))}
          {exchanges.map((e) => (
            <DetailRow key={e.label} icon={e.icon}>
              {e.label} · <strong>no fees</strong>
            </DetailRow>
          ))}
        </div>
      )}
    </div>
  )
}
