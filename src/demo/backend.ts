/**
 * The demo's pretend Supabase (Sara, Dec 15, 2026). The app talks to it exactly as it talks to the real one
 * (same addresses, same answers), but everything happens inside the tester's browser:
 *   - nothing is sent anywhere: no real accounts, messages, emails or payments;
 *   - each tester has their own copy of the made-up world, kept on their phone until they tap "Start over";
 *   - people only see what they'd see in the real app (their circle's posts and pets, their own chats and bookings…).
 * Database rules, payments and emails are NOT tested here: those have their own automatic tests.
 */
import { makeWorld, demoSupabaseUrl, PERSONAS, P, type Row } from './world'
import { refundIfCancelled } from '../lib/cancellation'

// v2 (Dec 15): dogs and cats only, so testers who opened v1 get the new world too
const STORAGE_KEY = 'homami-demo:world:v2'
export const PHOTO_CACHE = 'homami-demo-photos'

// ---- The world, kept on the phone ---------------------------------------------------------

let tables: Record<string, Row[]> = load()

function load(): Record<string, Row[]> {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return JSON.parse(saved)
  } catch {
    /* start fresh */
  }
  return makeWorld()
}
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tables))
  } catch {
    /* full or blocked: the demo still works until the page is closed */
  }
}

/** "Start over": a fresh world, no photos added, logged out */
export async function resetDemo() {
  try {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem('homami-demo-auth')
    // Only the demo people's own notes ("not now", "seen"…), never the real app's
    for (const key of Object.keys(localStorage)) if (key.startsWith('homami:') && key.includes('de300000-')) localStorage.removeItem(key)
    await caches?.delete(PHOTO_CACHE)
  } catch {
    /* nothing to clear */
  }
  tables = makeWorld()
}

// ---- Who's who -----------------------------------------------------------------------------

const newId = () => crypto.randomUUID()
const now = () => new Date().toISOString()
const profileOf = (id: unknown) => tables.profiles.find((p) => p.id === id)
const isSitter = (id: unknown) => tables.sitter_profiles.some((s) => s.user_id === id)

function circleOf(id: unknown): string[] {
  return tables.circles.flatMap((c) => (c.a === id ? [c.b as string] : c.b === id ? [c.a as string] : []))
}
const inCircle = (me: string, other: unknown) => circleOf(me).includes(other as string)
function extendedOf(me: string): string[] {
  const mine = circleOf(me)
  return [...new Set(mine.flatMap(circleOf))].filter((id) => id !== me && !mine.includes(id))
}
/** 0 you, 1 your circle, 2 friends of friends, 3 everyone else */
function closeness(me: string, other: unknown): 0 | 1 | 2 | 3 {
  if (other === me) return 0
  if (inCircle(me, other)) return 1
  if (extendedOf(me).includes(other as string)) return 2
  return 3
}

// ---- Logging in ----------------------------------------------------------------------------

