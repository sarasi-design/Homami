import { useState } from 'react'
import { WelcomeLayout, FormError } from './WelcomeLayout'
import { PersonCard } from '../components/blocks/PersonCard'

/**
 * The demo's first page (Sara, Dec 15, 2026), instead of Sign up and Log in: pick who to try Homami as.
 * Not in Figma: built from WelcomeLayout and PersonCard.
 */
export interface DemoPersona {
  key: 'anna' | 'dani'
  name: string
  photoUrl: string
  city: string
  description: string
}

export interface DemoWelcomeProps {
  personas: DemoPersona[]
  onTry: (key: DemoPersona['key']) => Promise<void>
}

export function DemoWelcome({ personas, onTry }: DemoWelcomeProps) {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <WelcomeLayout title="Try Homami" subtitle="A demo with made-up people and pets. Nothing is sent or paid, so tap around freely.">
      <div className="flex w-full flex-col gap-m">
        <h2 className="text-label-bold text-dark-grey">Try it as</h2>
        {personas.map((p) => (
          <PersonCard
            key={p.key}
            name={p.name}
            photoUrl={p.photoUrl}
            city={p.city}
            description={p.description}
            onOpen={async () => {
              if (busy) return
              setBusy(true)
              setError(null)
              try {
                await onTry(p.key)
              } catch {
                setError('That didn’t work. Reload the page and try again.')
                setBusy(false)
              }
            }}
          />
        ))}
        {error && <FormError>{error}</FormError>}
        <p className="text-label text-medium-grey">You can switch any time: ≡ menu → Log out.</p>
      </div>
    </WelcomeLayout>
  )
}
