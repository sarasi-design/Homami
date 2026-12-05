import type { Meta, StoryObj } from '@storybook/react-vite'
import { EmptyState } from './EmptyState'
import corgiStill from '../../assets/empty-corgi.webp'

const meta: Meta = {
  title: 'Blocks/Empty state',
  parameters: { options: { showPanel: false } },
  decorators: [(Story) => <div className="w-[361px] bg-surface"><Story /></div>],
}
export default meta

/** When a list has nothing in it yet. Homami's corgi pops its head out of a light-sage hole and tilts it once, then stays still (Sara, Dec 5, 2026; it replaces the dog under the rug). It plays again each time a page with it opens: switch to another story and back to see it again. */
export const Default: StoryObj = {
  name: 'With picture',
  render: () => <EmptyState title="Nothing here yet">Share the first update about your pets. People in your circle will see it here.</EmptyState>,
}

/** Without the picture, when something else on the page already has one (e.g. the invite banner). */
export const NoImage: StoryObj = {
  name: 'Without picture',
  render: () => <EmptyState title="Your circle is empty for now" image={null}>Invite friends and family you trust.</EmptyState>,
}

/** With "reduce motion" turned on in the phone's settings: the same corgi, still. */
export const StillForReducedMotion: StoryObj = {
  name: 'With picture, still (reduce motion)',
  render: () => (
    <EmptyState title="Nothing here yet" image={corgiStill}>
      Share the first update about your pets. People in your circle will see it here.
    </EmptyState>
  ),
}