const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
function userOf(id: string) {
  const email = PERSONAS.find((p) => P[p.key] === id)?.email ?? 'someone@demo.homami.app'
  return {
    id, aud: 'authenticated', role: 'authenticated', email, email_confirmed_at: now(), app_metadata: { provider: 'email' },
    user_metadata: {}, created_at: '2026-09-01T10:00:00Z', updated_at: now(),
  }
}
function session(id: string) {
  const expires_at = Math.floor(Date.now() / 1000) + 30 * 24 * 3600
  const access_token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp: expires_at, role: 'authenticated', aud: 'authenticated' })}.demo`
  return { access_token, token_type: 'bearer', expires_in: 30 * 24 * 3600, expires_at, refresh_token: `demo-refresh.${id}`, user: userOf(id) }
}
function viewerOf(req: Request): string | null {
  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '') ?? ''
  try {
    const sub = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub
    return typeof sub === 'string' && profileOf(sub) ? sub : null
  } catch {
    return null
  }
}

// ---- Answers -------------------------------------------------------------------------------

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const empty = (status = 204) => new Response(null, { status })
const problem = (message: string, status = 400) => json({ code: 'P0001', message, details: null, hint: null }, status)

// ---- Tables: who sees what (like the real database rules) ---------------------------------

function visible(table: string, me: string | null): Row[] {
  const rows = tables[table] ?? []
  if (!me) return []
  switch (table) {
    case 'pets':
      return rows.filter((r) => r.owner_id === me || inCircle(me, r.owner_id))
    case 'posts':
      return rows.filter((r) => r.author_id === me || inCircle(me, r.author_id))
    case 'bookings':
      return rows.filter((r) => r.owner_id === me || r.sitter_id === me)
    case 'messages':
      return rows.filter((r) => r.sender_id === me || r.recipient_id === me)
    case 'sitter_reviews':
    case 'sitter_recommendations':
      return rows.filter((r) => r.author_id === me)
    case 'payment_profiles':
    case 'member_locations':
      return rows.filter((r) => r.user_id === me)
    case 'invite_codes':
      return rows.filter((r) => r.created_by === me)
    case 'feature_interest':
    case 'circles':
      return []
    default:
      return rows
  }
}
/** Rows you may change or delete */
function yours(table: string, me: string, row: Row): boolean {
  const owner: Record<string, string> = {
    posts: 'author_id', pets: 'owner_id', care_requests: 'owner_id', sitter_profiles: 'user_id', member_locations: 'user_id',
    invite_codes: 'created_by', sitter_reviews: 'author_id', sitter_recommendations: 'author_id', profiles: 'id', messages: 'sender_id',
    payment_profiles: 'user_id',
  }
  return !!owner[table] && row[owner[table]] === me
}

/** How a table's rows point at others, for selects like "author:profiles(first_name)" */
const RELATIONS: Record<string, Record<string, [string, string]>> = {
  posts: { author: ['profiles', 'author_id'], pet: ['pets', 'pet_id'], profiles: ['profiles', 'author_id'], pets: ['pets', 'pet_id'] },
  bookings: { owner: ['profiles', 'owner_id'], sitter: ['profiles', 'sitter_id'] },
  sitter_profiles: { profile: ['profiles', 'user_id'], profiles: ['profiles', 'user_id'] },
  care_requests: { owner: ['profiles', 'owner_id'], profiles: ['profiles', 'owner_id'] },
}

/** Splits "a, b(c, d), e" at the top-level commas */
function splitTop(s: string): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (const ch of s) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) {
      out.push(cur.trim())
      cur = ''
    } else cur += ch
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

function project(table: string, row: Row, select: string | null): Row {
  if (!select || select === '*') return { ...row }
  const out: Row = {}
  for (const field of splitTop(select)) {
    const embed = field.match(/^(?:([\w]+):)?([\w]+)(?:!([\w]+))?\((.*)\)$/s)
    if (embed) {
      const [, alias, target, hint, inner] = embed
      const key = alias ?? target
      const fk = hint?.match(/^\w+?_(\w+)_fkey$/)?.[1]
      const relation = RELATIONS[table]?.[key] ?? (fk ? [target, fk] : undefined)
      const linked = relation ? tables[relation[0]]?.find((r) => r.id === row[relation[1]]) : undefined
      out[key] = linked ? project(relation![0], linked, inner) : null
      continue
    }
    const [name, alias] = field.split(':').reverse()
    out[alias ?? name] = row[name] ?? null
  }
  return out
}

function matches(row: Row, column: string, condition: string): boolean {
  const negate = condition.startsWith('not.')
  const [op, ...rest] = (negate ? condition.slice(4) : condition).split('.')
  const value = rest.join('.')
  const cell = row[column]
  const cmp = (a: unknown, b: string) => {
    const na = Number(a)
    const nb = Number(b)
    return typeof a === 'number' || (a !== null && a !== '' && !Number.isNaN(na) && !Number.isNaN(nb) && /^-?\d/.test(String(a)) && !/^\d{4}-/.test(String(a)))
      ? na - nb
      : String(a ?? '').localeCompare(b)
  }
  let ok: boolean
  switch (op) {
    case 'eq': ok = String(cell) === value; break
    case 'neq': ok = String(cell) !== value; break
    case 'gt': ok = cell !== null && cmp(cell, value) > 0; break
    case 'gte': ok = cell !== null && cmp(cell, value) >= 0; break
    case 'lt': ok = cell !== null && cmp(cell, value) < 0; break
    case 'lte': ok = cell !== null && cmp(cell, value) <= 0; break
    case 'in': ok = value.replace(/^\(|\)$/g, '').split(',').map((v) => v.replace(/^"|"$/g, '')).includes(String(cell)); break
    case 'is': ok = value === 'null' ? cell === null || cell === undefined : String(cell) === value; break
    case 'cs': ok = Array.isArray(cell) && value.replace(/^\{|\}$/g, '').split(',').every((v) => (cell as unknown[]).map(String).includes(v)); break
    default: ok = true
  }
  return negate ? !ok : ok
}
/** or=(and(a.eq.1,b.eq.2),c.eq.3) */
function matchesOr(row: Row, expr: string): boolean {
  return splitTop(expr.replace(/^\(|\)$/g, '')).some((part) => {
    const and = part.match(/^and\((.*)\)$/)
    if (and) return splitTop(and[1]).every((p) => matchesOne(row, p))
    return matchesOne(row, part)
  })
}
function matchesOne(row: Row, part: string) {
  const dot = part.indexOf('.')
  return matches(row, part.slice(0, dot), part.slice(dot + 1))
}

const RESERVED = new Set(['select', 'order', 'limit', 'offset', 'columns', 'on_conflict'])
function filter(rows: Row[], params: URLSearchParams): Row[] {
  return rows.filter((row) =>
    [...params.entries()].every(([key, value]) => {
      if (RESERVED.has(key)) return true
      if (key === 'or') return matchesOr(row, value)
      return matches(row, key, value)
    }),
  )
}
function sortAndLimit(rows: Row[], params: URLSearchParams): Row[] {
  const order = params.get('order')
  let out = [...rows]
  if (order) {
    const keys = order.split(',').map((o) => {
      const [col, dir] = o.split('.')
      return { col, desc: dir === 'desc' }
    })
    out.sort((a, b) => {
      for (const { col, desc } of keys) {
        const x = a[col] ?? ''
        const y = b[col] ?? ''
        if (x === y) continue
        const c = String(x).localeCompare(String(y), undefined, { numeric: true })
        return desc ? -c : c
      }
      return 0
    })
  }
  const offset = Number(params.get('offset') ?? 0)
  const limit = params.get('limit')
  return out.slice(offset, limit ? offset + Number(limit) : undefined)
}

const UNIQUE: Record<string, string[]> = {
  sitter_profiles: ['user_id'], member_locations: ['user_id'], payment_profiles: ['user_id'], invite_codes: ['code'],
  sitter_reviews: ['author_id', 'sitter_id'], sitter_recommendations: ['author_id', 'sitter_id'],
}
function filledIn(table: string, me: string, row: Row): Row {
  const base: Row = { created_at: now() }
  if (['posts', 'pets', 'care_requests', 'messages', 'bookings'].includes(table)) base.id = newId()
  if (table === 'posts') Object.assign(base, { author_id: me, pet_id: null, photo_url: null })
  if (table === 'pets') Object.assign(base, { owner_id: me, photo_url: null })
  if (table === 'care_requests') Object.assign(base, { owner_id: me, updated_at: now() })
  if (table === 'messages') Object.assign(base, { sender_id: me, read_at: null })
  if (table === 'feature_interest') Object.assign(base, { user_id: me })
  if (table === 'sitter_profiles') {
    const existing = tables.sitter_profiles.find((s) => s.user_id === me)
    Object.assign(base, {
      share_code: existing?.share_code ?? `${String(profileOf(me)?.first_name ?? 'SITTER').toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      available_until: null, stay_for_care: false, sitting_exchange: false,
    })
  }
  return { ...base, ...row }
}

