/**
 * True only in the demo build (`npm run build:demo`, served at /demo/; Sara, Dec 15, 2026).
 * In the real app this is always false, so nothing demo-related runs or loads.
 */
export const isDemo = import.meta.env.VITE_DEMO === '1'

/** Where testers' feedback goes */
export const FEEDBACK_EMAIL = 'sara@homami.app'

/** Opens the tester's email app with a short, ready-to-fill message, noting the screen they were on */
export function sendDemoFeedback(who?: string | null) {
  const screen = window.location.hash.replace(/^#/, '') || '/'
  const subject = 'Homami demo: feedback'
  const body = [
    'What were you trying to do?',
    '',
    '',
    'What was missing, confusing or broken?',
    '',
    '',
    `(Tried as ${who ?? 'someone'}, on screen ${screen})`,
  ].join('\n')
  window.location.href = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
