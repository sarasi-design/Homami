import { useEffect, useState } from 'react'
import { TeamPage } from '../screens/TeamPage'
import { getTeamOverview, listInterestTaps, listMemberDetails, listProvinces, listTeamMembers } from '../lib/admin'
import type { InterestTap, ProvinceRow, TeamMember, TeamMemberDetails, TeamOverview } from '../lib/admin'

/** #/admin: loads the team numbers, members and interest taps (database script 19), founding sitters per province (script 22) */
export function TeamRoute({ onOpenPerson, onBack }: { onOpenPerson: (id: string) => void; onBack: () => void }) {
  const [overview, setOverview] = useState<TeamOverview | null>(null)
  const [members, setMembers] = useState<TeamMember[] | null>(null)
  const [taps, setTaps] = useState<InterestTap[] | null>(null)
  const [provinces, setProvinces] = useState<ProvinceRow[] | null | undefined>(undefined)
  const [details, setDetails] = useState<Record<string, TeamMemberDetails>>({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([getTeamOverview(), listTeamMembers(), listInterestTaps(), listProvinces(), listMemberDetails()])
      .then(([o, m, t, p, d]) => {
        if (cancelled) return
        setOverview(o)
        setMembers(m)
        setTaps(t)
        setProvinces(p)
        setDetails(Object.fromEntries((d ?? []).map((x) => [x.id, x])))
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.'))
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <TeamPage
      overview={overview}
      members={members}
      taps={taps}
      provinces={provinces}
      details={details}
      error={error}
      onOpenPerson={onOpenPerson}
      onBack={onBack}
    />
  )
}