async function rest(req: Request, url: URL, table: string, me: string | null): Promise<Response> {
  if (!me) return problem('Please log in again.', 401)
  const params = url.searchParams
  const select = params.get('select')
  const wantsOne = (req.headers.get('Accept') ?? '').includes('vnd.pgrst.object')
  const prefer = req.headers.get('Prefer') ?? ''
  const reply = (rows: Row[], status: number) => {
    const shaped = rows.map((r) => project(table, r, select))
    if (wantsOne) {
      if (shaped.length !== 1) return json({ code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: `The result contains ${shaped.length} rows`, hint: null }, 406)
      return json(shaped[0], status)
    }
    if (req.method !== 'GET' && !prefer.includes('return=representation')) return empty(status === 201 ? 201 : 204)
    return json(shaped, status)
  }

  if (req.method === 'GET' || req.method === 'HEAD') return reply(sortAndLimit(filter(visible(table, me), params), params), 200)

  if (req.method === 'POST') {
    const body = await req.json().catch(() => ({}))
    const incoming = (Array.isArray(body) ? body : [body]) as Row[]
    const upsert = prefer.includes('resolution=merge-duplicates')
    const saved: Row[] = []
    for (const row of incoming) {
      const full = filledIn(table, me, row)
      const keys = UNIQUE[table]
      const existing = keys ? (tables[table] ??= []).find((r) => keys.every((k) => r[k] === full[k])) : undefined
      if (existing && upsert) {
        Object.assign(existing, row)
        saved.push(existing)
      } else if (existing) {
        return json({ code: '23505', message: 'duplicate key value violates unique constraint', details: null, hint: null }, 409)
      } else {
        ;(tables[table] ??= []).unshift(full)
        saved.push(full)
      }
    }
    save()
    if (table === 'messages') for (const m of saved) afterMessage(m)
    return reply(saved, 201)
  }

  if (req.method === 'PATCH') {
    const changes = (await req.json().catch(() => ({}))) as Row
    const rows = filter(tables[table] ?? [], params).filter((r) => yours(table, me, r))
    for (const r of rows) Object.assign(r, changes)
    save()
    return reply(rows, 200)
  }

  if (req.method === 'DELETE') {
    const rows = filter(tables[table] ?? [], params).filter((r) => yours(table, me, r))
    tables[table] = (tables[table] ?? []).filter((r) => !rows.includes(r))
    save()
    return reply(rows, 200)
  }
  return problem('Not supported in the demo')
}

