/**
 * The demo's made-up Costa del Sol (Sara, Dec 15, 2026): 14 people, their pets, circles, posts, chats,
 * bookings, reviews and recommendations. Nobody here is real: faces are AI-generated, pet and post photos
 * come from Unsplash (see photo-credits.txt). Dates are counted from the day someone opens the demo,
 * so upcoming bookings always stay upcoming.
 *
 * Two people can be "tried": Anna (pet owner, two cats) and Dani (pet sitter). Everything else is
 * arranged so each of their screens has something to show.
 */

export type Row = Record<string, unknown>

/** Where the pretend Supabase lives: inside the demo's own site, so its photos are plain files */
export const demoSupabaseUrl = () => new URL(`${import.meta.env.BASE_URL}sb`, window.location.origin).href.replace(/\/$/, '')

const id = (n: number) => `de300000-0000-4000-8000-${String(n).padStart(12, '0')}`

export const P = {
  anna: id(1), tom: id(2), ingrid: id(3), lucia: id(4), marco: id(5), sophie: id(6), peter: id(7), carmen: id(8),
  dani: id(11), elena: id(12), james: id(13), marta: id(14), lukas: id(15), noor: id(16),
} as const
type Person = keyof typeof P

export const PERSONAS = [
  { key: 'anna' as const, email: 'anna@demo.homami.app' },
  { key: 'dani' as const, email: 'dani@demo.homami.app' },
]

const people: Record<Person, { name: string; city: string; bio: string; wants: 'care' | 'offer' | 'both'; at: [number, number] }> = {
  anna: { name: 'Anna', city: 'Fuengirola', wants: 'care', at: [36.54, -4.62], bio: 'Italian in Fuengirola, working from home. Luna (14) and Simón run the house.' },
  tom: { name: 'Tom', city: 'Benalmádena', wants: 'care', at: [36.6, -4.52], bio: 'Retired to Benalmádena. Rocky and I walk the paseo every morning. Back in the UK for March.' },
  ingrid: { name: 'Ingrid', city: 'Nerja', wants: 'care', at: [36.75, -3.87], bio: 'Swedish, half the year in Nerja. Nala is my shadow.' },
  lucia: { name: 'Lucía', city: 'Málaga', wants: 'care', at: [36.72, -4.42], bio: 'Malagueña. First-time puppy mum, send help.' },
  marco: { name: 'Marco', city: 'Marbella', wants: 'care', at: [36.51, -4.88], bio: 'Chef in Marbella. Bruno eats better than I do.' },
  sophie: { name: 'Sophie', city: 'Málaga', wants: 'care', at: [36.71, -4.43], bio: 'Dutch, remote designer, two cats and a balcony.' },
  peter: { name: 'Peter', city: 'Mijas', wants: 'care', at: [36.6, -4.64], bio: 'In Mijas since 2009. Two old boys, Kiko and Teddy.' },
  carmen: { name: 'Carmen', city: 'Fuengirola', wants: 'care', at: [36.55, -4.61], bio: 'Fuengirola born and raised. Pepe, Pip and a lot of plants.' },
  dani: { name: 'Dani', city: 'Fuengirola', wants: 'offer', at: [36.54, -4.63], bio: 'Grew up with dogs and cats. I stay at your place so your pets keep their routine. Fuengirola and around.' },
  elena: { name: 'Elena', city: 'Málaga', wants: 'offer', at: [36.72, -4.41], bio: 'Vet nursing student. Walks and daily visits in Málaga centre.' },
  james: { name: 'James', city: 'Benalmádena', wants: 'offer', at: [36.6, -4.53], bio: 'Dog walker and trainer in Benalmádena. Small groups, long walks.' },
  marta: { name: 'Marta', city: 'Mijas', wants: 'offer', at: [36.6, -4.64], bio: 'Big garden in Mijas Pueblo. Your dog stays with us like family.' },
  lukas: { name: 'Lukas', city: 'Marbella', wants: 'offer', at: [36.51, -4.89], bio: 'Remote worker based in Marbella, happy to house-sit and look after your pets.' },
  noor: { name: 'Noor', city: 'Málaga', wants: 'offer', at: [36.71, -4.42], bio: 'Cats are my thing. Daily visits and live-in sitting around Málaga.' },
}

