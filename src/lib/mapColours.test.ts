import { describe, expect, it } from 'vitest'
import { hexToRgb, homamiColour, repaint } from './mapColours'
import type { MapPalette, Rgb } from './mapColours'

const palette: MapPalette = {
  land: hexToRgb('#f2f1ee'), road: hexToRgb('#ffffff'), edge: hexToRgb('#b5b4b1'), text: hexToRgb('#666664'),
  park: hexToRgb('#eef2ec'), hill: hexToRgb('#d2dace'), water: hexToRgb('#d4eaec'), deepWater: hexToRgb('#bcdfe2'),
}
const near = (a: Rgb, b: Rgb) => Math.max(...a.map((v, i) => Math.abs(v - b[i])))

describe('the map in Homami’s colours', () => {
  it('turns land, sea and motorways into Homami colours', () => {
    expect(near(homamiColour(hexToRgb('#f2efe9'), palette), palette.land)).toBeLessThan(4)
    expect(near(homamiColour(hexToRgb('#aad3df'), palette), palette.water)).toBeLessThan(6)
    expect(near(homamiColour(hexToRgb('#e892a2'), palette), palette.road)).toBeLessThan(6)
  })
  it('fades the orange mountain peaks into the hills', () => {
    expect(homamiColour(hexToRgb('#d08f55'), palette)).toEqual(palette.park)
  })
  it('keeps forests green and place names dark enough to read', () => {
    const [r, g, b] = homamiColour(hexToRgb('#add19e'), palette)
    expect(g).toBeGreaterThan(r)
    expect(g).toBeGreaterThan(b)
    expect(near(homamiColour([40, 40, 40], palette), palette.text)).toBeLessThan(4)
  })
  it('repaints a picture and leaves see-through parts alone', () => {
    const data = new Uint8ClampedArray([242, 239, 233, 255, 242, 239, 233, 0])
    repaint(data, palette, new Map())
    expect([data[3], data[7]]).toEqual([255, 0])
    expect(data[0]).toBe(data[4])
  })
})