// ---- Live chat: replies from the made-up people ---------------------------------------------

const listeners = new Map<string, Set<(m: Row) => void>>()
/** The demo's stand-in for live updates (chat.ts uses this instead of Supabase Realtime) */
export function onDemoMessage(me: string, cb: (m: Row) => void): () => void {
  if (!listeners.has(me)) listeners.set(me, new Set())
  listeners.get(me)!.add(cb)
  return () => listeners.get(me)?.delete(cb)
}
function deliver(m: Row) {
  ;(tables.messages ??= []).unshift(m)
  save()
  for (const cb of listeners.get(m.recipient_id as string) ?? []) cb(m)
}

const SITTER_REPLIES = [
  'Thanks for your message! 😊 Let me check and I’ll get back to you today.',
  'Sounds good. Happy to meet first if you like: a quick video call, or a coffee with your pet?',
  'Perfect, talk soon!',
]
const OWNER_REPLIES = ['Thank you! 😊', 'Great, I’ll check and confirm later today.', 'Brilliant, talk soon!']
const replied = new Map<string, number>()

function afterMessage(m: Row) {
  const from = m.sender_id as string
  const to = m.recipient_id as string
  const key = `${from}>${to}`
  const n = replied.get(key) ?? 0
  if (n >= 3) return
  replied.set(key, n + 1)
  const pool = isSitter(to) ? SITTER_REPLIES : OWNER_REPLIES
  setTimeout(() => deliver({ id: newId(), sender_id: to, recipient_id: from, body: pool[n], created_at: now(), read_at: null }), 2500 + Math.random() * 2500)
}

// ---- Database functions ---------------------------------------------------------------------

const person = (id: unknown) => {
  const p = profileOf(id)
  return { id: id as string, first_name: (p?.first_name as string) ?? null, avatar_url: (p?.avatar_url as string) ?? null, city: (p?.city as string) ?? null }
}
const recommenders = (sitter: unknown) => {
  const fromRecs = tables.sitter_recommendations.filter((r) => r.sitter_id === sitter).map((r) => r.author_id as string)
  const fromReviews = tables.sitter_reviews.filter((r) => r.sitter_id === sitter && r.recommend).map((r) => r.author_id as string)
  return [...new Set([...fromRecs, ...fromReviews])]
}
const petNames = (ids: unknown) => (Array.isArray(ids) ? ids : []).map((id) => tables.pets.find((p) => p.id === id)?.name).filter(Boolean)

