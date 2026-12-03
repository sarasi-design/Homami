import type { ReactNode } from 'react'
import { PawPrint } from 'lucide-react'
import { Tag } from '../basics/Tag'
import { DetailRow } from '../basics/DetailRow'
import { PetsSection } from './PetsSection'
import type { PetSummary } from './PetsSection'
import { OFFERS } from '../../lib/sitters'
import type { OfferId } from '../../lib/sitters'
import { dateRangeLabel } from '../../lib/requests'

/**
 * RequestCard — a pet care request: Figma "Needs- Section" (8:1427), the "Create a request"
 * preview (91:6973) and the requests on profiles (105:16789). Same card as OffersSection
 * (12px corners, Soft grey border, 16px padding), so offers and requests read as a pair.
 *
 * Hierarchy (Sara, Dec 3 2026): the card opens with what you'd want to know first,
 * so you can read just the bold lines and get it:
 *   heading   the dates in Heading/Name ("21 July to 2 August 2026")
 *   details   where, in Label light grey ("Torremolinos, Málaga")
 *   needs     the kinds of care as quiet outline Tags (colour is kept for status)
 *   pets      compact like Your pets — or "2 pets" when you can't see them
 *             (pets are only visible to someone's circle)
 * `title` ("Eva needs") names the card for screen readers; the section heading above says it on screen.
 * `action` sits top-right (e.g. Edit on your own profile).
 */
export interface RequestCardProps {
  title?: string
  needs: OfferId[]
  startDate: string
  endDate: string
  area?: string | null
  /** The pets, when you can see them; otherwise pass petCount */
  pets?: PetSummary[] | null
  petCount?: number
  action?: ReactNode
}

export function RequestCard({ title = 'Needs', needs, startDate, endDate, area, pets, petCount = 0, action }: RequestCardProps) {
  const tags = OFFERS.filter((o) => needs.includes(o.id))
  const shownPets = pets && pets.length > 0 ? pets : null
  const count = shownPets ? shownPets.length : petCount
  const dates = dateRangeLabel(startDate, endDate)

  return (
    <article aria-label={`${title}: ${dates}`} className="flex flex-col gap-l rounded-card border border-soft-grey p-l">
      <div className="flex items-start justify-between gap-m">
        <div className="flex flex-col gap-xs">
          <h3 className="text-heading-name text-dark-grey">{dates}</h3>
          {area && <p className="text-label-light text-medium-grey">{area}</p>}
        </div>
        {action}
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-s">
          {tags.map((o) => (
            <Tag key={o.id} shape="square" size="small" color="outline">
              {o.label}
            </Tag>
          ))}
        </div>
      )}

      {count > 0 &&
        (shownPets ? (
          <PetsSection pets={shownPets} />
        ) : (
          <DetailRow icon={PawPrint}>
            <strong>{count === 1 ? '1 pet' : `${count} pets`}</strong>
          </DetailRow>
        ))}
    </article>
  )
}
