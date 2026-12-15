import type { DemoPersona } from '../screens/DemoWelcome'

/** The two people testers can try the demo as (their data lives in world.ts) */
const photo = (key: string) => new URL(`${import.meta.env.BASE_URL}sb/storage/v1/object/public/avatars/demo/${key}.jpg`, window.location.origin).href

export const demoPersonas = (): DemoPersona[] => [
  { key: 'anna', name: 'Anna', city: 'Fuengirola', photoUrl: photo('anna'), description: 'Pet owner with two cats, often travelling' },
  { key: 'dani', name: 'Dani', city: 'Fuengirola', photoUrl: photo('dani'), description: 'Pet sitter, recommended by his clients' },
]
export const demoEmail = (key: string) => `${key}@demo.homami.app`