function distanceKm(a: Row | undefined, b: Row | undefined): number | null {
  if (!a || !b) return null
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(Number(b.lat) - Number(a.lat))
  const dLng = rad(Number(b.lng) - Number(a.lng))
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(Number(a.lat))) * Math.cos(rad(Number(b.lat))) * Math.sin(dLng / 2) ** 2
  return Math.round(12742 * Math.asin(Math.sqrt(h)) * 10) / 10
}

function bookingFor(me: string, id: unknown): Row | undefined {
  return tables.bookings.find((b) => b.id === id && (b.owner_id === me || b.sitter_id === me))
}

function requestBooking(me: string, a: Row): Row | Response {
  const s = tables.sitter_profiles.find((x) => x.user_id === a.p_sitter)
  if (!s) return problem('This person doesn’t offer pet sitting any more.')
  if (a.p_sitter === me) return problem('You can’t book yourself.')
  const start = new Date(a.p_start as string)
  const end = new Date(a.p_end as string)
  const days = Math.round((end.getTime() - start.getTime()) / 86400000)
  const service = a.p_service as string
  const rate = service === 'daily' ? s.daily_rate : service === 'overnight' ? s.overnight_rate : service === 'walk' ? s.walk_rate : 0
  const qty = service === 'overnight' ? Math.max(days, 1) : service === 'walk' ? Number(a.p_hours ?? 1) : days + 1
  if (rate === null || rate === undefined) return problem('This sitter hasn’t set a price for that service.')
  const unit = Math.round(Number(rate) * 100)
  const petIds = (a.p_pet_ids as string[]) ?? []
  const booking: Row = {
    id: newId(), owner_id: me, sitter_id: a.p_sitter, service, start_date: a.p_start, end_date: a.p_end, quantity: qty, pet_ids: petIds,
    pet_count: petIds.length, note: (a.p_note as string)?.trim() || null, unit_price_cents: unit, total_cents: unit * qty, status: 'requested',
    payment_status: 'none', created_at: now(), cancelled_by: null, cancel_reason: null, cancel_note: null, refund_cents: 0,
  }
  tables.bookings.unshift(booking)
  save()
  // The made-up sitter says yes after a few seconds, so testers can see an accepted booking
  setTimeout(() => {
    if (booking.status !== 'requested') return
    Object.assign(booking, { status: 'accepted', payment_status: unit * qty > 0 ? 'paid' : 'none' })
    deliver({ id: newId(), sender_id: a.p_sitter, recipient_id: me, body: 'Accepted! Looking forward to it 🐾', created_at: now(), read_at: null })
  }, 8000)
  return booking
}

function cancel(me: string, b: Row, reason: unknown, note: unknown, refund: boolean) {
  const refundCents = refund ? refundIfCancelled(b as never, me).cents : 0
  Object.assign(b, {
    status: 'cancelled', cancelled_by: me, cancel_reason: reason ?? null, cancel_note: (note as string)?.trim() || null, refund_cents: refundCents,
    payment_status: !refund ? b.payment_status : refundCents >= (b.total_cents as number) ? 'refunded' : refundCents > 0 ? 'partly_refunded' : 'paid',
  })
  save()
  return b
}

