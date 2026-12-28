import { describe, expect, it } from 'vitest'
import { diskToSv, hexToHsv, hsvToHex, normalizePickerHex, svToDisk } from './colorPicker'

describe('circular color coordinates', () => {
  it.each(['#FF0000', '#00FF00', '#0000FF', '#123456', '#FFFFFF', '#000000', '#808080'])('round-trips %s through HSV', (hex) => {
    const color = hexToHsv(hex)
    expect(color).not.toBeNull()
    if (color) expect(hsvToHex(color)).toBe(hex)
  })

  it('rejects incomplete and invalid HEX without changing the picker color', () => {
    expect(hexToHsv('#12')).toBeNull()
    expect(hexToHsv('#XYZABC')).toBeNull()
  })

  it.each([
    ['#0f8', '#00FF88'],
    ['#abc', '#AABBCC'],
    ['#123456', '#123456'],
    ['#12', null],
    ['#1234', null],
    ['#12G', null],
  ])('normalizes %s to %s for the preview and wheel', (input, expected) => {
    expect(normalizePickerHex(input)).toBe(expected)
    const color = hexToHsv(input)
    expect(color ? hsvToHex(color) : null).toBe(expected)
  })
  it.each([
    { hue: 40, saturation: 0, value: 0.9 },
    { hue: 40, saturation: 1, value: 0.9 },
    { hue: 40, saturation: 0.8, value: 0.2 },
    { hue: 40, saturation: 0, value: 1 },
    { hue: 40, saturation: 1, value: 1 },
    { hue: 40, saturation: 0, value: 0 },
    { hue: 40, saturation: 1, value: 0 },
  ])('maps the full saturation range into the disk: $saturation / $value', (color) => {
    const point = svToDisk(color)
    expect(Math.hypot(point.x, point.y)).toBeLessThanOrEqual(1 + Number.EPSILON)
    const result = diskToSv(point.x, point.y)
    expect(result.saturation).toBeCloseTo(color.saturation)
    expect(result.value).toBeCloseTo(color.value)
  })

  it('clamps drags beyond the disk edge and keeps both poles finite', () => {
    expect(diskToSv(3, 0)).toEqual({ saturation: 1, value: 0.5 })
    expect(diskToSv(0, -3)).toEqual({ saturation: 0.5, value: 1 })
    expect(diskToSv(0, 3)).toEqual({ saturation: 0.5, value: 0 })
  })
})
