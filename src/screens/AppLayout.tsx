import type { ReactNode } from 'react'
import { House, MessageCircle, Users } from 'lucide-react'
import { Header } from '../components/blocks/Header'
import { BottomNav, bottomNavSpace } from '../components/blocks/BottomNav'
import { AppMenu } from '../components/blocks/AppMenu'

/**
 * The frame of the main pages: header with your photo (opens your profile) and the ≡ menu (Log out),
 * the page, and the bottom nav (Home · Circle; Plans and Chats later, as in Figma 129:8747).
 * Other pages keep the bottom nav with WithBottomNav (below).
 * Pet sitters show up on the Home wall, not in their own tab.
 */
export const mainTabs = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'circle', label: 'Circle', icon: Users },
  { id: 'chats', label: 'Chats', icon: MessageCircle },
]

export type MainTab = 'home' | 'circle' | 'chats'

/** The tabs with the unread count on Chats */
const tabsWith = (unreadChats = 0) => mainTabs.map((t) => (t.id === 'chats' ? { ...t, badge: unreadChats } : t))

export interface AppLayoutProps {
  me: { name: string; photoUrl?: string | null }
  /** Bookings waiting for your answer: a badge on your photo, which opens Your profile */
  bookingsWaiting?: number
  /** New recommendations since you last looked (pet sitters, database script 20): counted in the same badge */
  newRecommendations?: number
  tab: MainTab
  /** How many chats have unread messages (a badge on Chats) */
  unreadChats?: number
  onTab: (tab: string) => void
  onOpenProfile: () => void
  /** Next to your photo in the header (Home: the "What's new" field) */
  headerMiddle?: ReactNode
  /** Shows the ≡ menu on the right of the header */
  onLogOut?: () => void
  /** Find out more, in the ≡ menu */
  onHelp?: () => void
  /** ≡ → Homami team, only for the team */
  onTeam?: () => void
  /** ≡ → Send feedback (the demo) */
  onFeedback?: () => void
  children: ReactNode
}

/** "1 booking waiting for your answer, 2 new recommendations" */
function profileBadgeLabel(bookings: number, recs: number) {
  return [
    bookings > 0 && `${bookings} ${bookings === 1 ? 'booking' : 'bookings'} waiting for your answer`,
    recs > 0 && `${recs} new ${recs === 1 ? 'recommendation' : 'recommendations'}`,
  ]
    .filter(Boolean)
    .join(', ')
}

export function AppLayout({ me, bookingsWaiting = 0, newRecommendations = 0, tab, unreadChats, onTab, onOpenProfile, headerMiddle, onLogOut, onHelp, onTeam, onFeedback, children }: AppLayoutProps) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-surface">
      <Header me={{ ...me, onOpen: onOpenProfile, badge: bookingsWaiting + newRecommendations, badgeLabel: profileBadgeLabel(bookingsWaiting, newRecommendations) }} middle={headerMiddle} actions={onLogOut && <AppMenu onLogOut={onLogOut} onHelp={onHelp} onTeam={onTeam} onFeedback={onFeedback} />} />
      <main className={`flex flex-1 flex-col gap-xl px-l pt-s ${bottomNavSpace}`}>{children}</main>
      <BottomNav items={tabsWith(unreadChats)} current={tab} onChange={onTab} />
    </div>
  )
}

export interface WithBottomNavProps {
  /** The highlighted tab, or none (e.g. on Your profile) */
  tab?: MainTab
  unreadChats?: number
  onTab: (tab: string) => void
  /** A whole page with its own header (Your profile, someone's profile…) */
  children: ReactNode
}

/**
 * Keeps the bottom nav on the other pages you browse (Your profile, a person's profile, Invite),
 * leaving space at the bottom of the page so nothing hides behind it.
 * Not on forms (Edit profile, Add/Edit pet, pet sitter profile, first-time setup): there you finish or go back.
 */
export function WithBottomNav({ tab, unreadChats, onTab, children }: WithBottomNavProps) {
  return (
    <>
      <div className="[&>*]:pb-[calc(92px+env(safe-area-inset-bottom))]">{children}</div>
      <BottomNav items={tabsWith(unreadChats)} current={tab ?? ''} onChange={onTab} />
    </>
  )
}
