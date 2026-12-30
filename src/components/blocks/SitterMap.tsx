import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import clsx from 'clsx'
import { Minus, Plus } from 'lucide-react'
import { IconButton } from '../basics/Button'
import { hexToRgb, repaint } from '../../lib/mapColours'
import type { MapPalette, Rgb } from '../../lib/mapColours'

/**
 * SitterMap — pet sitters on a map, each a round photo pin at their rough spot (about 1 km, never an address).
 * Sara, Nov 15, 2026 (database script 21); new look Dec 30, 2026. OpenStreetMap tiles through Leaflet, repainted in
 * Homami's colours (src/lib/mapColours.ts), so the sitters stand out and the roads don't.
 *   You: a soft sage circle about 1 km wide ("you're around here"), never a precise dot.
 *   A sitter: their photo (or first letter) in a white ring. The chosen one is bigger, with a dark sage ring.
 *   Two sitters in the same spot are spread a little apart so both can be tapped.
 * Zoom: round white + and − buttons in the top-right corner (pinching works too).
 * Tapping a pin calls `onSelect`; tapping the empty map calls it with null.
 */
export interface MapSitter {
  id: string
  name: string
  photoUrl?: string | null
  lat: number
  lng: number
}

export interface SitterMapProps {
  sitters: MapSitter[]
  /** Your rough location, if you've added it */
  me?: { lat: number; lng: number } | null
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  className?: string
}

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || undefined

/** The map's colours, from the design tokens; Soft sage and Bubble blue are softened with their pale pair */
function palette(): MapPalette {
  const c = (name: string) => hexToRgb(token(`--color-${name}`) ?? '#ffffff')
  const half = (a: Rgb, b: Rgb) => a.map((v, i) => (v + b[i]) / 2) as Rgb
  return {
    land: c('light-grey'),
    road: c('surface'),
    edge: c('soft-grey'),
    text: c('medium-grey'),
    park: half(c('soft-sage'), c('light-sage')),
    hill: half(half(c('soft-sage'), c('light-sage')), c('soft-sage')),
    water: half(c('bubble-blue'), c('pale-bubble')),
    deepWater: c('bubble-blue'),
  }
}

/** OpenStreetMap's pictures, repainted. If the browser won't let us repaint one, it shows as it came. */
const HomamiTiles = L.GridLayer.extend({
  createTile(this: L.GridLayer & { seen?: Map<number, Rgb>; colours?: MapPalette }, { x, y, z }: L.Coords, done: L.DoneCallback) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 256
    const colours = (this.colours ??= palette())
    const seen = (this.seen ??= new Map())
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const ctx = tile.getContext('2d', { willReadFrequently: true })
      if (!ctx) return done(new Error('No canvas'), tile)
      ctx.drawImage(img, 0, 0, 256, 256)
      try {
        const picture = ctx.getImageData(0, 0, 256, 256)
        repaint(picture.data, colours, seen)
        ctx.putImageData(picture, 0, 0)
      } catch {
        // Not allowed to read this picture: it keeps its own colours
      }
      done(undefined, tile)
    }
    img.onerror = () => done(new Error('Map picture missing'), tile)
    img.src = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`
    return tile
  },
}) as unknown as new (options: L.GridLayerOptions) => L.GridLayer

function pin(s: MapSitter, selected: boolean) {
  const size = selected ? 60 : 48
  const face = document.createElement('span')
  face.className = clsx(
    'flex size-full items-center justify-center overflow-hidden rounded-full bg-light-sage text-body-bold text-dark-sage shadow-nav',
    selected ? 'border-[3px] border-dark-sage' : 'border-[3px] border-surface',
  )
  if (s.photoUrl) {
    const img = document.createElement('img')
    img.src = s.photoUrl
    img.alt = ''
    img.className = 'size-full object-cover'
    face.append(img)
  } else {
    face.textContent = s.name.slice(0, 1).toUpperCase()
  }
  return L.divIcon({ html: face, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2] })
}

/** Sitters sharing a spot get spread around it (about 1 km, so both pins show) */
function spread(sitters: MapSitter[]) {
  const seen = new Map<string, number>()
  return sitters.map((s) => {
    const key = `${s.lat},${s.lng}`
    const n = seen.get(key) ?? 0
    seen.set(key, n + 1)
    if (n === 0) return s
    const angle = (n * 2 * Math.PI) / 6
    return { ...s, lat: s.lat + 0.01 * Math.sin(angle), lng: s.lng + 0.012 * Math.cos(angle) }
  })
}

export function SitterMap({ sitters, me, selectedId, onSelect, className }: SitterMapProps) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const pick = useRef(onSelect)
  pick.current = onSelect

  // The map itself, once
  useEffect(() => {
    if (!box.current) return
    const m = L.map(box.current, { zoomControl: false, attributionControl: true })
    m.attributionControl.setPrefix(false)
    new HomamiTiles({
      maxZoom: 16,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m)
    m.setView([40, -3.7], 5)
    map.current = m
    layer.current = L.layerGroup().addTo(m)
    m.on('click', () => pick.current?.(null))
    // The map fills whatever room the screen gives it
    const resized = new ResizeObserver(() => m.invalidateSize({ pan: false }))
    resized.observe(box.current)
    return () => {
      resized.disconnect()
      m.remove()
      map.current = null
    }
  }, [])

  // Where to look: around you, or around the sitters
  const meKey = me ? `${me.lat},${me.lng}` : ''
  const sittersKey = sitters.map((s) => s.id).join()
  useEffect(() => {
    const m = map.current
    if (!m) return
    if (me) m.setView([me.lat, me.lng], 12)
    else if (sitters.length) m.fitBounds(L.latLngBounds(sitters.map((s) => [s.lat, s.lng])), { paddingTopLeft: [40, 40], paddingBottomRight: [84, 40], maxZoom: 12 })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when you or the list change, not on every new array
  }, [meKey, sittersKey])

  // You and the pins
  useEffect(() => {
    const g = layer.current
    if (!g) return
    g.clearLayers()
    if (me) {
      const sage = token('--color-primary-sage')
      L.circle([me.lat, me.lng], { radius: 1000, color: sage, fillColor: sage, fillOpacity: 0.2, weight: 1, interactive: false }).addTo(g)
    }
    for (const s of spread(sitters)) {
      const selected = s.id === selectedId
      L.marker([s.lat, s.lng], { icon: pin(s, selected), title: s.name, alt: s.name, keyboard: true, zIndexOffset: selected ? 1000 : 0 })
        .on('click', () => pick.current?.(s.id))
        .addTo(g)
    }
  }, [sitters, me, selectedId])

  // The one you picked never hides behind its card or the edge
  useEffect(() => {
    const s = spread(sitters).find((x) => x.id === selectedId)
    if (s) map.current?.panInside([s.lat, s.lng], { paddingTopLeft: [48, 48], paddingBottomRight: [72, 260] })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when you pick someone
  }, [selectedId])

  const button = 'bg-surface shadow-nav'
  return (
    <div className={clsx('relative isolate z-0 w-full overflow-hidden', className)}>
      <div ref={box} role="region" aria-label="Map of pet sitters" className="absolute inset-0 z-0 bg-light-grey! font-sans [&_.leaflet-control-attribution]:text-[11px]" />
      <div className="absolute top-l right-l z-10 flex flex-col gap-s">
        <IconButton icon={Plus} label="Zoom in" className={button} onClick={() => map.current?.zoomIn()} />
        <IconButton icon={Minus} label="Zoom out" className={button} onClick={() => map.current?.zoomOut()} />
      </div>
    </div>
  )
}