/** Who is in whose circle (both ways) */
const friends: [Person, Person][] = [
  ['anna', 'tom'], ['anna', 'lucia'], ['anna', 'sophie'], ['anna', 'carmen'], ['anna', 'dani'],
  ['tom', 'peter'], ['tom', 'ingrid'], ['tom', 'james'], ['tom', 'dani'],
  ['lucia', 'elena'], ['lucia', 'marco'], ['lucia', 'sophie'],
  ['sophie', 'noor'], ['carmen', 'marta'], ['carmen', 'dani'],
  ['peter', 'marta'], ['peter', 'ingrid'], ['marco', 'lukas'],
]

const pets: { key: string; owner: Person; kind: 'dog' | 'cat'; name: string; age: string; about: string; photo: string }[] = [
  { key: 'luna', owner: 'anna', kind: 'cat', name: 'Luna', age: '14', about: 'Shy at first. Lives for the sunny spot by the window.', photo: 'luna-cat-senior-tabby' },
  { key: 'simon', owner: 'anna', kind: 'cat', name: 'Simón', age: '6', about: 'Follows you everywhere. Will try to eat your breakfast.', photo: 'simon-cat-orange-tabby' },
  { key: 'rocky', owner: 'tom', kind: 'dog', name: 'Rocky', age: '13', about: 'Slow walker, big heart. One pill with dinner.', photo: 'rocky-dog-senior' },
  { key: 'lola', owner: 'tom', kind: 'cat', name: 'Lola', age: '9', about: 'Independent. Indoor only.', photo: 'lola-cat-longhair' },
  { key: 'nala', owner: 'ingrid', kind: 'dog', name: 'Nala', age: '11', about: 'Gentle, loves the beach, hates thunder.', photo: 'nala-dog-grey-muzzle' },
  { key: 'sombra', owner: 'ingrid', kind: 'cat', name: 'Sombra', age: '4', about: 'Appears at dinner time, disappears otherwise.', photo: 'sombra-cat-black' },
  { key: 'milo', owner: 'lucia', kind: 'dog', name: 'Milo', age: '6 months', about: 'Endless energy. Learning to walk on a lead.', photo: 'milo-dog-puppy' },
  { key: 'bruno', owner: 'marco', kind: 'dog', name: 'Bruno', age: '5', about: 'Big, friendly, always hungry.', photo: 'bruno-dog-chocolate-labrador' },
  { key: 'coco', owner: 'marco', kind: 'cat', name: 'Coco', age: '8', about: 'Sleeps 20 hours a day. The other 4 he complains.', photo: 'coco-cat-sleepy' },
  { key: 'moka', owner: 'sophie', kind: 'cat', name: 'Moka', age: '1', about: 'Kitten chaos. Climbs curtains.', photo: 'moka-cat-brown-kitten' },
  { key: 'nieve', owner: 'sophie', kind: 'cat', name: 'Nieve', age: '3', about: 'Deaf in one ear, very cuddly.', photo: 'nieve-cat-blue-eyes' },
  { key: 'kiko', owner: 'peter', kind: 'dog', name: 'Kiko', age: '12', about: 'Short walks, long naps.', photo: 'kiko-dog-grey-muzzle' },
  { key: 'teddy', owner: 'peter', kind: 'dog', name: 'Teddy', age: '10', about: 'Teddy by name, teddy by nature.', photo: 'teddy-dog-grey-muzzle' },
  { key: 'pepe', owner: 'carmen', kind: 'dog', name: 'Pepe', age: '7', about: 'Small dog, big opinions.', photo: 'pepe-dog-yellow-bandana' },
]
const petId = (key: string) => id(100 + pets.findIndex((p) => p.key === key))

type Sitter = { offers: string[]; area: string; radius: number | null; travels: boolean; daily?: string; overnight?: string; walk?: string; from?: number; code: string }
const sitters: Partial<Record<Person, Sitter>> = {
  dani: { offers: ['live_in', 'dog_walking'], area: 'Fuengirola', radius: 15, travels: true, daily: '20', overnight: '35', walk: '10', code: 'DANI-FGL' },
  elena: { offers: ['dog_walking'], area: 'Málaga Centro', radius: 5, travels: true, daily: '15', walk: '8', code: 'ELENA-MLG' },
  james: { offers: ['dog_walking', 'training'], area: 'Benalmádena', radius: 10, travels: true, walk: '12', code: 'JAMES-BNM' },
  marta: { offers: ['boarding'], area: 'Mijas Pueblo', radius: null, travels: false, daily: '22', overnight: '28', code: 'MARTA-MIJ' },
  lukas: { offers: ['live_in', 'accommodation_exchange'], area: 'Marbella', radius: 30, travels: true, overnight: '30', from: 20, code: 'LUKAS-MBL' },
  noor: { offers: ['live_in', 'grooming'], area: 'Málaga', radius: 8, travels: true, daily: '18', overnight: '32', code: 'NOOR-MLG' },
}

