import { useState } from 'react'
import { LocateFixed } from 'lucide-react'
import { Button } from '../components/basics/Button'
import { Note } from '../components/basics/Note'
import { Header } from '../components/blocks/Header'
import { TextLink } from '../components/basics/TextLink'
import { SitterMap } from '../components/blocks/SitterMap'
import type { MapSitter } from '../components/blocks/SitterMap'
import { SitterPostCard } from '../components/blocks/SitterPostCard'
import type { SitterPostCardProps } from '../components/blocks/SitterPostCard'
import { locationNeedsUpdate, nearCountLabel } from '../lib/location'

/**
 * Pet sitters near you — a map (Sara, Nov 15, 2026; database script 21), opened from the Sitters filter on Home.
 * Since Dec 30, 2026 the map fills the screen, in Homami's colours, edge to edge:
 *   tap a sitter's photo → their card (the same as on the wall) floats over the map and opens their profile;
 *   tap the empty map → the card goes away.
 *   Under the map, a short strip: "4 pet sitters near you", "Only your rough area is kept" and Remove my location.
 *   Without your location: the sitters still show, and the strip offers "Use my location".
 *   Before database script 21: a note saying so.
 */
export interface SittersMapProps {
  /** undefined while loading · null before database script 21 */
  sitters: (MapSitter & { card: Omit<SitterPostCardProps, 'onOpen'>; near: boolean })[] | null | undefined
  me: { lat: number; lng: number } | null
  onLocate: () => Promise<void>
  /** Remove my location */
  onForget?: () => Promise<void>
  onOpenSitter: (id: string) => void
  onBack: () => void
}

export function SittersMap({ sitters, me, onLocate, onForget, onOpenSitter, onBack }: SittersMapProps) {
  const [picked, setPicked] = useState<string | null>(null)
  const [finding, setFinding] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const selected = sitters?.find((s) => s.id === picked) ?? null
  const nearCount = sitters?.filter((s) => s.near).length ?? 0
  const forget = async () => {
    if (!onForget) return
    setProblem(null)
    try {
      await onForget()
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'We couldn’t remove your location. Please try again.')
    }
  }
  const locate = async () => {
    setFinding(true)
    setProblem(null)
    try {
      await onLocate()
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'We couldn’t find where you are. Please try again.')
    } finally {
      setFinding(false)
    }
  }
  if (sitters === null) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-surface">
        <Header title="Pet sitters near you" onBack={onBack} />
        <div className="px-l pt-s">
          <Note title="The map is almost ready">{locationNeedsUpdate}</Note>
        </div>
      </main>
    )
  }
  return (
    <main className="mx-auto flex h-[calc(100dvh-var(--demo-strip,0px))] w-full max-w-[480px] flex-col bg-surface">
      <Header title="Pet sitters near you" onBack={onBack} />
      <div className="relative min-h-[240px] flex-1">
        <SitterMap className="h-full" sitters={sitters ?? []} me={me} selectedId={selected?.id} onSelect={setPicked} />
        {selected && (
          <div className="absolute inset-x-l bottom-xl z-10 rounded-card shadow-nav motion-safe:animate-[sheet-up_200ms_ease-out]" key={selected.id}>
            <SitterPostCard {...selected.card} onOpen={() => onOpenSitter(selected.id)} />
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-col px-l pt-xs pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="flex min-h-[44px] items-center justify-between gap-m">
          <p className="text-body-bold text-dark-grey" aria-live="polite">
            {!me ? 'See who’s near you' : sitters === undefined ? 'Looking for pet sitters…' : nearCountLabel(nearCount)}
          </p>
          {me && onForget && <TextLink onClick={forget}>Remove my location</TextLink>}
          {!me && (
            <Button variant="dark" size="xsmall" iconLeft={LocateFixed} className="shrink-0" disabled={finding} aria-busy={finding || undefined} onClick={locate}>
              {finding ? 'Finding you…' : 'Use my location'}
            </Button>
          )}
        </div>
        <p className="text-caption text-medium-grey">
          Only your rough area is kept, never your address.
        </p>
        {problem && <p className="text-caption text-error">{problem}</p>}
        {sitters?.length === 0 && <p className="text-caption text-medium-grey">No pet sitters have added their area yet. They’ll show up here as they do.</p>}
      </div>
    </main>
  )
}