function rpc(name: string, a: Row, me: string | null): unknown {
  if (name === 'is_invite_code_valid') return true
  if (!me) return problem('Please log in again.', 401)
  switch (name) {
    case 'is_admin':
      return false
    case 'my_circle':
      return circleOf(me).map((id) => ({ ...person(id), shared_count: circleOf(id).filter((x) => inCircle(me, x)).length }))
    case 'my_extended_circle':
      return extendedOf(me)
        .map((id) => ({ ...person(id), shared_count: circleOf(id).filter((x) => inCircle(me, x)).length }))
        .sort((x, y) => y.shared_count - x.shared_count)
    case 'my_chats': {
      const mine = tables.messages.filter((m) => m.sender_id === me || m.recipient_id === me)
      const others = [...new Set(mine.map((m) => (m.sender_id === me ? m.recipient_id : m.sender_id) as string))]
      return others
        .map((other) => {
          const thread = mine.filter((m) => m.sender_id === other || m.recipient_id === other).sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)))
          const last = thread[0]
          return {
            other_id: other, first_name: person(other).first_name, avatar_url: person(other).avatar_url, last_body: last.body, last_at: last.created_at,
            last_from_me: last.sender_id === me, unread: thread.filter((m) => m.sender_id === other && !m.read_at).length,
          }
        })
        .sort((x, y) => String(y.last_at).localeCompare(String(x.last_at)))
    }
    case 'mark_chat_read':
      for (const m of tables.messages) if (m.sender_id === a.other && m.recipient_id === me && !m.read_at) m.read_at = now()
      save()
      return null
    case 'can_be_paid':
      return !!tables.payment_profiles.find((p) => p.user_id === a.sitter)?.payouts_ready
    case 'request_booking':
      return requestBooking(me, a)
    case 'cancel_booking':
    case 'decline_booking': {
      const b = bookingFor(me, a.booking)
      if (!b || b.status !== 'requested') return null
      b.status = name === 'cancel_booking' ? 'cancelled' : 'declined'
      if (name === 'cancel_booking') b.cancelled_by = me
      save()
      return b
    }
    case 'accept_free_booking': {
      const b = bookingFor(me, a.booking)
      if (!b || b.status !== 'requested') return null
      b.status = 'accepted'
      save()
      return b
    }
    case 'cancel_booking_with_reason': {
      const b = bookingFor(me, a.booking)
      return b ? cancel(me, b, a.reason, a.note, false) : problem('This booking can’t be cancelled.')
    }
    case 'sitter_review_summaries':
      return ((a.p_sitters as string[]) ?? []).map((sitter) => {
        const reviews = tables.sitter_reviews.filter((r) => r.sitter_id === sitter)
        const recs = recommenders(sitter)
        return {
          sitter_id: sitter, review_count: reviews.length,
          rating_avg: reviews.length ? Math.round((reviews.reduce((t, r) => t + Number(r.rating), 0) / reviews.length) * 10) / 10 : 0,
          recommend_count: recs.length,
          known_recommenders: recs
            .map((id) => ({ ...person(id), closeness: closeness(me, id) }))
            .filter((r) => r.closeness <= 2)
            .sort((x, y) => x.closeness - y.closeness)
            .map(({ id, first_name, avatar_url, closeness: c }) => ({ id, first_name, avatar_url, closeness: c })),
        }
      })
    case 'sitter_reviews_for':
      return tables.sitter_reviews
        .filter((r) => r.sitter_id === a.p_sitter)
        .map((r) => ({ author_id: r.author_id, ...person(r.author_id), closeness: closeness(me, r.author_id), rating: r.rating, recommend: r.recommend, body: r.body, updated_at: r.updated_at }))
        .map(({ id: _id, ...rest }) => rest)
    case 'review_sitter': {
      const row = tables.sitter_reviews.find((r) => r.author_id === me && r.sitter_id === a.p_sitter)
      const values = { rating: a.p_rating, recommend: a.p_recommend, body: (a.p_body as string)?.trim() || null, updated_at: now() }
      if (row) Object.assign(row, values)
      else tables.sitter_reviews.unshift({ author_id: me, sitter_id: a.p_sitter, created_at: now(), ...values })
      save()
      return null
    }
    case 'sitter_recommendations_for':
      return tables.sitter_recommendations
        .filter((r) => r.sitter_id === a.p_sitter)
        .map((r) => {
          const p = person(r.author_id)
          return { author_id: r.author_id, first_name: p.first_name, avatar_url: p.avatar_url, closeness: closeness(me, r.author_id), pet_names: petNames(r.pet_ids), note: r.note, created_at: r.created_at, updated_at: r.updated_at }
        })
    case 'recommend_sitter': {
      if (a.p_sitter === me) return problem('You can’t recommend yourself.')
      const row = tables.sitter_recommendations.find((r) => r.author_id === me && r.sitter_id === a.p_sitter)
      const values = { pet_ids: a.p_pet_ids ?? [], note: (a.p_note as string)?.trim() || null, updated_at: now() }
      if (row) Object.assign(row, values)
      else tables.sitter_recommendations.unshift({ author_id: me, sitter_id: a.p_sitter, created_at: now(), ...values })
      save()
      return null
    }
    case 'sitters_to_recommend':
      return circleOf(me)
        .filter((id) => isSitter(id) && !tables.sitter_recommendations.some((r) => r.author_id === me && r.sitter_id === id))
        .map((id) => ({ id, first_name: person(id).first_name, avatar_url: person(id).avatar_url }))
    case 'public_sitter_page': {
      const s = tables.sitter_profiles.find((x) => x.share_code === a.p_code)
      if (!s) return null
      const p = profileOf(s.user_id)!
      const recs = tables.sitter_recommendations.filter((r) => r.sitter_id === s.user_id)
      return {
        id: s.user_id, first_name: p.first_name, avatar_url: p.avatar_url, city: p.city, bio: p.bio,
        sitter: { offers: s.offers, available_from: s.available_from, available_until: s.available_until, area: s.area, radius_km: s.radius_km, travels: s.travels, daily_rate: s.daily_rate, overnight_rate: s.overnight_rate, walk_rate: s.walk_rate, stay_for_care: s.stay_for_care, sitting_exchange: s.sitting_exchange },
        recommendations: recs.map((r) => ({ first_name: person(r.author_id).first_name, avatar_url: person(r.author_id).avatar_url, note: r.note, created_at: r.created_at })),
        recommend_count: recommenders(s.user_id).length,
      }
    }
    case 'sitters_near_me': {
      const here = tables.member_locations.find((l) => l.user_id === me)
      return tables.sitter_profiles
        .filter((s) => s.user_id !== me)
        .map((s) => {
          const spot = tables.member_locations.find((l) => l.user_id === s.user_id)
          if (!spot) return null
          const km = distanceKm(here, spot)
          return { sitter_id: s.user_id, lat: spot.lat, lng: spot.lng, distance_km: km, near: km !== null && (km <= 10 || km <= Number(s.radius_km ?? 0)) }
        })
        .filter(Boolean)
    }
    case 'set_my_location': {
      const row = tables.member_locations.find((l) => l.user_id === me)
      const spot = { lat: Math.round(Number(a.p_lat) * 100) / 100, lng: Math.round(Number(a.p_lng) * 100) / 100 }
      if (row) Object.assign(row, spot)
      else tables.member_locations.push({ user_id: me, ...spot })
      save()
      return null
    }
    case 'create_invite_code': {
      const code = Math.random().toString(36).slice(2, 8).toUpperCase()
      const row = { code, created_by: me, note: 'one-time', uses: 0, expires_at: new Date(Date.now() + 30 * 86400000).toISOString(), created_at: now() }
      tables.invite_codes.unshift(row)
      save()
      return row
    }
    case 'invite_owner':
    case 'join_circle':
      return null
    default:
      console.warn(`Demo: "${name}" isn’t pretended yet`)
      return null
  }
}