/** "2026-12-15" for today + n days */
const day = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** A moment n minutes ago */
const ago = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString()
const H = 60
const D = 24 * 60

export function avatarUrl(person: Person) {
  return `${demoSupabaseUrl()}/storage/v1/object/public/avatars/demo/${person}.jpg`
}

export function makeWorld(): Record<string, Row[]> {
  const profiles = (Object.keys(P) as Person[]).map((k) => ({
    id: P[k], first_name: people[k].name, city: people[k].city, avatar_url: avatarUrl(k), bio: people[k].bio, wants: people[k].wants, created_at: ago(90 * D),
  }))

  const circles = friends.map(([a, b]) => ({ a: P[a], b: P[b] }))

  const petRows = pets.map((p, i) => ({
    id: petId(p.key), owner_id: P[p.owner], kind: p.kind, name: p.name, age: p.age, description: p.about,
    photo_url: `demo/${p.photo}.jpg`, created_at: ago((60 - i) * D),
  }))

  const sitterRows = (Object.entries(sitters) as [Person, Sitter][]).map(([k, s], i) => ({
    user_id: P[k], offers: s.offers, available_from: s.from ? day(s.from) : null, available_until: null, area: s.area,
    radius_km: s.radius, travels: s.travels, daily_rate: s.daily ?? null, overnight_rate: s.overnight ?? null, walk_rate: s.walk ?? null,
    stay_for_care: false, sitting_exchange: false, share_code: s.code, updated_at: ago((i + 1) * D),
  }))

  let postN = 0
  const post = (author: Person, minutesAgo: number, body: string | null, photo: string | null, pet: string | null) => ({
    id: id(300 + postN++), author_id: P[author], body, photo_url: photo ? `demo/${photo}.jpg` : null, pet_id: pet ? petId(pet) : null, created_at: ago(minutesAgo),
  })
  const posts = [
    post('tom', 50, 'Rocky’s morning run. Still faster than me.', 'beach-run', 'rocky'),
    post('sophie', 3 * H, 'Nieve found the only sunny spot on the patio', 'sunny-patio', 'nieve'),
    post('carmen', 6 * H, 'Meet Pip, ready for Christmas 🎄', 'pip-guinea-pig-santa', null),
    post('lucia', D, 'Puppy class graduation walk! Milo only pulled twice.', 'walk-in-the-park', 'milo'),
    post('anna', D + 4 * H, 'Luna has claimed the sofa. Again.', 'sofa-nap', 'luna'),
    post('dani', 2 * D, 'A few dates free in January for live-in sitting around Fuengirola. Cats and older dogs very welcome!', null, null),
    post('tom', 2 * D + 3 * H, 'Benalmádena at 8am. Best part of the day.', 'seaside-walk', 'rocky'),
    post('ingrid', 2 * D + 5 * H, 'Nala learnt to swim at 11. Never too late.', 'swimming-dog', 'nala'),
    post('lucia', 3 * D, 'Nube says hello', 'nube-rabbit-white', null),
    post('sophie', 3 * D + 2 * H, 'Coffee with a view (and a dog who isn’t mine)', 'cafe-break', null),
    post('carmen', 4 * D, 'My sister’s poodle is visiting. Pepe is not impressed.', 'dog-on-sofa', null),
    post('lucia', 5 * D, 'Last swim of the year', 'sunset-swim', null),
    post('anna', 6 * D, 'Simón at golden hour', 'sunny-window', 'simon'),
  ]

  let bookingN = 0
  const booking = (owner: Person, sitter: Person, service: string, start: number, end: number, petKeys: string[], status: string, created: number, hours = 1) => {
    const s = sitters[sitter]!
    const unit = Number(service === 'daily' ? s.daily : service === 'overnight' ? s.overnight : s.walk)
    const qty = service === 'daily' ? end - start + 1 : service === 'overnight' ? Math.max(end - start, 1) : hours
    return {
      id: id(400 + bookingN++), owner_id: P[owner], sitter_id: P[sitter], service, start_date: day(start), end_date: day(end), quantity: qty,
      pet_ids: petKeys.map(petId), pet_count: petKeys.length, note: null, unit_price_cents: unit * 100, total_cents: unit * 100 * qty,
      status, payment_status: status === 'accepted' ? 'paid' : 'none', created_at: ago(created), cancelled_by: null, cancel_reason: null, cancel_note: null, refund_cents: 0,
    }
  }
  const bookings = [
    booking('anna', 'dani', 'overnight', -40, -33, ['luna', 'simon'], 'accepted', 50 * D),
    booking('anna', 'dani', 'overnight', 8, 18, ['luna', 'simon'], 'accepted', 9 * D),
    booking('anna', 'noor', 'daily', 57, 61, ['luna', 'simon'], 'requested', 2 * D),
    booking('tom', 'dani', 'daily', -22, -18, ['rocky'], 'accepted', 30 * D),
    booking('carmen', 'dani', 'daily', -60, -57, ['pepe'], 'accepted', 70 * D),
    booking('sophie', 'dani', 'overnight', 25, 28, ['moka', 'nieve'], 'requested', 2 * H),
    booking('peter', 'marta', 'overnight', -45, -38, ['kiko', 'teddy'], 'accepted', 60 * D),
    booking('carmen', 'marta', 'daily', -90, -88, ['pepe'], 'accepted', 100 * D),
    booking('lucia', 'elena', 'walk', -12, -12, ['milo'], 'accepted', 15 * D),
    booking('tom', 'james', 'walk', -30, -30, ['rocky'], 'accepted', 35 * D, 2),
    booking('ingrid', 'james', 'walk', -15, -15, ['nala'], 'accepted', 20 * D),
    booking('sophie', 'noor', 'daily', -35, -29, ['moka', 'nieve'], 'accepted', 45 * D),
  ]

  let requestN = 0
  const request = (owner: Person, needs: string[], start: number, end: number, area: string, petKeys: string[]) => ({
    id: id(500 + requestN++), owner_id: P[owner], needs, start_date: day(start), end_date: day(end), area, pet_ids: petKeys.map(petId), pet_count: petKeys.length,
    created_at: ago((requestN + 1) * D), updated_at: ago((requestN + 1) * D),
  })
  const care_requests = [
    request('peter', ['dog_walking'], 3, 12, 'Mijas', ['kiko', 'teddy']),
    request('ingrid', ['boarding'], 30, 37, 'Nerja', ['nala']),
    request('anna', ['live_in'], 57, 61, 'Fuengirola', ['luna', 'simon']),
    request('tom', ['live_in'], 88, 102, 'Benalmádena', ['rocky', 'lola']),
  ]

  const review = (author: Person, sitter: Person, rating: number, body: string, daysAgo: number) => ({
    author_id: P[author], sitter_id: P[sitter], rating, recommend: true, body, created_at: ago(daysAgo * D), updated_at: ago(daysAgo * D),
  })
  const sitter_reviews = [
    review('anna', 'dani', 5, 'Luna is shy with everyone. By day two she was sleeping on Dani’s lap. Simón didn’t even notice we’d left.', 31),
    review('tom', 'dani', 5, 'Rocky is 13 and slow. Dani never rushed him once.', 17),
    review('carmen', 'dani', 5, 'Sent photos every evening. Pepe adores him.', 55),
    review('peter', 'marta', 5, 'Kiko and Teddy came home happy and tired. Her garden is a dog paradise.', 36),
    review('carmen', 'marta', 4, 'Lovely with Pepe. Pick-up times are a bit strict, so plan ahead.', 86),
    review('lucia', 'elena', 5, 'Milo has endless energy and Elena matches it.', 11),
    review('tom', 'james', 5, 'Rocky walks better on the lead after two weeks with James.', 28),
    review('ingrid', 'james', 4, 'Very reliable. Nala liked him a lot.', 14),
    review('sophie', 'noor', 5, 'Noor knows cats. Moka and Nieve were calm the whole week.', 27),
  ]

  const rec = (author: Person, sitter: Person, petKeys: string[], note: string | null, daysAgo: number) => ({
    author_id: P[author], sitter_id: P[sitter], pet_ids: petKeys.map(petId), note, created_at: ago(daysAgo * D), updated_at: ago(daysAgo * D),
  })
  const sitter_recommendations = [
    rec('anna', 'dani', ['luna', 'simon'], 'Dani is the reason I can travel again.', 30),
    rec('tom', 'dani', ['rocky'], 'Kind, patient and always on time.', 16),
    rec('carmen', 'dani', ['pepe'], null, 54),
    rec('lucia', 'elena', ['milo'], 'Our go-to for walks.', 10),
    rec('peter', 'marta', ['kiko', 'teddy'], 'Like a holiday camp for dogs.', 35),
    rec('ingrid', 'james', ['nala'], null, 13),
    rec('sophie', 'noor', ['moka', 'nieve'], 'The cat whisperer of Málaga.', 26),
  ]

  let msgN = 0
  const thread = (a: Person, b: Person, lines: [Person, number, string, boolean?][]) =>
    lines.map(([from, minutesAgo, body, unread]) => ({
      id: id(600 + msgN++), sender_id: P[from], recipient_id: P[from === a ? b : a], body, created_at: ago(minutesAgo),
      read_at: unread ? null : ago(Math.max(minutesAgo - 5, 0)),
    }))
  const messages = [
    ...thread('anna', 'dani', [
      ['dani', 4 * D, 'Hi Anna! Just confirming I’m all yours for your trip. Same routine as last time for Luna?'],
      ['anna', 4 * D - 30, 'Yes please! Wet food in the morning, and she’ll hide for the first hour. Simón will just follow you around.'],
      ['dani', 4 * D - 45, 'Perfect. I’ll bring the feather toy she liked 😄'],
      ['anna', 2 * D, 'You’re a star. I’ll leave the keys with Carmen.'],
      ['dani', 3 * H, 'Great, I’ll pick them up the day before. Safe travels to Italy!', true],
    ]),
    ...thread('anna', 'sophie', [
      ['sophie', D, 'Are you asking Noor for February? She was amazing with Moka.'],
      ['anna', D - 20, 'I did! Waiting to hear back.'],
      ['sophie', 5 * H, 'She replies slowly but she’s worth it 😊', true],
    ]),
    ...thread('anna', 'tom', [
      ['tom', 6 * D, 'Thanks for recommending Dani. Rocky loved his week with him.'],
      ['anna', 6 * D - 60, 'So glad! Give Rocky a scratch from me.'],
    ]),
    ...thread('anna', 'noor', [
      ['anna', 2 * D, 'Hi Noor! Sophie recommended you. Could you visit Luna and Simón for 5 days in February? I’ve sent a request.'],
    ]),
    ...thread('dani', 'sophie', [
      ['sophie', 2 * H, 'Hi Dani! Anna recommended you. Could you stay with Moka and Nieve for 3 nights in January? I’ve sent a request.', true],
    ]),
    ...thread('dani', 'carmen', [
      ['carmen', 3 * D, 'Keys for Anna’s place are with me whenever you need them.'],
      ['dani', 3 * D - 15, 'Thanks Carmen! I’ll come by the day before.'],
    ]),
    ...thread('dani', 'peter', [
      ['peter', D, 'Saw you’re nearby. Any chance you could walk Kiko and Teddy next week? They’re slow walkers 😅', true],
    ]),
  ]

  const payment_profiles = [
    ...(['anna', 'tom', 'sophie', 'carmen', 'peter', 'lucia', 'ingrid', 'marco'] as Person[]).map((k) => ({
      user_id: P[k], card_brand: 'visa', card_last4: '4242', card_exp: '08/28', stripe_account_id: null, payouts_ready: false,
    })),
    ...(Object.keys(sitters) as Person[]).map((k) => ({
      user_id: P[k], card_brand: null, card_last4: null, card_exp: null, stripe_account_id: `acct_demo_${k}`, payouts_ready: true,
    })),
  ]

  const member_locations = (Object.keys(P) as Person[]).map((k) => ({ user_id: P[k], lat: people[k].at[0], lng: people[k].at[1] }))

  const invite_codes = (Object.keys(P) as Person[]).map((k) => ({
    code: `${people[k].name.toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '')}-DEMO`, created_by: P[k], note: 'personal', uses: 0,
    expires_at: null, created_at: ago(90 * D),
  }))

  return {
    profiles, circles, pets: petRows, sitter_profiles: sitterRows, posts, bookings, care_requests, sitter_reviews,
    sitter_recommendations, messages, payment_profiles, member_locations, invite_codes, feature_interest: [],
  }
}
