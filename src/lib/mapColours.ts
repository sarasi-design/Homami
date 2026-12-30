/**
 * Homami's colours on the map (Sara, Dec 30, 2026). OpenStreetMap's pictures come in bright colours (red motorways,
 * orange peaks); this repaints each one, dot by dot, before it shows:
 *   land → Light grey · roads → white · parks and hills → sage · sea → blue · names → grey
 * so the pet sitters are the only strong thing on the map. Same pictures, nothing extra to download or pay.
 */
export type Rgb = [number, number, number]

export interface MapPalette {
  land: Rgb
  road: Rgb
  edge: Rgb
  text: Rgb
  park: Rgb
  hill: Rgb
  water: Rgb
  deepWater: Rgb
}

export function hexToRgb(hex: string): Rgb {
  const h = hex.trim().replace('#', '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
/** 0 below `from`, 1 above `to`, smooth in between, so edges stay soft */
const step = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** One OpenStreetMap colour → its Homami colour */
export function homamiColour([r, g, b]: Rgb, p: MapPalette): Rgb {
  const light = (0.3 * r + 0.59 * g + 0.11 * b) / 255
  const max = Math.max(r, g, b)
  const strength = (max - Math.min(r, g, b)) / 255
  const hue =
    strength === 0 ? 0 : 60 * (max / 255 === r / 255 ? ((g - b) / (255 * strength) + 6) % 6 : max === g ? (b - r) / (255 * strength) + 2 : (r - g) / (255 * strength) + 4)

  // Greys: names stay readable, buildings melt into the land, white stays white
  const grey =
    light < 0.6 ? mix(p.text, p.edge, step(0.25, 0.6, light)) : light < 0.95 ? mix(p.edge, p.land, step(0.6, 0.82, light)) : mix(p.land, p.road, step(0.95, 0.99, light))

  let colour: Rgb
  if (hue >= 165 && hue < 225) colour = light < 0.7 ? mix(p.text, p.deepWater, step(0.35, 0.7, light)) : mix(p.deepWater, p.water, step(0.7, 0.78, light))
  else if (hue >= 68 && hue < 165) colour = light < 0.55 ? grey : mix(p.hill, p.park, step(0.7, 0.88, light))
  // Orange mountain peaks: hundreds of little triangles, so they fade into the hills
  else if (hue > 16 && hue < 68 && light > 0.55 && light < 0.84) colour = p.park
  else if (hue < 68 || hue >= 330) colour = mix(p.edge, p.road, step(0.42, 0.62, light))
  else colour = grey
  return mix(grey, colour, step(0.05, 0.14, strength))
}

/** Repaints a whole picture in place. Maps use few colours, so each is worked out once and remembered in `seen`. */
export function repaint(data: Uint8ClampedArray, palette: MapPalette, seen: Map<number, Rgb>) {
  for (let i = 0; i < data.length; i += 4) {
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    let c = seen.get(key)
    if (!c) {
      c = homamiColour([data[i], data[i + 1], data[i + 2]], palette)
      seen.set(key, c)
    }
    data[i] = c[0]
    data[i + 1] = c[1]
    data[i + 2] = c[2]
  }
}