// ---- Payments (Stripe isn't involved in the demo) -------------------------------------------

async function payments(req: Request, me: string | null): Promise<Response> {
  if (!me) return json({ error: 'Please log in again.' }, 401)
  const body = (await req.json().catch(() => ({}))) as Row
  const mine = tables.payment_profiles.find((p) => p.user_id === me)
  switch (body.action) {
    case 'card-setup':
      return json({ error: 'In the demo a card is already saved, so it can’t be changed.' }, 400)
    case 'card-saved':
    case 'payouts-refresh':
      return json({ ok: true })
    case 'card-remove':
      if (mine) Object.assign(mine, { card_brand: null, card_last4: null, card_exp: null })
      save()
      return json({ ok: true })
    case 'payouts-start':
      if (mine) mine.payouts_ready = true
      else tables.payment_profiles.push({ user_id: me, card_brand: null, card_last4: null, card_exp: null, stripe_account_id: 'acct_demo', payouts_ready: true })
      save()
      return json({ url: `${window.location.origin}${import.meta.env.BASE_URL}#/payments?payouts=back` })
    case 'accept-booking': {
      const b = bookingFor(me, body.bookingId)
      if (!b || b.sitter_id !== me || b.status !== 'requested') return json({ error: 'This booking has already been answered.' }, 400)
      Object.assign(b, { status: 'accepted', payment_status: 'paid' })
      save()
      return json({ booking: b })
    }
    case 'cancel-booking': {
      const b = bookingFor(me, body.bookingId)
      if (!b) return json({ error: 'This booking can’t be cancelled.' }, 400)
      return json({ booking: cancel(me, b, body.reason, body.note, true) })
    }
    default:
      return json({ error: 'Not available in the demo.' }, 400)
  }
}

