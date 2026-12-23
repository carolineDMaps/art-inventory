export type ContrastColor = '#FFFFFF' | '#18181B'

function normalizeHex(hex: string): string | null {
  const value = hex.trim().replace(/^#/, '')
  if (/^[0-9A-Fa-f]{3}$/.test(value)) {
    return value.split('').map((character) => character + character).join('')
  }
  return /^[0-9A-Fa-f]{6}$/.test(value) ? value : null
}

function hexToLinearRgb(hex: string): [number, number, number] {
  const channels = [0, 2, 4].map((offset) => {
    const channel = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })
  return channels as [number, number, number]
}

export function getRelativeLuminance(hex: string): number {
  const normalized = normalizeHex(hex)
  if (!normalized) return 0

  const [red, green, blue] = hexToLinearRgb(normalized)
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export function getContrastColor(hex: string): ContrastColor {
  const luminance = getRelativeLuminance(hex)
  const contrastWithWhite = 1.05 / (luminance + 0.05)
  const contrastWithInk = (luminance + 0.05) / 0.055
  return contrastWithWhite >= contrastWithInk ? '#FFFFFF' : '#18181B'
}
