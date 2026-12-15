import { createClient } from '@supabase/supabase-js'

/**
 * The one connection to Homami's Supabase project. Values come from the .env file.
 * In the demo build (VITE_DEMO=1, served at /demo/) the same client talks to a pretend Supabase inside the
 * browser instead (src/demo/backend.ts): nothing reaches the real one.
 */
const demo = import.meta.env.VITE_DEMO === '1'
const url = demo ? new URL(`${import.meta.env.BASE_URL}sb`, window.location.origin).href.replace(/\/$/, '') : import.meta.env.VITE_SUPABASE_URL
const key = demo ? 'demo' : import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('Supabase is not configured: add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env')
}

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, ...(demo ? { storageKey: 'homami-demo-auth' } : {}) },
  ...(demo ? { global: { fetch: (input: RequestInfo | URL, init?: RequestInit) => import('../demo/backend').then((m) => m.demoFetch(input, init)) } } : {}),
})

// The demo shows photos testers add through a small service worker (demo-public/sw.js)
if (demo && 'serviceWorker' in navigator) navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
