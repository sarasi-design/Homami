import type { Meta, StoryObj } from '@storybook/react-vite'
import { DemoWelcome } from './DemoWelcome'
import { sampleFace } from '../stories-support/sampleFaces'

const meta: Meta<typeof DemoWelcome> = {
  title: 'Screens/Demo welcome',
  component: DemoWelcome,
  parameters: { layout: 'centered', options: { showPanel: false } },
  // Shown inside an iPhone 16 sized frame (393 × 852)
  decorators: [
    (Story) => (
      <div className="h-[852px] w-[393px] overflow-y-auto rounded-[20px] border border-soft-grey bg-surface [&>main]:min-h-full">
        <Story />
      </div>
    ),
  ],
  args: {
    personas: [
      { key: 'anna', name: 'Anna', city: 'Fuengirola', photoUrl: sampleFace('Anna', 1), description: 'Pet owner with two cats, often travelling' },
      { key: 'dani', name: 'Dani', city: 'Fuengirola', photoUrl: sampleFace('Dani', 2), description: 'Pet sitter, recommended by his clients' },
    ],
    onTry: () => new Promise((resolve) => setTimeout(resolve, 800)),
  },
}
export default meta
type Story = StoryObj<typeof DemoWelcome>

/** The demo's first page (/demo/), instead of Sign up and Log in. Not in Figma: made from the welcome screens' parts and Person card. */
export const Default: Story = {}
