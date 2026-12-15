import type { Meta, StoryObj } from '@storybook/react-vite'
import { DemoBanner } from './DemoBanner'
import { Header } from './Header'
import { AppMenu } from './AppMenu'

const meta: Meta = {
  title: 'Blocks/Demo banner',
  parameters: { layout: 'centered', options: { showPanel: false } },
  decorators: [(Story) => <div className="relative h-[500px] w-[393px] overflow-hidden rounded-[20px] border border-soft-grey bg-surface [transform:translateZ(0)]"><Story /></div>],
}
export default meta

/** Only in the demo (/demo/): at the top of every page, above the header. Feedback opens an email to Sara; Start over gives a fresh demo. */
export const AboveHeader: StoryObj = {
  name: 'Above the header',
  render: () => (
    <>
      <DemoBanner onFeedback={() => {}} onStartOver={() => {}} />
      <Header me={{ name: 'Anna', onOpen: () => {} }} actions={<AppMenu onLogOut={() => {}} onHelp={() => {}} onFeedback={() => {}} />} />
    </>
  ),
}
