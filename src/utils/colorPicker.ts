export interface HsvColor {
  hue: number
  saturation: number
  value: number
}

export function normalizePickerHex(hex: string): string | null {
  const value = hex.trim()
  if (/^#[\da-f]{3}$/i.test(value)) {
    return `#${value.slice(1).split('').map((channel) => channel + channel).join('')}`.toUpperCase()
  }
  return /^#[\da-f]{6}$/i.test(value) ? value.toUpperCase() : null
}

export function hexToHsv(hex: string): HsvColor | null {
  const normalized = normalizePickerHex(hex)
  if (!normalized) return null
  const [red, green, blue] = [1, 3, 5].map((offset) => parseInt(normalized.slice(offset, offset + 2), 16) / 255)
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  let hue = 0
  if (delta) {
    if (max === red) hue = ((green - blue) / delta) % 6
    else if (max === green) hue = (blue - red) / delta + 2
    else hue = (red - green) / delta + 4
    hue = (hue * 60 + 360) % 360
  }
  return { hue, saturation: max === 0 ? 0 : delta / max, value: max }
}

export function hsvToRgb({ hue, saturation, value }: HsvColor): number[] {
  const channel = (offset: number) => {
    const position = (offset + hue / 60) % 6
    return Math.round(255 * value * (1 - saturation * Math.max(0, Math.min(position, 4 - position, 1))) + Number.EPSILON * 255)
  }
  return [channel(5), channel(3), channel(1)]
}

export function hsvToHex(color: HsvColor): string {
  return `#${hsvToRgb(color).map((channel) => channel.toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

// Elliptical square-to-disk mapping keeps the full S/V gamut reachable, including the corners.
export function diskToSv(x: number, y: number): Pick<HsvColor, 'saturation' | 'value'> {
  const length = Math.hypot(x, y)
  if (length > 1) {
    x /= length
    y /= length
  }
  const sqrt = (value: number) => Math.sqrt(Math.max(0, value))
  const u = (sqrt(2 + x * x - y * y + 2 * Math.SQRT2 * x) - sqrt(2 + x * x - y * y - 2 * Math.SQRT2 * x)) / 2
  const v = (sqrt(2 - x * x + y * y + 2 * Math.SQRT2 * y) - sqrt(2 - x * x + y * y - 2 * Math.SQRT2 * y)) / 2
  return {
    saturation: Math.max(0, Math.min(1, (u + 1) / 2)),
    value: Math.max(0, Math.min(1, (1 - v) / 2)),
  }
}

export function svToDisk({ saturation, value }: HsvColor): { x: number; y: number } {
  const u = 2 * saturation - 1
  const v = 1 - 2 * value
  return { x: u * Math.sqrt(1 - v * v / 2), y: v * Math.sqrt(1 - u * u / 2) }
}