// ---- Photos --------------------------------------------------------------------------------

async function storage(req: Request, path: string): Promise<Response> {
  const sign = path.match(/^\/object\/sign\/([^/]+)$/)
  if (sign && req.method === 'POST') {
    const { paths } = (await req.json()) as { paths: string[] }
    return json(paths.map((p) => ({ path: p, signedURL: `/object/sign/${sign[1]}/${p}?token=demo`, error: null })))
  }
  const object = path.match(/^\/object\/([^/]+)\/(.+)$/)
  if (object && (req.method === 'POST' || req.method === 'PUT')) {
    // Kept in the browser; the demo's service worker shows it like any other photo.
    // Supabase sends a picture wrapped in a form: take the picture out.
    let blob: Blob = await req.clone().blob()
    if ((req.headers.get('Content-Type') ?? '').includes('multipart/form-data')) {
      const form = await req.formData()
      blob = ([...form.values()].find((v) => v instanceof Blob) as Blob | undefined) ?? blob
    }
    try {
      const cache = await caches.open(PHOTO_CACHE)
      await cache.put(new URL(`${import.meta.env.BASE_URL}photo/${object[1]}/${object[2]}`, window.location.origin).href, new Response(blob, { headers: { 'Content-Type': blob.type || 'image/jpeg' } }))
    } catch {
      /* the photo just won't show */
    }
    return json({ Key: `${object[1]}/${object[2]}`, Id: newId() })
  }
  if (req.method === 'DELETE') return json([])
  return json({})
}

// ---- Auth ----------------------------------------------------------------------------------

async function auth(req: Request, url: URL, path: string, me: string | null): Promise<Response> {
  if (path === '/token') {
    const body = (await req.json().catch(() => ({}))) as Row
    const grant = url.searchParams.get('grant_type')
    const id =
      grant === 'password'
        ? (() => {
            const persona = PERSONAS.find((p) => p.email === String(body.email ?? '').toLowerCase())
            return persona ? P[persona.key] : null
          })()
        : String(body.refresh_token ?? '').replace(/^demo-refresh\./, '')
    if (!id || !profileOf(id)) return json({ error: 'invalid_grant', error_description: 'Invalid login credentials', code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400)
    return json(session(id))
  }
  if (path === '/user') return me ? json(userOf(me)) : json({ msg: 'Not logged in' }, 401)
  if (path === '/logout') return empty(204)
  if (path === '/signup') return json({ code: 'signup_disabled', msg: 'In the demo you can try as Anna or Dani. Sign-up is on the real Homami.' }, 422)
  return json({})
}

// ---- Entry -------------------------------------------------------------------------------------

/** The demo's fetch: every call the app makes to "Supabase" ends up here */
export async function demoFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const req = new Request(input, init)
  const url = new URL(req.url)
  const base = new URL(demoSupabaseUrl()).pathname
  const path = url.pathname.startsWith(base) ? url.pathname.slice(base.length) : url.pathname
  const me = viewerOf(req)
  // A little wait, like a real network, so loading states show as they would
  await new Promise((r) => setTimeout(r, 80 + Math.random() * 120))
  try {
    if (path.startsWith('/auth/v1')) return await auth(req, url, path.slice('/auth/v1'.length), me)
    if (path.startsWith('/rest/v1/rpc/')) {
      const args = req.method === 'GET' ? Object.fromEntries(url.searchParams) : ((await req.json().catch(() => ({}))) as Row)
      const result = rpc(path.slice('/rest/v1/rpc/'.length), args, me)
      return result instanceof Response ? result : json(result ?? null)
    }
    if (path.startsWith('/rest/v1/')) return await rest(req, url, path.slice('/rest/v1/'.length), me)
    if (path.startsWith('/storage/v1')) return await storage(req, path.slice('/storage/v1'.length))
    if (path.startsWith('/functions/v1/payments')) return await payments(req, me)
    return json({ message: 'Not available in the demo' }, 404)
  } catch (e) {
    console.error('Demo backend', e)
    return problem('Something went wrong in the demo. Try again, or tap Start over.', 500)
  }
}
